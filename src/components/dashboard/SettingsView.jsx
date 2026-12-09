import { useState } from 'react';
import { DEFAULT_LLM_PROVIDER, LLM_PROVIDERS } from '../../services/llmService';

function SettingsView({ settings, onSave }) {
  const [provider, setProvider] = useState(settings?.provider ?? DEFAULT_LLM_PROVIDER);
  const [model, setModel] = useState(settings?.model ?? LLM_PROVIDERS[provider].defaultModel);
  const [apiKey, setApiKey] = useState('');
  const [notice, setNotice] = useState('');

  const savedKey = settings?.provider === provider ? settings.apiKey : '';
  const defaultModel = LLM_PROVIDERS[provider].defaultModel;

  const handleProviderChange = (event) => {
    const nextProvider = event.target.value;
    setProvider(nextProvider);
    setModel(settings?.provider === nextProvider ? settings.model : LLM_PROVIDERS[nextProvider].defaultModel);
    setApiKey('');
    setNotice('');
  };

  const handleSave = (event) => {
    event.preventDefault();
    const key = apiKey.trim() || savedKey;
    if (!key) return;
    const selectedModel = model.trim() || defaultModel;
    onSave({ provider, model: selectedModel, apiKey: key });
    setModel(selectedModel);
    setApiKey('');
    setNotice('Pengaturan ringkasan AI disimpan untuk sesi ini.');
  };

  return (
    <section className="dash-card max-w-xl rounded-xl p-4 sm:p-5" aria-labelledby="llm-settings-title">
      <h2 id="llm-settings-title" className="text-sm font-semibold text-[#0D1B2D]">Ringkasan AI</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
        Pilih penyedia dan model untuk membuat ringkasan di Sampel Laporan.
      </p>

      <form onSubmit={handleSave} autoComplete="off" className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="llm-provider" className="mb-1.5 block text-xs font-medium text-slate-700">
              Penyedia
            </label>
            <select id="llm-provider" value={provider} onChange={handleProviderChange} className="dash-input h-9 w-full rounded-lg px-3 text-xs">
              {Object.entries(LLM_PROVIDERS).map(([id, { label }]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="llm-model" className="mb-1.5 block text-xs font-medium text-slate-700">
              Model
            </label>
            <input
              id="llm-model"
              type="text"
              value={model}
              onChange={(event) => {
                setModel(event.target.value);
                setNotice('');
              }}
              placeholder={defaultModel}
              spellCheck={false}
              autoCapitalize="none"
              className="dash-input h-9 w-full rounded-lg px-3 text-xs"
            />
          </div>
        </div>

        <div>
          <label htmlFor="llm-api-key" className="mb-1.5 block text-xs font-medium text-slate-700">
            Kunci API
          </label>
          <input
            id="llm-api-key"
            type="password"
            value={apiKey}
            onChange={(event) => {
              setApiKey(event.target.value);
              setNotice('');
            }}
            placeholder={savedKey ? 'Kunci telah diatur untuk sesi ini' : 'Masukkan kunci API'}
            aria-describedby="llm-key-note"
            required={!savedKey}
            spellCheck={false}
            autoCapitalize="none"
            className="dash-input h-9 w-full rounded-lg px-3 text-xs"
          />
          <p id="llm-key-note" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Masukkan kembali kunci setelah memuat ulang halaman atau keluar dari akun.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!apiKey.trim() && !savedKey}
            className="glass-button glass-button-dark glass-button-sm cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            Simpan Pengaturan
          </button>
          {settings && (
            <button
              type="button"
              onClick={() => {
                onSave(null);
                setApiKey('');
                setNotice('Kunci API dihapus dari sesi ini.');
              }}
              className="glass-button glass-button-light glass-button-sm cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-slate-700"
            >
              Hapus Kunci
            </button>
          )}
        </div>

        {notice && <p role="status" className="text-xs font-medium text-teal-700">{notice}</p>}
      </form>
    </section>
  );
}

export default SettingsView;
