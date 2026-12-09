import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getAuthErrorMessage, loginWithEmail, registerWithEmail } from '../services/authService';
import BrandMark from './BrandMark';

const FIELD_CLASS = 'dash-input h-9 w-full rounded-lg px-3 text-xs placeholder:text-slate-400 disabled:bg-slate-100/70 disabled:text-slate-500';
const LABEL_CLASS = 'mb-1.5 block text-xs font-medium text-slate-700';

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
    <div className="app-atmosphere relative flex min-h-screen flex-col justify-between overflow-hidden text-[#0D1B2D]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-[12%] h-64 w-64 rounded-full bg-teal-200/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[12%] bottom-[16%] h-64 w-64 rounded-full bg-orange-200/25 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex h-16 w-full max-w-5xl items-center px-6">
        <button
          type="button"
          disabled={isDisabled}
          onClick={onBackToLanding}
          className="cursor-pointer text-xs font-medium text-slate-600 transition-colors hover:text-[#0D1B2D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          ← Kembali ke Beranda
        </button>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        <div className="glass-card w-full max-w-[390px] rounded-2xl p-7">
          {authError && (
            <p
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50/75 px-3 py-2 text-xs text-red-700"
            >
              {authError}
            </p>
          )}

          <div className="text-center">
            <BrandMark className="mx-auto h-9 w-9" />
            <h1 className="mt-4 text-lg font-semibold tracking-tight text-[#0D1B2D]">
              {isSignup ? 'Daftar Akun Advokastra' : 'Masuk ke Advokastra'}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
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
              className="glass-button glass-button-dark mt-4 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting ? pendingLabel : submitLabel}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
            <span>{isSignup ? 'Sudah punya akun?' : 'Belum punya akun?'}</span>
            <button
              type="button"
              disabled={isDisabled}
              onClick={onSwitchForm}
              className="glass-button glass-button-light glass-button-sm cursor-pointer rounded-lg px-3 py-1.5 font-medium text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSignup ? 'Masuk' : 'Daftar'}
            </button>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-slate-400">
        Advokastra Analytics · BEM UPI Kampus Cibiru
      </footer>
    </div>
  );
}

export default AuthPage;
