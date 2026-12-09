import test from 'node:test';
import assert from 'node:assert/strict';
import { analysisConfig, csvTemplateConfig } from '../scripts/seed-data/appConfig.js';
import {
  parseAspirasiCSV,
  parseNormalizedDate,
} from '../src/utils/csvHelper.js';
import {
  evaluateSheetSubmission,
  fetchGoogleSheetCsv,
  inferPreferMonthFirst,
  inspectSheetColumnMapping,
  parseGoogleSheetUrl,
  SHEET_WORKFLOW_STATES,
} from '../src/utils/googleSheetHelper.js';
import {
  analyzeTopCategory,
  calculateChiSquare,
  calculateDescriptive,
  calculateLinearRegression,
  calculatePoisson,
  calculateProportionCI,
} from '../src/utils/statsEngine.js';

function assertFiniteStats(value, label) {
  assert.equal(typeof value, 'number', `${label} harus number`);
  assert.ok(Number.isFinite(value), `${label} harus finite (bukan NaN/Infinity), ditemukan: ${value}`);
}

test('E2E: URL multi-akun (/u/0/) + Timestamp koma WIB + Google Form minggu tunggal aman di seluruh modul statistik', async () => {
  const multiAccountUrl =
    'https://docs.google.com/spreadsheets/u/0/d/1SheetMultiAcct123/edit?gid=77#gid=77';
  const parsedUrl = parseGoogleSheetUrl(multiAccountUrl);
  assert.equal(parsedUrl.valid, true);
  assert.equal(parsedUrl.spreadsheetId, '1SheetMultiAcct123');
  assert.equal(parsedUrl.gid, '77');
  assert.equal(
    parsedUrl.csvUrl,
    'https://docs.google.com/spreadsheets/d/1SheetMultiAcct123/gviz/tq?tqx=out:csv&gid=77'
  );

  // Format Timestamp khas lokal Indonesia memakai koma dan zona waktu WIB
  assert.equal(
    parseNormalizedDate('09/12/2026, 23.45.12 WIB', { preferMonthFirst: false })?.iso,
    '2026-12-09'
  );

  const singleWeekCsv = [
    'Timestamp,Program Studi,Tahun Masuk,Kategori Aspirasi,Uraian Keluhan',
    '"09/12/2026, 09:10:00 WIB",RPL,Angkatan 2024,Fasilitas Kampus,"AC kelas 201 tidak dingin"',
    '"09/12/2026, 10:25:15 WIB",Tekkom,2025,Fasilitas Kampus,"Stop kontak lab kurang"',
    '"10/12/2026, 13.05.40 WIB",PGSD,2024,Akademik & Perkuliahan,"Jadwal praktikum bentrok"',
    '"11/12/2026, 15:00:00 WIB",Multimedia,2026,UKT & Keuangan,"Pencairan KIP terlambat"',
  ].join('\n');

  const fetched = await fetchGoogleSheetCsv(multiAccountUrl, {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'text/csv; charset=utf-8' },
      text: async () => singleWeekCsv,
    }),
  });

  const inspection = inspectSheetColumnMapping({
    headers: fetched.headers,
    rows: fetched.rows,
    targetFields: csvTemplateConfig.columns,
    requiredColumns: csvTemplateConfig.requiredColumns,
    analysisConfig,
  });

  const preferMonthFirst = inferPreferMonthFirst(fetched.rows, inspection.mapping.tanggal);
  const evaluation = await evaluateSheetSubmission({
    headers: fetched.headers,
    rows: fetched.rows,
    mapping: inspection.mapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst,
    inspection,
  });

  assert.equal(evaluation.workflowState, SHEET_WORKFLOW_STATES.ACCEPTED_READY);
  const rows = evaluation.parseResult.data;
  assert.equal(rows.length, 4);
  assert.equal(rows[0].tanggal, '2026-12-09');
  assert.equal(rows[3].angkatan, '2026');
  assert.ok(rows.every((r) => r.minggu_ke === 1));
  assert.ok(rows.every((r) => r.durasi_hari === null));

  // Uji seluruh modul statistik dengan dataset mingguan tunggal & semua status default
  const desc = calculateDescriptive(rows, 'kategori');
  assert.equal(desc.totalCount, 4);
  assert.equal(desc.mode.label, 'Fasilitas Kampus');
  assert.equal(desc.durasiStats.count, 0);
  assert.equal(desc.durasiStats.mean, null);

  const topCat = analyzeTopCategory(rows, analysisConfig.semantics);
  assert.equal(topCat.hasData, true);
  assert.equal(topCat.topCategory.value, 'Fasilitas Kampus');
  assert.equal(topCat.breakdown.avgDuration, null);

  const ci = calculateProportionCI(rows, 'kategori', 'Fasilitas Kampus', 0.95);
  assertFiniteStats(ci.pHat, 'ci.pHat');
  assertFiniteStats(ci.lowerBound, 'ci.lowerBound');
  assertFiniteStats(ci.upperBound, 'ci.upperBound');
  assert.equal(ci.pHat, 0.5);
  assert.equal(ci.normalConditionMet, false);

  // Kategori x Urgensi default ("Sedang" semua -> tidak dapat diuji secara statistik)
  const chiDefault = calculateChiSquare(rows, 'kategori', 'urgensi', 0.05, analysisConfig.domains);
  assert.equal(chiDefault.isValid, false);

  // Kategori x Prodi (variabel dengan >= 2 kelas -> dapat diuji)
  const chiValid = calculateChiSquare(rows, 'kategori', 'prodi', 0.05, analysisConfig.domains);
  assert.equal(chiValid.isValid, true);
  assertFiniteStats(chiValid.chiSquareStat, 'chiValid.chiSquareStat');
  assertFiniteStats(chiValid.pValue, 'chiValid.pValue');

  const reg = calculateLinearRegression(rows, 'ALL', 3);
  assert.equal(reg.weeklyData.length, 1);
  assertFiniteStats(reg.slope, 'reg.slope');
  assertFiniteStats(reg.intercept, 'reg.intercept');
  assert.equal(reg.predictions.length, 3);
  reg.predictions.forEach((p, idx) => assertFiniteStats(p.predicted, `reg.pred[${idx}]`));

  const poi = calculatePoisson(rows, 4, 'ALL');
  assertFiniteStats(poi.lambda, 'poi.lambda');
  assert.equal(poi.lambda, 4);
  assertFiniteStats(poi.pExact, 'poi.pExact');
  assertFiniteStats(poi.pAtLeast, 'poi.pAtLeast');
  assertFiniteStats(poi.pAtMost, 'poi.pAtMost');
  assert.ok(poi.pmfDistribution.every((d) => Number.isFinite(d.probability)));
});

test('E2E: Impor multi-minggu (kolom ketukar + normalisasi + roundtrip CSV) konsisten di seluruh analisis', async () => {
  const multiWeekCsv = [
    'Cap Waktu,Angkatan,Program Studi,Kategori,Urgensi,Status,Lama Proses,Detail',
    '2026-09-01,Rekayasa Perangkat Lunak (RPL),Angkatan 2024,Fasilitas Kampus,Tinggi,Selesai,4,Wi-Fi gedung A putus',
    '2026-09-03,Teknik Komputer (Tekkom),2023,Akademik,Sedang,Selesai,2,KRS bermasalah',
    '2026-09-08,PGSD,2024,Fasilitas Kampus,Tinggi,Dalam Proses,6,Kursi aula patah',
    '2026-09-10,RPL,2025,UKT & Keuangan,Rendah,Belum Diproses,,Info cicilan UKT',
    '2026-09-16,PGPAUD,2023,Layanan Administrasi,Sedang,Selesai,5,Surat aktif lama',
    '2026-09-22,Multimedia,2024,Fasilitas Kampus,Tinggi,Selesai,3,Proyektor buram',
    '2026-09-24,RPL,2025,Fasilitas Kampus,Tinggi,Selesai,7,Lampu taman padam',
    '2026-09-26,Tekkom,2024,Kemahasiswaan,Rendah,Belum Diproses,,Dana himpunan',
  ].join('\n');

  const fetched = await fetchGoogleSheetCsv(
    'https://docs.google.com/spreadsheets/d/1MultiWeekSheetXYZ/edit',
    {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: () => 'text/csv; charset=utf-8' },
        text: async () => multiWeekCsv,
      }),
    }
  );

  const inspection = inspectSheetColumnMapping({
    headers: fetched.headers,
    rows: fetched.rows,
    targetFields: csvTemplateConfig.columns,
    requiredColumns: csvTemplateConfig.requiredColumns,
    analysisConfig,
  });

  // Kolom "Angkatan" dan "Program Studi" sengaja ditukar -> harus dipulihkan otomatis
  assert.equal(inspection.mapping.prodi, 'Angkatan');
  assert.equal(inspection.mapping.angkatan, 'Program Studi');

  const evaluation = await evaluateSheetSubmission({
    headers: fetched.headers,
    rows: fetched.rows,
    mapping: inspection.mapping,
    defaultValues: {
      status: analysisConfig.semantics.pendingStatus,
      urgensi: 'Sedang',
    },
    analysisConfig,
    csvTemplate: csvTemplateConfig,
    preferMonthFirst: false,
    inspection,
  });

  assert.equal(evaluation.workflowState, SHEET_WORKFLOW_STATES.ACCEPTED_READY);
  const rows = evaluation.parseResult.data;
  assert.equal(rows.length, 8);

  // Round-trip: CSV terstandar hasil konversi harus bisa di-parse ulang via Upload CSV biasa
  const reParsedCsv = await parseAspirasiCSV(evaluation.csvText, {
    domains: analysisConfig.domains,
    requiredColumns: csvTemplateConfig.requiredColumns,
    pendingStatus: analysisConfig.semantics.pendingStatus,
    strictDomains: true,
  });
  assert.equal(reParsedCsv.success, true);
  assert.equal(reParsedCsv.data.length, rows.length);

  // Verifikasi konsistensi hasil statistik antar modul
  const descKat = calculateDescriptive(rows, 'kategori');
  assert.equal(descKat.mode.label, 'Fasilitas Kampus');
  assert.equal(descKat.durasiStats.count, 6);
  // (4 + 2 + 6 + 5 + 3 + 7) / 6 = 4.5
  assert.equal(Number(descKat.durasiStats.mean.toFixed(2)), 4.5);

  const ciHigh = calculateProportionCI(rows, 'urgensi', 'Tinggi', 0.95);
  assert.equal(ciHigh.x, 4);
  assert.equal(ciHigh.n, 8);
  assert.equal(ciHigh.pHat, 0.5);

  const chi = calculateChiSquare(rows, 'kategori', 'urgensi', 0.05, analysisConfig.domains);
  assert.equal(chi.isValid, true);
  assert.equal(chi.grandTotal, 8);

  const reg = calculateLinearRegression(rows, 'ALL', 3);
  assert.equal(reg.weeklyData.length, 4); // Minggu 1..4
  assert.equal(reg.predictions[0].minggu_ke, 5);
  assertFiniteStats(reg.rSquared, 'reg.rSquared');

  const poi = calculatePoisson(rows, 2, 'ALL');
  assert.equal(poi.totalWeeks, 4);
  assert.equal(poi.lambda, 2); // 8 aspirasi / 4 minggu
  const totalPmf = poi.pmfDistribution.reduce((acc, item) => acc + item.probability, 0);
  assert.ok(totalPmf > 0.999 && totalPmf <= 1.0001);
});
