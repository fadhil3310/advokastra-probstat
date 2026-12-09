import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  getAuthErrorMessage,
  loginAsGuest,
  loginWithEmail,
} from '../services/authService';
import BrandMark from './BrandMark';

/**
 * Halaman autentikasi Firebase sebelum memasuki Workspace Dashboard.
 */
function LoginPage({
  onLoginSuccess,
  onBackToLanding,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingMode, setLoadingMode] = useState(null);
  const [authError, setAuthError] = useState(null);

  const isLoading = loadingMode !== null;

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    if (isLoading) return;

    setAuthError(null);
    setLoadingMode('form');
    try {
      const user = await loginWithEmail(email, password);
      onLoginSuccess(user);
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
      setLoadingMode(null);
    }
  };

  const handleGuestLogin = async () => {
    if (isLoading) return;

    setAuthError(null);
    setLoadingMode('guest');
    try {
      const user = await loginAsGuest();
      onLoginSuccess(user);
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
      setLoadingMode(null);
    }
  };

  return (
    <div className="app-atmosphere relative flex min-h-screen flex-col justify-between overflow-hidden text-[#0D1B2D]">
      {/* Nuansa Glow Halus Selaras Landing Page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-[12%] h-64 w-64 rounded-full bg-teal-200/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[12%] bottom-[16%] h-64 w-64 rounded-full bg-orange-200/25 blur-3xl"
      />

      {/* Top Bar Ringkas */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-5xl items-center px-6">
        <button
          type="button"
          disabled={isLoading}
          onClick={onBackToLanding}
          className="cursor-pointer text-xs font-medium text-slate-600 transition-colors hover:text-[#0D1B2D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          ← Kembali ke Beranda
        </button>
      </header>

      {/* Kartu Login Utama di Tengah */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        <div className="glass-card w-full max-w-[390px] rounded-2xl p-7">
          {authError && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50/75 px-3 py-2 text-xs text-red-700"
            >
              {authError}
            </div>
          )}

          {/* Header Kartu */}
          <div className="text-center">
            <BrandMark className="mx-auto h-9 w-9" />

            <h1 className="mt-4 text-center text-lg font-semibold tracking-tight text-[#0D1B2D]">
              Masuk ke Advokastra
            </h1>
            <p className="mt-1 text-center text-xs text-slate-500">
              Akses ruang kerja analisis aspirasi BEM UPI Cibiru
            </p>
          </div>

          {/* Form Input Minimalis */}
          <form onSubmit={handleFormSubmit} className="mt-6 space-y-3.5" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Email Kampus / Akun Pengurus
              </label>
              <input
                id="login-email"
                type="email"
                disabled={isLoading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="advokastra@upi.edu"
                className="dash-input h-9 w-full rounded-lg px-3 text-xs placeholder:text-slate-400 disabled:bg-slate-100/70 disabled:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                disabled={isLoading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="dash-input h-9 w-full rounded-lg px-3 text-xs placeholder:text-slate-400 disabled:bg-slate-100/70 disabled:text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="glass-button glass-button-dark mt-4 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loadingMode === 'form' && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>
                {loadingMode === 'form'
                  ? 'Memverifikasi sesi...'
                  : 'Masuk ke Dashboard'}
              </span>
            </button>
          </form>

          {/* Pemisah & Tombol Akses Cepat Demo */}
          {/* <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-200" />
            <span className="text-[11px] uppercase text-zinc-400">atau</span>
            <div className="h-px flex-1 bg-zinc-200" />
          </div> */}

          {/* <button
            type="button"
            disabled={isLoading}
            onClick={handleGuestLogin}
            className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loadingMode === 'guest' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F97316]" />
            ) : (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#F97316]"
                aria-hidden="true"
              />
            )}
            <span>
              {loadingMode === 'guest'
                ? 'Membuka workspace...'
                : 'Masuk sebagai Tamu / Dosen Penguji'}
            </span>
          </button> */}
        </div>
      </main>

      {/* Footer Ringkas Halaman Login */}
      <footer className="relative z-10 py-5 text-center text-[11px] text-slate-400">
        Advokastra Analytics · BEM UPI Kampus Cibiru
      </footer>
    </div>
  );
}

export default LoginPage;
