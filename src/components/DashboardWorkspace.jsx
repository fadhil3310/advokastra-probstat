import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileUp,
  Link2,
  RotateCcw,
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
import SettingsView from './dashboard/SettingsView';
import useReportSummaries from '../hooks/useReportSummaries';
import { loadAccountDataset, saveAccountDataset } from '../services/firestoreService';
import { downloadCSVTemplate, parseAspirasiCSV } from '../utils/csvHelper';
import {
  fetchGoogleSheetCsv,
  USE_DEFAULT_COLUMN,
  validateAndConvertSheetRows,
} from '../utils/googleSheetHelper';

const ANALYSIS_VIEWS = {
  dataset: DatasetExplorerView,
  proportion: ProportionView,
  chisquare: ChiSquareView,
  regression: RegressionView,
  poisson: PoissonView,
};

const EMPTY_ROWS = [];

function accountDatasetError(error) {
  if (error?.code === 'permission-denied') {
    return 'Akses dataset akun ditolak. Periksa aturan Cloud Firestore.';
  }
  if (error?.code === 'unavailable') {
    return 'Cloud Firestore tidak dapat dijangkau. Periksa koneksi lalu coba lagi.';
  }
  return error?.message || 'Dataset akun gagal diproses.';
}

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
  const [savedDataset, setSavedDataset] = useState(undefined);
  const [sheetDataset, setSheetDataset] = useState(null);
  const [datasetSource, setDatasetSource] = useState('account');
  const [loadError, setLoadError] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [importMessage, setImportMessage] = useState(null);
  const [pendingCsvImport, setPendingCsvImport] = useState(null);
  const [notification, setNotification] = useState(null);
  const [llmSettings, setLlmSettings] = useState(null);
  const [reportFilters, setReportFilters] = useState({ category: null, prodi: '' });
  const sessionRef = useRef(null);

  const { uid } = authUser;
  const reportSummaries = useReportSummaries(uid);
  const { analysisConfig, csvTemplate } = applicationConfig;
  const isLoadingDataset = savedDataset === undefined && loadError === null;
  const isImporting = importMessage !== null;
  const isImportDisabled = isImporting || isLoadingDataset || isSigningOut;

  let dataset = null;
  if (datasetSource === 'demo') {
    dataset = demoDataset;
  } else if (datasetSource === 'sheet') {
    dataset = sheetDataset;
  } else if (datasetSource === 'account') {
    dataset = savedDataset;
  }

  const rows = dataset?.rows ?? EMPTY_ROWS;
  const datasetName =
    datasetSource === 'demo'
      ? `Demo · ${demoDataset?.name ?? 'Default'}`
      : dataset?.name ?? 'Belum ada dataset';
  const AnalysisView = ANALYSIS_VIEWS[activeTab];
  const isSettings = activeTab === 'settings';
  const hasTemporarySheet = datasetSource === 'sheet' && Boolean(sheetDataset);

  useEffect(() => {
    const session = new AbortController();
    sessionRef.current = session;
    loadAccountDataset(uid, session.signal)
      .then((saved) => {
        if (!session.signal.aborted) setSavedDataset(saved);
      })
      .catch((error) => {
        if (!session.signal.aborted) setLoadError(accountDatasetError(error));
      });
    return () => session.abort();
  }, [uid, loadAttempt]);

  // Peringatkan hanya jika data Google Sheet sementara di memori tab belum tergantikan
  useEffect(() => {
    if (!hasTemporarySheet) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasTemporarySheet]);

  const contextLabel = useMemo(() => {
    if (rows.length === 0) return '';
    const weeks = new Set(rows.map((row) => row.minggu_ke)).size;
    const prodis = new Set(rows.map((row) => row.prodi)).size;
    return `Periode: ${weeks} Minggu · ${prodis} Prodi`;
  }, [rows]);

  const commitCsvImport = async (fileName, result, signal) => {
    if (!signal || signal.aborted) return;
    setImportMessage('Menyimpan dataset ke akun...');
    try {
      const imported = { rows: result.data, name: fileName };
      await saveAccountDataset(uid, imported, signal);
      if (signal.aborted) return;
      setSavedDataset(imported);
      setSheetDataset(null);
      setDatasetSource('account');
      setLoadError(null);
      setPendingCsvImport(null);
      onPanelChange(null);
      setNotification({
        type: 'success',
        title: `Berhasil mengimpor "${fileName}"`,
        details: [
          `${result.meta.validRows} baris disimpan ke akun Anda (delimiter "${result.meta.delimiter}").`,
          ...result.warnings,
        ],
      });
    } catch (error) {
      if (signal.aborted) return;
      setNotification({
        type: 'error',
        title: `Gagal mengimpor "${fileName}"`,
        details: [accountDatasetError(error)],
      });
    } finally {
      if (!signal.aborted) setImportMessage(null);
    }
  };

  const handleImportCSV = async (file) => {
    const signal = sessionRef.current?.signal;
    if (isImportDisabled || !signal || signal.aborted) return;

    setImportMessage('Memproses file CSV...');
    let parsedForConfirm = null;
    let readyResult = null;
    try {
      const result = await parseAspirasiCSV(file, {
        domains: analysisConfig.domains,
        requiredColumns: csvTemplate.requiredColumns,
        pendingStatus: analysisConfig.semantics.pendingStatus,
      });
      if (signal.aborted) return;

      if (!result.success) {
        setNotification({
          type: 'error',
          title: `Gagal memvalidasi CSV "${file.name}"`,
          details: result.errors,
        });
        return;
      }

      const needsConfirmation =
        hasTemporarySheet || Boolean(savedDataset && savedDataset.rows?.length > 0);
      if (needsConfirmation) {
        parsedForConfirm = { fileName: file.name, result };
        return;
      }
      readyResult = result;
    } catch (error) {
      if (signal.aborted) return;
      setNotification({
        type: 'error',
        title: `Gagal mengimpor "${file.name}"`,
        details: [accountDatasetError(error)],
      });
    } finally {
      if (!signal.aborted) {
        if (!readyResult) setImportMessage(null);
        if (parsedForConfirm) {
          setPendingCsvImport(parsedForConfirm);
          onPanelChange('confirm-csv');
        }
      }
    }

    if (readyResult && !signal.aborted) {
      await commitCsvImport(file.name, readyResult, signal);
    }
  };

  const handleCancelCsvReplace = () => {
    setPendingCsvImport(null);
    onPanelChange(null);
  };

  const handleConfirmCsvReplace = async () => {
    const signal = sessionRef.current?.signal;
    if (!pendingCsvImport || !signal || signal.aborted) return;
    const { fileName, result } = pendingCsvImport;
    setPendingCsvImport(null);
    onPanelChange(null);
    await commitCsvImport(fileName, result, signal);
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

    setSheetDataset(null);
    setDatasetSource('demo');
    setNotification(null);
    onPanelChange(null);
  };

  const handleLoadDemo = () => {
    if (!demoDataset) {
      applyLoadDemo();
      return;
    }
    if (hasTemporarySheet) {
      onPanelChange('confirm-demo');
      return;
    }
    applyLoadDemo();
  };

  const applyRestoreDataset = () => {
    setSheetDataset(null);
    setDatasetSource('account');
    setNotification(null);
    onPanelChange(null);
    if (loadError) {
      setLoadError(null);
      setLoadAttempt((attempt) => attempt + 1);
    }
  };

  const handleRestoreDataset = () => {
    if (hasTemporarySheet) {
      onPanelChange('confirm-restore');
      return;
    }
    applyRestoreDataset();
  };

  const handleClearDataset = () => {
    setSheetDataset(null);
    setDatasetSource('empty');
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
    setSheetDataset({ rows: sheetRows, name, sheetConfig });
    setDatasetSource('sheet');
    onPanelChange(null);
    setNotification({
      type: 'success',
      title: `Berhasil memuat "${name}" dari Google Spreadsheet`,
      details: [
        `${meta?.validRows ?? sheetRows.length} baris valid diterima sementara di tab ini (dataset tersimpan di akun tidak ditimpa).`,
        ...adjustments.slice(0, 2),
        ...warnings,
      ],
    });
  };

  const handleRefreshSheet = async () => {
    const sheetConfig = sheetDataset?.sheetConfig;
    const signal = sessionRef.current?.signal;
    if (!sheetConfig || isImportDisabled || !signal || signal.aborted) return;

    setImportMessage('Menyinkronkan Google Spreadsheet...');
    try {
      const fetched = await fetchGoogleSheetCsv(sheetConfig.url, { gid: sheetConfig.gid });
      if (signal.aborted) return;

      const missingMappedHeaders = Object.values(sheetConfig.mapping ?? {}).filter(
        (header) =>
          header &&
          header !== USE_DEFAULT_COLUMN &&
          !fetched.headers.includes(header)
      );

      if (missingMappedHeaders.length > 0) {
        setNotification({
          type: 'error',
          title: `Sinkronisasi "${sheetDataset.name}" ditolak — struktur kolom berubah`,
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
      if (signal.aborted) return;

      if (parseResult.success) {
        setSheetDataset((prev) =>
          prev ? { ...prev, rows: parseResult.data } : prev
        );
        setNotification({
          type: 'success',
          title: `Sinkronisasi "${sheetDataset.name}" berhasil`,
          details: [
            `${parseResult.meta.validRows} baris terbaru valid & diterima dari Google Spreadsheet.`,
            ...parseResult.warnings,
          ],
        });
      } else {
        setNotification({
          type: 'error',
          title: `Sinkronisasi "${sheetDataset.name}" ditolak — data tidak layak`,
          details: [
            ...parseResult.errors.slice(0, 3),
            'Data sebelumnya tetap dipertahankan. Perbaiki isi Sheet atau buka Link Sheet untuk meninjau.',
          ],
        });
      }
    } catch (error) {
      if (signal.aborted) return;
      setNotification({
        type: 'error',
        title: 'Gagal menyinkronkan Google Spreadsheet',
        details: [error?.message || 'Spreadsheet tidak dapat diakses saat ini.'],
      });
    } finally {
      if (!signal.aborted) setImportMessage(null);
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
      <TopProgressBar active={isImporting} message={importMessage} />
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        onBackToLanding={onBackToLanding}
        onLogout={() => onPanelChange('logout')}
        onImportCSV={handleImportCSV}
        onOpenSheetModal={() => onPanelChange('sheet')}
        onRefreshSheet={hasTemporarySheet && sheetDataset?.sheetConfig ? handleRefreshSheet : undefined}
        isImporting={isImporting}
        isImportDisabled={isImportDisabled}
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
            showDatasetActions={!isSettings}
            contextLabel={contextLabel}
            isImporting={isImporting}
            isImportDisabled={isImportDisabled}
            isDemoLoading={!demoDataset && !demoError}
            onOpenMobileNav={() => onPanelChange('navigation')}
            onImportCSV={handleImportCSV}
            onOpenSheetModal={() => onPanelChange('sheet')}
            onRefreshSheet={hasTemporarySheet && sheetDataset?.sheetConfig ? handleRefreshSheet : undefined}
            onDownloadTemplate={handleDownloadTemplate}
            onLoadDemo={datasetSource === 'demo' ? undefined : handleLoadDemo}
            onRestoreDataset={
              datasetSource !== 'account' && (savedDataset || loadError)
                ? handleRestoreDataset
                : undefined
            }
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
              {isSettings ? (
                <SettingsView settings={llmSettings} onSave={setLlmSettings} />
              ) : dataset && activeTab === 'overview' ? (
                <OverviewView
                  dataset={rows}
                  analysisConfig={analysisConfig}
                  reportFilters={reportFilters}
                  onReportFiltersChange={setReportFilters}
                  reportSummaries={reportSummaries}
                  llmSettings={llmSettings}
                  onOpenSettings={() => onSelectTab('settings')}
                />
              ) : dataset ? (
                <AnalysisView dataset={rows} datasetName={datasetName} analysisConfig={analysisConfig} />
              ) : datasetSource === 'account' && isLoadingDataset ? (
                <p role="status" className="dash-card-subtle rounded-xl px-6 py-12 text-center text-sm text-slate-600">
                  Memuat dataset akun...
                </p>
              ) : datasetSource === 'account' && loadError ? (
                <div className="dash-card-subtle rounded-xl px-6 py-12 text-center">
                  <h2 className="text-sm font-semibold text-[#0D1B2D]">Dataset akun belum dapat dimuat</h2>
                  <p role="alert" className="mt-2 text-sm text-slate-600">{loadError}</p>
                  <button
                    type="button"
                    onClick={handleRestoreDataset}
                    disabled={isImporting}
                    className="glass-button glass-button-light glass-button-sm mt-4 cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : (
                <div className="dash-card-subtle rounded-xl px-6 py-12 text-center">
                  <h2 className="text-sm font-semibold text-[#0D1B2D]">Belum ada dataset</h2>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Impor CSV untuk menyimpan dan menganalisis data Anda, tempel tautan Google Spreadsheet, atau muat dataset demo untuk mencoba dasbor.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      disabled={isImportDisabled}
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
          initialUrl={sheetDataset?.sheetConfig?.url ?? ''}
          initialName={sheetDataset?.sheetConfig?.datasetName ?? ''}
          existingCustomDatasetName={hasTemporarySheet ? sheetDataset.name : ''}
          onClose={() => onPanelChange(null)}
          onApplyDataset={handleApplyGoogleSheet}
        />
      )}

      <ConfirmModal
        isOpen={openPanel === 'confirm-demo'}
        icon={Database}
        title="Ganti Google Sheet sementara dengan Data Demo?"
        description={(
          <>
            Data sementara{' '}
            <span className="font-medium text-slate-800">
              {datasetName} ({rows.length} baris)
            </span>{' '}
            beserta pemetaan Google Sheet-nya akan ditutup dari tampilan dan digantikan oleh dataset demo.
          </>
        )}
        closeLabel="Tutup konfirmasi muat demo"
        confirmLabel="Ya, Muat Demo"
        onCancel={() => onPanelChange(null)}
        onConfirm={applyLoadDemo}
      />

      <ConfirmModal
        isOpen={openPanel === 'confirm-restore'}
        icon={RotateCcw}
        title="Beralih ke Dataset Akun tersimpan?"
        description={(
          <>
            Data Google Sheet sementara{' '}
            <span className="font-medium text-slate-800">
              {datasetName} ({rows.length} baris)
            </span>{' '}
            di tab ini akan ditutup untuk memulihkan dataset tersimpan di akun Anda.
          </>
        )}
        closeLabel="Tutup konfirmasi pulihkan dataset akun"
        confirmLabel="Ya, Pulihkan Dataset Akun"
        onCancel={() => onPanelChange(null)}
        onConfirm={applyRestoreDataset}
      />

      <ConfirmModal
        isOpen={openPanel === 'confirm-csv' && Boolean(pendingCsvImport)}
        icon={FileUp}
        title="Simpan CSV & gantikan dataset aktif?"
        description={
          pendingCsvImport ? (
            <>
              File{' '}
              <span className="font-medium text-slate-800">
                {pendingCsvImport.fileName} ({pendingCsvImport.result.meta.validRows} baris)
              </span>{' '}
              siap disimpan ke akun Anda
              {savedDataset ? (
                <>
                  {' '}dan menggantikan dataset akun sebelumnya (
                  <span className="font-medium text-slate-800">{savedDataset.name}</span>)
                </>
              ) : null}
              {hasTemporarySheet ? (
                <>
                  {' '}serta menutup tautan Google Sheet sementara (
                  <span className="font-medium text-slate-800">{sheetDataset.name}</span>)
                </>
              ) : null}
              .
            </>
          ) : null
        }
        closeLabel="Tutup konfirmasi ganti CSV"
        confirmLabel="Ya, Simpan & Gantikan"
        onCancel={handleCancelCsvReplace}
        onConfirm={handleConfirmCsvReplace}
      />

      <ConfirmModal
        isOpen={openPanel === 'clear'}
        icon={Trash2}
        title="Kosongkan tampilan dataset aktif?"
        description={(
          <>
            Tampilan{' '}
            <span className="font-medium text-slate-800">
              {datasetName} ({rows.length} baris)
            </span>{' '}
            akan dikosongkan.{' '}
            {datasetSource === 'sheet'
              ? 'Data Google Sheet sementara di tab ini akan dihapus dari memori.'
              : datasetSource === 'demo'
                ? 'Anda dapat memuat ulang dataset demo kapan saja.'
                : 'Dataset yang sudah tersimpan di akun tetap dapat dimuat kembali lewat tombol Dataset Akun.'}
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
