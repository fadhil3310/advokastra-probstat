import { useMemo, useState } from 'react';
import { calculateChiSquare } from '../../utils/statsEngine';
import MathFormula from '../MathFormula';

function ChiSquareView({ dataset = [], analysisConfig }) {
  const defaults = analysisConfig.defaults;
  const [rowField, setRowField] = useState(defaults.chiSquareRowField);
  const [colField, setColField] = useState(defaults.chiSquareColField);
  const [alpha, setAlpha] = useState(defaults.alpha);
  const [matrixMode, setMatrixMode] = useState('combined');
  const variableOptions = analysisConfig.variableOptions;
  const alphaOptions = analysisConfig.alphaOptions;

  const handleRowChange = (nextRow) => {
    if (nextRow === colField) {
      setColField(rowField);
    }
    setRowField(nextRow);
  };

  const handleColChange = (nextCol) => {
    if (nextCol === rowField) {
      setRowField(colField);
    }
    setColField(nextCol);
  };

  const chi = useMemo(
    () =>
      calculateChiSquare(
        dataset,
        rowField,
        colField,
        alpha,
        analysisConfig.domains
      ),
    [dataset, rowField, colField, alpha, analysisConfig.domains]
  );

  const rowLabelTitle =
    variableOptions.find((v) => v.value === rowField)?.label ?? rowField;
  const colLabelTitle =
    variableOptions.find((v) => v.value === colField)?.label ?? colField;

  return (
    <div className="space-y-5">
      {/* Bar Konfigurasi Variabel & Alpha */}
      <div className="dash-card grid grid-cols-1 gap-4 rounded-xl p-4 md:grid-cols-12">
        <div className="md:col-span-4">
          <label
            htmlFor="chi-row"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Variabel Baris (Row)
          </label>
          <select
            id="chi-row"
            value={rowField}
            onChange={(e) => handleRowChange(e.target.value)}
            className="dash-input h-9 w-full rounded-lg px-3 text-xs"
          >
            {variableOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor="chi-col"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Variabel Kolom (Column)
          </label>
          <select
            id="chi-col"
            value={colField}
            onChange={(e) => handleColChange(e.target.value)}
            className="dash-input h-9 w-full rounded-lg px-3 text-xs"
          >
            {variableOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <span className="mb-1.5 block text-xs font-medium text-slate-700">
            Taraf Signifikansi (α)
          </span>
          <div className="dash-pill-track grid grid-cols-3 gap-1 rounded-xl p-1">
            {alphaOptions.map((option) => {
              const val = option.value;
              const isActive = alpha === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAlpha(val)}
                  className={`cursor-pointer rounded-lg py-1 font-mono text-xs font-medium transition-all ${
                    isActive
                      ? 'glass-button glass-button-dark glass-button-sm text-white'
                      : 'text-slate-500 hover:text-[#0D1B2D]'
                  }`}
                >
                  {val.toFixed(2)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ringkasan Statistik Uji */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">χ² Hitung</p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D] sm:mt-2 sm:text-2xl">
            {chi.isValid ? chi.chiSquareStat.toFixed(3) : '—'}
          </p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 sm:text-xs">
            N = {chi.grandTotal} observasi
          </p>
        </div>

        <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            χ² Tabel (Kritis)
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D] sm:mt-2 sm:text-2xl">
            {chi.criticalValue !== null ? chi.criticalValue.toFixed(3) : '—'}
          </p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 sm:text-xs">
            df = {chi.df} · α = {chi.alpha}
          </p>
        </div>

        <div className="dash-card dash-card-hover rounded-xl p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">p-Value</p>
          <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D] sm:mt-2 sm:text-2xl">
            {chi.isValid ? chi.pValue.toFixed(4) : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            {!chi.isValid
              ? 'Minimal 2 kelas'
              : chi.pValue < chi.alpha
                ? `p < ${chi.alpha}`
                : `p ≥ ${chi.alpha}`}
          </p>
        </div>

        <div
          className={`dash-card dash-card-hover rounded-xl p-3.5 sm:p-4 ${
            !chi.isValid
              ? 'ring-1 ring-slate-300/70'
              : chi.isSignificant
                ? 'ring-1 ring-orange-300/60'
                : 'ring-1 ring-teal-300/50'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-[11px] font-medium text-slate-500 sm:text-xs">Keputusan Uji</p>
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                !chi.isValid
                  ? 'bg-slate-400'
                  : chi.isSignificant
                    ? 'bg-[#F97316]'
                    : 'bg-[#0D9488]'
              }`}
            />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#0D1B2D] sm:mt-2 sm:text-base">
            {!chi.isValid
              ? 'Tidak Dapat Diuji'
              : chi.isSignificant
                ? 'Tolak H₀ (Signifikan)'
                : 'Gagal Tolak H₀'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            {!chi.isValid
              ? 'Variabel hanya memiliki < 2 nilai'
              : chi.isSignificant
                ? 'Ada asosiasi signifikan'
                : 'Tidak ada asosiasi cukup'}
          </p>
        </div>
      </div>

      {/* Kesimpulan & Rumus */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="dash-card rounded-xl p-4 sm:p-5 lg:col-span-8">
          <h2 className="text-sm font-semibold text-[#0D1B2D]">
            Kesimpulan Uji Hipotesis ({rowLabelTitle} vs {colLabelTitle})
          </h2>
          <div
            className={`dash-insight mt-3 rounded-lg px-4 py-3 text-xs leading-relaxed text-slate-700 ${
              chi.isSignificant ? 'border-l-[#F97316]' : 'border-l-[#0D9488]'
            }`}
          >
            {chi.conclusion}
          </div>
          {chi.assumptionWarning && (
            <p className="mt-3 rounded-lg border border-orange-200/80 bg-orange-50/55 px-3 py-2 text-xs text-orange-800">
              {chi.assumptionWarning}
            </p>
          )}
        </div>

        <div className="dash-card-subtle flex flex-col justify-center overflow-x-auto rounded-xl p-4 text-[#0D1B2D] lg:col-span-4">
          <MathFormula
            latex={String.raw`\chi^2 = \sum_{i=1}^{r}\sum_{j=1}^{c} \frac{(O_{ij} - E_{ij})^2}{E_{ij}}`}
            displayMode
          />
          <p className="mt-2 text-center font-mono text-[11px] tabular-nums text-slate-500">
            E_ij = (R_i × C_j) / N · df = (r−1)(c−1) = {chi.df}
          </p>
        </div>
      </div>

      {/* Tabel Kontingensi O_ij dan E_ij */}
      {chi.isValid && (
        <div className="dash-card overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 px-4 py-3 sm:px-5 sm:py-3.5">
            <h3 className="text-sm font-semibold text-[#0D1B2D]">
              Tabel Kontingensi ({rowLabelTitle} × {colLabelTitle})
            </h3>

            <div className="dash-pill-track grid w-full grid-cols-3 gap-1 rounded-xl p-1 text-xs sm:inline-flex sm:w-auto">
              {[
                { id: 'combined', label: 'O / E' },
                { id: 'observed', label: 'Observasi (O)' },
                { id: 'expected', label: 'Harapan (E)' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setMatrixMode(mode.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all ${
                    matrixMode === mode.id
                      ? 'glass-button glass-button-dark glass-button-sm text-white'
                      : 'text-slate-500 hover:text-[#0D1B2D]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-100/60 text-[11px] font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">{rowLabelTitle}</th>
                  {chi.colLabels.map((col) => (
                    <th key={col} className="px-4 py-2.5 text-right">
                      {col}
                    </th>
                  ))}
                  <th className="bg-slate-100/75 px-5 py-2.5 text-right font-semibold text-slate-700">
                    Total Baris
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/55">
                {chi.rowLabels.map((rLabel, i) => (
                  <tr key={rLabel} className="transition-colors hover:bg-white/75">
                    <td className="px-5 py-3 font-medium text-[#0D1B2D]">
                      {rLabel}
                    </td>
                    {chi.colLabels.map((cLabel, j) => {
                      const obs = chi.observedMatrix[i][j];
                      const exp = chi.expectedMatrix[i][j];
                      return (
                        <td
                          key={cLabel}
                          className="px-4 py-3 text-right font-mono tabular-nums"
                        >
                          {matrixMode === 'observed' && (
                            <span className="font-medium text-[#0D1B2D]">{obs}</span>
                          )}
                          {matrixMode === 'expected' && (
                            <span className="text-slate-600">{exp.toFixed(2)}</span>
                          )}
                          {matrixMode === 'combined' && (
                            <div className="leading-tight">
                              <span className="block font-medium text-[#0D1B2D]">
                                {obs}
                              </span>
                              <span className="block text-[10px] text-slate-400">
                                E: {exp.toFixed(1)}
                              </span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                    <td className="bg-slate-100/45 px-5 py-3 text-right font-mono font-medium tabular-nums text-[#0D1B2D]">
                      {chi.rowTotals[i]}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-slate-200/80 bg-slate-100/55 font-mono text-xs font-medium tabular-nums text-slate-800">
                <tr>
                  <td className="px-5 py-2.5 font-sans text-slate-700">Total Kolom</td>
                  {chi.colTotals.map((total, idx) => (
                    <td key={idx} className="px-4 py-2.5 text-right">
                      {total}
                    </td>
                  ))}
                  <td className="bg-slate-100/80 px-5 py-2.5 text-right font-semibold text-[#0D1B2D]">
                    {chi.grandTotal}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default ChiSquareView;
