import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileUp,
  Link2,
  Trash2,
  X,
} from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import DatasetDrawer from './DatasetDrawer';
import GoogleSheetModal from './GoogleSheetModal';
import LogoutConfirmModal from './LogoutConfirmModal';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';
import TopProgressBar from './TopProgressBar';
import ChiSquareView from './dashboard/ChiSquareView';
import DatasetExplorerView from './dashboard/DatasetExplorerView';
import OverviewView from './dashboard/OverviewView';
import PoissonView from './dashboard/PoissonView';
import ProportionView from './dashboard/ProportionView';
import RegressionView from './dashboard/RegressionView';
import { downloadCSVTemplate, parseAspirasiCSV } from '../utils/csvHelper';
import {
  fetchGoogleSheetCsv,
  USE_DEFAULT_COLUMN,
  validateAndConvertSheetRows,
} from '../utils/googleSheetHelper';

const ANALYSIS_VIEWS = {
  overview: OverviewView,
  dataset: DatasetExplorerView,
  proportion: ProportionView,
  chisquare: ChiSquareView,
  regression: RegressionView,
  poisson: PoissonView,
};

const EMPTY_ROWS = [];

function DashboardWorkspace({
  visible,
  authUser,
  activeTab,
  menuTitle,
  applicationConfig,
  demoDataset,
  demoError,
  pageAnimationClass,
  tabAnimationClass,
  onSelectTab,
  onBackToLanding,
  onLogout,
  isSigningOut,
  openPanel,
  onPanelChange,
}) {
  const [dataset, setDataset] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [pendingCsvImport, setPendingCsvImport] = useState(null);
  const [notification, setNotification] = useState(null);

  const { analysisConfig, csvTemplate } = applicationConfig;
  const rows = dataset?.rows ?? EMPTY_ROWS;
  const datasetName = dataset?.name ?? 'Belum ada dataset';
  const AnalysisView = ANALYSIS_VIEWS[activeTab];
  const hasUnsavedImportedDataset = Boolean(dataset && !dataset.isDemo);

  useEffect(() => {
    if (!hasUnsavedImportedDataset) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedImportedDataset]);

  const contextLabel = useMemo(() => {
    if (rows.length === 0) return '';
    const weeks = new Set(rows.map((row) => row.minggu_ke)).size;
    const prodis = new Set(rows.map((row) => row.prodi)).size;
    return `Periode: ${weeks} Minggu · ${prodis} Prodi`;
  }, [rows]);

  const activateCsvDataset = (fileName, result) => {
    setDataset({ rows: result.data, name: fileName });
    setPendingCsvImport(null);
    onPanelChange(null);
    setNotification({
      type: 'success',
      title: `Berhasil mengimpor "${fileName}"`,
      details: [
        `${result.meta.validRows} baris valid dimuat (delimiter "${result.meta.delimiter}").`,
        ...result.warnings,
      ],
    });
  };

  const handleImportCSV = async (file) => {
    if (isImporting) return;
    setIsImporting(true);
    try {
      const [result] = await Promise.all([
        parseAspirasiCSV(file, {
          domains: analysisConfig.domains,
          requiredColumns: csvTemplate.requiredColumns,
          pendingStatus: analysisConfig.semantics.pendingStatus,
        }),
        new Promise((resolve) => setTimeout(resolve, 480)),
      ]);

      if (result.success) {
        if (hasUnsavedImportedDataset) {
          setPendingCsvImport({ fileName: file.name, result });
          onPanelChange('confirm-csv');
        } else {
          activateCsvDataset(file.name, result);
        }
      } else {
        setNotification({
          type: 'error',
          title: `Gagal memvalidasi CSV "${file.name}"`,
          details: result.errors,
        });
      }
    } catch (error) {
      setNotification({
        type: 'error',
        title: `Terjadi kesalahan saat membaca "${file.name}"`,
        details: [error?.message || 'File CSV tidak dapat diproses.'],
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleCancelCsvReplace = () => {
    setPendingCsvImport(null);
    onPanelChange(null);
  };

  const handleConfirmCsvReplace = () => {
    if (!pendingCsvImport) return;
    activateCsvDataset(pendingCsvImport.fileName, pendingCsvImport.result);
  };

  const handleDownloadTemplate = () => {
    try {
      downloadCSVTemplate(csvTemplate);
      setNotification({
        type: 'success',
        title: 'Template CSV diunduh',
        details: [`File "${csvTemplate.filename}" siap diisi dan diunggah kembali.`],
      });
    } catch (error) {
      setNotification({
        type: 'error',
        title: 'Template CSV belum tersedia',
        details: [error?.message || 'Konfigurasi template gagal dimuat dari Firebase.'],
      });
    }
  };

  const applyLoadDemo = () => {
    if (!demoDataset) {
      setNotification({
        type: 'error',
        title: 'Dataset demo belum dapat dimuat',
        details: [demoError],
      });
      onPanelChange(null);
      return;
    }

    setDataset({ name: `Demo · ${demoDataset.name}`, rows: demoDataset.rows, isDemo: true });
    setNotification(null);
    onPanelChange(null);
  };

  const handleLoadDemo = () => {
    if (!demoDataset) {
      applyLoadDemo();
      return;
    }
    if (hasUnsavedImportedDataset) {
      onPanelChange('confirm-demo');
      return;
    }
    applyLoadDemo();
  };

  const handleClearDataset = () => {
    setDataset(null);
    setNotification(null);
    onPanelChange(null);
  };

  const handleApplyGoogleSheet = ({
    rows: sheetRows,
    name,
    meta,
    warnings = [],
    adjustments = [],
    sheetConfig,
  }) => {
    setDataset({ rows: sheetRows, name, sheetConfig });
    onPanelChange(null);
    setNotification({
      type: 'success',
      title: `Berhasil memuat "${name}" dari Google Spreadsheet`,
      details: [
        `${meta?.validRows ?? sheetRows.length} baris valid diterima dan siap dianalisis.`,
        ...adjustments.slice(0, 2),
        ...warnings,
      ],
    });
  };

  const handleRefreshSheet = async () => {
    const sheetConfig = dataset?.sheetConfig;
    if (!sheetConfig || isImporting) return;

    setIsImporting(true);
    try {
      const [fetched] = await Promise.all([
        fetchGoogleSheetCsv(sheetConfig.url, { gid: sheetConfig.gid }),
        new Promise((resolve) => setTimeout(resolve, 420)),
      ]);

      const missingMappedHeaders = Object.values(sheetConfig.mapping ?? {}).filter(
        (header) =>
          header &&
          header !== USE_DEFAULT_COLUMN &&
          !fetched.headers.includes(header)
      );

      if (missingMappedHeaders.length > 0) {
        setNotification({
          type: 'error',
          title: `Sinkronisasi "${dataset.name}" ditolak — struktur kolom berubah`,
          details: [
            `Kolom berikut tidak lagi ditemukan di Sheet: ${missingMappedHeaders.join(', ')}.`,
            'Data sebelumnya tetap dipertahankan. Buka menu Link Sheet untuk meninjau ulang pemetaan.',
          ],
        });
        return;
      }

      const { parseResult } = await validateAndConvertSheetRows({
        rows: fetched.rows,
        mapping: sheetConfig.mapping,
        defaultValues: sheetConfig.defaultValues,
        analysisConfig,
        csvTemplate,
        preferMonthFirst: sheetConfig.preferMonthFirst,
      });

      if (parseResult.success) {
        setDataset((prev) => ({
          ...prev,
          rows: parseResult.data,
        }));
        setNotification({
          type: 'success',
          title: `Sinkronisasi "${dataset.name}" berhasil`,
          details: [
            `${parseResult.meta.validRows} baris terbaru valid & diterima dari Google Spreadsheet.`,
            ...parseResult.warnings,
          ],
        });
      } else {
        setNotification({
          type: 'error',
          title: `Sinkronisasi "${dataset.name}" ditolak — data tidak layak`,
          details: [
            ...parseResult.errors.slice(0, 3),
            'Data sebelumnya tetap dipertahankan. Perbaiki isi Sheet atau buka Link Sheet untuk meninjau.',
          ],
        });
      }
    } catch (error) {
      setNotification({
        type: 'error',
        title: 'Gagal menyinkronkan Google Spreadsheet',
        details: [error?.message || 'Spreadsheet tidak dapat diakses saat ini.'],
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleConfirmLogout = async () => {
    if (isSigningOut) return;
    try {
      await onLogout();
    } catch (error) {
      onPanelChange(null);
      setNotification({
        type: 'error',
        title: 'Gagal keluar dari Firebase',
        details: [error?.message || 'Sesi tidak dapat diakhiri.'],
      });
    }
  };

  if (!visible) return null;

  const NotificationIcon = notification?.type === 'error' ? AlertCircle : CheckCircle2;

  return (
    <div className={`ios-page ${pageAnimationClass} app-atmosphere flex min-h-screen flex-col text-[#0D1B2D] md:flex-row`}>
      <TopProgressBar
        active={isImporting}
        message={
          isImporting
            ? dataset?.sheetConfig
              ? 'Menyinkronkan Google Spreadsheet...'
              : 'Memproses file CSV...'
            : null
        }
      />
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        onBackToLanding={onBackToLanding}
        onLogout={() => onPanelChange('logout')}
        onImportCSV={handleImportCSV}
        onOpenSheetModal={() => onPanelChange('sheet')}
        onRefreshSheet={dataset?.sheetConfig ? handleRefreshSheet : undefined}
        isImporting={isImporting}
        onOpenDrawer={() => onPanelChange('dataset')}
        isMobileOpen={openPanel === 'navigation'}
        onCloseMobile={() => onPanelChange(null)}
        authUser={authUser}
        datasetName={datasetName}
        rowCount={rows.length}
      />

      <div className="relative z-10 flex min-w-0 flex-1 p-1.5 sm:p-2.5 md:pl-0">
        <main className="dash-shell flex min-h-full w-full flex-1 flex-col rounded-xl sm:rounded-2xl">
          <TopHeader
            menuTitle={menuTitle}
            contextLabel={contextLabel}
            isImporting={isImporting}
            isDemoLoading={!demoDataset && !demoError}
            onOpenMobileNav={() => onPanelChange('navigation')}
            onImportCSV={handleImportCSV}
            onOpenSheetModal={() => onPanelChange('sheet')}
            onRefreshSheet={dataset?.sheetConfig ? handleRefreshSheet : undefined}
            onDownloadTemplate={handleDownloadTemplate}
            onLoadDemo={dataset?.isDemo ? undefined : handleLoadDemo}
            onClearDataset={dataset ? () => onPanelChange('clear') : undefined}
          />

          <div className="flex-1 p-3.5 sm:p-6">
            {notification && (
              <div
                role={notification.type === 'error' ? 'alert' : 'status'}
                className="dash-card-subtle mb-5 flex items-start justify-between gap-4 rounded-xl px-4 py-3"
              >
                <div className="flex items-start gap-2.5">
                  <NotificationIcon
                    aria-hidden="true"
                    className={`mt-0.5 h-4 w-4 shrink-0 ${notification.type === 'error' ? 'text-red-600' : 'text-teal-600'}`}
                  />
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-slate-900">{notification.title}</p>
                    {notification.details?.length > 0 && (
                      <ul className="space-y-0.5 text-xs text-slate-600">
                        {notification.details.map((message, index) => <li key={index}>{message}</li>)}
                      </ul>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setNotification(null)}
                  className="cursor-pointer rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700"
                  aria-label="Tutup notifikasi"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div key={activeTab} className={`ios-dashboard-content ${tabAnimationClass}`}>
              {dataset ? (
                <AnalysisView dataset={rows} datasetName={datasetName} analysisConfig={analysisConfig} />
              ) : (
                <div className="dash-card-subtle rounded-xl px-6 py-12 text-center">
                  <h2 className="text-sm font-semibold text-[#0D1B2D]">Belum ada dataset</h2>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Impor CSV, tempel tautan Google Spreadsheet hasil Google Form, atau muat dataset demo untuk mulai menganalisis.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={() => onPanelChange('sheet')}
                      className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>Impor Link Google Sheet</span>
                    </button>
                    <button
                      type="button"
                      disabled={isImporting || (!demoDataset && !demoError)}
                      onClick={handleLoadDemo}
                      className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span>Muat Demo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      <DatasetDrawer
        isOpen={openPanel === 'dataset'}
        onClose={() => onPanelChange(null)}
        dataset={rows}
        datasetName={datasetName}
      />

      {openPanel === 'sheet' && (
        <GoogleSheetModal
          analysisConfig={analysisConfig}
          csvTemplate={csvTemplate}
          initialUrl={dataset?.sheetConfig?.url ?? ''}
          initialName={dataset?.sheetConfig?.datasetName ?? ''}
          existingCustomDatasetName={hasUnsavedImportedDataset ? datasetName : ''}
          onClose={() => onPanelChange(null)}
          onApplyDataset={handleApplyGoogleSheet}
        />
      )}

      <ConfirmModal
        isOpen={openPanel === 'confirm-demo'}
        icon={Database}
        title="Ganti dataset impor dengan Data Demo?"
        description={(
          <>
            Dataset aktif{' '}
            <span className="font-medium text-slate-800">
              {datasetName} ({rows.length} baris)
            </span>{' '}
            {dataset?.sheetConfig
              ? 'beserta tautan Google Sheet yang sedang terhubung '
              : ''}
            akan digantikan oleh dataset demo.
          </>
        )}
        closeLabel="Tutup konfirmasi muat demo"
        confirmLabel="Ya, Muat Demo"
        onCancel={() => onPanelChange(null)}
        onConfirm={applyLoadDemo}
      />

      <ConfirmModal
        isOpen={openPanel === 'confirm-csv' && Boolean(pendingCsvImport)}
        icon={FileUp}
        title="Gantikan dataset aktif dengan file CSV?"
        description={
          pendingCsvImport ? (
            <>
              File{' '}
              <span className="font-medium text-slate-800">
                {pendingCsvImport.fileName} ({pendingCsvImport.result.meta.validRows} baris)
              </span>{' '}
              siap dimuat dan akan menggantikan{' '}
              <span className="font-medium text-slate-800">{datasetName}</span>
              {dataset?.sheetConfig ? ' serta memutuskan tautan Google Sheet saat ini' : ''}.
            </>
          ) : null
        }
        closeLabel="Tutup konfirmasi ganti CSV"
        confirmLabel="Ya, Gantikan"
        onCancel={handleCancelCsvReplace}
        onConfirm={handleConfirmCsvReplace}
      />

      <ConfirmModal
        isOpen={openPanel === 'clear'}
        icon={Trash2}
        title="Kosongkan dataset aktif?"
        description={(
          <>
            Data{' '}
            <span className="font-medium text-slate-800">
              {datasetName} ({rows.length} baris)
            </span>{' '}
            akan dihapus dari ruang kerja.{' '}
            {dataset?.isDemo
              ? 'Anda dapat memuat ulang dataset demo kapan saja.'
              : 'Anda perlu mengimpor ulang CSV atau Google Sheet jika ingin menganalisisnya kembali.'}
          </>
        )}
        closeLabel="Tutup konfirmasi kosongkan dataset"
        confirmLabel="Ya, Kosongkan"
        onCancel={() => onPanelChange(null)}
        onConfirm={handleClearDataset}
      />

      <LogoutConfirmModal
        isOpen={openPanel === 'logout'}
        isLoggingOut={isSigningOut}
        accountLabel={authUser.displayLabel}
        onCancel={() => onPanelChange(null)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}

export default DashboardWorkspace;
