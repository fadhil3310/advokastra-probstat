import { calculateDescriptive, selectReportSamples } from './statsEngine.js';

export async function getReportSummaryId(rows, category, prodi) {
  // CSV-generated IDs and week offsets can change when rows are reordered or added to other groups.
  const reports = rows.map((row) => JSON.stringify([
    row.kategori,
    row.prodi,
    row.tanggal,
    row.angkatan,
    row.urgensi,
    row.status,
    row.durasi_hari ?? null,
    String(row.deskripsi ?? '').trim(),
  ])).sort();
  const input = new TextEncoder().encode([JSON.stringify([category, prodi]), ...reports].join('\n'));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', input);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function buildReportSummaryInput(rows, category, prodi, highUrgency) {
  const distributions = ['kategori', 'prodi', 'urgensi', 'status'].map((field) => [
    field,
    calculateDescriptive(rows, field).frequencies.slice(0, 12).map(({ value, count }) => ({
      nilai: value.slice(0, 120),
      jumlah: count,
    })),
  ]);
  const samples = selectReportSamples(rows, highUrgency, 20)
    .filter((row) => row.deskripsi?.trim())
    .map(({ kategori, prodi: program, urgensi, status, deskripsi }) => ({
      kategori: kategori.slice(0, 120),
      prodi: program.slice(0, 120),
      urgensi: urgensi.slice(0, 120),
      status: status.slice(0, 120),
      deskripsi: deskripsi.trim().slice(0, 500),
    }));

  return {
    kategori: category.slice(0, 120) || 'Semua kategori',
    prodi: prodi.slice(0, 120) || 'Semua prodi',
    jumlah_laporan: rows.length,
    jumlah_dengan_deskripsi: rows.filter((row) => String(row.deskripsi ?? '').trim()).length,
    distribusi_teratas: Object.fromEntries(distributions),
    cuplikan_laporan: samples,
  };
}
