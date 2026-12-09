import { useMemo } from 'react';
import { selectReportSamples } from '../../utils/statsEngine';
import ReportSummary from './ReportSummary';

function TopCategoryPanel({
  summary,
  highUrgency = 'Tinggi',
  completedStatus = 'Selesai',
  dataset,
  filters,
  onFiltersChange,
  summaries,
  settings,
  onOpenSettings,
}) {
  const [categories, programs] = useMemo(() => ['kategori', 'prodi'].map((field) =>
    [...new Set(dataset.map((row) => row[field]))].sort((a, b) => a.localeCompare(b, 'id'))
  ), [dataset]);
  const category = filters.category === '' || categories.includes(filters.category)
    ? filters.category
    : summary?.topCategory?.value ?? '';
  const prodi = programs.includes(filters.prodi) ? filters.prodi : '';
  const filteredRows = useMemo(() => dataset.filter((row) =>
    (!category || row.kategori === category) && (!prodi || row.prodi === prodi)
  ), [dataset, category, prodi]);
  const reportSamples = useMemo(
    () => category === summary?.topCategory?.value && !prodi
      ? summary.recentItems
      : selectReportSamples(filteredRows, highUrgency),
    [category, prodi, summary, filteredRows, highUrgency]
  );
  const hasDescriptions = reportSamples.some((row) => row.deskripsi?.trim());

  if (!summary?.hasData || !summary?.topCategory) {
    return null;
  }

  const {
    topCategory,
    runnerUpGap,
    isTie,
    tiedCategories,
    topCategories,
    breakdown,
  } = summary;

  const maxCategoryCount = topCategory.count || 1;
  const gapLabel = isTie
    ? `Seri (${tiedCategories.join(', ')})`
    : runnerUpGap > 0
      ? `+${runnerUpGap} kasus dari #2`
      : 'Kategori tunggal';

  return (
    <section
      aria-label="Hasil Kategori Aspirasi Terbanyak"
      className="dash-card rounded-xl p-4 sm:p-5"
    >
      {/* Header Ringkas */}
      <div className="flex flex-col gap-3 border-b border-slate-200/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[#F97316]"
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium text-slate-500">
              Hasil Kategori Aspirasi Terbanyak
            </span>
            {isTie && (
              <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-medium text-orange-700">
                Multimodal
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-lg font-semibold tracking-tight text-[#0D1B2D]">
            {topCategory.value}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <div className="flex items-baseline gap-1.5 rounded-lg border border-orange-200/80 bg-orange-50/55 px-3 py-1.5">
            <span className="font-mono text-base font-semibold tabular-nums text-[#0D1B2D]">
              {topCategory.count}
            </span>
            <span className="text-xs text-slate-600">kasus</span>
            <span className="font-mono text-xs font-medium tabular-nums text-orange-600">
              ({topCategory.relativeFreq.toFixed(1)}%)
            </span>
          </div>
          <span className="glass-chip rounded-lg px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-slate-600">
            {gapLabel}
          </span>
        </div>
      </div>

      {/* Breakdown & Daftar Aspirasi Terkait */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Kiri: Metrik Dampak & Top 3 */}
        <div className="space-y-4 lg:col-span-5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="dash-card-subtle dash-card-hover rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Prodi Terbanyak</p>
              <p className="mt-1 truncate text-sm font-medium text-[#0D1B2D]">
                {breakdown.topProdi ? breakdown.topProdi.value : '—'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                {breakdown.topProdi
                  ? `${breakdown.topProdi.count} kasus (${breakdown.topProdi.relativeFreq.toFixed(0)}%)`
                  : 'Tidak tersedia'}
              </p>
            </div>

            <div className="dash-card-subtle dash-card-hover rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Urgensi {highUrgency}</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-[#0D1B2D]">
                {breakdown.highUrgencyCount}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                {breakdown.highUrgencyPct.toFixed(1)}% dari kategori
              </p>
            </div>

            <div className="dash-card-subtle dash-card-hover rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Status {completedStatus}</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-[#0D1B2D]">
                {breakdown.completedPct.toFixed(1)}%
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                {breakdown.completedCount}/{topCategory.count} selesai
              </p>
            </div>

            <div className="dash-card-subtle dash-card-hover rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Rata-rata Durasi</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-[#0D1B2D]">
                {breakdown.avgDuration !== null
                  ? `${breakdown.avgDuration.toFixed(1)} hr`
                  : '—'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                n = {breakdown.durationSampleCount} terukur
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Perbandingan Top {topCategories.length} Kategori</span>
              <span className="font-mono tabular-nums">n = {summary.totalCount}</span>
            </div>
            <div className="space-y-2">
              {topCategories.map((cat) => {
                const widthPct = Math.max(
                  4,
                  Math.round((cat.count / maxCategoryCount) * 100)
                );
                return (
                  <div key={cat.value} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`truncate ${
                          cat.isTop
                            ? 'font-medium text-[#0D1B2D]'
                            : 'text-slate-600'
                        }`}
                      >
                        {cat.value}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-600">
                        {cat.count} · {cat.relativeFreq.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/60">
                      <div
                        className={`h-full rounded-full ${
                          cat.isTop ? 'bg-[#F97316]' : 'bg-[#1E324B]'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#0D1B2D]">Sampel Laporan</h3>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] tabular-nums text-slate-400">
                {reportSamples.length} dari {filteredRows.length}
              </span>
              {filteredRows.length > 0 && !hasDescriptions && (
                <span className="rounded-md border border-slate-200/80 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-500">
                  Tanpa deskripsi
                </span>
              )}
            </div>
          </div>

          <div className="my-3 grid gap-2.5 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="reports-category" className="mb-1 block text-[11px] font-medium text-slate-600">Kategori</label>
              <select
                id="reports-category"
                value={category}
                onChange={(event) => onFiltersChange({ category: event.target.value, prodi })}
                className="dash-input h-9 w-full rounded-lg px-3 text-xs"
              >
                <option value="">Semua kategori</option>
                {categories.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="reports-prodi" className="mb-1 block text-[11px] font-medium text-slate-600">Prodi</label>
              <select
                id="reports-prodi"
                value={prodi}
                onChange={(event) => onFiltersChange({ category, prodi: event.target.value })}
                className="dash-input h-9 w-full rounded-lg px-3 text-xs"
              >
                <option value="">Semua prodi</option>
                {programs.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>
          </div>

          {filteredRows.length > 0 && (
            <ReportSummary
              rows={filteredRows}
              category={category}
              prodi={prodi}
              highUrgency={highUrgency}
              summaries={summaries}
              settings={settings}
              onOpenSettings={onOpenSettings}
            />
          )}

          <div className="dash-card-subtle divide-y divide-slate-200/60 rounded-lg">
            {reportSamples.length === 0 && (
              <p className="px-3.5 py-3 text-xs text-slate-600">Tidak ada laporan untuk filter ini.</p>
            )}
            {reportSamples.map((item, idx) => {
              const isHighUrgency = item.urgensi === highUrgency;
              const isCompleted = item.status === completedStatus;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className="px-3.5 py-2.5 transition-colors hover:bg-white/65"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-xs">
                      <span className="font-mono text-[11px] font-medium tabular-nums text-slate-500">
                        {item.id || `#${idx + 1}`}
                      </span>
                      <span className="font-medium text-[#0D1B2D]">
                        {item.prodi || '—'}
                      </span>
                      {item.angkatan && (
                        <span className="font-mono text-[11px] tabular-nums text-slate-400">
                          {item.angkatan}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {item.urgensi && (
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                            isHighUrgency
                              ? 'border-orange-200/80 bg-orange-50 text-orange-700'
                              : 'border-slate-200/80 bg-white/80 text-slate-600'
                          }`}
                        >
                          {item.urgensi}
                        </span>
                      )}
                      {item.status && (
                        <span
                          className={`text-[11px] ${
                            isCompleted ? 'text-teal-700' : 'text-slate-500'
                          }`}
                        >
                          {item.status}
                        </span>
                      )}
                      {item.tanggal && (
                        <span className="font-mono text-[11px] tabular-nums text-slate-400">
                          {item.tanggal}
                        </span>
                      )}
                    </div>
                  </div>

                  {!category && <p className="mt-1 text-[11px] text-slate-500">{item.kategori}</p>}
                  {item.deskripsi && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {item.deskripsi}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default TopCategoryPanel;
