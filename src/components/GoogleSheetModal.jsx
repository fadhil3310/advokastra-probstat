import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Link2,
  Loader2,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { triggerCsvDownload } from '../utils/csvHelper';
import ConfirmModal from './ConfirmModal';
import {
  evaluateSheetSubmission,
  fetchGoogleSheetCsv,
  FIELD_DISPLAY_NAMES,
  inferPreferMonthFirst,
  inspectSheetColumnMapping,
  parseGoogleSheetUrl,
  SHEET_WORKFLOW_STATES,
  USE_DEFAULT_COLUMN,
} from '../utils/googleSheetHelper';

const WORKFLOW_BADGES = {
  [SHEET_WORKFLOW_STATES.IDLE]: {
    label: 'Menunggu Tautan',
    pillClass: 'border-slate-200/90 bg-white/80 text-slate-600',
    dotClass: 'bg-slate-400',
  },
  [SHEET_WORKFLOW_STATES.FETCHING]: {
    label: 'Mengambil Data',
    pillClass: 'border-sky-200 bg-sky-50/90 text-sky-700',
    dotClass: 'bg-sky-500 animate-pulse',
  },
  [SHEET_WORKFLOW_STATES.REJECTED_ACCESS]: {
    label: 'Ditolak · Akses',
    pillClass: 'border-red-200 bg-red-50/90 text-red-700',
    dotClass: 'bg-red-500',
  },
  [SHEET_WORKFLOW_STATES.VALIDATING]: {
    label: 'Memeriksa Data',
    pillClass: 'border-slate-200 bg-slate-100/90 text-slate-700',
    dotClass: 'bg-[#F97316] animate-pulse',
  },
  [SHEET_WORKFLOW_STATES.NEEDS_REVIEW]: {
    label: 'Perlu Penyesuaian',
    pillClass: 'border-amber-200 bg-amber-50/90 text-amber-800',
    dotClass: 'bg-[#F97316]',
  },
  [SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE]: {
    label: 'Ditolak · Tidak Layak',
    pillClass: 'border-red-200 bg-red-50/95 text-red-700',
    dotClass: 'bg-red-600',
  },
  [SHEET_WORKFLOW_STATES.ACCEPTED_READY]: {
    label: 'Diterima · Siap Dimuat',
    pillClass: 'border-teal-200 bg-teal-50/90 text-teal-700',
    dotClass: 'bg-[#0D9488]',
  },
};

const FIELD_BADGE_TONES = {
  teal: 'border-teal-200/90 bg-teal-50/90 text-teal-700',
  sky: 'border-sky-200/90 bg-sky-50/90 text-sky-700',
  amber: 'border-amber-200/90 bg-amber-50/90 text-amber-800',
  red: 'border-red-200/90 bg-red-50/95 text-red-700',
  slate: 'border-slate-200/80 bg-slate-100/80 text-slate-500',
};

/**
 * Modal untuk mengimpor, meninjau penyesuaian otomatis, memetakan kolom,
 * dan memvalidasi kelayakan data dari link Google Spreadsheet.
 */
function GoogleSheetModal({
  analysisConfig,
  csvTemplate,
  initialUrl = '',
  initialName = '',
  savedDatasetName = '',
  isSaving = false,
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
  const [saveError, setSaveError] = useState(null);
  const [rawSheet, setRawSheet] = useState(null);
  const [inspection, setInspection] = useState(null);
  const [mapping, setMapping] = useState({});
  const [defaultValues, setDefaultValues] = useState(() => ({
    status: defaultPendingStatus || statusOptions[0] || '',
    urgensi: urgencyOptions[1] || urgencyOptions[0] || '',
  }));
  const [preferMonthFirst, setPreferMonthFirst] = useState(false);
  const [evaluationState, setEvaluationState] = useState({
    isValidating: false,
    evaluation: null,
  });
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const isBusy = isFetching || isSaving;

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

  let workflowState = SHEET_WORKFLOW_STATES.IDLE;
  if (isFetching) {
    workflowState = SHEET_WORKFLOW_STATES.FETCHING;
  } else if (fetchError) {
    workflowState = SHEET_WORKFLOW_STATES.REJECTED_ACCESS;
  } else if (rawSheet) {
    workflowState =
      evaluationState.isValidating || !evaluationState.evaluation
        ? SHEET_WORKFLOW_STATES.VALIDATING
        : evaluationState.evaluation.workflowState;
  }

  const shouldConfirmDiscard = Boolean(
    rawSheet && workflowState !== SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE
  );

  const requestCloseModal = () => {
    if (isBusy) return;
    if (shouldConfirmDiscard) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isBusy && !showDiscardConfirm) {
        if (shouldConfirmDiscard) {
          setShowDiscardConfirm(true);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBusy, shouldConfirmDiscard, showDiscardConfirm, onClose]);

  const runEvaluation = async (
    sheetData,
    sheetInspection,
    nextMapping,
    nextDefaults,
    nextPreferMdy
  ) => {
    if (!sheetData) return;
    const token = ++validationSeqRef.current;
    setEvaluationState((prev) => ({ ...prev, isValidating: true }));

    try {
      const evaluation = await evaluateSheetSubmission({
        headers: sheetData.headers,
        rows: sheetData.rows,
        mapping: nextMapping,
        defaultValues: nextDefaults,
        analysisConfig,
        csvTemplate,
        preferMonthFirst: nextPreferMdy,
        inspection: sheetInspection,
      });

      if (validationSeqRef.current === token) {
        setEvaluationState({ isValidating: false, evaluation });
      }
    } catch (error) {
      if (validationSeqRef.current === token) {
        setEvaluationState({
          isValidating: false,
          evaluation: {
            workflowState: SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE,
            statusTitle: 'Ditolak — Gagal Memproses Spreadsheet',
            reasons: [error?.message || 'Spreadsheet tidak dapat diproses.'],
            adjustments: [],
            fieldStatus: {},
            csvText: '',
            parseResult: null,
          },
        });
      }
    }
  };

  const urlCheck = sheetUrl.trim() ? parseGoogleSheetUrl(sheetUrl) : null;

  const activeBadge = WORKFLOW_BADGES[workflowState] ?? WORKFLOW_BADGES[SHEET_WORKFLOW_STATES.IDLE];
  const evaluation = evaluationState.evaluation;
  const canAccept =
    workflowState === SHEET_WORKFLOW_STATES.ACCEPTED_READY &&
    urlCheck?.csvUrl === rawSheet?.parsedUrl.csvUrl &&
    Boolean(evaluation?.parseResult?.success);

  const handleFetchSheet = async (event) => {
    event.preventDefault();
    if (isBusy) return;

    setFetchError(null);
    setSaveError(null);
    setIsFetching(true);
    try {
      const fetched = await fetchGoogleSheetCsv(sheetUrl);
      const sheetInspection = inspectSheetColumnMapping({
        headers: fetched.headers,
        rows: fetched.rows,
        targetFields: targetColumns,
        requiredColumns,
        analysisConfig,
      });
      const inferredMonthFirst = inferPreferMonthFirst(
        fetched.rows,
        sheetInspection.mapping.tanggal
      );

      setRawSheet(fetched);
      setInspection(sheetInspection);
      setMapping(sheetInspection.mapping);
      setPreferMonthFirst(inferredMonthFirst);
      if (!datasetLabel.trim()) {
        setDatasetLabel(fetched.parsedUrl.shortLabel || 'Google Sheet');
      }

      await runEvaluation(
        fetched,
        sheetInspection,
        sheetInspection.mapping,
        defaultValues,
        inferredMonthFirst
      );
    } catch (error) {
      setRawSheet(null);
      setInspection(null);
      setEvaluationState({ isValidating: false, evaluation: null });
      setFetchError(error?.message || 'Gagal mengambil data dari Google Spreadsheet.');
    } finally {
      setIsFetching(false);
    }
  };

  const handleMappingChange = (field, value) => {
    const nextMapping = { ...mapping, [field]: value };
    setMapping(nextMapping);
    runEvaluation(rawSheet, inspection, nextMapping, defaultValues, preferMonthFirst);
  };

  const handleDefaultValueChange = (field, value) => {
    const nextDefaults = { ...defaultValues, [field]: value };
    setDefaultValues(nextDefaults);
    runEvaluation(rawSheet, inspection, mapping, nextDefaults, preferMonthFirst);
  };

  const handleDateOrderChange = (preferMdy) => {
    setPreferMonthFirst(preferMdy);
    runEvaluation(rawSheet, inspection, mapping, defaultValues, preferMdy);
  };

  const handleConfirmImport = async () => {
    if (!canAccept || isBusy || showDiscardConfirm) return;
    const finalName =
      datasetLabel.trim() || rawSheet.parsedUrl.shortLabel || 'Google Sheet';

    setSaveError(null);
    try {
      await onApplyDataset({
        rows: evaluation.parseResult.data,
        name: finalName,
        meta: evaluation.parseResult.meta,
        warnings: evaluation.parseResult.warnings,
        adjustments: evaluation.adjustments,
        sheetConfig: {
          url: rawSheet.parsedUrl.csvUrl,
          gid: rawSheet.parsedUrl.gid ?? null,
          mapping,
          defaultValues,
          preferMonthFirst,
        },
      });
    } catch (error) {
      setSaveError(error?.message || 'Google Spreadsheet belum dapat disimpan.');
    }
  };

  const handleDownloadNormalizedCsv = () => {
    if (!canAccept || !evaluation?.csvText) return;
    const safeSlug = (datasetLabel.trim() || 'google_sheet')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    triggerCsvDownload(evaluation.csvText, `aspirasi_${safeSlug || 'sheet'}.csv`);
  };

  const previewRows = evaluation?.parseResult?.data?.slice(0, 3) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gsheet-dialog-title"
    >
      <div
        className="animate-overlay-in fixed inset-0 bg-slate-950/30 backdrop-blur-[3px]"
        onClick={requestCloseModal}
        aria-hidden="true"
      />

      <div className="animate-page-enter glass-card relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl">
        {/* Header Modal + Badge State */}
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
                Tinjau pemetaan kolom dan simpan data yang valid ke akun Anda.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${activeBadge.pillClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${activeBadge.dotClass}`} aria-hidden="true" />
              <span>{activeBadge.label}</span>
            </span>

            <button
              type="button"
              disabled={isBusy}
              onClick={requestCloseModal}
              className="glass-button glass-button-light glass-button-sm inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:text-[#0D1B2D] disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Tutup dialog Google Sheet"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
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
                    disabled={isBusy}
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
                  disabled={isBusy}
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
                disabled={isBusy || !sheetUrl.trim()}
                className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isFetching ? 'Mengambil Data...' : rawSheet ? 'Ambil Ulang' : 'Ambil Data'}</span>
              </button>
            </div>
          </form>

          {/* State: Ditolak Akses / URL */}
          {workflowState === SHEET_WORKFLOW_STATES.REJECTED_ACCESS && fetchError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/85 p-3.5 text-xs text-red-700"
            >
              <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div className="space-y-0.5">
                <p className="font-semibold text-red-900">Ditolak — Gagal Mengakses Spreadsheet</p>
                <p className="leading-relaxed">{fetchError}</p>
              </div>
            </div>
          )}

          {/* Langkah 2: Hasil Evaluasi, Penyesuaian Otomatis, & Pemetaan Kolom */}
          {rawSheet && (
            <div className="space-y-4 border-t border-slate-200/70 pt-4">
              {/* Banner Keputusan State */}
              {evaluation && (
                <div className="space-y-2.5">
                  {workflowState === SHEET_WORKFLOW_STATES.REJECTED_UNUSABLE && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50/85 px-4 py-3 text-xs text-red-800"
                    >
                      <div className="flex items-start gap-2.5">
                        <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-red-950">
                              {evaluation.statusTitle}
                            </p>
                            <span className="rounded-full border border-red-200 bg-white/80 px-2 py-0.5 font-mono text-[10px] font-medium text-red-700">
                              0/{rawSheet.rows.length} diterima
                            </span>
                          </div>
                          <ul className="list-inside list-disc space-y-0.5 text-[11px] leading-relaxed text-red-700">
                            {evaluation.reasons.map((reason, idx) => (
                              <li key={idx}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {workflowState === SHEET_WORKFLOW_STATES.NEEDS_REVIEW && (
                    <div
                      role="status"
                      className="dash-insight rounded-xl border-l-[#F97316] px-4 py-3 text-xs text-slate-700"
                    >
                      <div className="flex items-start gap-2.5">
                        <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#F97316]" />
                        <div className="space-y-1">
                          <p className="font-semibold text-[#0D1B2D]">
                            {evaluation.statusTitle}
                          </p>
                          <ul className="list-inside list-disc space-y-0.5 text-[11px] leading-relaxed text-slate-600">
                            {evaluation.reasons.map((reason, idx) => (
                              <li key={idx}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {workflowState === SHEET_WORKFLOW_STATES.ACCEPTED_READY && (
                    <div
                      role="status"
                      className="dash-insight rounded-xl border-l-[#0D9488] px-4 py-3 text-xs text-slate-700"
                    >
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-[#0D1B2D]">
                              {evaluation.statusTitle}
                            </p>
                            <span className="glass-chip rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#0D9488]">
                              {evaluation.parseResult.meta.validRows} baris valid
                            </span>
                          </div>
                          {evaluation.parseResult.warnings?.length > 0 && (
                            <p className="text-[11px] text-slate-500">
                              {evaluation.parseResult.warnings[0]}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {evaluation.adjustments.length > 0 && (
                    <div className="dash-card-subtle rounded-xl px-3.5 py-2.5 text-[11px] text-slate-600">
                      <div className="mb-1 flex items-center gap-1.5 font-medium text-[#0D1B2D]">
                        <Sparkles className="h-3.5 w-3.5 text-[#0D9488]" />
                        <span>Penyesuaian Otomatis Diterapkan</span>
                      </div>
                      <ul className="list-inside list-disc space-y-0.5 text-slate-600">
                        {evaluation.adjustments.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Kontrol Pemetaan Kolom */}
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
                    disabled={isBusy}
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
                  const colStatus = evaluation?.fieldStatus?.[field];
                  const badgeTone = FIELD_BADGE_TONES[colStatus?.tone ?? 'slate'];

                  return (
                    <div
                      key={field}
                      className={`dash-card-subtle rounded-xl p-3 ${
                        colStatus?.tone === 'red' ? 'border-red-200/90 bg-red-50/40' : ''
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`map-${field}`}
                          className="text-[11px] font-semibold text-[#0D1B2D]"
                        >
                          {FIELD_DISPLAY_NAMES[field] || field}
                          {isRequired && (
                            <span className="ml-0.5 text-[#F97316]" title="Wajib">*</span>
                          )}
                        </label>

                        {colStatus ? (
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badgeTone}`}
                          >
                            {colStatus.label}
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-slate-400">
                            {field}
                          </span>
                        )}
                      </div>

                      <select
                        id={`map-${field}`}
                        disabled={isBusy}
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
                              disabled={isBusy}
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

                      {colStatus?.detail && (
                        <p className="mt-1.5 flex items-start gap-1 text-[10px] leading-snug text-red-600">
                          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                          <span>{colStatus.detail}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Pratinjau Baris Valid (hanya muncul saat Diterima) */}
              {canAccept && previewRows.length > 0 && (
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

        {/* Footer Modal */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-white/60 px-5 py-3.5 backdrop-blur-sm">
          {saveError && <p role="alert" className="w-full text-xs text-red-700">{saveError}</p>}
          {canAccept && savedDatasetName && (
            <p className="w-full text-[11px] text-slate-600">
              Penyimpanan akan menggantikan dataset akun{' '}
              <strong className="font-medium text-slate-700">{savedDatasetName}</strong>.
            </p>
          )}
          <div>
            {canAccept && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleDownloadNormalizedCsv}
                className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-700"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                <span>Unduh CSV Terstandar</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={requestCloseModal}
              className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center justify-center rounded-lg px-3 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="button"
              disabled={!canAccept || isBusy}
              onClick={handleConfirmImport}
              className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-55"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {isSaving ? 'Menyimpan...' : savedDatasetName ? 'Simpan & Ganti' : 'Simpan ke Akun'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={showDiscardConfirm}
        zIndexClass="z-[60]"
        icon={AlertCircle}
        title="Tutup impor Google Spreadsheet?"
        description={
          rawSheet ? (
            <>
              Data dari Sheet ({rawSheet.rows.length} baris) beserta penyesuaian
              pemetaan kolom belum disimpan ke akun dan akan hilang.
            </>
          ) : null
        }
        closeLabel="Lanjut mengedit pemetaan"
        cancelLabel="Lanjut Mengedit"
        confirmLabel="Ya, Tutup & Buang"
        onCancel={() => setShowDiscardConfirm(false)}
        onConfirm={() => {
          setShowDiscardConfirm(false);
          onClose();
        }}
      />
    </div>
  );
}

export default GoogleSheetModal;
