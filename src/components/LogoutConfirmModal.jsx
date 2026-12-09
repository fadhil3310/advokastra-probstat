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
        className="animate-overlay-in fixed inset-0 bg-zinc-950/20 backdrop-blur-[2px]"
        onClick={() => {
          if (!isLoggingOut) onCancel();
        }}
        aria-hidden="true"
      />

      <div className="animate-page-enter relative z-10 w-full max-w-[380px] rounded-2xl border border-zinc-200 bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
        <div className="flex items-start justify-between gap-3">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-[#FAFAFA]">
            <LogOut className="h-4 w-4 text-zinc-700" />
            <span
              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-[#F97316]"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onCancel}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Tutup konfirmasi keluar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="logout-dialog-title"
          className="mt-4 text-sm font-semibold tracking-tight text-zinc-950"
        >
          Keluar dari ruang kerja?
        </h2>
        <p
          id="logout-dialog-description"
          className="mt-1.5 text-xs leading-relaxed text-zinc-500"
        >
          Sesi aktif untuk{' '}
          <span className="font-medium text-zinc-800">{accountLabel}</span> akan
          diakhiri dan Anda akan kembali ke halaman beranda.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onCancel}
            className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onConfirm}
            className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-70"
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
