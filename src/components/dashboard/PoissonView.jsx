import { useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { calculatePoisson } from '../../utils/statsEngine';
import MathFormula from '../MathFormula';
import {
  BASE_CHART_FONT,
  BASE_TOOLTIP_STYLE,
  ensureChartsRegistered,
} from './chartSetup';

ensureChartsRegistered();

function PoissonView({ dataset = [], analysisConfig }) {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [targetX, setTargetX] = useState(
    analysisConfig.defaults.poissonTargetX
  );

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(dataset.map((row) => String(row?.kategori ?? '')).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'id')),
    [dataset]
  );

  const effectiveFilter =
    categoryFilter === 'ALL' || categoryOptions.includes(categoryFilter)
      ? categoryFilter
      : 'ALL';

  const poisson = useMemo(
    () => calculatePoisson(dataset, targetX, effectiveFilter),
    [dataset, targetX, effectiveFilter]
  );

  const chartData = useMemo(
    () => ({
      labels: poisson.pmfDistribution.map((item) => `${item.k}`),
      datasets: [
        {
          label: 'Probabilitas P(X = k)',
          data: poisson.pmfDistribution.map((item) =>
            Number((item.probability * 100).toFixed(2))
          ),
          backgroundColor: poisson.pmfDistribution.map((item) =>
            item.isTarget ? '#F97316' : '#1E324B'
          ),
          hoverBackgroundColor: poisson.pmfDistribution.map((item) =>
            item.isTarget ? '#EA580C' : '#263950'
          ),
          borderRadius: 6,
        },
      ],
    }),
    [poisson.pmfDistribution]
  );

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...BASE_TOOLTIP_STYLE,
          callbacks: {
            title: (items) => `X = ${items[0]?.label ?? ''} aspirasi/minggu`,
            label: (ctx) => ` P(X = ${ctx.label}) = ${ctx.parsed.y}%`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: '#64748B', font: BASE_CHART_FONT },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.16)' },
          border: { display: false },
          ticks: {
            color: '#64748B',
            font: BASE_CHART_FONT,
            callback: (val) => `${val}%`,
          },
        },
      },
    }),
    []
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Simulator & Metrik Poisson */}
        <div className="space-y-4 lg:col-span-4">
          <div className="dash-card space-y-3.5 rounded-xl p-4 sm:p-5">
            <h2 className="text-sm font-semibold text-[#0D1B2D]">
              Simulator Kedatangan Mingguan
            </h2>

            <div>
              <label
                htmlFor="poi-cat"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Filter Kategori
              </label>
              <select
                id="poi-cat"
                value={effectiveFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="dash-input h-9 w-full rounded-lg px-3 text-xs"
              >
                <option value="ALL">Semua Kategori (ALL)</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="poi-x" className="font-medium text-slate-700">
                  Target Jumlah Laporan (x)
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#F97316]">
                  x = {poisson.targetX}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="poi-x"
                  type="range"
                  min={0}
                  max={25}
                  value={Math.min(25, poisson.targetX)}
                  onChange={(e) => setTargetX(Number(e.target.value))}
                  className="flex-1 accent-[#F97316]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={poisson.targetX}
                  onChange={(e) =>
                    setTargetX(Math.max(0, Math.floor(Number(e.target.value) || 0)))
                  }
                  aria-label="Nilai numerik target x"
                  className="dash-input h-8 w-16 rounded-lg px-2 text-center font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="dash-card rounded-xl p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="dash-card-subtle dash-card-hover rounded-lg p-3">
                <p className="text-[11px] text-slate-500">Laju Rata-rata (λ)</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D1B2D]">
                  {poisson.lambda.toFixed(2)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {poisson.totalCount} / {poisson.totalWeeks} mg
                </p>
              </div>

              <div className="dash-card-hover rounded-lg border border-orange-200/90 bg-orange-50/55 p-3">
                <p className="text-[11px] text-slate-600">
                  Tepat P(X = {poisson.targetX})
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D1B2D]">
                  {(poisson.pExact * 100).toFixed(2)}%
                </p>
                <p className="text-[10px] text-orange-600">Target aktif</p>
              </div>

              <div className="dash-card-subtle dash-card-hover rounded-lg p-3">
                <p className="text-[11px] text-slate-500">
                  Minimal P(X ≥ {poisson.targetX})
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D1B2D]">
                  {(poisson.pAtLeast * 100).toFixed(2)}%
                </p>
                <p className="text-[10px] text-slate-400">Risiko lonjakan</p>
              </div>

              <div className="dash-card-subtle dash-card-hover rounded-lg p-3">
                <p className="text-[11px] text-slate-500">
                  Maksimal P(X ≤ {poisson.targetX})
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D1B2D]">
                  {(poisson.pAtMost * 100).toFixed(2)}%
                </p>
                <p className="text-[10px] text-slate-400">Batas aman</p>
              </div>
            </div>

            <div className="dash-card-subtle mt-4 overflow-x-auto rounded-lg px-3 py-2 text-[#0D1B2D]">
              <MathFormula
                latex={String.raw`P(X = x) = \frac{\lambda^x e^{-\lambda}}{x!}`}
                displayMode
              />
            </div>
          </div>
        </div>

        {/* Grafik PMF Poisson */}
        <div className="dash-card flex flex-col justify-between rounded-xl p-4 sm:p-5 lg:col-span-8">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0D1B2D]">
              Distribusi Massa Probabilitas (PMF)
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-slate-500">
              Target: X = {poisson.targetX}
            </span>
          </div>

          <div className="mt-4 h-60 sm:h-72">
            <Bar data={chartData} options={chartOptions} />
          </div>

          <div className="dash-insight mt-4 rounded-lg border-l-[#F97316] px-4 py-3 text-xs leading-relaxed text-slate-700">
            <span className="mb-1 block text-[11px] font-semibold text-[#0D1B2D]">
              Interpretasi Peluang
            </span>
            {poisson.interpretation}
          </div>
        </div>
      </div>

      {/* Tabel Nilai PMF */}
      <div className="dash-card overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0D1B2D]">
            Tabel Distribusi Probabilitas Poisson (k = 0 s.d. {poisson.kMax})
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            λ = {poisson.lambda.toFixed(2)}
          </span>
        </div>

        <div className="max-h-60 overflow-y-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 border-b border-slate-200/80 bg-slate-100/85 text-[11px] font-medium text-slate-500 backdrop-blur-xs">
              <tr>
                <th className="px-5 py-2">Jumlah Kedatangan (k)</th>
                <th className="px-4 py-2 text-right">P(X = k)</th>
                <th className="px-5 py-2 text-right">Kumulatif P(X ≤ k)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/55 font-mono text-[11px] tabular-nums">
              {poisson.pmfDistribution.map((row) => (
                <tr
                  key={row.k}
                  onClick={() => setTargetX(row.k)}
                  className={`cursor-pointer transition-colors ${
                    row.isTarget ? 'bg-orange-50/65 font-semibold' : 'hover:bg-white/75'
                  }`}
                >
                  <td className="px-5 py-2 text-[#0D1B2D]">
                    <span className="inline-flex items-center gap-2">
                      {row.isTarget && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                      )}
                      <span>k = {row.k}</span>
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right text-slate-800">
                    {(row.probability * 100).toFixed(2)}%
                  </td>
                  <td className="px-5 py-2 text-right text-slate-600">
                    {(row.cumulativeProbability * 100).toFixed(2)}%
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

export default PoissonView;
