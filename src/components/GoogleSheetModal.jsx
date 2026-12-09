import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Link2,
  Loader2,
  X,
} from 'lucide-react';
import { triggerCsvDownload } from '../utils/csvHelper';
import {
  fetchGoogleSheetCsv,
  inferPreferMonthFirst,
  parseGoogleSheetUrl,
  suggestSheetColumnMapping,
  USE_DEFAULT_COLUMN,
  validateAndConvertSheetRows,
} from '../utils/googleSheetHelper';

const FIELD_LABELS = {
  id: 'ID Laporan',
  tanggal: 'Tanggal / Timestamp',
  minggu_ke: 'Minggu Ke',
  prodi: 'Program Studi',
  angkatan: 'Angkatan',
  kategori: 'Kategori Aspirasi',
  deskripsi: 'Deskripsi Aspirasi',
  urgensi: 'Tingkat Urgensi',
  status: 'Status Penanganan',
  durasi_hari: 'Durasi (Hari)',
};

/**
 * Modal untuk mengimpor dan memetakan data dari link Google Spreadsheet (termasuk respons Google Form).
 */
function GoogleSheetModal({
  analysisConfig,
  csvTemplate,
  initialUrl = '',
  initialName = '',
  onClose,
  onApplyDataset,
}) {
  const statusOptions = useMemo(
    () => analysisConfig?.domains?.status ?? [],
    [analysisConfig]
  );
  const urgencyOptions = useMemo(
    () => analysisConfig?.domains?.urgensi ?? [],
    [analysisConfig]
  );
  const defaultPendingStatus = analysisConfig?.semantics?.pendingStatus ?? '';

  const [sheetUrl, setSheetUrl] = useState(initialUrl);
  const [datasetLabel, setDatasetLabel] = useState(initialName);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [rawSheet, setRawSheet] = useState(null);
  const [mapping, setMapping] = useState({});
  const [defaultValues, setDefaultValues] = useState(() => ({
    status: defaultPendingStatus || statusOptions[0] || '',
    urgensi: urgencyOptions[1] || urgencyOptions[0] || '',
  }));
  const [preferMonthFirst, setPreferMonthFirst] = useState(false);
  const [previewState, setPreviewState] = useState({
    isValidating: false,
    csvText: '',
    parseResult: null,
  });

  const validationSeqRef = useRef(0);

  const requiredColumns = useMemo(
    () => csvTemplate?.requiredColumns ?? [],
    [csvTemplate]
  );
  const targetColumns = useMemo(
    () => csvTemplate?.columns ?? [],
    [csvTemplate]
  );
  const requiredSet = useMemo(() => new Set(requiredColumns), [requiredColumns]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isFetching) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFetching, onClose]);

  const runPreviewValidation = async (
    sheetData,
    nextMapping,
    nextDefaults,
    nextPreferMdy
  ) => {
    if (!sheetData) return;
    const token = ++validationSeqRef.current;
    setPreviewState((prev) => ({ ...prev, isValidating: true }));

    try {
      const { csvText, parseResult } = await validateAndConvertSheetRows({
        rows: sheetData.rows,
        mapping: nextMapping,
        defaultValues: nextDefaults,
        analysisConfig,
        csvTemplate,
        preferMonthFirst: nextPreferMdy,
      });
      if (validationSeqRef.current === token) {
        setPreviewState({ isValidating: false, csvText, parseResult });
      }
    } catch (error) {
      if (validationSeqRef.current === token) {
        setPreviewState({
          isValidating: false,
          csvText: '',
          parseResult: {
            success: false,
            data: [],
            errors: [error?.message || 'Gagal memproses baris Google Spreadsheet.'],
            warnings: [],
            meta: { totalRows: sheetData.rows.length, validRows: 0 },
          },
        });
      }
    }
  };

  const urlCheck = sheetUrl.trim() ? parseGoogleSheetUrl(sheetUrl) : null;

  const handleFetchSheet = async (event) => {
    event.preventDefault();
    if (isFetching) return;

    setFetchError(null);
    setIsFetching(true);
    try {
      const fetched = await fetchGoogleSheetCsv(sheetUrl);
      const suggestedMapping = suggestSheetColumnMapping(
        fetched.headers,
        targetColumns,
        requiredColumns
      );
      const inferredMonthFirst = inferPreferMonthFirst(
        fetched.rows,
        suggestedMapping.tanggal
      );

      setRawSheet(fetched);
      setMapping(suggestedMapping);
      setPreferMonthFirst(inferredMonthFirst);
      if (!datasetLabel.trim()) {
        setDatasetLabel(fetched.parsedUrl.shortLabel || 'Google Sheet');
      }

      await runPreviewValidation(
        fetched,
        suggestedMapping,
        defaultValues,
        inferredMonthFirst
      );
    } catch (error) {
      setRawSheet(null);
      setPreviewState({ isValidating: false, csvText: '', parseResult: null });
      setFetchError(error?.message || 'Gagal mengambil data dari Google Spreadsheet.');
    } finally {
      setIsFetching(false);
    }
  };

  const handleMappingChange = (field, value) => {
    const nextMapping = { ...mapping, [field]: value };
    setMapping(nextMapping);
    runPreviewValidation(rawSheet, nextMapping, defaultValues, preferMonthFirst);
  };

  const handleDefaultValueChange = (field, value) => {
    const nextDefaults = { ...defaultValues, [field]: value };
    setDefaultValues(nextDefaults);
    runPreviewValidation(rawSheet, mapping, nextDefaults, preferMonthFirst);
  };

  const handleDateOrderChange = (preferMdy) => {
    setPreferMonthFirst(preferMdy);
    runPreviewValidation(rawSheet, mapping, defaultValues, preferMdy);
  };

  const handleConfirmImport = () => {
    if (!rawSheet || !previewState.parseResult?.success) return;
    const finalName =
      datasetLabel.trim() || rawSheet.parsedUrl.shortLabel || 'Google Sheet';

    onApplyDataset({
      rows: previewState.parseResult.data,
      name: finalName,
      meta: previewState.parseResult.meta,
      warnings: previewState.parseResult.warnings,
      sheetConfig: {
        url: sheetUrl.trim(),
        datasetName: finalName,
        gid: rawSheet.parsedUrl.gid ?? null,
        mapping,
        defaultValues,
        preferMonthFirst,
      },
    });
  };

  const handleDownloadNormalizedCsv = () => {
    if (!previewState.parseResult?.success || !previewState.csvText) return;
    const safeSlug = (datasetLabel.trim() || 'google_sheet')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    triggerCsvDownload(previewState.csvText, `aspirasi_${safeSlug || 'sheet'}.csv`);
  };

  const previewRows = previewState.parseResult?.data?.slice(0, 3) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gsheet-dialog-title"
    >
      <div
        className="animate-overlay-in fixed inset-0 bg-slate-950/30 backdrop-blur-[3px]"
        onClick={() => {
          if (!isFetching) onClose();
        }}
        aria-hidden="true"
      />

      <div className="animate-page-enter glass-card relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl">
        {/* Header Modal */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/55 px-5 py-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-3">
            <div className="glass-card-subtle relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
              <FileSpreadsheet className="h-4 w-4 text-[#0D9488]" />
              <span
                className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-[#F97316]"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="gsheet-dialog-title"
                className="truncate text-sm font-semibold text-[#0D1B2D]"
              >
                Impor Link Google Spreadsheet
              </h2>
              <p className="truncate text-[11px] text-slate-500">
                Hubungkan Sheet respons Google Form dan olah otomatis ke format standar CSV.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isFetching}
            onClick={onClose}
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:text-[#0D1B2D] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Tutup dialog Google Sheet"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Konten Scrollable */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Langkah 1: Input Link */}
          <form onSubmit={handleFetchSheet} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label
                  htmlFor="gsheet-url-input"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Link Google Spreadsheet
                </label>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    id="gsheet-url-input"
                    type="url"
                    required
                    disabled={isFetching}
                    value={sheetUrl}
                    onChange={(e) => {
                      setSheetUrl(e.target.value);
                      setFetchError(null);
                    }}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="dash-input h-9 w-full rounded-lg pr-3 pl-8 text-xs placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="gsheet-label-input"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Label Dataset (Opsional)
                </label>
                <input
                  id="gsheet-label-input"
                  type="text"
                  disabled={isFetching}
                  value={datasetLabel}
                  onChange={(e) => setDatasetLabel(e.target.value)}
                  placeholder="Respon Form Nov"
                  className="dash-input h-9 w-full rounded-lg px-3 text-xs placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span>
                  Akses Sheet harus diset{' '}
                  <strong className="font-medium text-slate-700">
                    Siapa saja yang memiliki link (Viewer)
                  </strong>
                  .
                </span>
                {urlCheck?.valid && urlCheck.gid && (
                  <span className="glass-chip rounded px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                    gid={urlCheck.gid}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isFetching || !sheetUrl.trim()}
                className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isFetching ? 'Mengambil Data...' : rawSheet ? 'Ambil Ulang' : 'Ambil Data'}</span>
              </button>
            </div>
          </form>

          {fetchError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="leading-relaxed">{fetchError}</p>
            </div>
          )}

          {/* Langkah 2: Pemetaan Kolom & Pratinjau */}
          {rawSheet && (
            <div className="space-y-4 border-t border-slate-200/70 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#0D1B2D]">
                    Pemetaan Kolom ke Format CSV
                  </span>
                  <span className="glass-chip rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-slate-700">
                    {rawSheet.rows.length} baris · {rawSheet.headers.length} kolom
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="gsheet-date-order"
                    className="text-[11px] font-medium text-slate-500"
                  >
                    Urutan Tanggal:
                  </label>
                  <select
                    id="gsheet-date-order"
                    value={preferMonthFirst ? 'mdy' : 'dmy'}
                    onChange={(e) => handleDateOrderChange(e.target.value === 'mdy')}
                    className="dash-input h-7 rounded-md px-2 text-[11px]"
                  >
                    <option value="mdy">MM/DD/YYYY (Google Form)</option>
                    <option value="dmy">DD/MM/YYYY (Indonesia)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {targetColumns.map((field) => {
                  const isRequired = requiredSet.has(field);
                  const supportsDefault = field === 'status' || field === 'urgensi';
                  const mappedValue = mapping[field] ?? '';
                  const isUsingDefault = mappedValue === USE_DEFAULT_COLUMN;
                  const domainDefaultOptions =
                    field === 'status' ? statusOptions : urgencyOptions;

                  return (
                    <div
                      key={field}
                      className="dash-card-subtle rounded-xl p-3"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`map-${field}`}
                          className="text-[11px] font-semibold text-[#0D1B2D]"
                        >
                          {FIELD_LABELS[field] || field}
                          {isRequired && (
                            <span className="ml-0.5 text-[#F97316]" title="Wajib">*</span>
                          )}
                        </label>
                        <span className="font-mono text-[10px] text-slate-400">
                          {field}
                        </span>
                      </div>

                      <select
                        id={`map-${field}`}
                        value={mappedValue}
                        onChange={(e) => handleMappingChange(field, e.target.value)}
                        className="dash-input h-8 w-full rounded-lg px-2.5 text-xs"
                      >
                        <option value="">
                          {isRequired && !supportsDefault
                            ? '— Pilih kolom sumber —'
                            : '— Kosongkan / Otomatis —'}
                        </option>
                        {supportsDefault && (
                          <option value={USE_DEFAULT_COLUMN}>
                            — Gunakan Nilai Default —
                          </option>
                        )}
                        {rawSheet.headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>

                      {supportsDefault && isUsingDefault && domainDefaultOptions.length > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="shrink-0 text-[10px] text-slate-500">
                            Default:
                          </span>
                          <select
                            aria-label={`Nilai default untuk ${field}`}
                            value={defaultValues[field] ?? ''}
                            onChange={(e) => handleDefaultValueChange(field, e.target.value)}
                            className="dash-input h-7 flex-1 rounded-md px-2 text-[11px]"
                          >
                            {domainDefaultOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Status Validasi & Pratinjau Baris */}
              {previewState.parseResult && (
                <div className="space-y-2.5">
                  {previewState.parseResult.success ? (
                    <div className="dash-insight flex items-start gap-2.5 rounded-xl border-l-[#0D9488] px-3.5 py-2.5 text-xs text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                      <div>
                        <p className="font-medium text-[#0D1B2D]">
                          Siap dimuat: {previewState.parseResult.meta.validRows} baris valid telah disesuaikan ke format standar aplikasi.
                        </p>
                        {previewState.parseResult.warnings?.length > 0 && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {previewState.parseResult.warnings[0]}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="dash-insight flex items-start gap-2.5 rounded-xl border-l-[#F97316] px-3.5 py-2.5 text-xs text-slate-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F97316]" />
                      <div className="space-y-0.5">
                        <p className="font-medium text-[#0D1B2D]">
                          Periksa pemetaan kolom sebelum memuat data:
                        </p>
                        <ul className="list-inside list-disc text-[11px] text-slate-600">
                          {previewState.parseResult.errors.slice(0, 3).map((err, idx) => (
                            <li key={idx}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {previewRows.length > 0 && (
                    <div className="dash-card overflow-hidden rounded-xl">
                      <div className="flex items-center justify-between border-b border-slate-200/70 bg-slate-100/50 px-3.5 py-2">
                        <span className="text-[11px] font-medium text-slate-600">
                          Pratinjau Hasil Olahan (3 baris pertama)
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          format standar CSV
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-[11px]">
                          <thead className="border-b border-slate-200/70 bg-slate-50/75 text-slate-500">
                            <tr>
                              <th className="px-3 py-2">Tanggal</th>
                              <th className="px-2.5 py-2 text-right">Mg</th>
                              <th className="px-3 py-2">Prodi</th>
                              <th className="px-2.5 py-2">Angkatan</th>
                              <th className="px-3 py-2">Kategori</th>
                              <th className="px-3 py-2">Urgensi</th>
                              <th className="px-3 py-2">Status</th>
                              <th className="px-3 py-2">Deskripsi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/50">
                            {previewRows.map((row) => (
                              <tr key={row.id}>
                                <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums text-slate-700">
                                  {row.tanggal}
                                </td>
                                <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums text-slate-600">
                                  {row.minggu_ke}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2 font-medium text-[#0D1B2D]">
                                  {row.prodi}
                                </td>
                                <td className="whitespace-nowrap px-2.5 py-2 font-mono tabular-nums text-slate-600">
                                  {row.angkatan}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                                  {row.kategori}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                                  {row.urgensi}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                                  {row.status}
                                </td>
                                <td className="max-w-44 truncate px-3 py-2 text-slate-600">
                                  {row.deskripsi || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-white/60 px-5 py-3.5 backdrop-blur-sm">
          <div>
            {previewState.parseResult?.success && (
              <button
                type="button"
                onClick={handleDownloadNormalizedCsv}
                className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-700"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                <span>Unduh CSV Terstandar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isFetching}
              onClick={onClose}
              className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center justify-center rounded-lg px-3 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="button"
              disabled={
                isFetching ||
                previewState.isValidating ||
                !previewState.parseResult?.success
              }
              onClick={handleConfirmImport}
              className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-55"
            >
              <span>Muat ke Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GoogleSheetModal;
