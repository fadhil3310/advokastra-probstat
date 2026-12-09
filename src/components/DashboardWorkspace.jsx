import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import DatasetDrawer from './DatasetDrawer';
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
  const [notification, setNotification] = useState(null);

  const { analysisConfig, csvTemplate } = applicationConfig;
  const rows = dataset?.rows ?? EMPTY_ROWS;
  const datasetName = dataset?.name ?? 'Belum ada dataset';
  const AnalysisView = ANALYSIS_VIEWS[activeTab];

  const contextLabel = useMemo(() => {
    if (rows.length === 0) return '';
    const weeks = new Set(rows.map((row) => row.minggu_ke)).size;
    const prodis = new Set(rows.map((row) => row.prodi)).size;
    return `Periode: ${weeks} Minggu · ${prodis} Prodi`;
  }, [rows]);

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
        setDataset({ rows: result.data, name: file.name });
        setNotification({
          type: 'success',
          title: `Berhasil mengimpor "${file.name}"`,
          details: [
            `${result.meta.validRows} baris valid dimuat (delimiter "${result.meta.delimiter}").`,
            ...result.warnings,
          ],
        });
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

  const handleLoadDemo = () => {
    if (!demoDataset) {
      setNotification({
        type: 'error',
        title: 'Dataset demo belum dapat dimuat',
        details: [demoError],
      });
      return;
    }

    setDataset({ name: `Demo · ${demoDataset.name}`, rows: demoDataset.rows, isDemo: true });
    setNotification(null);
  };

  const handleClearDataset = () => {
    setDataset(null);
    setNotification(null);
    onPanelChange(null);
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
      <TopProgressBar active={isImporting} message={isImporting ? 'Memproses file CSV...' : null} />
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        onBackToLanding={onBackToLanding}
        onLogout={() => onPanelChange('logout')}
        onImportCSV={handleImportCSV}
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
            onDownloadTemplate={handleDownloadTemplate}
            onLoadDemo={dataset?.isDemo ? undefined : handleLoadDemo}
            onClearDataset={dataset ? handleClearDataset : undefined}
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
                  <p className="mt-2 text-sm text-slate-600">
                    Impor CSV untuk menganalisis data Anda, atau pilih Muat Demo untuk mencoba dasbor.
                  </p>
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
