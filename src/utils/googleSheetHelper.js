import PapaModule from 'papaparse';
import {
  detectCsvDelimiter,
  parseAspirasiCSV,
  parseNormalizedDate,
} from './csvHelper.js';

const Papa = PapaModule?.default ?? PapaModule;

export const USE_DEFAULT_COLUMN = '__DEFAULT__';

const FIELD_HEADER_ALIASES = {
  id: ['id', 'id aspirasi', 'kode', 'no laporan', 'nomor', 'no'],
  tanggal: ['tanggal', 'timestamp', 'cap waktu', 'waktu', 'tgl', 'date', 'tanggal kirim'],
  minggu_ke: ['minggu ke', 'minggu', 'pekan', 'week'],
  prodi: ['prodi', 'program studi', 'jurusan', 'program'],
  angkatan: ['angkatan', 'tahun masuk', 'tahun angkatan', 'cohort', 'tahun'],
  kategori: ['kategori', 'kategori aspirasi', 'bidang', 'jenis aspirasi', 'topik'],
  deskripsi: [
    'deskripsi',
    'deskripsi aspirasi',
    'isi aspirasi',
    'aspirasi',
    'keluhan',
    'uraian',
    'masukan',
    'usulan',
    'keterangan',
    'pesan',
    'detail',
  ],
  urgensi: ['urgensi', 'tingkat urgensi', 'prioritas', 'tingkat kepentingan', 'urgency'],
  status: ['status', 'status penanganan', 'progres', 'progress', 'tindak lanjut'],
  durasi_hari: ['durasi hari', 'durasi', 'lama penanganan', 'lama proses', 'waktu penyelesaian'],
};

function normalizeHeaderKey(header) {
  return String(header ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Memvalidasi tautan Google Spreadsheet dan membentuk URL ekspor CSV publik.
 * Mendukung link `/spreadsheets/d/{id}/...` serta link Publish to Web `/spreadsheets/d/e/{id}/...`.
 * @param {string} rawUrl
 * @param {string | null} [overrideGid]
 * @returns {{
 *   valid: boolean,
 *   error?: string,
 *   spreadsheetId?: string,
 *   publishedId?: string,
 *   isPublished?: boolean,
 *   gid?: string | null,
 *   csvUrl?: string,
 *   shortLabel?: string,
 * }}
 */
export function parseGoogleSheetUrl(rawUrl, overrideGid = null) {
  const input = String(rawUrl ?? '').trim();
  if (!input) {
    return {
      valid: false,
      error: 'Masukkan link Google Spreadsheet terlebih dahulu.',
    };
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return {
      valid: false,
      error: 'Format URL tidak valid. Salin URL lengkap dari address bar Google Spreadsheet.',
    };
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return {
      valid: false,
      error: 'URL harus menggunakan protokol https:// atau http://.',
    };
  }

  if (parsed.hostname.toLowerCase() !== 'docs.google.com') {
    return {
      valid: false,
      error: 'URL harus berasal dari Google Spreadsheet (docs.google.com/spreadsheets/...).',
    };
  }

  const hashGidMatch = /gid=(\d+)/i.exec(parsed.hash || '');
  const extractedGid = parsed.searchParams.get('gid') || hashGidMatch?.[1] || null;
  const gid = overrideGid !== null && String(overrideGid).trim() !== ''
    ? String(overrideGid).trim()
    : extractedGid;

  const publishedMatch = /^\/spreadsheets\/d\/e\/([^/]+)/i.exec(parsed.pathname);
  if (publishedMatch) {
    const publishedId = publishedMatch[1];
    const gidSuffix = gid ? `&gid=${encodeURIComponent(gid)}` : '';
    return {
      valid: true,
      isPublished: true,
      publishedId,
      spreadsheetId: publishedId,
      gid,
      csvUrl: `https://docs.google.com/spreadsheets/d/e/${encodeURIComponent(publishedId)}/pub?output=csv${gidSuffix}`,
      shortLabel: `Sheet · ${publishedId.slice(0, 6)}`,
    };
  }

  const sheetMatch = /^\/spreadsheets\/d\/([^/]+)/i.exec(parsed.pathname);
  if (!sheetMatch || !sheetMatch[1] || sheetMatch[1].toLowerCase() === 'e') {
    return {
      valid: false,
      error: 'ID Google Spreadsheet tidak ditemukan pada URL tersebut.',
    };
  }

  const spreadsheetId = sheetMatch[1];
  const gidSuffix = gid ? `&gid=${encodeURIComponent(gid)}` : '';

  return {
    valid: true,
    isPublished: false,
    spreadsheetId,
    publishedId: null,
    gid,
    csvUrl: `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/gviz/tq?tqx=out:csv${gidSuffix}`,
    shortLabel: `Sheet · ${spreadsheetId.slice(0, 6)}`,
  };
}

/**
 * Mem-parse CSV mentah dari Google Spreadsheet dengan tetap mempertahankan judul kolom asli.
 * @param {string} csvText
 * @returns {{ headers: string[], rows: Array<Record<string, string>>, delimiter: string }}
 */
export function parseRawSheetCsv(csvText) {
  const cleaned = String(csvText ?? '').replace(/^\uFEFF/, '');
  if (!cleaned.trim()) {
    return { headers: [], rows: [], delimiter: ',' };
  }

  const delimiter = detectCsvDelimiter(cleaned) || ',';
  const parsed = Papa.parse(cleaned, {
    header: false,
    delimiter,
    skipEmptyLines: 'greedy',
  });

  const matrix = Array.isArray(parsed.data) ? parsed.data : [];
  if (matrix.length === 0) {
    return { headers: [], rows: [], delimiter };
  }

  const rawHeaderRow = Array.isArray(matrix[0]) ? matrix[0] : [];
  const dataMatrix = matrix.slice(1);

  // Abaikan kolom yang header-nya kosong sekaligus seluruh nilainya kosong di data
  const activeColIndices = [];
  rawHeaderRow.forEach((cell, idx) => {
    const label = String(cell ?? '').replace(/^\uFEFF/, '').trim();
    const hasData = dataMatrix.some((r) => String(r?.[idx] ?? '').trim() !== '');
    if (label || hasData) {
      activeColIndices.push(idx);
    }
  });

  const seenCounts = new Map();
  const headers = activeColIndices.map((colIdx, orderIdx) => {
    const baseLabel = String(rawHeaderRow[colIdx] ?? '').replace(/^\uFEFF/, '').trim() || `Kolom ${orderIdx + 1}`;
    const count = (seenCounts.get(baseLabel) ?? 0) + 1;
    seenCounts.set(baseLabel, count);
    return count === 1 ? baseLabel : `${baseLabel} (${count})`;
  });

  const rows = dataMatrix
    .filter((row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== ''))
    .map((row) => {
      const record = {};
      headers.forEach((headerName, pos) => {
        const colIdx = activeColIndices[pos];
        record[headerName] = String(row?.[colIdx] ?? '').trim();
      });
      return record;
    });

  return { headers, rows, delimiter };
}

/**
 * Mengambil CSV dari link Google Spreadsheet publik melalui browser (`fetch`).
 * @param {string} rawUrl
 * @param {{ fetchImpl?: typeof fetch, gid?: string | null }} [options]
 */
export async function fetchGoogleSheetCsv(rawUrl, options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new Error('Fetch API tidak tersedia pada lingkungan ini.');
  }

  const parsedUrl = parseGoogleSheetUrl(rawUrl, options.gid);
  if (!parsedUrl.valid) {
    throw new Error(parsedUrl.error);
  }

  let response;
  try {
    response = await fetchImpl(parsedUrl.csvUrl, {
      method: 'GET',
      credentials: 'omit',
    });
  } catch {
    throw new Error(
      'Gagal terhubung ke Google Spreadsheet. Pastikan koneksi internet aktif dan akses Sheet diatur ke "Siapa saja yang memiliki link → Pengakses lihat (Viewer)".'
    );
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        'Akses Google Spreadsheet masih dibatasi (Private). Ubah setelan Bagikan ke "Siapa saja yang memiliki link → Pengakses lihat (Viewer)".'
      );
    }
    if (response.status === 404) {
      throw new Error('Google Spreadsheet atau tab sheet (gid) tidak ditemukan.');
    }
    throw new Error(`Gagal memuat Spreadsheet (HTTP ${response.status}).`);
  }

  const contentType = String(response.headers?.get?.('content-type') ?? '').toLowerCase();
  const csvText = await response.text();
  const trimmedBody = csvText.trimStart().toLowerCase();

  if (
    contentType.includes('text/html') ||
    trimmedBody.startsWith('<!doctype html') ||
    trimmedBody.startsWith('<html') ||
    trimmedBody.includes('accounts.google.com')
  ) {
    throw new Error(
      'Spreadsheet belum dapat dibaca publik (Google mengembalikan halaman login/HTML). Pastikan akses Sheet sudah diset ke "Siapa saja yang memiliki link → Pengakses lihat (Viewer)".'
    );
  }

  const rawParsed = parseRawSheetCsv(csvText);
  if (rawParsed.headers.length === 0 || rawParsed.rows.length === 0) {
    throw new Error('Spreadsheet tidak memiliki baris data yang dapat dibaca.');
  }

  return {
    parsedUrl,
    csvText,
    headers: rawParsed.headers,
    rows: rawParsed.rows,
    delimiter: rawParsed.delimiter,
  };
}

/**
 * Menyarankan pemetaan otomatis dari header Spreadsheet (termasuk respons Google Form) ke kolom aplikasi.
 * @param {string[]} headers
 * @param {string[]} targetFields
 * @param {string[]} requiredColumns
 * @returns {Record<string, string>}
 */
export function suggestSheetColumnMapping(headers = [], targetFields = [], requiredColumns = []) {
  const normalizedHeaders = headers.map((header) => ({
    raw: header,
    norm: normalizeHeaderKey(header),
  }));

  const usedHeaders = new Set();
  const mapping = {};
  const fieldsToMap = targetFields.length > 0 ? targetFields : Object.keys(FIELD_HEADER_ALIASES);
  const requiredSet = new Set(requiredColumns);

  // Fase 1: kecocokan persis (exact normalized alias match)
  for (const field of fieldsToMap) {
    const aliases = FIELD_HEADER_ALIASES[field] ?? [normalizeHeaderKey(field)];
    const exactMatch = normalizedHeaders.find(
      (h) => !usedHeaders.has(h.raw) && aliases.includes(h.norm)
    );
    if (exactMatch) {
      mapping[field] = exactMatch.raw;
      usedHeaders.add(exactMatch.raw);
    }
  }

  // Fase 2: kecocokan frasa / substring pada pertanyaan Google Form panjang
  for (const field of fieldsToMap) {
    if (mapping[field]) continue;
    const aliases = FIELD_HEADER_ALIASES[field] ?? [normalizeHeaderKey(field)];
    const partialMatch = normalizedHeaders.find(
      (h) =>
        !usedHeaders.has(h.raw) &&
        aliases.some((alias) => alias.length >= 3 && h.norm.includes(alias))
    );
    if (partialMatch) {
      mapping[field] = partialMatch.raw;
      usedHeaders.add(partialMatch.raw);
    } else if (requiredSet.has(field) && (field === 'status' || field === 'urgensi')) {
      // Kolom admin sering belum ada di Google Form mentah -> default otomatis
      mapping[field] = USE_DEFAULT_COLUMN;
    } else {
      mapping[field] = '';
    }
  }

  return mapping;
}

/**
 * Mendeteksi apakah kolom tanggal pada Spreadsheet menggunakan urutan bulan-dulu (`MM/DD/YYYY`, umum di Timestamp Google Form US).
 * @param {Array<Record<string, string>>} rows
 * @param {string} dateHeader
 * @returns {boolean}
 */
export function inferPreferMonthFirst(rows = [], dateHeader = '') {
  if (!dateHeader || dateHeader === USE_DEFAULT_COLUMN) return false;

  let hasAmPm = false;
  for (const row of rows.slice(0, 100)) {
    const raw = String(row?.[dateHeader] ?? '').trim();
    if (!raw) continue;
    if (/\b(?:AM|PM)\b/i.test(raw)) {
      hasAmPm = true;
    }

    const datePart = raw
      .replace(/(?:[T\s]+)\d{1,2}[:.]\d{2}.*$/i, '')
      .trim();
    const slashMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(datePart);
    if (slashMatch) {
      const first = Number(slashMatch[1]);
      const second = Number(slashMatch[2]);
      if (second > 12 && first <= 12) return true;
      if (first > 12 && second <= 12) return false;
    }
  }

  return hasAmPm;
}

function normalizeDomainField(rawValue, domainValues = []) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed || !Array.isArray(domainValues) || domainValues.length === 0) {
    return trimmed;
  }

  const lower = trimmed.toLowerCase();
  const exact = domainValues.find((d) => String(d).toLowerCase() === lower);
  if (exact) return String(exact);

  // Cek bentuk dalam kurung seperti "Rekayasa Perangkat Lunak (RPL)" -> "RPL"
  const parenMatch = /\(([^)]+)\)/.exec(trimmed);
  if (parenMatch) {
    const inside = parenMatch[1].trim().toLowerCase();
    const insideExact = domainValues.find((d) => String(d).toLowerCase() === inside);
    if (insideExact) return String(insideExact);
  }

  // Cek kecocokan awalan atau inisial unik hanya terhadap nilai domain Firestore
  const prefixMatches = domainValues.filter((d) => {
    const dLower = String(d).toLowerCase();
    return dLower.startsWith(lower) || lower.startsWith(dLower);
  });
  if (prefixMatches.length === 1) {
    return String(prefixMatches[0]);
  }

  return trimmed;
}

function normalizeAngkatan(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) return '';
  const yearMatch = /\b(19\d{2}|20\d{2})\b/.exec(trimmed);
  return yearMatch ? yearMatch[1] : trimmed;
}

/**
 * Mengubah baris mentah Google Spreadsheet menjadi string CSV terstandarisasi sesuai kolom template aplikasi.
 * @param {{
 *   rows: Array<Record<string, string>>,
 *   mapping: Record<string, string>,
 *   defaultValues?: { status?: string, urgensi?: string },
 *   analysisConfig: Object,
 *   csvTemplate: Object,
 *   preferMonthFirst?: boolean,
 * }} params
 * @returns {string}
 */
export function buildStandardCsvFromSheet({
  rows = [],
  mapping = {},
  defaultValues = {},
  analysisConfig,
  csvTemplate,
  preferMonthFirst = false,
}) {
  const columns = csvTemplate?.columns;
  if (!Array.isArray(columns) || columns.length === 0) {
    throw new Error('Konfigurasi kolom template CSV dari Firestore belum tersedia.');
  }

  const domains = analysisConfig?.domains ?? {};
  const pendingStatus = analysisConfig?.semantics?.pendingStatus ?? '';
  const defaultStatus = defaultValues.status || pendingStatus;
  const defaultUrgensi =
    defaultValues.urgensi ||
    (Array.isArray(domains.urgensi) && domains.urgensi[1]) ||
    domains.urgensi?.[0] ||
    '';

  const mappedRows = rows.map((rawRow, index) => {
    const readCol = (field) => {
      const col = mapping[field];
      if (!col || col === USE_DEFAULT_COLUMN) return '';
      return String(rawRow?.[col] ?? '').trim();
    };

    const rawDate = readCol('tanggal');
    const parsedDate = parseNormalizedDate(rawDate, { preferMonthFirst });
    const normalizedDate = parsedDate ? parsedDate.iso : rawDate;

    const statusCol = mapping.status;
    const rawStatus = readCol('status');
    const statusValue =
      statusCol === USE_DEFAULT_COLUMN || !statusCol
        ? defaultStatus
        : normalizeDomainField(rawStatus || defaultStatus, domains.status);

    const urgensiCol = mapping.urgensi;
    const rawUrgensi = readCol('urgensi');
    const urgensiValue =
      urgensiCol === USE_DEFAULT_COLUMN || !urgensiCol
        ? defaultUrgensi
        : normalizeDomainField(rawUrgensi || defaultUrgensi, domains.urgensi);

    const rawDuration = readCol('durasi_hari');
    const durationValue =
      pendingStatus && statusValue === pendingStatus ? '' : rawDuration;

    const record = {
      id: readCol('id') || `GS-${String(index + 1).padStart(3, '0')}`,
      tanggal: normalizedDate,
      minggu_ke: readCol('minggu_ke'),
      prodi: normalizeDomainField(readCol('prodi'), domains.prodi),
      angkatan: normalizeAngkatan(readCol('angkatan')),
      kategori: normalizeDomainField(readCol('kategori'), domains.kategori),
      urgensi: urgensiValue,
      status: statusValue,
      durasi_hari: durationValue,
      deskripsi: readCol('deskripsi'),
    };

    return columns.map((col) => record[col] ?? '');
  });

  // Pastikan minggu_ke disertakan atau dihitung otomatis oleh parseAspirasiCSV:
  // Jika semua baris tidak memiliki nilai minggu_ke, hilangkan kolom minggu_ke dari header CSV
  // agar parseAspirasiCSV otomatis menghitung minggu_ke dari tanggal paling awal.
  const weekColIdx = columns.indexOf('minggu_ke');
  const hasAnyWeek = weekColIdx !== -1 && mappedRows.some((r) => String(r[weekColIdx] ?? '').trim() !== '');
  const activeColumns = hasAnyWeek ? columns : columns.filter((col) => col !== 'minggu_ke');
  const finalRows = hasAnyWeek
    ? mappedRows
    : mappedRows.map((r) => r.filter((_, idx) => idx !== weekColIdx));

  return Papa.unparse(
    {
      fields: activeColumns,
      data: finalRows,
    },
    { delimiter: ',', escapeFormulae: true }
  );
}

/**
 * Mengonversi dan memvalidasi data mentah Google Sheet menggunakan validator CSV standar (`parseAspirasiCSV`).
 * @param {Object} params
 */
export async function validateAndConvertSheetRows(params) {
  const { analysisConfig, csvTemplate, preferMonthFirst = false } = params;
  const csvText = buildStandardCsvFromSheet(params);
  const parseResult = await parseAspirasiCSV(csvText, {
    domains: analysisConfig?.domains,
    requiredColumns: csvTemplate?.requiredColumns,
    pendingStatus: analysisConfig?.semantics?.pendingStatus,
    preferMonthFirst,
  });

  return {
    csvText,
    parseResult,
  };
}
