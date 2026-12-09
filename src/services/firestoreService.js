import {
  Bytes,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  orderBy,
  query,
  runTransaction,
} from 'firebase/firestore';
import {
  normalizeAnalysisConfig,
  validateAnalysisConfig,
} from '../config/analysisDefaults';
import {
  firebaseAuth,
  firebaseConfigurationError,
  firestoreDb,
  isFirebaseConfigured,
} from '../lib/firebase';

const DATASET_SCHEMA_VERSION = 1;
const CHUNK_BYTES = 512 * 1024;
const CHUNKS_PER_COMMIT = 10;

function requireFirestore() {
  if (!isFirebaseConfigured || !firestoreDb) {
    throw new Error(firebaseConfigurationError || 'Cloud Firestore belum tersedia.');
  }
  return firestoreDb;
}

function requireAccount(uid, signal) {
  signal?.throwIfAborted();
  if (!uid || firebaseAuth?.currentUser?.uid !== uid) {
    throw new Error('Sesi Firebase berubah. Masuk kembali untuk mengakses data akun.');
  }
}

function chunkId(index) {
  return String(index).padStart(8, '0');
}

function importChunks(datasetRef, importId) {
  return collection(datasetRef, 'imports', importId, 'chunks');
}

function isDatasetImport(metadata) {
  return typeof metadata?.importId === 'string' &&
    /^[A-Za-z0-9]{20}$/.test(metadata.importId) &&
    Number.isSafeInteger(metadata.chunkCount) && metadata.chunkCount > 0;
}

function deleteImportChunks(transaction, chunksRef, start, end) {
  for (let index = start; index < end; index += 1) {
    transaction.delete(doc(chunksRef, chunkId(index)));
  }
}

async function discardImport(db, uid, datasetRef, metadata) {
  if (!isDatasetImport(metadata)) return;

  const chunksRef = importChunks(datasetRef, metadata.importId);
  for (let start = 0; start < metadata.chunkCount; start += CHUNKS_PER_COMMIT) {
    const end = Math.min(start + CHUNKS_PER_COMMIT, metadata.chunkCount);
    const isCurrent = await runTransaction(db, async (transaction) => {
      requireAccount(uid);
      const current = await transaction.get(datasetRef);
      requireAccount(uid);
      if (current.data()?.importId === metadata.importId) return true;

      deleteImportChunks(transaction, chunksRef, start, end);
      return false;
    });
    if (isCurrent) return;
  }
}

async function finishDatasetDeletion(db, uid, datasetRef, deletionRef, signal) {
  const chunksRef = importChunks(datasetRef, deletionRef.id);
  let hasMoreChunks = true;
  while (hasMoreChunks) {
    hasMoreChunks = await runTransaction(db, async (transaction) => {
      requireAccount(uid, signal);
      const deletion = await transaction.get(deletionRef);
      requireAccount(uid, signal);
      if (!deletion.exists()) return false;

      const { chunkCount } = deletion.data();
      if (!isDatasetImport({ importId: deletionRef.id, chunkCount })) {
        throw new Error('Pembersihan dataset akun tidak valid.');
      }
      const start = Math.max(0, chunkCount - CHUNKS_PER_COMMIT);
      deleteImportChunks(transaction, chunksRef, start, chunkCount);
      if (start > 0) {
        transaction.update(deletionRef, { chunkCount: start });
      } else {
        transaction.delete(deletionRef);
      }
      return start > 0;
    });
  }
}

async function resumeDatasetDeletions(db, uid, datasetRef, signal) {
  const deletions = await getDocsFromServer(collection(datasetRef, 'deletions'));
  await Promise.allSettled(deletions.docs.map(({ ref }) =>
    finishDatasetDeletion(db, uid, datasetRef, ref, signal)
  ));
}

export async function loadAccountDataset(uid, signal) {
  const db = requireFirestore();
  requireAccount(uid, signal);
  const datasetRef = doc(db, 'users', uid, 'datasets', 'current');
  void resumeDatasetDeletions(db, uid, datasetRef, signal).catch(() => {});
  let snapshot = await getDocFromServer(datasetRef);

  // Another device can replace the import between reading its metadata and its chunks.
  for (let attempt = 0; attempt < 3 && snapshot.exists(); attempt += 1) {
    requireAccount(uid, signal);
    const metadata = snapshot.data();
    if (!isDatasetImport(metadata) || metadata.schemaVersion !== DATASET_SCHEMA_VERSION) {
      throw new Error('Format dataset akun tidak didukung.');
    }

    const { importId, chunkCount, name, rowCount } = metadata;
    const chunks = await getDocsFromServer(importChunks(datasetRef, importId));
    requireAccount(uid, signal);
    if (chunks.size === chunkCount) {
      const decoder = new TextDecoder('utf-8', { fatal: true });
      const parts = chunks.docs.map((chunk, index) => {
        const payload = chunk.data().payload;
        if (chunk.id !== chunkId(index) || !(payload instanceof Bytes)) {
          throw new Error('Bagian dataset akun tidak valid.');
        }
        return decoder.decode(payload.toUint8Array(), { stream: true });
      });
      parts.push(decoder.decode());
      const rows = JSON.parse(parts.join(''));
      if (!Array.isArray(rows) || rows.length !== rowCount) {
        throw new Error('Jumlah baris dataset akun tidak sesuai.');
      }
      return {
        importId,
        name,
        rows: rows.map((row) => normalizeAspirasi(row)),
        sheetConfig: metadata.sheetConfig ?? null,
      };
    }

    snapshot = await getDocFromServer(datasetRef);
    if (snapshot.data()?.importId === importId) {
      throw new Error('Dataset akun tersimpan tidak lengkap.');
    }
  }

  requireAccount(uid, signal);
  if (!snapshot.exists()) return null;
  throw new Error('Dataset akun sedang diperbarui. Coba muat kembali.');
}

export async function saveAccountDataset(uid, { name, rows, sheetConfig }, signal, { expectedImportId } = {}) {
  const db = requireFirestore();
  requireAccount(uid, signal);
  const datasetRef = doc(db, 'users', uid, 'datasets', 'current');
  const importId = doc(collection(datasetRef, 'imports')).id;
  const chunksRef = importChunks(datasetRef, importId);
  const bytes = new TextEncoder().encode(JSON.stringify(rows));
  const chunkCount = Math.ceil(bytes.length / CHUNK_BYTES);
  const lastBatchStart = Math.floor((chunkCount - 1) / CHUNKS_PER_COMMIT) * CHUNKS_PER_COMMIT;
  const metadata = { importId, name, rowCount: rows.length, chunkCount, schemaVersion: DATASET_SCHEMA_VERSION };
  if (sheetConfig) metadata.sheetConfig = sheetConfig;

  const writeChunks = (transaction, start, end) => {
    for (let index = start; index < end; index += 1) {
      const startByte = index * CHUNK_BYTES;
      const payload = Bytes.fromUint8Array(bytes.subarray(startByte, startByte + CHUNK_BYTES));
      transaction.set(doc(chunksRef, chunkId(index)), { payload });
    }
  };

  let attemptedChunks = 0;
  let previousImport;
  try {
    for (let start = 0; start < lastBatchStart; start += CHUNKS_PER_COMMIT) {
      const end = start + CHUNKS_PER_COMMIT;
      attemptedChunks = end;
      await runTransaction(db, async (transaction) => {
        requireAccount(uid, signal);
        writeChunks(transaction, start, end);
      });
    }

    // The previous import stays available until the final chunks and metadata commit together.
    attemptedChunks = chunkCount;
    previousImport = await runTransaction(db, async (transaction) => {
      requireAccount(uid, signal);
      const previous = await transaction.get(datasetRef);
      requireAccount(uid, signal);
      if (expectedImportId && previous.data()?.importId !== expectedImportId) {
        throw new Error('Dataset akun sudah berubah. Muat ulang dashboard sebelum menyinkronkan kembali.');
      }
      writeChunks(transaction, lastBatchStart, chunkCount);
      transaction.set(datasetRef, metadata);
      return previous.data();
    });
  } catch (error) {
    void discardImport(db, uid, datasetRef, { importId, chunkCount: attemptedChunks }).catch(() => {});
    throw error;
  }

  if (previousImport?.importId !== importId) {
    void discardImport(db, uid, datasetRef, previousImport).catch(() => {});
  }
  return importId;
}

export async function deleteAccountDataset(uid, importId, signal) {
  const db = requireFirestore();
  requireAccount(uid, signal);
  const datasetRef = doc(db, 'users', uid, 'datasets', 'current');
  const deletionRef = doc(datasetRef, 'deletions', importId);

  const needsCleanup = await runTransaction(db, async (transaction) => {
    requireAccount(uid, signal);
    const current = await transaction.get(datasetRef);
    requireAccount(uid, signal);
    if (!current.exists()) return true;

    const metadata = current.data();
    if (metadata.importId !== importId) {
      throw new Error('Dataset akun sudah berubah. Muat ulang dashboard sebelum menghapus dataset.');
    }
    if (!isDatasetImport(metadata)) {
      throw new Error('Format dataset akun tidak didukung.');
    }

    transaction.delete(datasetRef);
    if (metadata.chunkCount > CHUNKS_PER_COMMIT) {
      // Keep the cleanup progress after removing the dataset from the account.
      transaction.set(deletionRef, { chunkCount: metadata.chunkCount });
      return true;
    }

    deleteImportChunks(transaction, importChunks(datasetRef, importId), 0, metadata.chunkCount);
    return false;
  });

  if (needsCleanup) {
    try {
      await finishDatasetDeletion(db, uid, datasetRef, deletionRef, signal);
    } catch {
      // The next account load resumes this deletion from the last committed batch.
      return { cleanupPending: true };
    }
  }
  return { cleanupPending: false };
}

export async function loadReportSummary(uid, summaryId, signal) {
  const db = requireFirestore();
  requireAccount(uid, signal);
  const snapshot = await getDocFromServer(doc(db, 'users', uid, 'report_summaries', summaryId));
  requireAccount(uid, signal);
  return snapshot.data()?.text ?? null;
}

export async function saveReportSummary(uid, summaryId, text, signal) {
  const db = requireFirestore();
  const summaryRef = doc(db, 'users', uid, 'report_summaries', summaryId);
  return runTransaction(db, async (transaction) => {
    requireAccount(uid, signal);
    const snapshot = await transaction.get(summaryRef);
    requireAccount(uid, signal);
    if (snapshot.exists()) return snapshot.data().text;

    transaction.set(summaryRef, { text });
    return text;
  });
}

function normalizeAspirasi(data, documentId) {
  if (!data || typeof data !== 'object') {
    throw new Error('Baris dataset aspirasi tidak valid.');
  }
  const normalized = {
    id: String(data.id || documentId || ''),
    tanggal: String(data.tanggal || ''),
    minggu_ke: Number(data.minggu_ke),
    prodi: String(data.prodi || ''),
    angkatan: String(data.angkatan || ''),
    kategori: String(data.kategori || ''),
    deskripsi: typeof data.deskripsi === 'string' ? data.deskripsi.trim() : '',
    urgensi: String(data.urgensi || ''),
    status: String(data.status || ''),
    durasi_hari:
      data.durasi_hari === null || data.durasi_hari === undefined
        ? null
        : Number(data.durasi_hari),
  };

  const requiredStrings = [
    'id',
    'tanggal',
    'prodi',
    'angkatan',
    'kategori',
    'urgensi',
    'status',
  ];
  const rowId = documentId ?? normalized.id;
  if (requiredStrings.some((field) => !normalized[field])) {
    throw new Error(`Baris aspirasi "${rowId}" memiliki kolom wajib yang kosong.`);
  }
  if (!Number.isInteger(normalized.minggu_ke) || normalized.minggu_ke < 1) {
    throw new Error(`Baris aspirasi "${rowId}" memiliki minggu_ke tidak valid.`);
  }
  if (
    normalized.durasi_hari !== null &&
    (!Number.isInteger(normalized.durasi_hari) || normalized.durasi_hari < 0)
  ) {
    throw new Error(`Baris aspirasi "${rowId}" memiliki durasi_hari tidak valid.`);
  }

  return normalized;
}

function normalizeCsvTemplate(rawTemplate = {}) {
  const template = {
    filename: String(rawTemplate.filename ?? ''),
    columns: Array.isArray(rawTemplate.columns) ? rawTemplate.columns.map(String) : [],
    requiredColumns: Array.isArray(rawTemplate.requiredColumns)
      ? rawTemplate.requiredColumns.map(String)
      : [],
    sampleRows: Array.isArray(rawTemplate.sampleRows) ? rawTemplate.sampleRows : [],
  };

  if (!template.filename || template.columns.length === 0) {
    throw new Error('filename dan columns wajib tersedia pada app_config/csv_template.');
  }
  if (template.requiredColumns.length === 0 || template.sampleRows.length === 0) {
    throw new Error('requiredColumns dan sampleRows wajib tersedia pada app_config/csv_template.');
  }
  const missingRequiredColumns = template.requiredColumns.filter(
    (column) => !template.columns.includes(column)
  );
  if (missingRequiredColumns.length > 0) {
    throw new Error(
      `Kolom wajib template tidak ditemukan dalam columns: ${missingRequiredColumns.join(', ')}.`
    );
  }
  if (!template.columns.includes('deskripsi')) {
    template.columns.push('deskripsi');
  }

  return template;
}

export async function loadDemoDataset() {
  const db = requireFirestore();
  const datasetRef = doc(db, 'datasets', 'default');
  const aspirationsRef = collection(datasetRef, 'aspirations');

  const [datasetSnapshot, aspirationsSnapshot] = await Promise.all([
    getDoc(datasetRef),
    getDocs(query(aspirationsRef, orderBy('tanggal'))),
  ]);

  if (!datasetSnapshot.exists()) {
    throw new Error('Dataset Firestore "datasets/default" belum tersedia. Jalankan npm run seed:firebase.');
  }
  if (aspirationsSnapshot.empty) {
    throw new Error('Koleksi Firestore "datasets/default/aspirations" masih kosong. Jalankan seed script.');
  }
  const name = String(datasetSnapshot.data().name ?? '').trim();
  if (!name) {
    throw new Error('Field name wajib tersedia pada datasets/default.');
  }

  return {
    name,
    rows: aspirationsSnapshot.docs
      .map((snapshot) => normalizeAspirasi(snapshot.data(), snapshot.id))
      .sort((a, b) =>
        a.tanggal === b.tanggal
          ? a.id.localeCompare(b.id, 'id')
          : a.tanggal.localeCompare(b.tanggal, 'id')
      ),
  };
}

export async function loadApplicationConfig() {
  const db = requireFirestore();
  const [analysisSnapshot, csvSnapshot] = await Promise.all([
    getDoc(doc(db, 'app_config', 'analysis')),
    getDoc(doc(db, 'app_config', 'csv_template')),
  ]);

  if (!analysisSnapshot.exists() || !csvSnapshot.exists()) {
    throw new Error('Dokumen app_config belum lengkap. Jalankan npm run seed:firebase.');
  }

  return {
    analysisConfig: validateAnalysisConfig(normalizeAnalysisConfig(analysisSnapshot.data())),
    csvTemplate: normalizeCsvTemplate(csvSnapshot.data()),
  };
}

