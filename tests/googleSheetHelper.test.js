import test from 'node:test';
import assert from 'node:assert/strict';
import { analysisConfig, csvTemplateConfig } from '../scripts/seed-data/appConfig.js';
import { parseNormalizedDate } from '../src/utils/csvHelper.js';
import {
  evaluateSheetSubmission,
  fetchGoogleSheetCsv,
  inferPreferMonthFirst,
  inspectSheetColumnMapping,
  parseGoogleSheetUrl,
  parseRawSheetCsv,
  SHEET_WORKFLOW_STATES,
  suggestSheetColumnMapping,
  USE_DEFAULT_COLUMN,
  validateAndConvertSheetRows,
} from '../src/utils/googleSheetHelper.js';

test('parseNormalizedDate mendukung Timestamp Google Form ber-jam dan inferensi MM/DD vs DD/MM', () => {
  assert.equal(parseNormalizedDate('2026-12-09 22:15:30')?.iso, '2026-12-09');
  assert.equal(parseNormalizedDate('2026-12-09T08:05:00.000Z')?.iso, '2026-12-09');
  assert.equal(
    parseNormalizedDate('12/25/2026 2:15:30 PM')?.iso,
    '2026-12-25'
  );
  assert.equal(
    parseNormalizedDate('25/12/2026 14.30.00')?.iso,
    '2026-12-25'
  );
  assert.equal(
    parseNormalizedDate('12/9/2026 10:00:00', { preferMonthFirst: true })?.iso,
    '2026-12-09'
  );
  assert.equal(
    parseNormalizedDate('12/9/2026 10:00:00', { preferMonthFirst: false })?.iso,
    '2026-09-12'
  );
  assert.equal(parseNormalizedDate('2026-02-30 12:00:00'), null);
});

test('parseGoogleSheetUrl mengekstrak ID, gid, dan menolak URL selain Google Spreadsheet', () => {
  const shareUrl =
    'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit?usp=sharing#gid=123456';
  const parsedShare = parseGoogleSheetUrl(shareUrl);
  assert.equal(parsedShare.valid, true);
  assert.equal(parsedShare.spreadsheetId, '1AbCdEfGhIjKlMnOpQrStUvWxYz');
  assert.equal(parsedShare.gid, '123456');
  assert.equal(
    parsedShare.csvUrl,
    'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/gviz/tq?tqx=out:csv&gid=123456'
  );

  const pubUrl =
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vExampleKey/pubhtml?gid=0&single=true';
  const parsedPub = parseGoogleSheetUrl(pubUrl);
  assert.equal(parsedPub.valid, true);
  assert.equal(parsedPub.isPublished, true);
  assert.equal(
    parsedPub.csvUrl,
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vExampleKey/pub?output=csv&gid=0'
  );

  assert.equal(parseGoogleSheetUrl('').valid, false);
  assert.equal(parseGoogleSheetUrl('https://example.com/sheet.csv').valid, false);
  assert.equal(parseGoogleSheetUrl('https://docs.google.com/document/d/abc/edit').valid, false);
});

test('fetchGoogleSheetCsv memuat CSV publik dan menolak halaman HTML login saat sheet privat', async () => {
  const sampleCsv =
    'Timestamp,Program Studi,Angkatan,Kategori Aspirasi,Isi Aspirasi\n' +
    '12/1/2026 09:30:00,RPL,2024,Fasilitas Kampus,"AC ruang lab mati"';

  const okFetch = async (url, init) => {
    assert.ok(url.includes('/gviz/tq?tqx=out:csv'));
    assert.equal(init.credentials, 'omit');
    return {
      ok: true,
      status: 200,
      headers: { get: () => 'text/csv; charset=utf-8' },
      text: async () => sampleCsv,
    };
  };

  const fetched = await fetchGoogleSheetCsv(
    'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOp/edit',
    { fetchImpl: okFetch }
  );
  assert.deepEqual(fetched.headers, [
    'Timestamp',
    'Program Studi',
    'Angkatan',
    'Kategori Aspirasi',
    'Isi Aspirasi',
  ]);
  assert.equal(fetched.rows.length, 1);

  const privateHtmlFetch = async () => ({
    ok: true,
    status: 200,
    headers: { get: () => 'text/html; charset=utf-8' },
    text: async () => '<!doctype html><html><body>accounts.google.com Sign in</body></html>',
  });

  await assert.rejects(
    () =>
      fetchGoogleSheetCsv(
        'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOp/edit',
        { fetchImpl: privateHtmlFetch }
      ),
    /belum dapat dibaca publik/i
  );
});

test('suggestSheetColumnMapping dan validateAndConvertSheetRows mengolah respons Google Form ke format standar CSV', async () => {
  const rawCsv = [
    'Timestamp,Program Studi Anda,Tahun Masuk (Angkatan),Kategori Aspirasi,Keluhan / Isi Aspirasi',
    '9/1/2026 08:15:00 AM,Rekayasa Perangkat Lunak (RPL),Angkatan 2024,Fasilitas Kampus,Proyektor kelas redup.',
    '9/25/2026 14:20:00 PM,Tekkom,2023,Akademik,Bentrok jadwal praktikum.',
  ].join('\n');

  const rawParsed = parseRawSheetCsv(rawCsv);
  const mapping = suggestSheetColumnMapping(
    rawParsed.headers,
    csvTemplateConfig.columns,
    csvTemplateConfig.requiredColumns
  );

  assert.equal(mapping.tanggal, 'Timestamp');
  assert.equal(mapping.prodi, 'Program Studi Anda');
  assert.equal(mapping.angkatan, 'Tahun Masuk (Angkatan)');
  assert.equal(mapping.kategori, 'Kategori Aspirasi');
  assert.equal(mapping.deskripsi, 'Keluhan / Isi Aspirasi');
  assert.equal(mapping.status, USE_DEFAULT_COLUMN);
  assert.equal(mapping.urgensi, USE_DEFAULT_COLUMN);

  const preferMonthFirst = inferPreferMonthFirst(rawParsed.rows, mapping.tanggal);
  assert.equal(preferMonthFirst, true);

  const { parseResult } = await validateAndConvertSheetRows({
    rows: rawParsed.rows,
    mapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst,
  });

  assert.equal(parseResult.success, true);
  assert.equal(parseResult.data.length, 2);
  assert.equal(parseResult.meta.autoCalculatedWeeks, true);

  assert.equal(parseResult.data[0].id, 'GS-001');
  assert.equal(parseResult.data[0].tanggal, '2026-09-01');
  assert.equal(parseResult.data[0].minggu_ke, 1);
  assert.equal(parseResult.data[0].prodi, 'RPL');
  assert.equal(parseResult.data[0].angkatan, '2024');
  assert.equal(parseResult.data[0].kategori, 'Fasilitas Kampus');
  assert.equal(parseResult.data[0].urgensi, 'Sedang');
  assert.equal(parseResult.data[0].status, 'Belum Diproses');
  assert.equal(parseResult.data[0].durasi_hari, null);
  assert.equal(parseResult.data[0].deskripsi, 'Proyektor kelas redup.');

  assert.equal(parseResult.data[1].tanggal, '2026-09-25');
  assert.equal(parseResult.data[1].minggu_ke, 4);
  assert.equal(parseResult.data[1].kategori, 'Akademik & Perkuliahan');
});

test('inspectSheetColumnMapping & evaluateSheetSubmission mengenali header asing/kolom tertukar otomatis', async () => {
  // Skenario 1: Header sangat umum + urutan teracak + deskripsi bebas
  const genericRaw = [
    'Kolom A,Kolom B,Kolom C,Kolom D,Kolom E',
    'Fasilitas Kampus,"Wi-Fi di lantai 2 gedung B sering putus saat jam kuliah pagi",RPL,2024,10/01/2026 09:00:00',
    'UKT & Keuangan,"Potongan UKT semester ini belum cair padahal berkas sudah lengkap",Tekkom,2026,10/14/2026 11:20:00',
  ].join('\n');

  const parsedGeneric = parseRawSheetCsv(genericRaw);
  const genericInspection = inspectSheetColumnMapping({
    headers: parsedGeneric.headers,
    rows: parsedGeneric.rows,
    targetFields: csvTemplateConfig.columns,
    requiredColumns: csvTemplateConfig.requiredColumns,
    analysisConfig,
  });

  assert.equal(genericInspection.mapping.kategori, 'Kolom A');
  assert.equal(genericInspection.mapping.deskripsi, 'Kolom B');
  assert.equal(genericInspection.mapping.prodi, 'Kolom C');
  assert.equal(genericInspection.mapping.angkatan, 'Kolom D');
  assert.equal(genericInspection.mapping.tanggal, 'Kolom E');

  const genericEval = await evaluateSheetSubmission({
    headers: parsedGeneric.headers,
    rows: parsedGeneric.rows,
    mapping: genericInspection.mapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst: true,
    inspection: genericInspection,
  });

  assert.equal(genericEval.workflowState, SHEET_WORKFLOW_STATES.ACCEPTED_READY);
  assert.equal(genericEval.parseResult.data.length, 2);
  assert.equal(genericEval.parseResult.data[1].angkatan, '2026');
  assert.ok(genericEval.adjustments.length >= 1);

  // Skenario 2: Header "Program Studi" & "Angkatan" tertukar isinya!
  const swappedRaw = [
    'Timestamp,Program Studi,Angkatan,Kategori,Uraian',
    '2026-09-02,2024,RPL,Fasilitas Kampus,"AC laboratorium panas dan berdengung saat praktikum"',
    '2026-09-09,2023,PGSD,Akademik & Perkuliahan,"Jadwal UTS bentrok dua mata kuliah wajib pada hari yang sama"',
  ].join('\n');

  const parsedSwapped = parseRawSheetCsv(swappedRaw);
  const swappedInspection = inspectSheetColumnMapping({
    headers: parsedSwapped.headers,
    rows: parsedSwapped.rows,
    targetFields: csvTemplateConfig.columns,
    requiredColumns: csvTemplateConfig.requiredColumns,
    analysisConfig,
  });

  assert.equal(swappedInspection.mapping.prodi, 'Angkatan');
  assert.equal(swappedInspection.mapping.angkatan, 'Program Studi');
  assert.equal(swappedInspection.originByField.prodi, 'swapped_fixed');
  assert.equal(swappedInspection.originByField.angkatan, 'swapped_fixed');

  const swappedEval = await evaluateSheetSubmission({
    headers: parsedSwapped.headers,
    rows: parsedSwapped.rows,
    mapping: swappedInspection.mapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst: false,
    inspection: swappedInspection,
  });

  assert.equal(swappedEval.workflowState, SHEET_WORKFLOW_STATES.ACCEPTED_READY);
  assert.equal(swappedEval.fieldStatus.prodi.code, 'swapped_fixed');
  assert.equal(swappedEval.fieldStatus.angkatan.code, 'swapped_fixed');
  assert.equal(swappedEval.parseResult.data[0].prodi, 'RPL');
  assert.equal(swappedEval.parseResult.data[0].angkatan, '2024');
});

test('evaluateSheetSubmission menolak data tidak layak pakai dan mendeteksi konflik kolom', async () => {
  // 1. Sheet sama sekali tidak relevan (daftar hadir, bukan aspirasi)
  const unrelatedRaw = [
    'Nama Mahasiswa,NIM,Kelas,Kehadiran,Paraf',
    'Budi Santoso,2400123,3A,Hadir,OK',
    'Siti Aminah,2400456,3B,Izin,OK',
  ].join('\n');
  const parsedUnrelated = parseRawSheetCsv(unrelatedRaw);
  const unrelatedInspection = inspectSheetColumnMapping({
    headers: parsedUnrelated.headers,
    rows: parsedUnrelated.rows,
    targetFields: csvTemplateConfig.columns,
    requiredColumns: csvTemplateConfig.requiredColumns,
    analysisConfig,
  });
  const unrelatedEval = await evaluateSheetSubmission({
    headers: parsedUnrelated.headers,
    rows: parsedUnrelated.rows,
    mapping: unrelatedInspection.mapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst: false,
    inspection: unrelatedInspection,
  });

  assert.equal(unrelatedEval.workflowState, SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE);

  // 2. Kolom terpetakan tetapi isi nilai berada di luar domain Firestore yang sah
  const badDomainRaw = [
    'Tanggal,Prodi,Angkatan,Kategori,Urgensi,Status',
    '2026-09-01,Teknik Sipil,2024,Curhat Acak,Sedang,Selesai',
    '2026-09-05,Kedokteran,1985,Tidak Jelas,Sedang,Selesai',
  ].join('\n');
  const parsedBadDomain = parseRawSheetCsv(badDomainRaw);
  const badDomainInspection = inspectSheetColumnMapping({
    headers: parsedBadDomain.headers,
    rows: parsedBadDomain.rows,
    targetFields: csvTemplateConfig.columns,
    requiredColumns: csvTemplateConfig.requiredColumns,
    analysisConfig,
  });
  const badDomainEval = await evaluateSheetSubmission({
    headers: parsedBadDomain.headers,
    rows: parsedBadDomain.rows,
    mapping: badDomainInspection.mapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst: false,
    inspection: badDomainInspection,
  });

  assert.equal(badDomainEval.workflowState, SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE);
  assert.equal(badDomainEval.fieldStatus.prodi.code, 'invalid');
  assert.equal(badDomainEval.fieldStatus.kategori.code, 'invalid');
  assert.equal(badDomainEval.fieldStatus.angkatan.code, 'invalid');

  // 3. Konflik manual saat dua field menunjuk header sumber yang sama -> NEEDS_REVIEW
  const validRaw = [
    'Timestamp,Prodi,Angkatan,Kategori,Uraian',
    '2026-09-02,RPL,2024,Fasilitas Kampus,"AC laboratorium panas dan perlu perawatan"',
  ].join('\n');
  const parsedValid = parseRawSheetCsv(validRaw);
  const validInspection = inspectSheetColumnMapping({
    headers: parsedValid.headers,
    rows: parsedValid.rows,
    targetFields: csvTemplateConfig.columns,
    requiredColumns: csvTemplateConfig.requiredColumns,
    analysisConfig,
  });
  const conflictMapping = {
    ...validInspection.mapping,
    kategori: 'Prodi', // sengaja tabrakan dengan field prodi
  };
  const conflictEval = await evaluateSheetSubmission({
    headers: parsedValid.headers,
    rows: parsedValid.rows,
    mapping: conflictMapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst: false,
    inspection: validInspection,
  });

  assert.equal(conflictEval.workflowState, SHEET_WORKFLOW_STATES.NEEDS_REVIEW);
  assert.equal(conflictEval.fieldStatus.prodi.code, 'conflict');
  assert.equal(conflictEval.fieldStatus.kategori.code, 'conflict');
});
