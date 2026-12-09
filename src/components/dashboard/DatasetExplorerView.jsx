import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';

function StatusBadge({ status, semantics }) {
  if (status === semantics.completedStatus) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200/90 bg-teal-50/75 px-2 py-0.5 text-[11px] font-medium text-teal-700">
        <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
        {status}
      </span>
    );
  }
  if (status === semantics.inProgressStatus) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-orange-200/80 bg-orange-50/60 px-2 py-0.5 text-[11px] font-medium text-slate-700">
        <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-slate-500">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      {status}
    </span>
  );
}

function DatasetExplorerView({
  dataset = [],
  datasetName = 'Default',
  analysisConfig,
}) {
  const pageSize = analysisConfig.defaults.datasetPageSize;
  const semantics = analysisConfig.semantics;
  const [searchQuery, setSearchQuery] = useState('');
  const [prodiFilter, setProdiFilter] = useState('ALL');
  const [angkatanFilter, setAngkatanFilter] = useState('ALL');
  const [kategoriFilter, setKategoriFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const filterOptions = useMemo(() => {
    const unique = (key) =>
      Array.from(
        new Set(dataset.map((row) => String(row?.[key] ?? '')).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'id'));

    return {
      prodi: unique('prodi'),
      angkatan: unique('angkatan'),
      kategori: unique('kategori'),
      status: unique('status'),
    };
  }, [dataset]);

  const effectiveProdi =
    prodiFilter === 'ALL' || filterOptions.prodi.includes(prodiFilter)
      ? prodiFilter
      : 'ALL';
  const effectiveAngkatan =
    angkatanFilter === 'ALL' || filterOptions.angkatan.includes(angkatanFilter)
      ? angkatanFilter
      : 'ALL';
  const effectiveKategori =
    kategoriFilter === 'ALL' || filterOptions.kategori.includes(kategoriFilter)
      ? kategoriFilter
      : 'ALL';
  const effectiveStatus =
    statusFilter === 'ALL' || filterOptions.status.includes(statusFilter)
      ? statusFilter
      : 'ALL';

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return dataset.filter((row) => {
      if (effectiveProdi !== 'ALL' && String(row.prodi) !== effectiveProdi) return false;
      if (effectiveAngkatan !== 'ALL' && String(row.angkatan) !== effectiveAngkatan) {
        return false;
      }
      if (effectiveKategori !== 'ALL' && String(row.kategori) !== effectiveKategori) {
        return false;
      }
      if (effectiveStatus !== 'ALL' && String(row.status) !== effectiveStatus) return false;
      if (!query) return true;

      return (
        String(row.id ?? '').toLowerCase().includes(query) ||
        String(row.kategori ?? '').toLowerCase().includes(query) ||
        String(row.deskripsi ?? '').toLowerCase().includes(query) ||
        String(row.prodi ?? '').toLowerCase().includes(query) ||
        String(row.tanggal ?? '').toLowerCase().includes(query) ||
        String(row.urgensi ?? '').toLowerCase().includes(query)
      );
    });
  }, [
    dataset,
    searchQuery,
    effectiveProdi,
    effectiveAngkatan,
    effectiveKategori,
    effectiveStatus,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = filteredRows.slice(startIdx, startIdx + pageSize);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    effectiveProdi !== 'ALL' ||
    effectiveAngkatan !== 'ALL' ||
    effectiveKategori !== 'ALL' ||
    effectiveStatus !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setProdiFilter('ALL');
    setAngkatanFilter('ALL');
    setKategoriFilter('ALL');
    setStatusFilter('ALL');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar Pencarian & Filter */}
      <div className="dash-card rounded-xl p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              aria-label="Cari aspirasi"
              placeholder="Cari deskripsi, ID, prodi, kategori…"
              className="dash-input h-8 w-full rounded-lg pr-3 pl-8 text-xs placeholder:text-slate-400"
            />
          </div>

          <select
            value={effectiveProdi}
            onChange={(e) => {
              setProdiFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter Program Studi"
            className="dash-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="ALL">Semua Prodi</option>
            {filterOptions.prodi.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={effectiveAngkatan}
            onChange={(e) => {
              setAngkatanFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter Angkatan"
            className="dash-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="ALL">Semua Angkatan</option>
            {filterOptions.angkatan.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={effectiveKategori}
            onChange={(e) => {
              setKategoriFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter Kategori"
            className="dash-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="ALL">Semua Kategori</option>
            {filterOptions.kategori.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={effectiveStatus}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter Status"
            className="dash-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="ALL">Semua Status</option>
            {filterOptions.status.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-3 text-xs text-slate-500">
          <p>
            Sumber: <span className="font-medium text-[#0D1B2D]">{datasetName}</span> ·{' '}
            <span className="font-mono tabular-nums">
              {filteredRows.length} dari {dataset.length} baris
            </span>
          </p>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="glass-button glass-button-light glass-button-sm inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabel Data Mentah */}
      <div className="dash-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-100/60 text-[11px] font-medium text-slate-500">
              <tr>
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Tanggal</th>
                <th className="px-3 py-2.5 text-right">Mg</th>
                <th className="px-4 py-2.5">Prodi</th>
                <th className="px-3 py-2.5">Angkatan</th>
                <th className="px-4 py-2.5">Kategori</th>
                <th className="px-4 py-2.5">Deskripsi</th>
                <th className="px-4 py-2.5">Urgensi</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Durasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/55">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-xs text-slate-500">
                    Tidak ada baris data yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={row.id || idx} className="transition-colors hover:bg-white/80">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-slate-500">
                      {row.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] tabular-nums text-slate-700">
                      {row.tanggal}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[11px] tabular-nums text-slate-600">
                      {row.minggu_ke}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-medium text-[#0D1B2D]">
                      {row.prodi}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] tabular-nums text-slate-600">
                      {row.angkatan}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-800">
                      {row.kategori}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      <p className="min-w-56 max-w-xs whitespace-pre-wrap wrap-anywhere">
                        {row.deskripsi || '—'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        {row.urgensi === semantics.highUrgency && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                        )}
                        <span>{row.urgensi}</span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <StatusBadge status={row.status} semantics={semantics} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-[11px] tabular-nums text-slate-600">
                      {row.durasi_hari !== null && row.durasi_hari !== undefined
                        ? `${row.durasi_hari} hari`
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-slate-200/65 bg-slate-100/45 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
          <span className="font-mono text-[11px] tabular-nums">
            {filteredRows.length === 0
              ? '0 baris'
              : `Menampilkan ${startIdx + 1}–${Math.min(startIdx + pageSize, filteredRows.length)} dari ${filteredRows.length} baris`}
          </span>

          <div className="flex items-center justify-between gap-1.5 sm:justify-end">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="glass-button glass-button-light glass-button-sm cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="px-2 font-mono text-[11px] tabular-nums text-slate-600">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="glass-button glass-button-light glass-button-sm cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DatasetExplorerView;
