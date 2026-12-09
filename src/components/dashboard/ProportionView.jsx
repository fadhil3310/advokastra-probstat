import { useMemo, useState } from 'react';
import { calculateDescriptive, calculateProportionCI } from '../../utils/statsEngine';
import MathFormula from '../MathFormula';

function ProportionView({ dataset = [], analysisConfig }) {
  const defaults = analysisConfig.defaults;
  const [selectedField, setSelectedField] = useState(defaults.proportionField);
  const [targetValue, setTargetValue] = useState(defaults.proportionTarget);
  const [confidenceLevel, setConfidenceLevel] = useState(defaults.confidenceLevel);
  const fieldOptions = analysisConfig.variableOptions;
  const confidenceLevels = analysisConfig.confidenceLevels;

  const descriptive = useMemo(
    () => calculateDescriptive(dataset, selectedField),
    [dataset, selectedField]
  );

  const targetOptions = useMemo(
    () => descriptive.frequencies.map((item) => item.value),
    [descriptive.frequencies]
  );

  const effectiveTarget = targetOptions.includes(targetValue)
    ? targetValue
    : (targetOptions[0] ?? '');

  const ci = useMemo(
    () =>
      calculateProportionCI(
        dataset,
        selectedField,
        effectiveTarget,
        confidenceLevel
      ),
    [dataset, selectedField, effectiveTarget, confidenceLevel]
  );

  const allComparison = useMemo(
    () =>
      targetOptions.map((val) =>
        calculateProportionCI(dataset, selectedField, val, confidenceLevel)
      ),
    [dataset, selectedField, targetOptions, confidenceLevel]
  );

  const lowerPct = ci.lowerBound * 100;
  const upperPct = ci.upperBound * 100;
  const pHatPct = ci.pHat * 100;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Panel Parameter Kiri */}
        <div className="dash-card flex flex-col justify-between rounded-xl p-4 sm:p-5 lg:col-span-4">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-[#0D1B2D]">
              Parameter
            </h2>

            <div>
              <label
                htmlFor="ci-field"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Variabel Analisis
              </label>
              <select
                id="ci-field"
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                className="dash-input h-9 w-full rounded-lg px-3 text-xs"
              >
                {fieldOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ci-target"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Nilai Target Proporsi
              </label>
              <select
                id="ci-target"
                value={effectiveTarget}
                onChange={(e) => setTargetValue(e.target.value)}
                className="dash-input h-9 w-full rounded-lg px-3 text-xs"
              >
                {targetOptions.map((val) => (
                  <option key={val} value={val}>
                    {val}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-700">
                Tingkat Kepercayaan (1 − α)
              </span>
              <div className="dash-pill-track grid grid-cols-3 gap-1 rounded-xl p-1">
                {confidenceLevels.map((cl) => {
                  const isActive = confidenceLevel === cl.value;
                  return (
                    <button
                      key={cl.value}
                      type="button"
                      onClick={() => setConfidenceLevel(cl.value)}
                      className={`cursor-pointer rounded-lg py-1.5 font-mono text-xs font-medium transition-all ${
                        isActive
                          ? 'glass-button glass-button-dark glass-button-sm text-white'
                          : 'text-slate-500 hover:text-[#0D1B2D]'
                      }`}
                    >
                      {cl.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="dash-card-subtle mt-5 overflow-x-auto rounded-lg px-3 py-2.5 text-[#0D1B2D]">
            <MathFormula
              latex={String.raw`\hat{p} \pm z_{\alpha/2}\sqrt{\frac{\hat{p}(1-\hat{p})}{n}}`}
              displayMode
            />
          </div>
        </div>

        {/* Output Metrik & Visualisasi Interval Kanan */}
        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
              <p className="text-[11px] font-medium text-slate-500">
                Proporsi Sampel (p̂)
              </p>
              <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#0D1B2D] sm:text-xl">
                {pHatPct.toFixed(2)}%
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                x = {ci.x} / n = {ci.n}
              </p>
            </div>

            <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
              <p className="text-[11px] font-medium text-slate-500">
                Standard Error (SE)
              </p>
              <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#0D1B2D] sm:text-xl">
                {(ci.SE * 100).toFixed(2)}%
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                SE = {ci.SE.toFixed(4)}
              </p>
            </div>

            <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
              <p className="text-[11px] font-medium text-slate-500">
                Margin of Error (ME)
              </p>
              <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#0D1B2D] sm:text-xl">
                ±{(ci.ME * 100).toFixed(2)}%
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                z = {ci.zCritical.toFixed(3)}
              </p>
            </div>

            <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-slate-500">
                  Selang Kepercayaan
                </p>
                <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
              </div>
              <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#0D1B2D]">
                [{lowerPct.toFixed(1)}%, {upperPct.toFixed(1)}%]
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500">
                Target: {effectiveTarget || '-'}
              </p>
            </div>
          </div>

          {/* Visualisasi Rentang Interval */}
          <div className="dash-card rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0D1B2D]">
                Rentang Estimasi Populasi ({(ci.confidenceLevel * 100).toFixed(0)}% CI)
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                  ci.normalConditionMet
                    ? 'border-teal-200/90 bg-teal-50/75 text-teal-700'
                    : 'border-orange-200/90 bg-orange-50/75 text-orange-700'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    ci.normalConditionMet ? 'bg-teal-600' : 'bg-[#F97316]'
                  }`}
                />
                {ci.normalConditionMet
                  ? `Syarat Normal Terpenuhi (np̂=${ci.np.toFixed(1)}, nq̂=${ci.nq.toFixed(1)})`
                  : `Syarat Normal Belum Terpenuhi (np̂=${ci.np.toFixed(1)}, nq̂=${ci.nq.toFixed(1)})`}
              </span>
            </div>

            <div className="mt-6 px-2">
              <div className="relative h-2.5 w-full rounded-full bg-slate-200/70">
                <div
                  className="absolute top-0 h-full rounded-full bg-gradient-to-r from-[#1E324B] to-[#0D9488]"
                  style={{
                    left: `${lowerPct}%`,
                    width: `${Math.max(1, upperPct - lowerPct)}%`,
                  }}
                />
                <div
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#F97316] shadow-[0_0_0_4px_rgba(249,115,22,0.18)]"
                  style={{ left: `${pHatPct}%` }}
                  title={`p̂ = ${pHatPct.toFixed(2)}%`}
                />
              </div>

              <div className="mt-2 flex justify-between font-mono text-[10px] tabular-nums text-slate-400">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>

            <div
              className={`dash-insight mt-5 rounded-lg px-4 py-3 text-xs leading-relaxed text-slate-700 ${
                ci.normalConditionMet ? 'border-l-[#0D9488]' : 'border-l-[#F97316]'
              }`}
            >
              <span className="mb-1 block text-[11px] font-semibold text-[#0D1B2D]">
                Interpretasi Estimasi
              </span>
              {ci.interpretation}
            </div>
          </div>
        </div>
      </div>

      {/* Tabel Perbandingan Seluruh Kategori */}
      <div className="dash-card overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0D1B2D]">
            Perbandingan Selang Kepercayaan Seluruh Kelas
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            CL = {(confidenceLevel * 100).toFixed(0)}%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-100/55 text-[11px] font-medium text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Nilai Target</th>
                <th className="px-4 py-2.5 text-right">x / n</th>
                <th className="px-4 py-2.5 text-right">p̂ (%)</th>
                <th className="px-4 py-2.5 text-right">Margin of Error</th>
                <th className="px-4 py-2.5 text-right">Batas Bawah</th>
                <th className="px-4 py-2.5 text-right">Batas Atas</th>
                <th className="px-5 py-2.5 text-right">Syarat Normal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/55">
              {allComparison.map((row) => {
                const isSelected = row.targetValue === effectiveTarget;
                return (
                  <tr
                    key={row.targetValue}
                    onClick={() => setTargetValue(row.targetValue)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-orange-50/55' : 'hover:bg-white/75'
                    }`}
                  >
                    <td className="px-5 py-2.5 font-medium text-[#0D1B2D]">
                      <span className="inline-flex items-center gap-2">
                        {isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                        )}
                        <span>{row.targetValue}</span>
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {row.x} / {row.n}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#0D1B2D]">
                      {(row.pHat * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      ±{(row.ME * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {(row.lowerBound * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {(row.upperBound * 100).toFixed(2)}%
                    </td>
                    <td className="px-5 py-2.5 text-right text-[11px]">
                      <span
                        className={
                          row.normalConditionMet ? 'text-teal-700' : 'text-slate-400'
                        }
                      >
                        {row.normalConditionMet ? 'Terpenuhi' : 'Belum (< 5)'}
                      </span>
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

export default ProportionView;
