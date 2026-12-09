import PapaModule from 'papaparse';
import {
  detectCsvDelimiter,
  parseAspirasiCSV,
  parseNormalizedDate,
  stripTimeSuffix,
  validateCohortYear,
} from './csvHelper.js';

const Papa = PapaModule?.default ?? PapaModule;

export const USE_DEFAULT_COLUMN = '__DEFAULT__';

export const SHEET_WORKFLOW_STATES = {
  IDLE: 'idle',
  FETCHING: 'fetching',
  REJECTED_ACCESS: 'rejected_access',
  VALIDATING: 'validating',
  NEEDS_REVIEW: 'needs_review',
  REJECTED_UNUSABLE: 'rejected_unusable',
  ACCEPTED_READY: 'accepted_ready',
};

const DEFAULT_SUPPORTED_FIELDS = new Set(['status', 'urgensi']);
const STRUCTURED_DOMAIN_FIELDS = new Set([
  'tanggal',
  'prodi',
  'angkatan',
  'kategori',
  'urgensi',
  'status',
]);

const FIELD_HEADER_ALIASES = {
  id: ['id', 'id aspirasi', 'kode', 'no laporan', 'nomor', 'no'],
  tanggal: ['tanggal', 'timestamp', 'cap waktu', 'waktu', 'tgl', 'date', 'tanggal kirim'],
  minggu_ke: ['minggu ke', 'minggu', 'pekan', 'week'],
  prodi: ['prodi', 'program studi', 'jurusan'],
  angkatan: ['angkatan', 'tahun masuk', 'tahun angkatan', 'cohort', 'stambuk'],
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

export const FIELD_DISPLAY_NAMES = {
  id: 'ID Laporan',
  tanggal: 'Tanggal / Timestamp',
  minggu_ke: 'Minggu Ke',
  prodi: 'Program Studi',
  angkatan: 'Angkatan',
  kategori: 'Kategori Aspirasi',
  deskripsi: 'Deskripsi Aspirasi',
  urgensi: 'Tingkat Urgensi',
  status: 'Status Penanganan',
  durasi_hari: 'Durasi (Hari)',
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

  const publishedMatch = /^\/spreadsheets(?:\/u\/\d+)?\/d\/e\/([^/]+)/i.exec(parsed.pathname);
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

  const sheetMatch = /^\/spreadsheets(?:\/u\/\d+)?\/d\/([^/]+)/i.exec(parsed.pathname);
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
 * @param {{ fetchImpl?: typeof fetch, gid?: string | null, signal?: AbortSignal }} [options]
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
      signal: options.signal,
    });
  } catch {
    options.signal?.throwIfAborted();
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

function resolveDomainValue(rawValue, domainValues = []) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed || !Array.isArray(domainValues) || domainValues.length === 0) {
    return { value: trimmed, matched: false, normalized: false };
  }

  const lower = trimmed.toLowerCase();
  const exact = domainValues.find((d) => String(d).toLowerCase() === lower);
  if (exact) {
    const resolved = String(exact);
    return { value: resolved, matched: true, normalized: resolved !== trimmed };
  }

  if (trimmed.length > 80) {
    return { value: trimmed, matched: false, normalized: false };
  }

  // Bentuk dalam kurung seperti "Rekayasa Perangkat Lunak (RPL)" -> "RPL"
  const parenMatch = /\(([^)]+)\)/.exec(trimmed);
  if (parenMatch) {
    const inside = parenMatch[1].trim().toLowerCase();
    const insideExact = domainValues.find((d) => String(d).toLowerCase() === inside);
    if (insideExact) {
      return { value: String(insideExact), matched: true, normalized: true };
    }
  }

  // Kecocokan awalan/kata unik (mis. "Akademik" -> "Akademik & Perkuliahan")
  const prefixMatches = domainValues.filter((d) => {
    const dLower = String(d).toLowerCase();
    return (
      (dLower.startsWith(lower) && (dLower.length === lower.length || /[\s&/-]/.test(dLower[lower.length]))) ||
      (lower.startsWith(dLower) && (lower.length === dLower.length || /[\s&/-]/.test(lower[dLower.length])))
    );
  });

  if (prefixMatches.length === 1) {
    return { value: String(prefixMatches[0]), matched: true, normalized: true };
  }

  return { value: trimmed, matched: false, normalized: false };
}

function normalizeAngkatan(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) return { value: '', normalized: false };

  // Jangan ekstrak tahun jika sel berupa format tanggal penuh atau teks terlalu panjang
  if (
    trimmed.length > 24 ||
    /\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) ||
    /\d{1,2}[-/]\d{1,2}[-/]\d{4}/.test(trimmed)
  ) {
    return { value: trimmed, normalized: false };
  }

  const yearMatch = /\b(19\d{2}|20\d{2})\b/.exec(trimmed);
  if (yearMatch) {
    return { value: yearMatch[1], normalized: yearMatch[1] !== trimmed };
  }
  return { value: trimmed, normalized: false };
}

function computeHeaderFieldScore(normalizedHeader, field) {
  if (!normalizedHeader) return 0;
  const aliases = FIELD_HEADER_ALIASES[field] ?? [normalizeHeaderKey(field)];
  if (aliases.includes(normalizedHeader)) {
    return 42;
  }
  if (aliases.some((alias) => alias.length >= 4 && normalizedHeader.includes(alias))) {
    return 22;
  }
  return 0;
}

function profileColumnByContent(rows, header, analysisConfig) {
  const samples = [];
  for (const row of rows) {
    const val = String(row?.[header] ?? '').trim();
    if (val !== '') {
      samples.push(val);
      if (samples.length >= 50) break;
    }
  }

  const scores = {
    id: 0,
    tanggal: 0,
    minggu_ke: 0,
    prodi: 0,
    angkatan: 0,
    kategori: 0,
    urgensi: 0,
    status: 0,
    durasi_hari: 0,
    deskripsi: 0,
  };

  if (samples.length === 0) {
    return { sampleCount: 0, scores };
  }

  const domains = analysisConfig?.domains ?? {};
  const count = samples.length;

  let dateHits = 0;
  let prodiHits = 0;
  let kategoriHits = 0;
  let urgensiHits = 0;
  let statusHits = 0;
  let angkatanScoreSum = 0;
  let codeIdHits = 0;
  let weekIntHits = 0;
  let durIntHits = 0;
  let totalChars = 0;
  let totalWords = 0;

  for (const val of samples) {
    if (
      parseNormalizedDate(val, { preferMonthFirst: true }) ||
      parseNormalizedDate(val, { preferMonthFirst: false })
    ) {
      dateHits += 1;
    }

    if (resolveDomainValue(val, domains.prodi).matched) prodiHits += 1;
    if (resolveDomainValue(val, domains.kategori).matched) kategoriHits += 1;
    if (resolveDomainValue(val, domains.urgensi).matched) urgensiHits += 1;
    if (resolveDomainValue(val, domains.status).matched) statusHits += 1;

    const normYear = normalizeAngkatan(val).value;
    const yearCheck = validateCohortYear(normYear, domains.angkatan);
    if (yearCheck.exactDomain) {
      angkatanScoreSum += 1;
    } else if (yearCheck.valid) {
      angkatanScoreSum += 0.85;
    }

    if (/^[A-Za-z]{1,8}[-_/]?\d{1,6}$/.test(val)) {
      codeIdHits += 1;
    }

    if (!/^0\d+/.test(val) && /^\d+$/.test(val)) {
      const num = Number(val);
      if (num >= 1 && num <= 53) weekIntHits += 1;
      if (num >= 0 && num <= 365) durIntHits += 1;
    }

    totalChars += val.length;
    totalWords += val.split(/\s+/).filter(Boolean).length;
  }

  scores.tanggal = dateHits / count;
  scores.prodi = prodiHits / count;
  scores.kategori = kategoriHits / count;
  scores.urgensi = urgensiHits / count;
  scores.status = statusHits / count;
  scores.angkatan = angkatanScoreSum / count;
  scores.id = codeIdHits / count;
  scores.minggu_ke = weekIntHits / count;
  scores.durasi_hari = durIntHits / count;

  const maxStructuredScore = Math.max(
    scores.tanggal,
    scores.prodi,
    scores.kategori,
    scores.urgensi,
    scores.status,
    scores.angkatan,
    scores.id
  );
  const avgChars = totalChars / count;
  const avgWords = totalWords / count;

  if (maxStructuredScore < 0.25 && (avgChars >= 22 || (avgChars >= 12 && avgWords >= 2.5))) {
    scores.deskripsi = Math.min(0.85, 0.45 + avgWords * 0.08);
  }

  return { sampleCount: count, scores };
}

/**
 * Algoritma Hungarian (Kuhn-Munkres) untuk memilih pemetaan kolom-ke-field terbaik secara global.
 * Menerima matriks bobot non-negatif berukuran `numRows x numCols` (`numRows <= numCols`).
 * @param {number[][]} weights
 * @returns {number[]} Indeks kolom terpilih untuk setiap baris
 */
function solveMaxWeightAssignment(weights) {
  const n = weights.length;
  const m = weights[0]?.length ?? 0;
  if (n === 0 || m === 0) return [];

  let maxWeight = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < m; j += 1) {
      if (weights[i][j] > maxWeight) maxWeight = weights[i][j];
    }
  }

  const u = new Array(n + 1).fill(0);
  const v = new Array(m + 1).fill(0);
  const p = new Array(m + 1).fill(0);
  const way = new Array(m + 1).fill(0);

  for (let i = 1; i <= n; i += 1) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array(m + 1).fill(Infinity);
    const used = new Array(m + 1).fill(false);

    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = Infinity;
      let j1 = 0;

      for (let j = 1; j <= m; j += 1) {
        if (used[j]) continue;
        const cost = maxWeight - weights[i0 - 1][j - 1];
        const cur = cost - u[i0] - v[j];
        if (cur < minv[j]) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }

      for (let j = 0; j <= m; j += 1) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }
      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }

  const assignment = new Array(n).fill(-1);
  for (let j = 1; j <= m; j += 1) {
    if (p[j] > 0) {
      assignment[p[j] - 1] = j - 1;
    }
  }
  return assignment;
}

function computeEdgeWeight(field, header, headerScore, contentScore, sampleCount, otherHeaderClaimed) {
  if (STRUCTURED_DOMAIN_FIELDS.has(field)) {
    if (sampleCount > 0) {
      if (contentScore >= 0.6) {
        return Math.round(contentScore * 100) + headerScore;
      }
      if (contentScore >= 0.25) {
        return Math.round(contentScore * 45) + headerScore;
      }
      return headerScore > 0 ? Math.round(headerScore * 0.6) : 0;
    }
    return headerScore;
  }

  if (field === 'id') {
    if (sampleCount > 0 && contentScore >= 0.7) {
      return Math.round(contentScore * 65) + headerScore;
    }
    return headerScore;
  }

  if (field === 'minggu_ke' || field === 'durasi_hari') {
    if (headerScore > 0) {
      return headerScore + Math.round(contentScore * 20);
    }
    return 0;
  }

  if (field === 'deskripsi') {
    if (headerScore > 0) {
      return headerScore + Math.round(contentScore * 35);
    }
    if (sampleCount > 0 && contentScore >= 0.4 && !otherHeaderClaimed) {
      return Math.round(contentScore * 55);
    }
    return 0;
  }

  return headerScore;
}

/**
 * Menganalisis struktur header dan sampel isi Google Sheet untuk menghasilkan pemetaan optimal,
 * mendeteksi kolom tertukar, dan merangkum penyesuaian otomatis.
 */
export function inspectSheetColumnMapping({
  headers = [],
  rows = [],
  targetFields = [],
  requiredColumns = [],
  analysisConfig = null,
}) {
  const fieldsToMap = targetFields.length > 0 ? targetFields : Object.keys(FIELD_HEADER_ALIASES);
  const requiredSet = new Set(requiredColumns);

  const headerMeta = headers.map((rawHeader) => {
    const norm = normalizeHeaderKey(rawHeader);
    const profile = rows.length > 0
      ? profileColumnByContent(rows, rawHeader, analysisConfig)
      : { sampleCount: 0, scores: {} };
    const headerScores = Object.fromEntries(
      fieldsToMap.map((f) => [f, computeHeaderFieldScore(norm, f)])
    );
    const maxStructuredHeaderScore = Math.max(
      0,
      ...fieldsToMap
        .filter((f) => STRUCTURED_DOMAIN_FIELDS.has(f))
        .map((f) => headerScores[f] ?? 0)
    );
    return {
      raw: rawHeader,
      norm,
      profile,
      headerScores,
      claimedAsStructuredByHeader: maxStructuredHeaderScore > 0,
    };
  });

  const numFields = fieldsToMap.length;
  const numHeaders = headerMeta.length;
  const totalCols = numHeaders + numFields; // dummy zero columns supaya setiap field bebas tidak terpetakan

  const weights = fieldsToMap.map((field) => {
    const rowWeights = new Array(totalCols).fill(0);
    headerMeta.forEach((meta, colIdx) => {
      const hScore = meta.headerScores[field] ?? 0;
      const cScore = meta.profile.scores[field] ?? 0;
      rowWeights[colIdx] = computeEdgeWeight(
        field,
        meta.raw,
        hScore,
        cScore,
        meta.profile.sampleCount,
        meta.claimedAsStructuredByHeader
      );
    });
    return rowWeights;
  });

  const chosenCols = solveMaxWeightAssignment(weights);

  const mapping = {};
  const originByField = {};
  const adjustments = [];
  const swappedColumns = [];
  const contentInferredColumns = [];

  fieldsToMap.forEach((field, rowIdx) => {
    const colIdx = chosenCols[rowIdx];
    const assignedWeight = colIdx >= 0 && colIdx < numHeaders ? weights[rowIdx][colIdx] : 0;

    if (colIdx >= 0 && colIdx < numHeaders && assignedWeight > 0) {
      const meta = headerMeta[colIdx];
      mapping[field] = meta.raw;

      const hScore = meta.headerScores[field] ?? 0;
      const cScore = meta.profile.scores[field] ?? 0;

      // Cek apakah header kolom ini justru lebih cocok ke field lain (indikasi header/isi tertukar)
      const bestHeaderField = fieldsToMap.find(
        (otherField) => otherField !== field && (meta.headerScores[otherField] ?? 0) >= 35
      );

      if (bestHeaderField && STRUCTURED_DOMAIN_FIELDS.has(field) && cScore >= 0.6 && hScore === 0) {
        originByField[field] = 'swapped_fixed';
        swappedColumns.push({ field, header: meta.raw, misleadingField: bestHeaderField });
        adjustments.push(
          `Kolom "${meta.raw}" isinya cocok dengan ${FIELD_DISPLAY_NAMES[field] || field} (bukan ${FIELD_DISPLAY_NAMES[bestHeaderField] || bestHeaderField}) — disesuaikan otomatis.`
        );
      } else if (hScore === 0 && meta.profile.sampleCount > 0 && cScore >= 0.4) {
        originByField[field] = 'content_inferred';
        contentInferredColumns.push({ field, header: meta.raw });
        adjustments.push(
          `Kolom "${meta.raw}" dikenali otomatis sebagai ${FIELD_DISPLAY_NAMES[field] || field} berdasarkan pola isi sel.`
        );
      } else if (meta.profile.sampleCount > 0 && cScore >= 0.6) {
        originByField[field] = 'header_and_content';
      } else {
        originByField[field] = 'header_only';
      }
    } else if (requiredSet.has(field) && DEFAULT_SUPPORTED_FIELDS.has(field)) {
      mapping[field] = USE_DEFAULT_COLUMN;
      originByField[field] = 'default';
    } else {
      mapping[field] = '';
      originByField[field] = 'unmapped';
    }
  });

  if (mapping.status === USE_DEFAULT_COLUMN || mapping.urgensi === USE_DEFAULT_COLUMN) {
    const defaultNames = [
      mapping.status === USE_DEFAULT_COLUMN ? 'Status Penanganan' : null,
      mapping.urgensi === USE_DEFAULT_COLUMN ? 'Tingkat Urgensi' : null,
    ].filter(Boolean);
    adjustments.push(
      `Kolom ${defaultNames.join(' & ')} tidak ditemukan di Sheet — otomatis menggunakan nilai default.`
    );
  }

  return {
    mapping,
    originByField,
    adjustments,
    swappedColumns,
    contentInferredColumns,
    headerProfiles: Object.fromEntries(headerMeta.map((m) => [m.raw, m.profile])),
  };
}

/**
 * Menyarankan pemetaan otomatis dari header (dan opsional isi data) Spreadsheet ke kolom aplikasi.
 * @param {string[]} headers
 * @param {string[]} [targetFields]
 * @param {string[]} [requiredColumns]
 * @param {{ rows?: Array<Record<string, string>>, analysisConfig?: Object }} [options]
 * @returns {Record<string, string>}
 */
export function suggestSheetColumnMapping(
  headers = [],
  targetFields = [],
  requiredColumns = [],
  options = {}
) {
  return inspectSheetColumnMapping({
    headers,
    rows: options.rows ?? [],
    targetFields,
    requiredColumns,
    analysisConfig: options.analysisConfig ?? null,
  }).mapping;
}

/**
 * Mendeteksi apakah kolom tanggal pada Spreadsheet menggunakan urutan bulan-dulu (`MM/DD/YYYY`).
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

    const datePart = stripTimeSuffix(raw);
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

/**
 * Mengubah baris mentah Google Spreadsheet menjadi string CSV terstandarisasi sesuai kolom template aplikasi.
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

  const normalizedDomainFields = new Set();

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
    let statusValue;
    if (statusCol === USE_DEFAULT_COLUMN || !statusCol) {
      statusValue = defaultStatus;
    } else {
      const res = resolveDomainValue(rawStatus || defaultStatus, domains.status);
      statusValue = res.value;
      if (res.normalized) normalizedDomainFields.add('status');
    }

    const urgensiCol = mapping.urgensi;
    const rawUrgensi = readCol('urgensi');
    let urgensiValue;
    if (urgensiCol === USE_DEFAULT_COLUMN || !urgensiCol) {
      urgensiValue = defaultUrgensi;
    } else {
      const res = resolveDomainValue(rawUrgensi || defaultUrgensi, domains.urgensi);
      urgensiValue = res.value;
      if (res.normalized) normalizedDomainFields.add('urgensi');
    }

    const prodiRes = resolveDomainValue(readCol('prodi'), domains.prodi);
    if (prodiRes.normalized) normalizedDomainFields.add('prodi');

    const kategoriRes = resolveDomainValue(readCol('kategori'), domains.kategori);
    if (kategoriRes.normalized) normalizedDomainFields.add('kategori');

    const angkatanRes = normalizeAngkatan(readCol('angkatan'));
    if (angkatanRes.normalized) normalizedDomainFields.add('angkatan');

    const rawDuration = readCol('durasi_hari');
    const durationValue =
      pendingStatus && statusValue === pendingStatus ? '' : rawDuration;

    const record = {
      id: readCol('id') || `GS-${String(index + 1).padStart(3, '0')}`,
      tanggal: normalizedDate,
      minggu_ke: readCol('minggu_ke'),
      prodi: prodiRes.value,
      angkatan: angkatanRes.value,
      kategori: kategoriRes.value,
      urgensi: urgensiValue,
      status: statusValue,
      durasi_hari: durationValue,
      deskripsi: readCol('deskripsi'),
    };

    return columns.map((col) => record[col] ?? '');
  });

  const weekColIdx = columns.indexOf('minggu_ke');
  const hasAnyWeek = weekColIdx !== -1 && mappedRows.some((r) => String(r[weekColIdx] ?? '').trim() !== '');
  const activeColumns = hasAnyWeek ? columns : columns.filter((col) => col !== 'minggu_ke');
  const finalRows = hasAnyWeek
    ? mappedRows
    : mappedRows.map((r) => r.filter((_, idx) => idx !== weekColIdx));

  const csvText = Papa.unparse(
    {
      fields: activeColumns,
      data: finalRows,
    },
    { delimiter: ',', escapeFormulae: true }
  );

  // Tempel informasi non-enumerable hanya jika diperlukan via helper terpisah; return tetap string
  buildStandardCsvFromSheet._lastNormalizedFields = [...normalizedDomainFields];
  return csvText;
}

/**
 * Mengonversi dan memvalidasi data mentah Google Sheet menggunakan validator CSV standar (`parseAspirasiCSV`)
 * dengan penegakan domain ketat (`strictDomains: true`).
 */
export async function validateAndConvertSheetRows(params) {
  const { analysisConfig, csvTemplate, preferMonthFirst = false } = params;
  const csvText = buildStandardCsvFromSheet(params);
  const normalizedFields = buildStandardCsvFromSheet._lastNormalizedFields ?? [];
  const parseResult = await parseAspirasiCSV(csvText, {
    domains: analysisConfig?.domains,
    requiredColumns: csvTemplate?.requiredColumns,
    pendingStatus: analysisConfig?.semantics?.pendingStatus,
    preferMonthFirst,
    strictDomains: true,
  });

  return {
    csvText,
    normalizedFields,
    parseResult,
  };
}

function findColumnConflicts(mapping, targetColumns) {
  const usedByHeader = new Map();
  for (const field of targetColumns) {
    const col = mapping[field];
    if (!col || col === USE_DEFAULT_COLUMN) continue;
    if (!usedByHeader.has(col)) usedByHeader.set(col, []);
    usedByHeader.get(col).push(field);
  }

  const conflictsByField = {};
  const conflictSummaries = [];
  for (const [header, fields] of usedByHeader.entries()) {
    if (fields.length > 1) {
      fields.forEach((f) => {
        conflictsByField[f] = fields.filter((other) => other !== f);
      });
      conflictSummaries.push(
        `Kolom "${header}" dipetakan ganda ke: ${fields.map((f) => FIELD_DISPLAY_NAMES[f] || f).join(', ')}.`
      );
    }
  }
  return { conflictsByField, conflictSummaries };
}

function extractInvalidFieldsFromErrors(errors = []) {
  const fieldErrors = {};
  for (const msg of errors) {
    const domainMatch = /Nilai (prodi|kategori|urgensi|status|angkatan|minggu_ke|durasi_hari)\b/i.exec(msg);
    if (domainMatch) {
      const f = domainMatch[1].toLowerCase();
      if (!fieldErrors[f]) fieldErrors[f] = msg;
    } else if (/Format tanggal/i.test(msg)) {
      if (!fieldErrors.tanggal) fieldErrors.tanggal = msg;
    }
  }
  return fieldErrors;
}

/**
 * Mengevaluasi kelayakan keseluruhan Google Spreadsheet, status per-kolom,
 * daftar penyesuaian otomatis, dan state keputusan (`accepted_ready` / `needs_review` / `rejected_unusable`).
 */
export async function evaluateSheetSubmission({
  headers = [],
  rows = [],
  mapping = {},
  defaultValues = {},
  analysisConfig,
  csvTemplate,
  preferMonthFirst = false,
  inspection = null,
}) {
  const targetColumns = csvTemplate?.columns ?? Object.keys(FIELD_HEADER_ALIASES);
  const requiredColumns = csvTemplate?.requiredColumns ?? [];
  const nonDefaultRequired = requiredColumns.filter(
    (col) => !DEFAULT_SUPPORTED_FIELDS.has(col)
  );

  const effectiveInspection = inspection ?? inspectSheetColumnMapping({
    headers,
    rows,
    targetFields: targetColumns,
    requiredColumns,
    analysisConfig,
  });

  if (rows.length === 0 || headers.length === 0) {
    return {
      workflowState: SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE,
      statusTitle: 'Ditolak — Sheet Kosong',
      reasons: ['Spreadsheet tidak memiliki baris data yang dapat dianalisis.'],
      adjustments: [],
      fieldStatus: {},
      csvText: '',
      parseResult: null,
    };
  }

  // Hitung berapa banyak kolom wajib inti yang punya kandidat di Sheet (baik dari mapping saat ini atau profil konten/header)
  const headerProfiles = effectiveInspection.headerProfiles ?? {};
  const plausibleRequiredCount = nonDefaultRequired.filter((field) => {
    if (mapping[field] && mapping[field] !== USE_DEFAULT_COLUMN) return true;
    return headers.some((h) => {
      const hScore = computeHeaderFieldScore(normalizeHeaderKey(h), field);
      const cScore = headerProfiles[h]?.scores?.[field] ?? 0;
      return hScore >= 22 || cScore >= 0.3;
    });
  }).length;

  const { conflictsByField, conflictSummaries } = findColumnConflicts(mapping, targetColumns);
  const missingRequired = requiredColumns.filter((field) => {
    const col = mapping[field];
    if (DEFAULT_SUPPORTED_FIELDS.has(field)) {
      return !col;
    }
    return !col || col === USE_DEFAULT_COLUMN;
  });

  let csvText = '';
  let normalizedFields = [];
  let parseResult = null;

  if (conflictSummaries.length === 0 && missingRequired.length === 0) {
    const converted = await validateAndConvertSheetRows({
      rows,
      mapping,
      defaultValues,
      analysisConfig,
      csvTemplate,
      preferMonthFirst,
    });
    csvText = converted.csvText;
    normalizedFields = converted.normalizedFields;
    parseResult = converted.parseResult;
  }

  const invalidFields = extractInvalidFieldsFromErrors(parseResult?.errors ?? []);

  // Bangun status badge per field untuk UI
  const fieldStatus = {};
  for (const field of targetColumns) {
    const chosenCol = mapping[field];
    const origin = effectiveInspection.originByField?.[field];

    if (conflictsByField[field]) {
      fieldStatus[field] = {
        code: 'conflict',
        label: 'Konflik kolom',
        tone: 'red',
      };
    } else if (invalidFields[field]) {
      fieldStatus[field] = {
        code: 'invalid',
        label: 'Isi tidak valid',
        tone: 'red',
        detail: invalidFields[field],
      };
    } else if (chosenCol === USE_DEFAULT_COLUMN && DEFAULT_SUPPORTED_FIELDS.has(field)) {
      fieldStatus[field] = {
        code: 'default',
        label: 'Nilai default',
        tone: 'slate',
      };
    } else if (!chosenCol) {
      fieldStatus[field] = requiredColumns.includes(field)
        ? { code: 'missing', label: 'Belum dipetakan', tone: 'amber' }
        : { code: 'optional_empty', label: 'Opsional kosong', tone: 'slate' };
    } else if (chosenCol !== effectiveInspection.mapping?.[field]) {
      fieldStatus[field] = {
        code: 'manual',
        label: 'Dipilih manual',
        tone: 'sky',
      };
    } else if (origin === 'swapped_fixed') {
      fieldStatus[field] = {
        code: 'swapped_fixed',
        label: 'Tertukar · Disesuaikan',
        tone: 'amber',
      };
    } else if (origin === 'content_inferred') {
      fieldStatus[field] = {
        code: 'content_inferred',
        label: 'Dikenali dari isi',
        tone: 'teal',
      };
    } else if (origin === 'header_and_content') {
      fieldStatus[field] = {
        code: 'verified',
        label: 'Header & isi cocok',
        tone: 'teal',
      };
    } else {
      fieldStatus[field] = {
        code: 'header_only',
        label: 'Cocok header',
        tone: 'sky',
      };
    }
  }

  // Bangun daftar penyesuaian otomatis
  const adjustments = [...effectiveInspection.adjustments];
  if (preferMonthFirst && mapping.tanggal) {
    adjustments.push('Format tanggal diinterpretasikan sebagai MM/DD/YYYY (gaya Timestamp Google Form).');
  }
  if (normalizedFields.length > 0) {
    adjustments.push(
      `Nilai pada kolom ${normalizedFields.map((f) => FIELD_DISPLAY_NAMES[f] || f).join(', ')} dirapikan otomatis ke standar domain aplikasi.`
    );
  }

  // Keputusan State Akhir
  // 1. Cek ketidaklayakan struktural berat terlebih dahulu
  const structurallyUnusable =
    headers.length < nonDefaultRequired.length ||
    plausibleRequiredCount < Math.min(2, nonDefaultRequired.length);

  if (structurallyUnusable) {
    return {
      workflowState: SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE,
      statusTitle: 'Ditolak — Struktur Sheet Tidak Layak Pakai',
      reasons: [
        headers.length < nonDefaultRequired.length
          ? `Spreadsheet hanya memiliki ${headers.length} kolom non-kosong, sedangkan analisis membutuhkan minimal ${nonDefaultRequired.length} kolom inti (${nonDefaultRequired.join(', ')}).`
          : 'Spreadsheet ini tidak dikenali sebagai data aspirasi mahasiswa (kolom tanggal, prodi, angkatan, atau kategori tidak ditemukan baik dari header maupun isi sel).',
        ...conflictSummaries,
      ],
      adjustments,
      fieldStatus,
      csvText: '',
      parseResult,
    };
  }

  // 2. Cek konflik atau kekurangan kolom wajib
  if (conflictSummaries.length > 0 || missingRequired.length > 0) {
    const unusedHeaders = headers.filter(
      (h) => !Object.values(mapping).includes(h)
    );

    if (missingRequired.length > 0 && unusedHeaders.length === 0 && conflictSummaries.length === 0) {
      return {
        workflowState: SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE,
        statusTitle: 'Ditolak — Kolom Wajib Tidak Lengkap',
        reasons: [
          `Kolom wajib belum tersedia di Spreadsheet: ${missingRequired.map((f) => FIELD_DISPLAY_NAMES[f] || f).join(', ')}. Tidak ada kolom tersisa untuk dipetakan.`,
        ],
        adjustments,
        fieldStatus,
        csvText: '',
        parseResult,
      };
    }

    return {
      workflowState: SHEET_WORKFLOW_STATES.NEEDS_REVIEW,
      statusTitle: 'Perlu Penyesuaian Pemetaan',
      reasons: [
        ...conflictSummaries,
        ...(missingRequired.length > 0
          ? [`Pilih kolom sumber untuk field wajib: ${missingRequired.map((f) => FIELD_DISPLAY_NAMES[f] || f).join(', ')}.`]
          : []),
      ],
      adjustments,
      fieldStatus,
      csvText: '',
      parseResult,
    };
  }

  // 3. Cek hasil validasi baris & domain ketat
  if (parseResult && !parseResult.success) {
    const invalidRowsCount =
      parseResult.meta?.invalidRowCount ?? parseResult.errors.length;
    const errorRatio = rows.length > 0 ? Math.min(1, invalidRowsCount / rows.length) : 1;
    const hasDomainViolations = Object.keys(invalidFields).some((f) => f !== 'tanggal');

    const isRejectedUnusable =
      invalidRowsCount >= rows.length ||
      errorRatio >= 0.5 ||
      hasDomainViolations;

    if (isRejectedUnusable) {
      return {
        workflowState: SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE,
        statusTitle: 'Ditolak — Data Tidak Layak Pakai',
        reasons: [
          `${invalidRowsCount} dari ${rows.length} baris melanggar standar domain atau format data (${Math.round(errorRatio * 100)}% bermasalah).`,
          ...parseResult.errors.slice(0, 5),
        ],
        adjustments,
        fieldStatus,
        csvText: '',
        parseResult,
      };
    }

    return {
      workflowState: SHEET_WORKFLOW_STATES.NEEDS_REVIEW,
      statusTitle: 'Perlu Koreksi Sebagian Baris',
      reasons: parseResult.errors.slice(0, 5),
      adjustments,
      fieldStatus,
      csvText: '',
      parseResult,
    };
  }

  // 4. Diterima & siap dimuat
  return {
    workflowState: SHEET_WORKFLOW_STATES.ACCEPTED_READY,
    statusTitle:
      adjustments.length > 0
        ? 'Diterima · Disesuaikan Otomatis'
        : 'Diterima · Siap Dimuat',
    reasons: [],
    adjustments,
    fieldStatus,
    csvText,
    parseResult,
  };
}
