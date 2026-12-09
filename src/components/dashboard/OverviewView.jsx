import { useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  analyzeTopCategory,
  calculateDescriptive,
} from '../../utils/statsEngine';
import MathFormula from '../MathFormula';
import TopCategoryPanel from './TopCategoryPanel';
import {
  BASE_CHART_FONT,
  BASE_TOOLTIP_STYLE,
  ensureChartsRegistered,
} from './chartSetup';

ensureChartsRegistered();

function OverviewView({
  dataset = [],
  analysisConfig,
  reportFilters,
  onReportFiltersChange,
  reportSummaries,
  llmSettings,
  onOpenSettings,
}) {
  const [selectedField, setSelectedField] = useState(
    analysisConfig.defaults.overviewField
  );
  const dimensionOptions = analysisConfig.variableOptions;
  const highUrgency = analysisConfig.semantics.highUrgency;
  const completedStatus = analysisConfig.semantics.completedStatus;

  const descriptive = useMemo(
    () => calculateDescriptive(dataset, selectedField),
    [dataset, selectedField]
  );

  const topCategorySummary = useMemo(
    () => analyzeTopCategory(dataset, analysisConfig.semantics),
    [dataset, analysisConfig.semantics]
  );

  const urgencySummary = useMemo(() => {
    const urgensiStats = calculateDescriptive(dataset, 'urgensi');
    const highEntry = urgensiStats.frequencies.find((f) => f.value === highUrgency);
    return {
      highCount: highEntry?.count ?? 0,
      highPct: highEntry?.relativeFreq ?? 0,
    };
  }, [dataset, highUrgency]);

  const statusSummary = useMemo(() => {
    const statusStats = calculateDescriptive(dataset, 'status');
    const doneEntry = statusStats.frequencies.find((f) => f.value === completedStatus);
    return {
      doneCount: doneEntry?.count ?? 0,
      donePct: doneEntry?.relativeFreq ?? 0,
    };
  }, [dataset, completedStatus]);

  const activeDimLabel =
    dimensionOptions.find((opt) => opt.value === selectedField)?.label ?? selectedField;

  const chartData = useMemo(() => {
    const modeSet = new Set(descriptive.mode.values);
    return {
      labels: descriptive.frequencies.map((item) => item.value),
      datasets: [
        {
          label: 'Jumlah Aspirasi',
          data: descriptive.frequencies.map((item) => item.count),
          backgroundColor: descriptive.frequencies.map((item) =>
            modeSet.has(item.value) ? '#F97316' : '#1E324B'
          ),
          hoverBackgroundColor: descriptive.frequencies.map((item) =>
            modeSet.has(item.value) ? '#EA580C' : '#263950'
          ),
          borderRadius: 8,
          maxBarThickness: 44,
        },
      ],
    };
  }, [descriptive]);

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...BASE_TOOLTIP_STYLE,
          callbacks: {
            label: (ctx) => {
              const row = descriptive.frequencies[ctx.dataIndex];
              if (!row) return ` ${ctx.parsed.y} aspirasi`;
              return ` ${row.count} aspirasi (${row.relativeFreq.toFixed(1)}%)`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#64748B',
            font: BASE_CHART_FONT,
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.16)' },
          border: { display: false },
          ticks: {
            precision: 0,
            color: '#64748B',
            font: BASE_CHART_FONT,
          },
        },
      },
    }),
    [descriptive.frequencies]
  );

  const { durasiStats } = descriptive;
  const topMode = descriptive.frequencies[0] ?? null;

  return (
    <div className="space-y-5">
      {/* Bar Pemilih Dimensi */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {dimensionOptions.map((option) => {
            const isActive = option.value === selectedField;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setSelectedField(option.value)}
                className={`glass-button glass-button-sm cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-medium sm:px-3 sm:text-xs ${
                  isActive
                    ? 'glass-button-dark text-white'
                    : 'glass-button-light text-slate-700 hover:text-[#0D1B2D]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* <span className="font-mono text-[11px] tabular-nums text-zinc-500">
          {descriptive.frequencies.length} kelas unik · n = {descriptive.totalCount}
        </span> */}
      </div>

      {/* KPI Strip Utama */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">Total Aspirasi</p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D] sm:mt-2 sm:text-2xl">
            {descriptive.totalCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            <span className="font-mono tabular-nums text-slate-700">
              {statusSummary.doneCount}
            </span>{' '}
            selesai ({statusSummary.donePct.toFixed(1)}%)
          </p>
        </div>

        <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
              Modus ({activeDimLabel})
            </p>
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F97316]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 truncate text-sm font-semibold text-[#0D1B2D] sm:mt-2 sm:text-base" title={descriptive.mode.label}>
            {descriptive.mode.label}
          </p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 sm:text-xs">
            {topMode
              ? `${descriptive.mode.count} kasus (${topMode.relativeFreq.toFixed(1)}%)`
              : '0 kasus'}
          </p>
        </div>

        <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
          <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
            Rata-rata Durasi Tindak Lanjut
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D] sm:mt-2 sm:text-2xl">
            {durasiStats.mean !== null ? `${durasiStats.mean.toFixed(1)} hr` : '—'}
          </p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 sm:text-xs">
            Med: {durasiStats.median !== null ? `${durasiStats.median} hr` : '—'} · n={durasiStats.count}
          </p>
        </div>

        <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            Urgensi {highUrgency}
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D] sm:mt-2 sm:text-2xl">
            {urgencySummary.highCount}
          </p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 sm:text-xs">
            {urgencySummary.highPct.toFixed(1)}% laporan
          </p>
        </div>
      </div>

      {/* Grafik Batang + Statistik Numerik Durasi */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="dash-card rounded-xl p-4 sm:p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0D1B2D]">
              Distribusi {activeDimLabel}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <span className="h-2 w-2 rounded-xs bg-[#F97316]" />
              Modus
            </span>
          </div>

          <div className="h-56 sm:h-64">
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>

        <div className="dash-card flex flex-col justify-between rounded-xl p-4 sm:p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0D1B2D]">
                Durasi Penanganan
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-slate-400">
                n = {durasiStats.count}
              </span>
            </div>

            <div className="mt-4 divide-y divide-slate-200/60 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Rata-rata (Mean)</span>
                <span className="font-mono font-medium tabular-nums text-[#0D1B2D]">
                  {durasiStats.mean !== null ? `${durasiStats.mean.toFixed(2)} hari` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Median (Q₂)</span>
                <span className="font-mono font-medium tabular-nums text-[#0D1B2D]">
                  {durasiStats.median !== null ? `${durasiStats.median} hari` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Simpangan Baku Sampel (s)</span>
                <span className="font-mono font-medium tabular-nums text-[#0D1B2D]">
                  {durasiStats.stdDev !== null ? `${durasiStats.stdDev.toFixed(2)} hari` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Rentang (Min – Maks)</span>
                <span className="font-mono font-medium tabular-nums text-[#0D1B2D]">
                  {durasiStats.min !== null
                    ? `${durasiStats.min} – ${durasiStats.max} hari`
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* <div className="mt-4 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 text-zinc-800">
            <MathFormula
              latex={String.raw`\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i, \quad s = \sqrt{\frac{\sum (x_i - \bar{x})^2}{n - 1}}`}
              displayMode
            />
          </div> */}
        </div>
      </div>

      {/* Hasil Kategori Aspirasi Terbanyak */}
      <TopCategoryPanel
        summary={topCategorySummary}
        highUrgency={highUrgency}
        completedStatus={completedStatus}
        dataset={dataset}
        filters={reportFilters}
        onFiltersChange={onReportFiltersChange}
        summaries={reportSummaries}
        settings={llmSettings}
        onOpenSettings={onOpenSettings}
      />

      {/* Tabel Distribusi Frekuensi */}
      <div className="dash-card overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3 sm:px-5 sm:py-3.5">
          <h2 className="text-sm font-semibold text-[#0D1B2D]">
            Tabel Distribusi Frekuensi ({activeDimLabel})
          </h2>
          <span className="shrink-0 font-mono text-xs tabular-nums text-slate-500">
            Total N = {descriptive.totalCount}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-100/55 text-[11px] font-medium text-slate-500">
              <tr>
                <th className="px-4 py-2.5 sm:px-5">Nilai {activeDimLabel}</th>
                <th className="px-3 py-2.5 sm:px-4">Proporsi Visual</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap sm:px-4">Frekuensi (fᵢ)</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap sm:px-4">Relatif (%)</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap sm:px-4">Kumulatif (Fᵢ)</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap sm:px-5">Kumulatif (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/55">
              {descriptive.frequencies.map((row) => {
                const isMode = descriptive.mode.values.includes(row.value);
                return (
                  <tr key={row.value} className="transition-colors hover:bg-white/75">
                    <td className="px-4 py-3 font-medium whitespace-nowrap text-[#0D1B2D] sm:px-5">
                      <span className="inline-flex items-center gap-2">
                        <span>{row.value}</span>
                        {isMode && (
                          <span className="inline-flex items-center gap-1 rounded border border-orange-200/90 bg-orange-50/80 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                            <span className="h-1 w-1 rounded-full bg-[#F97316]" />
                            Modus
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="min-w-28 px-3 py-3 sm:w-44 sm:px-4">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/60">
                        <div
                          className={`h-full rounded-full ${
                            isMode ? 'bg-[#F97316]' : 'bg-[#1E324B]'
                          }`}
                          style={{ width: `${Math.min(100, row.relativeFreq)}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums text-[#0D1B2D] sm:px-4">
                      {row.count}
                    </td>
                    <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums text-slate-600 sm:px-4">
                      {row.relativeFreq.toFixed(2)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums text-slate-600 sm:px-4">
                      {row.cumulativeCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono whitespace-nowrap tabular-nums text-slate-600 sm:px-5">
                      {row.cumulativeFreq.toFixed(2)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default OverviewView;
