import { useEffect } from 'react';
import { Loader2, LogOut, X } from 'lucide-react';

/**
 * Modal konfirmasi sebelum mengakhiri sesi autentikasi Firebase.
 */
function LogoutConfirmModal({
  isOpen,
  isLoggingOut = false,
  accountLabel = 'Pengurus Advokastra',
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoggingOut) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoggingOut, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-dialog-title"
      aria-describedby="logout-dialog-description"
    >
      <div
        className="animate-overlay-in fixed inset-0 bg-slate-950/25 backdrop-blur-[3px]"
        onClick={() => {
          if (!isLoggingOut) onCancel();
        }}
        aria-hidden="true"
      />

      <div className="animate-page-enter glass-card relative z-10 w-full max-w-[380px] rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="glass-card-subtle relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
            <LogOut className="h-4 w-4 text-slate-700" />
            <span
              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-[#F97316]"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onCancel}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100/80 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Tutup konfirmasi keluar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="logout-dialog-title"
          className="mt-4 text-sm font-semibold tracking-tight text-[#0D1B2D]"
        >
          Keluar dari ruang kerja?
        </h2>
        <p
          id="logout-dialog-description"
          className="mt-1.5 text-xs leading-relaxed text-slate-500"
        >
          Sesi aktif untuk{' '}
          <span className="font-medium text-slate-800">{accountLabel}</span> akan
          diakhiri dan Anda akan kembali ke halaman beranda.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-200/70 pt-4">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onCancel}
            className="glass-button glass-button-light glass-button-sm inline-flex h-8 cursor-pointer items-center justify-center rounded-lg px-3 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onConfirm}
            className="glass-button glass-button-dark glass-button-sm inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoggingOut && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isLoggingOut ? 'Mengakhiri sesi...' : 'Ya, Keluar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default LogoutConfirmModal;
