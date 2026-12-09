import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReportSummaryInput, getReportSummaryId } from '../src/utils/reportSummary.js';

const firstReport = {
  id: 'CSV-001',
  tanggal: '2026-11-01',
  angkatan: '2024',
  kategori: 'Fasilitas Kampus',
  prodi: 'RPL',
  urgensi: 'Tinggi',
  status: 'Selesai',
  durasi_hari: 2,
  deskripsi: 'Wi-Fi laboratorium sering putus.',
};

const secondReport = {
  ...firstReport,
  id: 'CSV-002',
  tanggal: '2026-11-02',
  deskripsi: undefined,
  durasi_hari: null,
};

test('jejak ringkasan stabil setelah impor ulang dan spesifik untuk data serta filter', async () => {
  const original = await getReportSummaryId([firstReport, secondReport], 'Fasilitas Kampus', '');
  const reordered = await getReportSummaryId([
    { ...secondReport, id: 'CSV-001', deskripsi: '' },
    { ...firstReport, id: 'CSV-002' },
  ], 'Fasilitas Kampus', '');

  assert.match(original, /^[0-9a-f]{64}$/);
  assert.equal(reordered, original);
  assert.notEqual(await getReportSummaryId([firstReport, secondReport], 'Fasilitas Kampus', 'RPL'), original);
  assert.notEqual(await getReportSummaryId([firstReport], 'Fasilitas Kampus', ''), original);
  assert.notEqual(await getReportSummaryId([
    firstReport,
    { ...secondReport, deskripsi: 'Laporan baru.' },
  ], 'Fasilitas Kampus', ''), original);
});

test('ringkasan menggabungkan statistik kelompok dengan cuplikan terbatas', () => {
  const describedRows = Array.from({ length: 25 }, () => ({
    ...firstReport,
    deskripsi: 'a'.repeat(700),
  }));
  const input = buildReportSummaryInput([...describedRows, secondReport], 'Fasilitas Kampus', '', 'Tinggi');

  assert.equal(input.jumlah_laporan, 26);
  assert.equal(input.jumlah_dengan_deskripsi, 25);
  assert.deepEqual(input.distribusi_teratas.prodi, [{ nilai: 'RPL', jumlah: 26 }]);
  assert.equal(input.cuplikan_laporan.length, 20);
  assert.equal(input.cuplikan_laporan[0].deskripsi.length, 500);
  assert.equal(Object.hasOwn(input.cuplikan_laporan[0], 'id'), false);

  const withoutDescriptions = buildReportSummaryInput([secondReport], 'Fasilitas Kampus', '', 'Tinggi');
  assert.equal(withoutDescriptions.jumlah_laporan, 1);
  assert.equal(withoutDescriptions.jumlah_dengan_deskripsi, 0);
  assert.deepEqual(withoutDescriptions.cuplikan_laporan, []);
});
