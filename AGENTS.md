# Advokastra Probstat — Agent Guide

## Scope and architecture

- React 19 + Vite client. Statistical calculations remain client-side in `src/utils/statsEngine.js`.
- Firebase Authentication is the only session source. Do not add simulated users or browser-storage sessions.
- Cloud Firestore is the runtime source for analytical data, domain values, selector options, and CSV template rows.
- Landing-page marketing copy, formulas, visual labels, and component layout intentionally remain in source code.

## Firebase data contract

| Path | Purpose |
| --- | --- |
| `datasets/default` | Metadata for the seeded public demo dataset (`name`, `rowCount`, `schemaVersion`). |
| `datasets/default/aspirations/{id}` | One demo aspiration record per document. Document ID and `id` should match. |
| `app_config/analysis` | `domains`, selector options, domain semantics, and default analysis parameters. |
| `app_config/csv_template` | Template filename, columns, required columns, and sample rows. |
| `users/{uid}/datasets/current` | Metadata for the account's latest successful import (`name`, `rowCount`, `schemaVersion`, `importId`, `chunkCount`). Google Sheets imports also store `sheetConfig` with the export URL, tab, column mapping, defaults, and date order. |
| `users/{uid}/datasets/current/imports/{importId}/chunks/{index}` | Numbered UTF-8 chunks of the normalized aspiration rows serialized as JSON bytes. |
| `users/{uid}/datasets/current/deletions/{importId}` | Remaining chunk count for confirmed deletion of a large import. Cleanup resumes on the next account dataset load. |
| `users/{uid}/report_summaries/{summaryId}` | Generated summary text keyed by a SHA-256 fingerprint of the category, program, and matching report contents. |

Aspiration fields are `id`, `tanggal`, `minggu_ke`, `prodi`, `angkatan`, `kategori`, `urgensi`, `status`, nullable `durasi_hari`, and optional string `deskripsi`. The client treats missing descriptions as empty. The CSV template includes `deskripsi`, and legacy CSV files can omit it.

## Data rules for agents

- Never import files under `scripts/seed-data/` from runtime code in `src/`. They are migration fixtures only.
- When adding/changing analytical domain values or default rows, update the seed fixtures, rerun `npm run seed:firebase`, and keep the Firestore contract documented. The seed synchronizes and may delete stale documents inside `datasets/default/aspirations` only.
- Runtime data access belongs in `src/services/firestoreService.js`; Firebase initialization belongs in `src/lib/firebase.js`.
- Pass Firestore-loaded configuration into helpers/components. Do not reintroduce duplicate arrays for prodi, category, urgency, status, confidence levels, or alpha levels.
- The public landing preview uses only the demo dataset. Signed-in workspaces restore the current Firebase UID's saved dataset and load the demo on request.
- Successful CSV imports and confirmed Google Sheets imports replace the account's saved dataset after Firestore commits the import. Manual Sheet refresh saves validated rows only if the account still uses the dataset being refreshed. Confirmed clearing deletes the displayed account dataset from Firestore. Clearing the demo closes its view.
- The workspace keeps the LLM API key in memory. Summary generation is initiated by the signed-in user and sends group statistics and bounded report excerpts to the selected provider. Reuse cached summaries when the group contents match.
- Do not place service-account JSON or private keys in the repository. `.env.local`, `.env`, and service-account files are ignored.

## Authentication rules

- Email/password registration and sign-in use Firebase Auth.
- Guest access uses Firebase anonymous authentication.
- Enable both providers and create at least one Email/Password user in Firebase Console before testing.
- Firestore rules allow public reads of the demo dataset and the two documented configuration documents. Firebase accounts can access imports and cached summaries only under their own UID.

## Local setup

1. Copy `.env.example` to `.env.local` and fill the Firebase Web SDK values.
2. Provide server credentials through `GOOGLE_APPLICATION_CREDENTIALS` or the documented `FIREBASE_*` variables.
3. Create Firestore and run `npm run seed:firebase`.
4. Deploy rules with `firebase deploy --only firestore:rules` (Firebase CLI required).
5. Run `npm run dev`.

## Verification

Run all three before handing off a code change:

```sh
npm test
npm run lint
npm run build
```

When Firebase credentials are available, also verify email/password registration and sign-in, anonymous sign-in, Firestore loading, CSV and Google Sheets import and restore, manual Sheet refresh, template download, deleting an account dataset, loading and clearing the demo, and account switches in the same browser.

