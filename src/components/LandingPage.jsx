import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart2,
  FileText,
  Send,
  Table2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  calculateDescriptive,
  calculateLinearRegression,
  calculatePoisson,
} from '../utils/statsEngine';
import heroBackground from '../assets/hero-bg.png';
import BrandMark from './BrandMark';
import MathFormula from './MathFormula';

const WORKFLOW_STEPS = [
  {
    number: '01',
    accentClass: 'bg-[#1E324B] text-white',
    lineClass: 'bg-[#1E324B]/20',
    title: 'Ingesti & Validasi Data',
    description:
      'Kumpulkan aspirasi dari formulir atau unggah ekspor CSV dengan validasi kolom otomatis, termasuk dukungan deskripsi kasus.',
  },
  {
    number: '02',
    accentClass: 'bg-[#0D9488] text-white',
    lineClass: 'bg-[#0D9488]/25',
    title: 'Pengujian Hipotesis & Estimasi',
    description:
      'Identifikasi kategori dominan, hitung selang kepercayaan proporsi, dan uji independensi Chi-Square lintas variabel kampus.',
  },
  {
    number: '03',
    accentClass: 'bg-[#F97316] text-white',
    lineClass: 'bg-[#F97316]/25',
    title: 'Proyeksi Tren & Kesiapan Layanan',
    description:
      'Proyeksikan volume laporan minggu berikutnya dengan Regresi Linear dan ukur peluang lonjakan via Distribusi Poisson.',
  },
];

const METHODOLOGY_CARDS = [
  {
    badge: 'Deskriptif & CI',
    tabId: 'proportion',
    dotClass: 'bg-[#1E324B]',
    title: 'Estimasi Proporsi & Deskriptif',
    description:
      'Mengukur dominasi kategori laporan, ringkasan durasi penanganan, serta rentang proporsi sebenarnya pada populasi mahasiswa.',
    formulas: [String.raw`\hat{p} \pm z_{\alpha/2}\sqrt{\frac{\hat{p}(1-\hat{p})}{n}}`],
  },
  {
    badge: 'Uji Independensi',
    tabId: 'chisquare',
    dotClass: 'bg-[#0D9488]',
    title: 'Uji Independensi Chi-Square (χ²)',
    description:
      'Menguji apakah distribusi kategori aspirasi, urgensi, atau status penyelesaian berkaitan signifikan dengan program studi dan angkatan.',
    formulas: [String.raw`\chi^2 = \sum \frac{(O_{ij} - E_{ij})^2}{E_{ij}}`],
  },
  {
    badge: 'Prediksi & Laju',
    tabId: 'regression',
    dotClass: 'bg-[#F97316]',
    title: 'Regresi Linear & Distribusi Poisson',
    description:
      'Memetakan arah laju pertumbuhan aspirasi antar minggu serta menghitung peluang terjadinya lonjakan laporan dalam satu pekan.',
    formulas: [
      String.raw`\hat{y} = a + bx`,
      String.raw`P(X = x) = \frac{\lambda^x e^{-\lambda}}{x!}`,
    ],
  },
];

const STUDY_PRODI = ['RPL', 'Tekkom', 'PGSD', 'PGPAUD', 'Multimedia'];
const STUDY_KATEGORI = [
  'Fasilitas Kampus',
  'Akademik & Perkuliahan',
  'UKT & Keuangan',
  'Layanan Administrasi',
  'Kemahasiswaan',
];
const STUDY_ANGKATAN = ['2022', '2023', '2024', '2025'];

function HeroPaperIllustrations() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 mx-auto max-w-[1280px]"
    >
      <div className="hero-paper hero-paper-data">
        <span className="hero-paper-tape" />
        <div className="flex items-center justify-between">
          <span className="hero-paper-kicker">DATA / 90</span>
          <span className="h-2 w-2 rounded-full bg-[#f36b2b]" />
        </div>
        <div className="mt-4 space-y-2">
          <span className="hero-paper-line w-[72%]" />
          <span className="hero-paper-line w-[88%]" />
          <span className="hero-paper-line w-[55%]" />
        </div>
        <div className="mt-5 flex h-12 items-end gap-1.5 border-b border-slate-300/70 pb-1">
          {[35, 58, 45, 82, 65, 92].map((height, index) => (
            <span
              key={height}
              className="flex-1 rounded-t-sm bg-[#f36b2b]/75"
              style={{ height: `${height}%`, opacity: 0.5 + index * 0.08 }}
            />
          ))}
        </div>
        <span className="hero-paper-note">aspirasi / minggu</span>
      </div>

      <div className="hero-paper hero-paper-test">
        <span className="hero-paper-clip" />
        <div className="flex items-start justify-between">
          <div>
            <span className="hero-paper-kicker">UJI HIPOTESIS</span>
            <p className="mt-1 font-mono text-xl font-bold text-[#132238]">χ²</p>
          </div>
          <span className="rounded-full bg-teal-100 px-2 py-0.5 font-mono text-[7px] font-bold text-teal-700">
            α .05
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 overflow-hidden rounded-md border border-slate-300/80 text-center font-mono text-[7px] text-slate-500">
          {['O', 'E', 'Δ', '18', '15', '3', '12', '14', '-2'].map((cell) => (
            <span key={cell} className="border-r border-b border-slate-200 py-1.5">
              {cell}
            </span>
          ))}
        </div>
        <p className="mt-3 font-mono text-[8px] text-slate-500">p-value = 0.032</p>
      </div>

      <div className="hero-paper hero-paper-trend">
        <div className="flex items-center justify-between">
          <span className="hero-paper-kicker">TREND REPORT</span>
          <TrendingUp className="h-3.5 w-3.5 text-teal-600" />
        </div>
        <svg className="mt-3 h-16 w-full" viewBox="0 0 120 56" fill="none">
          <path d="M4 46H116M4 28H116M4 10H116" stroke="#cbd5e1" strokeDasharray="2 3" />
          <path
            d="M5 43C18 39 23 42 34 34C44 27 51 34 62 25C72 17 81 23 91 15C101 7 106 11 116 5"
            stroke="#249b93"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="62" cy="25" r="3" fill="#f36b2b" />
          <circle cx="116" cy="5" r="3" fill="#f36b2b" />
        </svg>
        <div className="mt-1 flex justify-between font-mono text-[7px] text-slate-400">
          <span>W01</span>
          <span>W06</span>
          <span>W12</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Halaman pembuka aplikasi bergaya dub.co yang menjadi gerbang menuju Workspace Dashboard.
 */
function LandingPage({
  dataset = [],
  notification = null,
  onDismissNotification,
  onOpenDashboard,
  onOpenAspirationForm,
}) {
  const previewStats = useMemo(() => {
    const descriptive = calculateDescriptive(dataset, 'kategori');
    const regression = calculateLinearRegression(dataset, 'ALL', 3);
    const poisson = calculatePoisson(dataset, 8, 'ALL');
    const topCategory = descriptive.frequencies[0] ?? null;

    return {
      total: descriptive.totalCount,
      topCategory,
      topCategories: descriptive.frequencies.slice(0, 4),
      lambda: poisson.lambda,
      slope: regression.slope,
      rSquared: regression.rSquared,
      totalWeeks: poisson.totalWeeks,
    };
  }, [dataset]);

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0D1B2D]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/80 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Kiri: Logo + Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 text-left"
          >
            <BrandMark className="h-5 w-5 shrink-0" />
            <span className="text-sm font-bold tracking-tight text-[#0D1B2D]">
              advokastra
            </span>
            <span className="glass-chip hidden rounded-md px-1.5 py-0.5 text-[10px] font-medium text-slate-600 lg:inline-flex">
              UPI Cibiru
            </span>
          </button>

          {/* Tengah: 4 Link Navigasi Seimbang */}
          <nav
            aria-label="Navigasi halaman awal"
            className="hidden items-center gap-1 rounded-full border border-slate-200/75 bg-white/65 px-1.5 py-1 shadow-[inset_0_1px_0_white] md:flex"
          >
            {[
              { id: 'pratinjau', label: 'Pratinjau' },
              { id: 'alur-kerja', label: 'Alur Kerja' },
              { id: 'metodologi', label: 'Metodologi' },
              { id: 'studi-kasus', label: 'Studi Kasus' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="cursor-pointer rounded-full px-3 py-1 text-[13px] font-medium text-slate-600 transition-colors hover:bg-white hover:text-[#0D1B2D]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Kanan: Aksi Formulir & Dashboard */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenAspirationForm}
              className="glass-button glass-button-light glass-button-sm cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 sm:px-3"
            >
              Isi Aspirasi
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboard('overview')}
              className="glass-button glass-button-dark glass-button-sm cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-white sm:px-3.5"
            >
              Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section dengan tipografi editorial */}
      <section
        className="relative overflow-hidden bg-cover bg-center bg-no-repeat pt-16 pb-20 sm:pt-20 sm:pb-24"
        style={{ backgroundImage: `url(${heroBackground})` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_66%,transparent_100%)]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[16%] left-[58%] h-52 w-52 rounded-full bg-orange-200/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[16%] bottom-[10%] h-56 w-56 rounded-full bg-teal-200/20 blur-3xl"
        />

        <div aria-hidden="true" className="hero-god-rays" />

        <HeroPaperIllustrations />

        <div className="relative z-10 mx-auto max-w-5xl px-6">
          <div className="mx-auto max-w-[860px]">
            <h1 className="hero-title relative z-10 text-[clamp(2.75rem,8.2vw,7rem)] font-black leading-[0.84] tracking-[-0.065em]">
              <span className="block whitespace-nowrap">
                <span className="hero-word-ink">Ubah</span>
                <span className="hero-word-orange hero-word-aspirasi ml-[0.25em]">
                  aspirasi
                </span>
              </span>
              <span className="hero-word-ink block mt-[0.1em]">mahasiswa</span>
              <span className="mt-[0.3em] flex items-end gap-[0.12em] pl-[0.02em] whitespace-nowrap">
                <span className="hero-script hero-word-ink mb-[0.04em] text-[0.55em] font-normal tracking-[-0.06em]">
                  menjadi
                </span>
                <span className="hero-word-orange text-[0.7em] tracking-[-0.055em]">
                  keputusan
                </span>

                <span className="translate-y-5 lg:translate-y-10 block pr-[0.5em] text-right text-[0.72em] tracking-[-0.055em] ml-[0.05em]">
                  <span className="hero-word-teal hero-word-terukur">terukur</span>
                </span>
              </span>
            </h1>

            <div className="pt-20 max-w-[470px]">
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Platform analisis pola distribusi, uji independensi Chi-Square,
                dan prediksi tren volume aspirasi berbasis
                data.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenDashboard('overview')}
                  className="glass-button glass-button-dark cursor-pointer rounded-xl px-5 py-3 text-sm font-medium text-white"
                >
                  Mulai Analisis
                </button>
                <button
                  type="button"
                  onClick={onOpenAspirationForm}
                  className="glass-button glass-button-light cursor-pointer rounded-xl px-5 py-3 text-sm font-medium text-slate-800"
                >
                  Isi Aspirasi
                </button>
              </div>
            </div>
          </div>

          {notification && notification.type === 'error' && (
            <div
              role="alert"
              className="glass-card mx-auto mt-8 flex max-w-[860px] items-start justify-between gap-3 rounded-xl p-3.5 text-left"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-zinc-900">
                    {notification.title}
                  </p>
                  <ul className="space-y-0.5 text-xs text-zinc-500">
                    {notification.details?.map((msg, idx) => (
                      <li key={idx}>{msg}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissNotification}
                className="cursor-pointer rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label="Tutup pesan error"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Atmosfer Lanjutan Bawah Hero (Selaras Tone Langit, Teal & Oranye) */}
      <div className="landing-lower-atmosphere">
        {/* Pratinjau Dashboard Interaktif */}
        <section id="pratinjau" className="relative z-10 px-4 pt-2 pb-10 sm:px-6 sm:pb-14">
          <div className="glass-card mx-auto max-w-5xl rounded-[28px] px-4 pt-7 pb-6 sm:rounded-[34px] sm:px-8 sm:pt-9 sm:pb-8">
            {/* 3 Pill Tombol Modul */}
            <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDashboard('overview')}
                className="glass-card glass-card-interactive flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[#0D1B2D]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                  <BarChart2 className="h-3.5 w-3.5" />
                </span>
                <span>Pola &amp; Statistika Deskriptif</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDashboard('chisquare')}
                className="glass-card glass-card-interactive flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[#0D1B2D]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-teal-50 text-[#0D9488]">
                  <Table2 className="h-3.5 w-3.5" />
                </span>
                <span>Proporsi &amp; Uji Chi-Square</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDashboard('regression')}
                className="glass-card glass-card-interactive flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[#0D1B2D]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-orange-50 text-[#F97316]">
                  <TrendingUp className="h-3.5 w-3.5" />
                </span>
                <span>Prediksi Tren &amp; Poisson</span>
              </button>
            </div>

            {/* Interactive Mini-Preview Window */}
            <div className="dash-card mx-auto max-w-4xl rounded-2xl p-4 text-left sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    advokastra / overview
                  </span>
                  <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-slate-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                    {previewStats.total} Aspirasi Aktif
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenDashboard('overview')}
                  className="glass-button glass-button-light glass-button-sm inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  <span>Buka Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Baris Metrik Nyata */}
              <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="dash-card-subtle dash-card-hover rounded-xl p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Total Aspirasi
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D]">
                    {previewStats.total}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Periode {previewStats.totalWeeks} minggu
                  </p>
                </div>

                <div className="dash-card-subtle dash-card-hover rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-medium text-slate-500">
                      Kategori Dominan
                    </p>
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F97316]" />
                  </div>
                  <p className="mt-1.5 truncate text-sm font-semibold text-[#0D1B2D]">
                    {previewStats.topCategory ? previewStats.topCategory.value : '-'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                    {previewStats.topCategory
                      ? `${previewStats.topCategory.count} kasus (${previewStats.topCategory.relativeFreq.toFixed(1)}%)`
                      : '0 kasus'}
                  </p>
                </div>

                <div className="dash-card-subtle dash-card-hover rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-medium text-slate-500">
                      Laju Kedatangan (λ)
                    </p>
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0D9488]" />
                  </div>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D]">
                    {previewStats.lambda.toFixed(2)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Aspirasi / minggu
                  </p>
                </div>

                <div className="dash-card-subtle dash-card-hover rounded-xl p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Kemiringan Tren (b)
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0D1B2D]">
                    {previewStats.slope >= 0 ? '+' : ''}
                    {previewStats.slope.toFixed(2)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                    R² = {(previewStats.rSquared * 100).toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* Cuplikan Distribusi + Ringkasan Akses */}
              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200/65 pt-4 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-7">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-medium">Distribusi Kategori Teratas</span>
                    <span className="font-mono tabular-nums">Top {previewStats.topCategories.length}</span>
                  </div>
                  {previewStats.topCategories.map((item, idx) => (
                    <div key={item.value} className="grid grid-cols-12 items-center gap-2.5 text-xs">
                      <span className="col-span-5 truncate font-medium text-slate-700 sm:col-span-5">
                        {item.value}
                      </span>
                      <div className="col-span-4 h-2 overflow-hidden rounded-full bg-slate-200/70 sm:col-span-4">
                        <div
                          className={`h-full rounded-full ${
                            idx === 0 ? 'bg-[#F97316]' : 'bg-[#1E324B]'
                          }`}
                          style={{ width: `${Math.min(100, item.relativeFreq * 2.2)}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right font-mono text-[11px] tabular-nums text-slate-600">
                        {item.count} ({item.relativeFreq.toFixed(0)}%)
                      </span>
                    </div>
                  ))}
                </div>

                <div className="dash-insight flex flex-col justify-between rounded-xl border-l-[#0D9488] p-4 lg:col-span-5">
                  <div>
                    <p className="text-[11px] font-semibold text-[#0D1B2D]">
                      Ringkasan Siap Analisis
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {previewStats.topCategory
                        ? `Kategori ${previewStats.topCategory.value} mendominasi ${previewStats.topCategory.relativeFreq.toFixed(1)}% laporan dengan rata-rata ${previewStats.lambda.toFixed(1)} aspirasi/pekan.`
                        : 'Siap memproses data aspirasi mahasiswa lintas program studi.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('overview')}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#0D9488] transition-colors hover:text-[#0F766E]"
                  >
                    <span>Lihat detail breakdown &amp; sampel</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section A — Alur Kerja Sistem & Peran Pengguna */}
        <section id="alur-kerja" className="relative z-10 px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-5xl">
            <div className="max-w-xl">
              <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                Alur Kerja Sistem
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#0D1B2D] sm:text-[28px]">
                Dari formulir aspirasi menjadi dasar kebijakan terukur
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="glass-card dash-card-hover flex flex-col rounded-2xl p-6"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold tabular-nums shadow-xs ${step.accentClass}`}
                    >
                      {step.number}
                    </span>
                    <div
                      className={`h-px flex-1 ${step.lineClass}`}
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-[#0D1B2D]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Pintu Masuk Dua Peran */}
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="dash-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="glass-chip mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#0D9488]">
                    <Send className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-semibold text-[#0D1B2D]">
                      Untuk Mahasiswa
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Isi laporan terpandu dengan contoh kategori dan unduh file CSV.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenAspirationForm}
                  className="glass-button glass-button-light glass-button-sm shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium text-slate-700"
                >
                  Isi Aspirasi
                </button>
              </div>

              <div className="dash-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="glass-chip mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#0D1B2D]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-semibold text-[#0D1B2D]">
                      Untuk Pengurus Advokastra
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Kelola dataset CSV/Firestore dan baca hasil statistik inferensial.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDashboard('overview')}
                  className="glass-button glass-button-dark glass-button-sm shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium text-white"
                >
                  Buka Dashboard
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section B — Landasan Metodologi & Rumus Probstat */}
        <section id="metodologi" className="relative z-10 px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-5xl">
            <div className="max-w-xl">
              <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                Landasan Metodologi
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#0D1B2D] sm:text-[28px]">
                Formulasi probabilitas dan statistika inferensial
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {METHODOLOGY_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="glass-card dash-card-hover flex flex-col justify-between gap-5 rounded-2xl p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium text-slate-700">
                        <span className={`h-1.5 w-1.5 rounded-full ${card.dotClass}`} />
                        {card.badge}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenDashboard(card.tabId)}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-500 transition-colors hover:text-[#0D1B2D]"
                      >
                        <span>Buka modul</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    <h3 className="mt-3.5 text-sm font-semibold text-[#0D1B2D]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {card.description}
                    </p>
                  </div>

                  <div className="dash-card-subtle space-y-2 overflow-x-auto rounded-xl px-4 py-3 text-[#0D1B2D]">
                    {card.formulas.map((latexExpr, idx) => (
                      <MathFormula key={idx} latex={latexExpr} displayMode />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section C — Cakupan Variabel Studi Kasus & Bottom CTA */}
        <section id="studi-kasus" className="relative z-10 px-4 pt-6 pb-16 sm:px-6 sm:pb-20">
          <div className="mx-auto max-w-5xl">
            <div className="glass-card grid grid-cols-1 items-center gap-8 rounded-3xl p-6 sm:p-8 lg:grid-cols-12">
              {/* Kiri: Ringkasan Cakupan Studi Kasus */}
              <div className="lg:col-span-7">
                <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-slate-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0D1B2D]" />
                  Cakupan Studi Kasus
                </span>
                <h2 className="mt-3 text-xl font-semibold tracking-[-0.02em] text-[#0D1B2D] sm:text-2xl">
                  Struktur Data Advokastra BEM UPI Kampus Cibiru
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Variabel pengamatan mencakup sebaran program studi, kategori isu kampus, angkatan mahasiswa, urgensi, status tindak lanjut, dan durasi penanganan.
                </p>

                <div className="mt-5 space-y-3 border-t border-slate-200/70 pt-4 text-xs">
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
                    <span className="w-32 shrink-0 font-semibold text-slate-700">
                      5 Program Studi
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDY_PRODI.map((item) => (
                        <span
                          key={item}
                          className="glass-chip rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
                    <span className="w-32 shrink-0 font-semibold text-slate-700">
                      5 Kategori Isu
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDY_KATEGORI.map((item) => (
                        <span
                          key={item}
                          className="glass-chip rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
                    <span className="w-32 shrink-0 font-semibold text-slate-700">
                      4 Angkatan
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDY_ANGKATAN.map((item) => (
                        <span
                          key={item}
                          className="glass-chip rounded-md px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-700"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Kanan: Kartu Ajakan Gelap */}
              <div className="glass-card-dark rounded-2xl p-6 text-white sm:p-7 lg:col-span-5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#F97316]" aria-hidden="true" />
                  <span className="text-[11px] font-medium text-slate-300">
                    Workspace Advokastra
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-white">
                  Siap mengeksplorasi data aspirasi?
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Pantau kategori dominan, uji keterkaitan antar variabel, dan proyeksikan volume laporan mingguan.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('overview')}
                    className="glass-button glass-button-light inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-[#0D1B2D]"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAspirationForm}
                    className="cursor-pointer rounded-lg border border-white/25 px-3.5 py-2 text-xs font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    Isi Aspirasi
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="relative z-10 border-t border-slate-200/70 bg-white/75 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl flex-col justify-between gap-4 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <BrandMark className="h-4 w-4 shrink-0" />
              <span className="font-medium text-slate-700">Advokastra Analytics</span>
              <span>· BEM UPI Kampus Cibiru</span>
            </div>
            <p>Proyek Akhir Mata Kuliah Probabilitas &amp; Statistika</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default LandingPage;
