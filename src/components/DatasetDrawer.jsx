import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Slide-over drawer untuk meninjau seluruh baris data mentah aspirasi mahasiswa.
 */
function DatasetDrawer({
  isOpen,
  onClose,
  dataset = [],
  datasetName = '',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Data Aspirasi Mahasiswa"
    >
      <div
        className="animate-overlay-in fixed inset-0 bg-slate-950/25 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="dash-shell relative z-10 flex h-full w-full max-w-4xl flex-col rounded-l-2xl border-l border-white/80">
        <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200/70 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-[#0D1B2D]">
              Data Mentah Aspirasi
            </h2>
            <span className="glass-chip max-w-[55vw] truncate rounded-md px-2 py-0.5 font-mono text-[11px] tabular-nums text-slate-600">
              {datasetName} · {dataset.length} baris
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:text-[#0D1B2D]"
            aria-label="Tutup panel data"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 border-b border-slate-200/80 bg-slate-50/95 text-[11px] font-medium text-slate-500 backdrop-blur-xs">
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
            <tbody className="divide-y divide-slate-200/50">
              {dataset.map((row, idx) => (
                <tr key={row.id || idx} className="transition-colors hover:bg-white/75">
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-[11px] text-slate-500">
                    {row.id}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-[11px] tabular-nums text-slate-700">
                    {row.tanggal}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-[11px] tabular-nums text-slate-600">
                    {row.minggu_ke}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 font-medium text-slate-900">
                    {row.prodi}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] tabular-nums text-slate-600">
                    {row.angkatan}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-slate-800">
                    {row.kategori}
                  </td>
                  <td className="px-4 py-2 text-slate-700">
                    <p className="min-w-56 max-w-xs whitespace-pre-wrap wrap-anywhere">
                      {row.deskripsi || '—'}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-slate-700">
                    {row.urgensi}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-slate-700">
                    {row.status}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right font-mono text-[11px] tabular-nums text-slate-600">
                    {row.durasi_hari !== null && row.durasi_hari !== undefined
                      ? `${row.durasi_hari} hr`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default DatasetDrawer;
