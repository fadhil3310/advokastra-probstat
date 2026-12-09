import { useCallback, useEffect, useRef, useState } from 'react';
import { loadReportSummary, saveReportSummary } from '../services/firestoreService';
import { generateReportSummary } from '../services/llmService';

export default function useReportSummaries(uid) {
  const [entries, setEntries] = useState({});
  const sessionRef = useRef(null);

  useEffect(() => {
    const session = { controller: new AbortController(), pending: new Set() };
    sessionRef.current = session;
    return () => session.controller.abort();
  }, [uid]);

  const request = useCallback(async (id, generation) => {
    const session = sessionRef.current;
    if (!session || session.controller.signal.aborted || session.pending.has(id)) return;

    const { signal } = session.controller;
    const update = (entry) => {
      if (!signal.aborted) setEntries((current) => ({ ...current, [id]: entry }));
    };
    session.pending.add(id);
    update({ status: generation ? 'generating' : 'loading' });

    // Keep any completed response during a save retry so a brief Firestore failure
    // does not lead to another provider request.
    let textToSave = generation?.textToSave;
    let errorMessage = 'Ringkasan tersimpan gagal diperiksa. Periksa koneksi dan aturan Firestore.';
    const checkCache = async () => {
      const cached = await loadReportSummary(uid, id, signal);
      if (cached) {
        update({ status: 'cached', text: cached });
      } else if (!generation) {
        update({ status: 'missing' });
      } else {
        if (!textToSave) {
          errorMessage = null;
          textToSave = await generateReportSummary(generation.settings, generation.input, signal);
        }
        errorMessage = 'Ringkasan sudah dibuat. Coba simpan lagi saat Firestore dapat dijangkau.';
        const text = await saveReportSummary(uid, id, textToSave, signal);
        update({ status: 'cached', text });
      }
    };

    try {
      // Serialize requests for this group across tabs in the same browser.
      if (generation && navigator.locks) {
        await navigator.locks.request(`advokastra:summary:${uid}:${id}`, { signal }, checkCache);
      } else {
        await checkCache();
      }
    } catch (error) {
      update({
        status: generation ? 'generation-error' : 'load-error',
        message: errorMessage ?? error.message,
        textToSave,
      });
    } finally {
      session.pending.delete(id);
    }
  }, [uid]);

  return { entries, request };
}
