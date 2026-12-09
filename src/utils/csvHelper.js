import PapaModule from 'papaparse';

const Papa = PapaModule?.default ?? PapaModule;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function createLookup(values = []) {
  return new Map(values.map((value) => [String(value).toLowerCase(), String(value)]));
}

function resolveCsvConfig(options = {}) {
  const domains = options.domains ?? {};
  return {
    requiredColumns:
      Array.isArray(options.requiredColumns) && options.requiredColumns.length > 0
        ? options.requiredColumns
        : [],
    domains,
    lookups: {
      prodi: createLookup(domains.prodi),
      kategori: createLookup(domains.kategori),
      urgensi: createLookup(domains.urgensi),
      status: createLookup(domains.status),
    },
    strictDomains: Boolean(options.strictDomains),
    pendingStatus: String(options.pendingStatus ?? ''),
  };
}

/**
 * Memeriksa apakah nilai angkatan valid secara domain/rentang tahun mahasiswa aktif
 * (mendukung nilai di `domains.angkatan` serta tahun cohort di sekitarnya).
 * @param {string} rawValue
 * @param {string[]} [angkatanDomain]
 * @returns {{ valid: boolean, exactDomain: boolean }}
 */
export function validateCohortYear(rawValue, angkatanDomain = []) {
  const trimmed = String(rawValue ?? '').trim();
  if (!/^\d{4}$/.test(trimmed)) {
    return { valid: false, exactDomain: false };
  }

  const domainStrings = (Array.isArray(angkatanDomain) ? angkatanDomain : []).map(String);
  if (domainStrings.includes(trimmed)) {
    return { valid: true, exactDomain: true };
  }

  const domainYears = domainStrings
    .map((item) => Number(item))
    .filter((yr) => Number.isInteger(yr) && yr >= 1990 && yr <= 2100);

  const year = Number(trimmed);
  if (domainYears.length > 0) {
    const minYear = Math.min(...domainYears) - 2;
    const maxYear = Math.max(...domainYears) + 2;
    return { valid: year >= minYear && year <= maxYear, exactDomain: false };
  }

  return { valid: year >= 1990 && year <= 2100, exactDomain: false };
}

/**
 * Mendeteksi delimiter CSV (`,` atau `;`) dari baris header pertama di luar tanda kutip.
 * @param {string} csvText
 * @returns {string}
 */
export function detectCsvDelimiter(csvText) {
  if (typeof csvText !== 'string' || !csvText.trim()) return ',';

  const firstLine = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .find((line) => line.trim().length > 0);

  if (!firstLine) return ',';

  let commaCount = 0;
  let semicolonCount = 0;
  let inQuotes = false;

  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commaCount += 1;
      if (ch === ';') semicolonCount += 1;
    }
  }

  if (semicolonCount > commaCount) return ';';
  if (commaCount > 0) return ',';
  return '';
}

/**
 * Membuang akhiran waktu/zona waktu pada Timestamp Google Form (mis. ` 14:30:00 PM`, `, 23.45.12 WIB`, `T08:00:00Z`).
 * @param {string} rawValue
 * @returns {string}
 */
export function stripTimeSuffix(rawValue) {
  return String(rawValue ?? '')
    .trim()
    .replace(
      /(?:\s*,\s*|[T\s]+)\d{1,2}[:.]\d{2}(?:[:.]\d{2}(?:\.\d+)?)?(?:\s*(?:AM|PM))?(?:\s*(?:WIB|WITA|WIT|GMT[+-]\d{1,2}(?::?\d{2})?|Z|[+-]\d{2}:?\d{2}))?$/i,
      ''
    )
    .trim();
}

/**
 * Memvalidasi dan menormalkan string tanggal (termasuk format Timestamp Google Form) ke `YYYY-MM-DD`.
 * Mendukung `YYYY-MM-DD`, `YYYY/MM/DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `MM/DD/YYYY`, dan akhiran jam.
 * @param {string} rawDate
 * @param {{ preferMonthFirst?: boolean }} [options]
 * @returns {{ iso: string, timestamp: number } | null}
 */
export function parseNormalizedDate(rawDate, options = {}) {
  const value = String(rawDate ?? '').trim();
  if (!value) return null;

  const datePart = stripTimeSuffix(value);

  let year;
  let month;
  let day;

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(datePart);
  const slashMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(datePart);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    year = Number(slashMatch[3]);

    if (second > 12 && first <= 12) {
      month = first;
      day = second;
    } else if (first > 12 && second <= 12) {
      day = first;
      month = second;
    } else if (options.preferMonthFirst) {
      month = first;
      day = second;
    } else {
      day = first;
      month = second;
    }
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) {
    return null;
  }

  const utcTime = Date.UTC(year, month - 1, day);
  const check = new Date(utcTime);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return {
    iso: `${year}-${mm}-${dd}`,
    timestamp: utcTime,
  };
}

/**
 * Membaca teks dari File/Blob atau string langsung.
 * @param {File | Blob | string} input
 * @returns {Promise<string>}
 */
async function readCsvInput(input) {
  if (typeof input === 'string') {
    return input;
  }
  if (input && typeof input.text === 'function') {
    return input.text();
  }
  if (typeof FileReader !== 'undefined' && input instanceof Blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Gagal membaca file CSV.'));
      reader.readAsText(input, 'UTF-8');
    });
  }
  throw new Error('Input CSV tidak valid. Harap unggah file .csv atau teks CSV.');
}

function canonicalizeValue(raw, lookupMap) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';
  return lookupMap.get(trimmed.toLowerCase()) ?? trimmed;
}

/**
 * Mem-parse file atau teks CSV aspirasi mahasiswa menggunakan PapaParse.
 * - Mendukung delimiter `,` dan `;`
 * - Memvalidasi kolom wajib: `tanggal`, `prodi`, `angkatan`, `kategori`, `urgensi`, `status`
 * - Menyimpan isi `deskripsi` jika kolom tersedia
 * - Otomatis menghitung `minggu_ke` berdasarkan selisih 7 hari dari tanggal paling awal jika tidak tersedia di CSV
 *
 * @param {File | Blob | string} input File CSV atau string CSV
 * @returns {Promise<{
 *   success: boolean,
 *   data: Array<Object>,
 *   errors: Array<string>,
 *   warnings: Array<string>,
 *   meta: {
 *     totalRows: number,
 *     validRows: number,
 *     delimiter: string,
 *     missingColumns: Array<string>,
 *     autoCalculatedWeeks: boolean,
 *   }
 * }>}
 */
export async function parseAspirasiCSV(input, options = {}) {
  const { requiredColumns, domains, lookups, strictDomains, pendingStatus } =
    resolveCsvConfig(options);
  if (requiredColumns.length === 0) {
    throw new Error('Konfigurasi requiredColumns dari Firestore belum tersedia.');
  }
  let rawText;
  try {
    rawText = await readCsvInput(input);
  } catch (err) {
    return {
      success: false,
      data: [],
      errors: [err.message || 'Gagal membaca file CSV.'],
      warnings: [],
      meta: {
        totalRows: 0,
        validRows: 0,
        delimiter: ',',
        missingColumns: [],
        autoCalculatedWeeks: false,
      },
    };
  }

  const cleanedText = rawText.replace(/^\uFEFF/, '');
  if (!cleanedText.trim()) {
    return {
      success: false,
      data: [],
      errors: ['File CSV kosong.'],
      warnings: [],
      meta: {
        totalRows: 0,
        validRows: 0,
        delimiter: ',',
        missingColumns: [...requiredColumns],
        autoCalculatedWeeks: false,
      },
    };
  }

  const detectedDelimiter = detectCsvDelimiter(cleanedText);

  const parsed = Papa.parse(cleanedText, {
    header: true,
    delimiter: detectedDelimiter,
    delimitersToGuess: [',', ';', '\t', '|'],
    skipEmptyLines: 'greedy',
    transformHeader: (header) =>
      header.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, '_'),
  });

  const actualDelimiter = parsed.meta?.delimiter || detectedDelimiter || ',';
  const headers = parsed.meta?.fields || [];
  const missingColumns = requiredColumns.filter((col) => !headers.includes(col));

  if (missingColumns.length > 0) {
    return {
      success: false,
      data: [],
      errors: [
        `Kolom wajib tidak ditemukan pada CSV: ${missingColumns.join(', ')}. Kolom wajib adalah: ${requiredColumns.join(', ')}.`,
      ],
      warnings: [],
      meta: {
        totalRows: parsed.data?.length ?? 0,
        validRows: 0,
        delimiter: actualDelimiter,
        missingColumns,
        autoCalculatedWeeks: false,
      },
    };
  }

  const errors = [];
  const warnings = [];

  if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
    for (const parseErr of parsed.errors) {
      // Abaikan peringatan delimiter fallback jika PapaParse sudah berhasil membaca baris
      if (parseErr.code === 'UndetectableDelimiter') continue;
      const lineNum = typeof parseErr.row === 'number' ? parseErr.row + 2 : '?';
      errors.push(`Baris ${lineNum}: ${parseErr.message}`);
    }
  }

  const rows = Array.isArray(parsed.data) ? parsed.data : [];
  if (rows.length === 0) {
    return {
      success: false,
      data: [],
      errors: ['File CSV hanya berisi header dan tidak memiliki baris data.'],
      warnings: [],
      meta: {
        totalRows: 0,
        validRows: 0,
        delimiter: actualDelimiter,
        missingColumns: [],
        autoCalculatedWeeks: false,
      },
    };
  }

  const stagedRows = [];
  let minTimestamp = Infinity;
  let hasMissingWeek = !headers.includes('minggu_ke');
  let invalidRowCount = 0;

  rows.forEach((rawRow, index) => {
    const csvLine = index + 2; // +1 header, +1 1-based index
    const rowMissing = requiredColumns.filter(
      (col) => String(rawRow[col] ?? '').trim() === ''
    );

    if (rowMissing.length > 0) {
      errors.push(`Baris ${csvLine}: Kolom wajib kosong (${rowMissing.join(', ')}).`);
      invalidRowCount += 1;
      return;
    }

    let rowHasError = false;
    const parsedDate = parseNormalizedDate(rawRow.tanggal, {
      preferMonthFirst: Boolean(options.preferMonthFirst),
    });
    if (!parsedDate) {
      errors.push(
        `Baris ${csvLine}: Format tanggal "${rawRow.tanggal}" tidak valid (gunakan YYYY-MM-DD).`
      );
      rowHasError = true;
    } else if (parsedDate.timestamp < minTimestamp) {
      minTimestamp = parsedDate.timestamp;
    }

    const prodi = canonicalizeValue(rawRow.prodi, lookups.prodi);
    const angkatan = String(rawRow.angkatan).trim();
    const kategori = canonicalizeValue(rawRow.kategori, lookups.kategori);
    const urgensi = canonicalizeValue(rawRow.urgensi, lookups.urgensi);
    const status = canonicalizeValue(rawRow.status, lookups.status);

    if (strictDomains) {
      const domainFields = [
        ['prodi', prodi, lookups.prodi, domains.prodi],
        ['kategori', kategori, lookups.kategori, domains.kategori],
        ['urgensi', urgensi, lookups.urgensi, domains.urgensi],
        ['status', status, lookups.status, domains.status],
      ];

      for (const [fieldName, resolvedVal, lookupMap, allowedList] of domainFields) {
        if (lookupMap.size > 0 && !lookupMap.has(resolvedVal.toLowerCase())) {
          errors.push(
            `Baris ${csvLine}: Nilai ${fieldName} "${rawRow[fieldName]}" tidak valid (harus salah satu dari: ${(allowedList ?? []).join(', ')}).`
          );
          rowHasError = true;
        }
      }

      if (!validateCohortYear(angkatan, domains.angkatan).valid) {
        const exampleList = Array.isArray(domains.angkatan) && domains.angkatan.length > 0
          ? domains.angkatan.join(', ')
          : '4 digit tahun (mis. 2024)';
        errors.push(
          `Baris ${csvLine}: Nilai angkatan "${rawRow.angkatan}" tidak valid (gunakan tahun angkatan valid, mis. ${exampleList}).`
        );
        rowHasError = true;
      }
    }

    let mingguKe = null;
    if (headers.includes('minggu_ke') && String(rawRow.minggu_ke ?? '').trim() !== '') {
      const parsedWeek = Number(String(rawRow.minggu_ke).trim());
      if (!Number.isInteger(parsedWeek) || parsedWeek < 1) {
        errors.push(
          `Baris ${csvLine}: Nilai minggu_ke "${rawRow.minggu_ke}" harus berupa bilangan bulat >= 1.`
        );
        rowHasError = true;
      } else {
        mingguKe = parsedWeek;
      }
    } else {
      hasMissingWeek = true;
    }

    let durasiHari = null;
    const rawDuration = String(rawRow.durasi_hari ?? '').trim();
    if (pendingStatus && status === pendingStatus) {
      if (rawDuration !== '' && rawDuration.toLowerCase() !== 'null' && rawDuration !== '-') {
        warnings.push(
          `Baris ${csvLine}: durasi_hari diatur ke null karena status adalah "${pendingStatus}".`
        );
      }
      durasiHari = null;
    } else if (rawDuration !== '' && rawDuration.toLowerCase() !== 'null' && rawDuration !== '-') {
      const parsedDur = Number(rawDuration);
      if (!Number.isInteger(parsedDur) || parsedDur < 0) {
        errors.push(
          `Baris ${csvLine}: Nilai durasi_hari "${rawRow.durasi_hari}" harus berupa bilangan bulat non-negatif atau kosong.`
        );
        rowHasError = true;
      } else {
        durasiHari = parsedDur;
      }
    }

    if (rowHasError || !parsedDate) {
      invalidRowCount += 1;
      return;
    }

    const rawId = String(rawRow.id ?? '').trim();
    const id = rawId || `CSV-${String(index + 1).padStart(3, '0')}`;

    stagedRows.push({
      id,
      tanggal: parsedDate.iso,
      minggu_ke: mingguKe,
      prodi,
      angkatan,
      kategori,
      deskripsi: String(rawRow.deskripsi ?? rawRow.deskripsi_aspirasi ?? '').trim(),
      urgensi,
      status,
      durasi_hari: durasiHari,
      _timestamp: parsedDate.timestamp,
    });
  });

  if (errors.length > 0 || stagedRows.length === 0) {
    return {
      success: false,
      data: [],
      errors:
        errors.length > 0
          ? errors
          : ['Tidak ada baris valid yang dapat diproses dari file CSV.'],
      warnings,
      meta: {
        totalRows: rows.length,
        validRows: 0,
        invalidRowCount,
        delimiter: actualDelimiter,
        missingColumns: [],
        autoCalculatedWeeks: false,
      },
    };
  }

  let autoCalculatedWeeks = false;
  const normalizedData = stagedRows.map(({ _timestamp, ...record }) => {
    if (record.minggu_ke === null) {
      autoCalculatedWeeks = true;
      const diffDays = Math.floor((_timestamp - minTimestamp) / MS_PER_DAY);
      return {
        ...record,
        minggu_ke: Math.floor(diffDays / 7) + 1,
      };
    }
    return record;
  });

  if (hasMissingWeek && autoCalculatedWeeks) {
    warnings.push(
      'Kolom minggu_ke dihitung otomatis berdasarkan jarak minggu (7 hari) dari tanggal paling awal.'
    );
  }

  return {
    success: true,
    data: normalizedData,
    errors: [],
    warnings,
    meta: {
      totalRows: rows.length,
      validRows: normalizedData.length,
      invalidRowCount: 0,
      delimiter: actualDelimiter,
      missingColumns: [],
      autoCalculatedWeeks,
    },
  };
}

/**
 * Menghasilkan konten string CSV template dengan contoh data yang valid.
 * @param {',' | ';'} delimiter
 * @returns {string}
 */
export function generateCSVTemplate(templateConfig, delimiter = ',') {
  const columns = templateConfig?.columns ?? [];
  const sampleRows = templateConfig?.sampleRows ?? [];

  if (columns.length === 0 || sampleRows.length === 0) {
    throw new Error('Konfigurasi template CSV dari Firestore belum tersedia.');
  }

  return Papa.unparse(
    {
      fields: columns,
      data: sampleRows.map((row) => columns.map((col) => row[col] ?? '')),
    },
    { delimiter, escapeFormulae: true }
  );
}

/**
 * Memicu unduhan file CSV ber-BOM UTF-8 di browser.
 * @param {string} csvContent
 * @param {string} filename
 */
export function triggerCsvDownload(csvContent, filename) {
  if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
    const blob = new Blob([`\uFEFF${csvContent}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Mengunduh file template CSV (`template_aspirasi_advokastra.csv`) di browser.
 * @param {string} filename
 * @param {',' | ';'} delimiter
 * @returns {string} Konten CSV yang dihasilkan
 */
export function downloadCSVTemplate(templateConfig, delimiter = ',') {
  const filename = templateConfig?.filename;
  if (!filename) {
    throw new Error('Nama file template dari Firestore belum tersedia.');
  }
  const csvContent = generateCSVTemplate(templateConfig, delimiter);
  triggerCsvDownload(csvContent, filename);
  return csvContent;
}
