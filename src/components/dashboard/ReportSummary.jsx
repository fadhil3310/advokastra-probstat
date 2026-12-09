import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { LLM_PROVIDERS } from '../../services/llmService';
import { buildReportSummaryInput, getReportSummaryId } from '../../utils/reportSummary';

function ReportSummary({ rows, category, prodi, highUrgency, summaries, settings, onOpenSettings }) {
  const [identity, setIdentity] = useState(null);
  const { entries, request } = summaries;

  useEffect(() => {
    let active = true;
    getReportSummaryId(rows, category, prodi)
      .then((id) => {
        if (active) setIdentity({ rows, category, prodi, id });
      })
      .catch(() => {
        if (active) setIdentity({ rows, category, prodi, failed: true });
      });
    return () => { active = false; };
  }, [rows, category, prodi]);

  const current = identity?.rows === rows && identity.category === category && identity.prodi === prodi
    ? identity
    : null;
  const id = current?.id;
  const entry = id ? entries[id] : null;

  useEffect(() => {
    if (id && !entry) void request(id);
  }, [id, entry, request]);

  const isLoading = !current?.failed && (!entry || entry.status === 'loading');
  const isGenerating = entry?.status === 'generating';
  const canGenerate = entry?.status === 'missing' || entry?.status === 'generation-error';
  const text = entry?.text ?? entry?.textToSave;
  const handleGenerate = () => {
    if (entry.textToSave) {
      void request(id, { textToSave: entry.textToSave });
      return;
    }
    const input = buildReportSummaryInput(rows, category, prodi, highUrgency);
    void request(id, { settings, input });
  };

  return (
    <section aria-label="Ringkasan AI" className="mb-3 rounded-lg border border-orange-200/75 bg-orange-50/70 px-3.5 py-3">
      <h4 className="flex items-center gap-2 text-xs font-semibold text-[#0D1B2D]">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-orange-700" aria-hidden="true" />
        Ringkasan AI
      </h4>

      {(isLoading || isGenerating) && (
        <p role="status" className="mt-2 flex items-center gap-2 text-xs text-slate-600">
          <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {isGenerating ? 'Memproses ringkasan AI…' : 'Memeriksa ringkasan tersimpan…'}
        </p>
      )}

      {current?.failed && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          Ringkasan tidak dapat dimuat. Buka dasbor melalui HTTPS atau localhost.
        </p>
      )}

      {text && <p className="mt-2 text-xs leading-relaxed break-words whitespace-pre-line text-slate-700">{text}</p>}
      {entry?.message && <p role="alert" className="mt-2 text-xs text-red-700">{entry.message}</p>}

      {entry?.status === 'load-error' && (
        <button
          type="button"
          onClick={() => void request(id)}
          className="glass-button glass-button-light glass-button-sm mt-2.5 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          Coba Muat Lagi
        </button>
      )}

      {canGenerate && (settings || entry.textToSave ? (
        <>
          {!entry.textToSave && (
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Pembuatan ringkasan mengirim statistik dan cuplikan deskripsi laporan ke {LLM_PROVIDERS[settings.provider].label}.
            </p>
          )}
          <button
            type="button"
            onClick={handleGenerate}
            className="glass-button glass-button-dark glass-button-sm mt-2.5 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-white"
          >
            {entry.textToSave ? 'Simpan Lagi' : 'Buat Ringkasan'}
          </button>
        </>
      ) : (
        <>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Atur penyedia dan kunci API untuk membuat ringkasan.
          </p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="glass-button glass-button-light glass-button-sm mt-2.5 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            Buka Pengaturan
          </button>
        </>
      ))}
    </section>
  );
}

export default ReportSummary;
