import { useEffect, useId } from 'react';
import { Loader2, X } from 'lucide-react';

/**
 * Dialog konfirmasi umum bergaya frosted-glass untuk aksi sensitif di ruang kerja.
 */
function ConfirmModal({
  isOpen,
  isPending = false,
  zIndexClass = 'z-50',
  icon: Icon,
  title,
  description,
  closeLabel = 'Tutup konfirmasi',
  cancelLabel = 'Batal',
  confirmLabel = 'Ya, Lanjutkan',
  pendingLabel = 'Memproses...',
  onCancel,
  onConfirm,
}) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isPending) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPending, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <div
        className="animate-overlay-in fixed inset-0 bg-slate-950/25 backdrop-blur-[3px]"
        onClick={() => {
          if (!isPending) onCancel();
        }}
        aria-hidden="true"
      />

      <div className="animate-page-enter glass-card relative z-10 w-full max-w-[380px] rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="glass-card-subtle relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
            {Icon && <Icon className="h-4 w-4 text-slate-700" />}
            <span
              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-[#F97316]"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100/80 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id={titleId}
          className="mt-4 text-sm font-semibold tracking-tight text-[#0D1B2D]"
        >
          {title}
        </h2>
        <p
          id={descriptionId}
          className="mt-1.5 text-xs leading-relaxed text-slate-500"
        >
          {description}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-200/70 pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center justify-center rounded-lg px-3 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isPending ? pendingLabel : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
