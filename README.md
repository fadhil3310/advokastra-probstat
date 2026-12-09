# Advokastra Probstat

Dashboard probabilitas dan statistika untuk menganalisis aspirasi mahasiswa UPI Kampus Cibiru. Aplikasi memakai React + Vite, Firebase Authentication, dan Cloud Firestore.

## Setup Firebase

1. Buat Firebase Web App dan Cloud Firestore.
2. Aktifkan Authentication provider **Email/Password** dan **Anonymous**, lalu buat minimal satu akun Email/Password di Firebase Console.
3. Salin `.env.example` menjadi `.env.local`, lalu isi konfigurasi Web SDK.
4. Sediakan kredensial server Firestore melalui `GOOGLE_APPLICATION_CREDENTIALS` atau variabel `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, dan `FIREBASE_PRIVATE_KEY`.
5. Seed data awal:

```sh
npm run seed:firebase
```

6. Deploy `firestore.rules` menggunakan Firebase CLI:

```sh
firebase deploy --only firestore:rules
```

7. Jalankan aplikasi:

```sh
npm run dev
```

Seed command bersifat idempotent dan menyinkronkan koleksi default: dokumen dengan ID sama ditimpa, sedangkan dokumen default lama yang tidak lagi ada pada fixture dihapus. Detail struktur Firestore dan aturan bagi coding agents tersedia di [AGENTS.md](./AGENTS.md).

## Hosting frontend

Aplikasi memakai rute `/`, `/aspirasi`, `/login`, `/signup`, dan `/dashboard`. Saat menyajikan hasil build dari `dist`, atur hosting untuk mengembalikan `index.html` bagi URL yang tidak merujuk ke file agar rute dapat dibuka langsung dan dimuat ulang.

## Akun dan dataset

Pilih **Daftar** di halaman masuk untuk membuat akun Email/Password di Firebase Authentication. Setelah pendaftaran berhasil, aplikasi langsung membuka dashboard.

Dashboard dimulai dengan dataset kosong pada setiap sesi akun. Pilih **Import CSV** untuk menganalisis berkas Anda, **Muat Demo** untuk memakai dataset simulasi dari Firestore, atau **Kosongkan** untuk melepas dataset aktif. Pratinjau beranda menggunakan dataset simulasi.

Impor CSV tersedia di memori selama sesi akun pada tab yang sama. Keluar, berganti akun, atau memuat ulang halaman akan menghapus impor dari sesi aplikasi.

## Isi Aspirasi

Buka **Isi Aspirasi** dari beranda dan pilih kategori untuk melihat contoh deskripsi. Jelaskan masalah atau usulan, dampaknya, dan tindak lanjut yang diharapkan. Hasil pengisian diunduh sebagai CSV yang bisa dibagikan atau diimpor ke dashboard.

Kolom `deskripsi` tersedia di template CSV dan bisa dicari di Explorer Dataset. CSV lama tetap bisa diimpor meski kolom ini kosong atau tidak tersedia.

## Verifikasi

```sh
npm test
npm run lint
npm run build
```
