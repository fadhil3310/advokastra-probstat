import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getAuthErrorMessage, loginWithEmail, registerWithEmail } from '../services/authService';
import BrandMark from './BrandMark';

const FIELD_CLASS = 'h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none disabled:bg-zinc-50 disabled:text-zinc-500';
const LABEL_CLASS = 'mb-1.5 block text-xs font-medium text-zinc-700';

function AuthPage({ isSignup, isSessionReady, onBackToLanding, onSwitchForm }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState(null);
  const isDisabled = isSubmitting || !isSessionReady;

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    if (isDisabled) return;

    const fields = new FormData(event.currentTarget);
    const email = fields.get('email')?.trim();
    const password = fields.get('password');
    if (!email || !password) {
      setAuthError('Email dan kata sandi wajib diisi.');
      return;
    }
    if (isSignup && password !== fields.get('confirmPassword')) {
      setAuthError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setAuthError(null);
    setIsSubmitting(true);
    try {
      const authenticate = isSignup ? registerWithEmail : loginWithEmail;
      await authenticate(email, password);
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitLabel = isSignup ? 'Buat Akun' : 'Masuk ke Dashboard';
  const pendingLabel = isSignup ? 'Mendaftarkan akun...' : 'Memverifikasi sesi...';

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#FAFAFA] text-zinc-950">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_45%,transparent_100%)]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #f4f4f5 1px, transparent 1px), linear-gradient(to bottom, #f4f4f5 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      <header className="relative z-10 mx-auto flex h-16 w-full max-w-5xl items-center px-6">
        <button
          type="button"
          disabled={isDisabled}
          onClick={onBackToLanding}
          className="cursor-pointer text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ← Kembali ke Beranda
        </button>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[380px] rounded-2xl border border-zinc-200 bg-white p-7 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          {authError && (
            <p
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs text-red-700"
            >
              {authError}
            </p>
          )}

          <div className="text-center">
            <BrandMark className="mx-auto h-9 w-9" />
            <h1 className="mt-4 text-lg font-medium tracking-tight text-zinc-950">
              {isSignup ? 'Daftar Akun Advokastra' : 'Masuk ke Advokastra'}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Akses ruang kerja analisis aspirasi BEM UPI Cibiru
            </p>
          </div>

          <form onSubmit={handleFormSubmit} className="mt-6 space-y-3.5" noValidate>
            <div>
              <label htmlFor="auth-email" className={LABEL_CLASS}>
                {isSignup ? 'Email' : 'Email Kampus / Akun Pengurus'}
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                disabled={isDisabled}
                placeholder="advokastra@upi.edu"
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <label htmlFor="auth-password" className={LABEL_CLASS}>
                Kata Sandi
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                required
                disabled={isDisabled}
                className={FIELD_CLASS}
              />
            </div>

            {isSignup && (
              <div>
                <label htmlFor="auth-confirm-password" className={LABEL_CLASS}>
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="auth-confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  disabled={isDisabled}
                  className={FIELD_CLASS}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isDisabled}
              className="mt-4 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-zinc-950 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting ? pendingLabel : submitLabel}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-zinc-500">
            <span>{isSignup ? 'Sudah punya akun?' : 'Belum punya akun?'}</span>
            <button
              type="button"
              disabled={isDisabled}
              onClick={onSwitchForm}
              className="cursor-pointer rounded-lg border border-zinc-200 px-3 py-1.5 font-medium text-zinc-900 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSignup ? 'Masuk' : 'Daftar'}
            </button>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-zinc-400">
        Advokastra Analytics · BEM UPI Kampus Cibiru
      </footer>
    </div>
  );
}

export default AuthPage;
