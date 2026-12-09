function TopCategoryPanel({
  summary,
  highUrgency = 'Tinggi',
  completedStatus = 'Selesai',
}) {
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
    hasDescriptions,
    recentItems,
    totalCategoryItems,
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
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
    >
      {/* Header Ringkas */}
      <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-orange-500"
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium text-zinc-500">
              Hasil Kategori Aspirasi Terbanyak
            </span>
            {isTie && (
              <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-medium text-orange-700">
                Multimodal
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-lg font-medium tracking-tight text-zinc-950">
            {topCategory.value}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <div className="flex items-baseline gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50/70 px-3 py-1.5">
            <span className="font-mono text-base font-medium tabular-nums text-zinc-950">
              {topCategory.count}
            </span>
            <span className="text-xs text-zinc-500">kasus</span>
            <span className="font-mono text-xs font-medium tabular-nums text-orange-600">
              ({topCategory.relativeFreq.toFixed(1)}%)
            </span>
          </div>
          <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-zinc-600">
            {gapLabel}
          </span>
        </div>
      </div>

      {/* Breakdown & Daftar Aspirasi Terkait */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Kiri: Metrik Dampak & Top 3 */}
        <div className="space-y-4 lg:col-span-5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3">
              <p className="text-[11px] text-zinc-500">Prodi Terbanyak</p>
              <p className="mt-1 truncate text-sm font-medium text-zinc-900">
                {breakdown.topProdi ? breakdown.topProdi.value : '—'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-zinc-500">
                {breakdown.topProdi
                  ? `${breakdown.topProdi.count} kasus (${breakdown.topProdi.relativeFreq.toFixed(0)}%)`
                  : 'Tidak tersedia'}
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3">
              <p className="text-[11px] text-zinc-500">Urgensi {highUrgency}</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-zinc-900">
                {breakdown.highUrgencyCount}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-zinc-500">
                {breakdown.highUrgencyPct.toFixed(1)}% dari kategori
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3">
              <p className="text-[11px] text-zinc-500">Status {completedStatus}</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-zinc-900">
                {breakdown.completedPct.toFixed(1)}%
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-zinc-500">
                {breakdown.completedCount}/{topCategory.count} selesai
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3">
              <p className="text-[11px] text-zinc-500">Rata-rata Durasi</p>
              <p className="mt-1 font-mono text-sm font-medium tabular-nums text-zinc-900">
                {breakdown.avgDuration !== null
                  ? `${breakdown.avgDuration.toFixed(1)} hr`
                  : '—'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-zinc-500">
                n = {breakdown.durationSampleCount} terukur
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-zinc-500">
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
                            ? 'font-medium text-zinc-900'
                            : 'text-zinc-600'
                        }`}
                      >
                        {cat.value}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-600">
                        {cat.count} · {cat.relativeFreq.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className={`h-full rounded-full ${
                          cat.isTop ? 'bg-orange-500' : 'bg-zinc-900'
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

        {/* Kanan: Daftar Item Kategori Terbanyak (Mendukung Deskripsi) */}
        <div className="flex flex-col lg:col-span-7">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-500">
              Sampel Laporan · {topCategory.value}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                {recentItems.length} dari {totalCategoryItems}
              </span>
              {!hasDescriptions && (
                <span className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] text-zinc-500">
                  Tanpa deskripsi
                </span>
              )}
            </div>
          </div>

          <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200/80 bg-zinc-50/30">
            {recentItems.map((item, idx) => {
              const isHighUrgency = item.urgensi === highUrgency;
              const isCompleted = item.status === completedStatus;
              return (
                <div
                  key={item.id || `${item.tanggal}-${idx}`}
                  className="px-3.5 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-xs">
                      <span className="font-mono text-[11px] font-medium tabular-nums text-zinc-500">
                        {item.id || `#${idx + 1}`}
                      </span>
                      <span className="font-medium text-zinc-900">
                        {item.prodi || '—'}
                      </span>
                      {item.angkatan && (
                        <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                          {item.angkatan}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {item.urgensi && (
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                            isHighUrgency
                              ? 'border-orange-200/80 bg-orange-50 text-orange-700'
                              : 'border-zinc-200/80 bg-white text-zinc-600'
                          }`}
                        >
                          {item.urgensi}
                        </span>
                      )}
                      {item.status && (
                        <span
                          className={`text-[11px] ${
                            isCompleted ? 'text-zinc-700' : 'text-zinc-500'
                          }`}
                        >
                          {item.status}
                        </span>
                      )}
                      {item.tanggal && (
                        <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                          {item.tanggal}
                        </span>
                      )}
                    </div>
                  </div>

                  {item.deskripsi && (
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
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
