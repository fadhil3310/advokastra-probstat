import { useState } from 'react';
import { downloadCSVTemplate } from '../utils/csvHelper';
import BrandMark from './BrandMark';

const LABEL_CLASS = 'grid gap-1.5 text-sm font-medium text-zinc-800';
const FIELD_CLASS = 'w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-normal text-zinc-950 focus:border-zinc-950 focus:outline-none';

function DomainSelect({ name, label, options }) {
  return (
    <label className={LABEL_CLASS}>
      {label}
      <select name={name} defaultValue="" required className={FIELD_CLASS}>
        <option value="" disabled>Pilih {label.toLowerCase()}</option>
        {options.map((value) => (
          <option key={value} value={value}>{value}</option>
        ))}
      </select>
    </label>
  );
}

function AspirasiForm({ analysisConfig, csvTemplate, onBackToLanding }) {
  const { domains, semantics } = analysisConfig;
  const [category, setCategory] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [today] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())
  );
  const example = csvTemplate.sampleRows.find(
    (row) => row.kategori === category && row.deskripsi
  )?.deskripsi;

  const handleChange = (event) => {
    setFeedback(null);
    if (event.target.name === 'kategori') setCategory(event.target.value);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const deskripsi = values.deskripsi.trim();

    if (!deskripsi) {
      const descriptionField = form.elements.namedItem('deskripsi');
      descriptionField.setCustomValidity('Tuliskan deskripsi aspirasi.');
      descriptionField.reportValidity();
      return;
    }

    try {
      downloadCSVTemplate({
        ...csvTemplate,
        filename: `aspirasi_advokastra_${values.tanggal}.csv`,
        sampleRows: [{ ...values, deskripsi, status: semantics.pendingStatus }],
      });
      setFeedback({ message: 'Unduhan dimulai. CSV bisa dibagikan atau diimpor ke dashboard.' });
    } catch (error) {
      setFeedback({ error: true, message: error?.message || 'CSV aspirasi gagal dibuat.' });
    }
  };

  return (
    <div className="animate-page-enter min-h-screen bg-[#FAFAFA] text-zinc-950">
      <header className="mx-auto flex h-16 max-w-5xl items-center px-6">
        <button
          type="button"
          onClick={onBackToLanding}
          className="cursor-pointer text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900"
        >
          ← Kembali ke Beranda
        </button>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-2 pb-10">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8">
          <BrandMark className="h-8 w-8" />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">Isi Aspirasi</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Isi satu aspirasi, lalu unduh CSV untuk dibagikan ke pengurus.
          </p>

          <form onSubmit={handleSubmit} onChange={handleChange} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <DomainSelect name="prodi" label="Program Studi" options={domains.prodi} />

              <label className={LABEL_CLASS}>
                Angkatan (tahun masuk)
                <input
                  name="angkatan"
                  list="aspirasi-angkatan"
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  maxLength={4}
                  placeholder="YYYY"
                  required
                  className={FIELD_CLASS}
                />
                <datalist id="aspirasi-angkatan">
                  {domains.angkatan.map((value) => <option key={value} value={value} />)}
                </datalist>
              </label>

              <label className={LABEL_CLASS}>
                Tanggal Aspirasi
                <input
                  name="tanggal"
                  type="date"
                  defaultValue={today}
                  min="1900-01-01"
                  max="2100-12-31"
                  required
                  className={FIELD_CLASS}
                />
              </label>

              <DomainSelect name="urgensi" label="Tingkat Urgensi" options={domains.urgensi} />
            </div>

            <DomainSelect name="kategori" label="Kategori Aspirasi" options={domains.kategori} />

            <div>
              <label htmlFor="aspirasi-deskripsi" className={LABEL_CLASS}>
                Deskripsi Aspirasi
              </label>
              <div id="aspirasi-deskripsi-panduan" className="mt-1 space-y-1.5 text-sm text-zinc-600">
                <p>
                  Jelaskan masalah atau usulan, kapan dan di mana hal itu terjadi jika relevan, siapa
                  yang terdampak, dan tindak lanjut yang kamu harapkan.
                </p>
                {example && (
                  <p className="text-zinc-500">
                    <span className="font-medium text-zinc-700">Contoh</span> · {example}
                  </p>
                )}
              </div>
              <textarea
                id="aspirasi-deskripsi"
                name="deskripsi"
                rows={5}
                required
                aria-describedby="aspirasi-deskripsi-panduan"
                onInput={(event) => event.currentTarget.setCustomValidity('')}
                className={`${FIELD_CLASS} mt-2 min-h-28 resize-y`}
              />
            </div>

            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
            >
              Unduh CSV Aspirasi
            </button>
            {feedback && (
              <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'text-sm text-red-700' : 'text-sm text-emerald-700'}>
                {feedback.message}
              </p>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}

export default AspirasiForm;
