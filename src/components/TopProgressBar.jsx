import { Loader2 } from 'lucide-react';

/**
 * Indikator loading top bar 3px + optional full-screen transition curtain untuk perpindahan halaman.
 */
function TopProgressBar({ active = false, message = null }) {
  if (!active && !message) return null;

  return (
    <>
      {active && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden bg-slate-200/75"
        >
          <div className="h-full w-1/2 rounded-full bg-[#F97316] animate-progress-line" />
        </div>
      )}

      {message && (
        <div
          role="status"
          aria-live="polite"
          className="animate-overlay-in fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-slate-50/82 backdrop-blur-[3px]"
        >
          <div className="glass-card flex h-10 w-10 items-center justify-center rounded-xl">
            <Loader2 className="h-4 w-4 animate-spin text-[#F97316]" />
          </div>
          <p className="text-xs font-medium text-slate-600">{message}</p>
        </div>
      )}
    </>
  );
}

export default TopProgressBar;
