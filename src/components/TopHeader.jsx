import { useRef } from 'react';
import {
  ChevronRight,
  Database,
  Download,
  Link2,
  Loader2,
  Menu,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';

/**
 * Top bar ringkas di dalam kanvas utama, sekaligus mobile navbar dengan tombol menu drawer.
 */
function TopHeader({
  menuTitle,
  showDatasetActions = true,
  contextLabel = '',
  isImporting = false,
  isImportDisabled = false,
  isDemoLoading = false,
  onOpenMobileNav,
  onImportCSV,
  onOpenSheetModal,
  onRefreshSheet,
  onDownloadTemplate,
  onLoadDemo,
  onRestoreDataset,
  onClearDataset,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file && onImportCSV) {
      onImportCSV(file);
    }
    event.target.value = '';
  };

  return (
    <header className="sticky top-0 z-20 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-white/75 bg-white/75 px-3.5 py-2 backdrop-blur-md sm:gap-4 sm:rounded-t-2xl sm:px-6 md:static md:bg-white/38">
      <div className="flex min-w-0 items-center gap-2 text-xs">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="glass-button glass-button-light glass-button-sm inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:text-[#0D1B2D] md:hidden"
          aria-label="Buka menu navigasi"
        >
          <Menu className="h-4 w-4" />
        </button>

        <span className="hidden text-slate-400 md:inline">Workspace</span>
        <ChevronRight className="hidden h-3 w-3 shrink-0 text-slate-400 md:inline" aria-hidden="true" />
        <h1 className="truncate text-sm font-semibold text-[#0D1B2D] md:text-xs">
          {menuTitle}
        </h1>
      </div>

      <div className={showDatasetActions ? 'flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2' : 'hidden'}>
        {contextLabel && (
          <span className="glass-chip hidden items-center rounded-full px-2.5 py-1 font-mono text-[11px] tabular-nums text-slate-600 lg:inline-flex">
            {contextLabel}
          </span>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          disabled={isImportDisabled}
          onChange={handleFileChange}
          className="hidden"
          aria-label="Pilih file CSV aspirasi"
        />

        <button
          type="button"
          onClick={onDownloadTemplate}
          title="Unduh Template CSV"
          aria-label="Unduh Template CSV"
          className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 sm:px-3"
        >
          <Download className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span className="hidden sm:inline">Template CSV</span>
        </button>

        <button
          type="button"
          disabled={isImportDisabled}
          onClick={() => fileInputRef.current?.click()}
          className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-70 sm:px-3.5"
        >
          {isImporting ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="whitespace-nowrap">
            {isImporting ? 'Memproses...' : 'Import CSV'}
          </span>
        </button>

        <button
          type="button"
          disabled={isImportDisabled}
          onClick={onOpenSheetModal}
          title="Impor dari Link Google Spreadsheet"
          aria-label="Impor dari Link Google Spreadsheet"
          className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
        >
          <Link2 className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
          <span className="hidden md:inline">Link Sheet</span>
        </button>

        {onRefreshSheet && (
          <button
            type="button"
            disabled={isImportDisabled}
            onClick={onRefreshSheet}
            title="Sinkronkan Ulang Google Spreadsheet"
            aria-label="Sinkronkan Ulang Google Spreadsheet"
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 text-[#0D9488] ${
                isImporting ? 'animate-spin' : ''
              }`}
            />
            <span className="hidden lg:inline">Refresh</span>
          </button>
        )}

        {onLoadDemo && (
          <button
            type="button"
            disabled={isImporting || isDemoLoading}
            onClick={onLoadDemo}
            title="Muat Demo"
            aria-label="Muat Demo"
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
          >
            {isDemoLoading ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <Database className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            )}
            <span className="hidden sm:inline">Muat Demo</span>
          </button>
        )}

        {onRestoreDataset && (
          <button
            type="button"
            disabled={isImporting}
            onClick={onRestoreDataset}
            title="Muat dataset tersimpan di akun"
            aria-label="Muat Dataset Akun"
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="hidden sm:inline">Dataset Akun</span>
          </button>
        )}

        {onClearDataset && (
          <button
            type="button"
            disabled={isImportDisabled}
            onClick={onClearDataset}
            title="Kosongkan dataset aktif"
            aria-label="Kosongkan"
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
          >
            <X className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="hidden sm:inline">Kosongkan</span>
          </button>
        )}
      </div>

      {isImporting && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden bg-slate-100"
        >
          <div className="h-full w-1/2 rounded-full bg-[#F97316] animate-progress-line" />
        </div>
      )}
    </header>
  );
}

export default TopHeader;
