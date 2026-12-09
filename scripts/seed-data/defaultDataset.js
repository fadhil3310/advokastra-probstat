/**
 * Seed fixture untuk migrasi awal Firestore.
 * File ini hanya boleh diimpor oleh seed script dan test; runtime aplikasi
 * membaca dataset default dari Firestore.
 *
 * Dataset dummy default aspirasi mahasiswa Advokastra UPI Kampus Cibiru
 * Periode: 12 minggu terakhir (1 September – 23 November 2026)
 * Total: 90 entri dengan tren mingguan naik bertahap serta lonjakan di minggu KRS (Minggu 2) dan UTS (Minggu 8–9).
 *
 * Distribusi jumlah aspirasi per minggu:
 * M1: 6, M2: 8 (KRS), M3: 5, M4: 6, M5: 6, M6: 7, M7: 7, M8: 10 (Pra-UTS), M9: 11 (Puncak UTS), M10: 7, M11: 8, M12: 9
 */

export const VALID_PRODI = ['RPL', 'Tekkom', 'PGSD', 'PGPAUD', 'Multimedia'];
export const VALID_ANGKATAN = ['2022', '2023', '2024', '2025'];
export const VALID_KATEGORI = [
  'Fasilitas Kampus',
  'Akademik & Perkuliahan',
  'UKT & Keuangan',
  'Layanan Administrasi',
  'Kemahasiswaan',
];
export const VALID_URGENSI = ['Rendah', 'Sedang', 'Tinggi'];
export const VALID_STATUS = ['Belum Diproses', 'Dalam Proses', 'Selesai'];

export const defaultDataset = [
  // ================= MINGGU 1 (2026-09-01 s.d. 2026-09-07) — 6 aspirasi (Awal Semester & KRS) =================
  {
    id: 'ASP-001', tanggal: '2026-09-01', minggu_ke: 1, prodi: 'RPL', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Dua mata kuliah wajib bentrok pada Selasa pagi. Mohon buka kelas paralel sebelum periode perubahan KRS berakhir.',
  },
  {
    id: 'ASP-002', tanggal: '2026-09-02', minggu_ke: 1, prodi: 'PGSD', angkatan: '2025',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Petunjuk aktivasi akun mahasiswa baru berbeda antara email dan laman kampus. Mohon sediakan satu panduan terbaru.',
  },
  {
    id: 'ASP-003', tanggal: '2026-09-03', minggu_ke: 1, prodi: 'Tekkom', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 9,
    deskripsi: 'Wi-Fi di laboratorium komputer sering putus saat praktikum sore. Mohon periksa titik akses agar tugas bisa dikumpulkan saat kelas.',
  },
  {
    id: 'ASP-004', tanggal: '2026-09-04', minggu_ke: 1, prodi: 'Multimedia', angkatan: '2024',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 11,
    deskripsi: 'Bukti transfer UKT sudah diterbitkan, tetapi pembayaran belum muncul di portal. Mohon sediakan alur konfirmasi sebelum KRS ditutup.',
  },
  {
    id: 'ASP-005', tanggal: '2026-09-05', minggu_ke: 1, prodi: 'PGPAUD', angkatan: '2025',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Mahasiswa baru kesulitan menemukan jadwal dan lokasi perkenalan UKM. Mohon satukan informasinya dalam satu kalender.',
  },
  {
    id: 'ASP-006', tanggal: '2026-09-07', minggu_ke: 1, prodi: 'PGSD', angkatan: '2022',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Surat aktif kuliah untuk pendaftaran beasiswa belum tersedia setelah tiga hari. Mohon tampilkan perkiraan waktu terbit di portal.',
  },

  // ================= MINGGU 2 (2026-09-08 s.d. 2026-09-14) — 8 aspirasi (Lonjakan Masa KRS / PRS) =================
  {
    id: 'ASP-007', tanggal: '2026-09-08', minggu_ke: 2, prodi: 'RPL', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 2,
    deskripsi: 'Kelas wajib sudah penuh pada hari pertama KRS. Mohon tambah kuota agar mahasiswa angkatan ini tidak perlu menunda pengambilan mata kuliah.',
  },
  {
    id: 'ASP-008', tanggal: '2026-09-09', minggu_ke: 2, prodi: 'Tekkom', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Mata kuliah prasyarat yang sudah lulus masih ditandai belum lulus saat KRS. Mohon sinkronkan nilai sebelum periode pengisian berakhir.',
  },
  {
    id: 'ASP-009', tanggal: '2026-09-10', minggu_ke: 2, prodi: 'PGSD', angkatan: '2023',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 12,
    deskripsi: 'Tenggat pembayaran UKT berdekatan dengan pencairan beasiswa. Mohon jelaskan cara mengajukan perpanjangan pembayaran.',
  },
  {
    id: 'ASP-010', tanggal: '2026-09-10', minggu_ke: 2, prodi: 'Multimedia', angkatan: '2025',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Portal menolak unggahan berkas perubahan KRS tanpa alasan. Mohon tampilkan format dan ukuran berkas yang diterima.',
  },
  {
    id: 'ASP-011', tanggal: '2026-09-11', minggu_ke: 2, prodi: 'RPL', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 8,
    deskripsi: 'Komputer cadangan di lab pemrograman tidak bisa masuk ke akun praktik. Mohon siapkan perangkat pengganti sebelum sesi berikutnya.',
  },
  {
    id: 'ASP-012', tanggal: '2026-09-12', minggu_ke: 2, prodi: 'PGPAUD', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Dua versi jadwal kelas beredar setelah perubahan KRS. Mohon dosen dan prodi memakai satu jadwal resmi yang mudah ditemukan.',
  },
  {
    id: 'ASP-013', tanggal: '2026-09-13', minggu_ke: 2, prodi: 'Tekkom', angkatan: '2022',
    kategori: 'Layanan Administrasi', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Contoh surat permohonan legalisasi sulit ditemukan di situs prodi. Mohon tambahkan tautan dan daftar berkas pada halaman layanan.',
  },
  {
    id: 'ASP-014', tanggal: '2026-09-14', minggu_ke: 2, prodi: 'PGSD', angkatan: '2025',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 14,
    deskripsi: 'Tagihan UKT belum mencerminkan penyesuaian yang disetujui. Mohon petugas mengecek tagihan sebelum tenggat pembayaran.',
  },

  // ================= MINGGU 3 (2026-09-15 s.d. 2026-09-21) — 5 aspirasi =================
  {
    id: 'ASP-015', tanggal: '2026-09-15', minggu_ke: 3, prodi: 'Multimedia', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 10,
    deskripsi: 'Layar proyektor ruang studio meredup saat presentasi siang. Mohon periksa lampu proyektor sebelum sesi presentasi pekan depan.',
  },
  {
    id: 'ASP-016', tanggal: '2026-09-17', minggu_ke: 3, prodi: 'PGSD', angkatan: '2024',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Kelompok belajar sore sering kehabisan ruang karena belum ada jadwal bersama. Mohon sediakan cara memesan ruang untuk kegiatan belajar.',
  },
  {
    id: 'ASP-017', tanggal: '2026-09-18', minggu_ke: 3, prodi: 'RPL', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 7,
    deskripsi: 'Beberapa komputer lab tidak memiliki perangkat lunak yang dipakai di kelas. Mohon samakan versi perangkat lunak sebelum praktikum.',
  },
  {
    id: 'ASP-018', tanggal: '2026-09-20', minggu_ke: 3, prodi: 'PGPAUD', angkatan: '2023',
    kategori: 'Layanan Administrasi', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Daftar syarat penggantian kartu mahasiswa berbeda di situs dan loket. Mohon perbarui informasi agar pengajuan bisa selesai sekali datang.',
  },
  {
    id: 'ASP-019', tanggal: '2026-09-21', minggu_ke: 3, prodi: 'Tekkom', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Rubrik penilaian laporan praktikum belum tersedia saat tugas dibagikan. Mohon unggah rubrik agar standar pengerjaan jelas.',
  },

  // ================= MINGGU 4 (2026-09-22 s.d. 2026-09-28) — 6 aspirasi =================
  {
    id: 'ASP-020', tanggal: '2026-09-22', minggu_ke: 4, prodi: 'PGSD', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 11,
    deskripsi: 'Beberapa anak tangga di gedung perkuliahan licin saat hujan. Mohon pasang pelapis antiselip di jalur yang paling sering dilalui mahasiswa.',
  },
  {
    id: 'ASP-021', tanggal: '2026-09-23', minggu_ke: 4, prodi: 'RPL', angkatan: '2022',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Perubahan jam layanan loket diumumkan setelah banyak mahasiswa tiba. Mohon umumkan jadwal terbaru sehari sebelumnya melalui kanal resmi.',
  },
  {
    id: 'ASP-022', tanggal: '2026-09-24', minggu_ke: 4, prodi: 'Multimedia', angkatan: '2024',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Jadwal latihan organisasi bertabrakan karena ruang yang sama dipesan terpisah. Mohon sediakan jadwal pemakaian ruang yang bisa dicek bersama.',
  },
  {
    id: 'ASP-023', tanggal: '2026-09-26', minggu_ke: 4, prodi: 'Tekkom', angkatan: '2025',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 15,
    deskripsi: 'Hasil pengajuan cicilan UKT belum muncul meski batas pembayaran mendekat. Mohon beri pembaruan status dan langkah yang perlu diambil.',
  },
  {
    id: 'ASP-024', tanggal: '2026-09-27', minggu_ke: 4, prodi: 'PGSD', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Jadwal pengganti perkuliahan berbenturan dengan kelas reguler. Mohon konfirmasi jadwal bersama perwakilan kelas sebelum ditetapkan.',
  },
  {
    id: 'ASP-025', tanggal: '2026-09-28', minggu_ke: 4, prodi: 'PGPAUD', angkatan: '2022',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 7,
    deskripsi: 'Informasi kegiatan relawan belum mencantumkan kebutuhan waktu dan peran peserta. Mohon tambahkan rincian itu pada pengumuman berikutnya.',
  },

  // ================= MINGGU 5 (2026-09-29 s.d. 2026-10-05) — 6 aspirasi =================
  {
    id: 'ASP-026', tanggal: '2026-09-29', minggu_ke: 5, prodi: 'RPL', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 9,
    deskripsi: 'Stopkontak di meja tengah lab tidak berfungsi sehingga beberapa laptop kehabisan daya saat praktikum. Mohon periksa sebelum sesi berikutnya.',
  },
  {
    id: 'ASP-027', tanggal: '2026-09-30', minggu_ke: 5, prodi: 'Multimedia', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 12,
    deskripsi: 'Ruang studio terasa pengap pada kelas sore karena ventilasi tidak bekerja. Mohon cek sirkulasi udara sebelum jadwal produksi berikutnya.',
  },
  {
    id: 'ASP-028', tanggal: '2026-10-01', minggu_ke: 5, prodi: 'PGSD', angkatan: '2024',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 16,
    deskripsi: 'Petunjuk banding UKT belum menjelaskan dokumen pendapatan pengganti. Mohon beri contoh bukti yang dapat dipakai keluarga berpenghasilan tidak tetap.',
  },
  {
    id: 'ASP-029', tanggal: '2026-10-03', minggu_ke: 5, prodi: 'Tekkom', angkatan: '2023',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Modul praktikum belum sesuai dengan versi perangkat yang tersedia di lab. Mohon perbarui langkah kerja dan bagikan modul sebelum kelas.',
  },
  {
    id: 'ASP-030', tanggal: '2026-10-04', minggu_ke: 5, prodi: 'PGPAUD', angkatan: '2025',
    kategori: 'Layanan Administrasi', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Formulir pindah kelas belum memiliki kolom alasan, sehingga permohonan dikembalikan. Mohon sediakan format pengajuan yang terbaru.',
  },
  {
    id: 'ASP-031', tanggal: '2026-10-05', minggu_ke: 5, prodi: 'PGSD', angkatan: '2022',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Peserta kegiatan lintas prodi kesulitan mencari rekan satu tim. Mohon buka pendaftaran individu dan bantu mencocokkan minat peserta.',
  },

  // ================= MINGGU 6 (2026-10-06 s.d. 2026-10-12) — 7 aspirasi =================
  {
    id: 'ASP-032', tanggal: '2026-10-06', minggu_ke: 6, prodi: 'Tekkom', angkatan: '2024',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 10,
    deskripsi: 'Pendingin ruang lab mati saat sesi siang dan beberapa perangkat kepanasan. Mohon periksa pendingin sebelum praktikum berikutnya.',
  },
  {
    id: 'ASP-033', tanggal: '2026-10-07', minggu_ke: 6, prodi: 'RPL', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Tenggat dua tugas proyek berdekatan sehingga jadwal uji coba tim bertabrakan. Mohon koordinasikan tenggat antarmata kuliah.',
  },
  {
    id: 'ASP-034', tanggal: '2026-10-08', minggu_ke: 6, prodi: 'PGSD', angkatan: '2023',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Stempel digital pada surat rekomendasi tidak terlihat setelah berkas diunduh. Mohon sediakan ulang berkas yang bisa diverifikasi.',
  },
  {
    id: 'ASP-035', tanggal: '2026-10-09', minggu_ke: 6, prodi: 'Multimedia', angkatan: '2022',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 13,
    deskripsi: 'Kabel proyektor di ruang studio terkelupas dan gambar sering terputus. Mohon ganti kabel sebelum ruang dipakai kembali.',
  },
  {
    id: 'ASP-036', tanggal: '2026-10-10', minggu_ke: 6, prodi: 'PGPAUD', angkatan: '2024',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 18,
    deskripsi: 'Sisa tunggakan UKT pada portal tidak sesuai dengan bukti cicilan. Mohon petugas merekonsiliasi pembayaran sebelum penerbitan tagihan berikutnya.',
  },
  {
    id: 'ASP-037', tanggal: '2026-10-11', minggu_ke: 6, prodi: 'RPL', angkatan: '2025',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Informasi lomba pemrograman tersebar dan sering didapat setelah tenggat. Mohon buat rekap lomba yang diperbarui tiap pekan.',
  },
  {
    id: 'ASP-038', tanggal: '2026-10-12', minggu_ke: 6, prodi: 'PGSD', angkatan: '2025',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Jadwal observasi lapangan belum menyebut waktu dan lokasi berkumpul. Mohon bagikan rincian agar mahasiswa bisa menyiapkan transportasi.',
  },

  // ================= MINGGU 7 (2026-10-13 s.d. 2026-10-19) — 7 aspirasi =================
  {
    id: 'ASP-039', tanggal: '2026-10-13', minggu_ke: 7, prodi: 'Multimedia', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 8,
    deskripsi: 'Komputer studio tidak dapat membaca kartu memori saat pengumpulan proyek. Mohon sediakan pembaca kartu yang bisa dipinjam.',
  },
  {
    id: 'ASP-040', tanggal: '2026-10-14', minggu_ke: 7, prodi: 'Tekkom', angkatan: '2022',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Nilai kuis tidak terlihat setelah mahasiswa mengirim jawaban. Mohon tampilkan umpan balik agar materi yang belum dikuasai bisa dipelajari.',
  },
  {
    id: 'ASP-041', tanggal: '2026-10-15', minggu_ke: 7, prodi: 'PGSD', angkatan: '2024',
    kategori: 'Layanan Administrasi', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Status permohonan transkrip sementara tidak terlihat di portal. Mohon tampilkan tahap pengajuan dan perkiraan waktu selesai.',
  },
  {
    id: 'ASP-042', tanggal: '2026-10-16', minggu_ke: 7, prodi: 'RPL', angkatan: '2023',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 17,
    deskripsi: 'Pengumuman penyesuaian UKT belum menjelaskan cara mengunggah dokumen tambahan. Mohon buka kembali pengunggahan bagi pengajuan yang perlu dilengkapi.',
  },
  {
    id: 'ASP-043', tanggal: '2026-10-17', minggu_ke: 7, prodi: 'PGPAUD', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 9,
    deskripsi: 'Toilet dekat ruang kelas sering kehabisan air pada jam siang. Mohon periksa pasokan dan jadwal perawatan sebelum jam ramai.',
  },
  {
    id: 'ASP-044', tanggal: '2026-10-18', minggu_ke: 7, prodi: 'PGSD', angkatan: '2025',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Pendaftaran pelatihan organisasi ditutup sebelum informasi diterima semua kelas. Mohon umumkan jadwal lebih awal lewat perwakilan angkatan.',
  },
  {
    id: 'ASP-045', tanggal: '2026-10-19', minggu_ke: 7, prodi: 'Tekkom', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 14,
    deskripsi: 'Pintu darurat lab sulit dibuka dari dalam. Mohon periksa gagang dan pastikan jalur keluar bisa digunakan saat praktikum.',
  },

  // ================= MINGGU 8 (2026-10-20 s.d. 2026-10-26) — 10 aspirasi (Lonjakan Pra-UTS / Pekan UTS) =================
  {
    id: 'ASP-046', tanggal: '2026-10-20', minggu_ke: 8, prodi: 'RPL', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 2,
    deskripsi: 'Dua jadwal UTS bertabrakan bagi mahasiswa yang mengambil kelas lintas angkatan. Mohon sediakan jadwal pengganti sebelum ujian dimulai.',
  },
  {
    id: 'ASP-047', tanggal: '2026-10-20', minggu_ke: 8, prodi: 'PGSD', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 7,
    deskripsi: 'Ruang ujian di lantai dua terlalu gelap karena beberapa lampu mati. Mohon ganti lampu sebelum sesi ujian berikutnya.',
  },
  {
    id: 'ASP-048', tanggal: '2026-10-21', minggu_ke: 8, prodi: 'Tekkom', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Perangkat lab tidak bisa terhubung ke jaringan ujian saat simulasi. Mohon uji koneksi seluruh komputer sebelum pelaksanaan UTS.',
  },
  {
    id: 'ASP-049', tanggal: '2026-10-22', minggu_ke: 8, prodi: 'Multimedia', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Instruksi pengumpulan berkas UTS berbeda antara kelas dan portal. Mohon konfirmasi satu format dan batas waktu sebelum ujian.',
  },
  {
    id: 'ASP-050', tanggal: '2026-10-22', minggu_ke: 8, prodi: 'PGPAUD', angkatan: '2025',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Kartu peserta UTS belum muncul setelah mahasiswa melengkapi verifikasi. Mohon sediakan cara unduh ulang sebelum hari ujian.',
  },
  {
    id: 'ASP-051', tanggal: '2026-10-23', minggu_ke: 8, prodi: 'PGSD', angkatan: '2022',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 19,
    deskripsi: 'Koreksi status UKT belum tercatat sehingga kartu ujian belum bisa diunduh. Mohon verifikasi pembayaran sebelum sesi UTS dimulai.',
  },
  {
    id: 'ASP-052', tanggal: '2026-10-24', minggu_ke: 8, prodi: 'RPL', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 8,
    deskripsi: 'Beberapa kursi ruang ujian goyah dan mengganggu peserta saat menulis. Mohon ganti kursi sebelum ujian pekan ini.',
  },
  {
    id: 'ASP-053', tanggal: '2026-10-25', minggu_ke: 8, prodi: 'Tekkom', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Durasi ujian di portal berbeda dari yang diumumkan di kelas. Mohon samakan waktu agar semua peserta mendapat durasi yang sama.',
  },
  {
    id: 'ASP-054', tanggal: '2026-10-25', minggu_ke: 8, prodi: 'Multimedia', angkatan: '2023',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Dalam Proses', durasi_hari: 12,
    deskripsi: 'Nomor ruang UTS pada kartu peserta belum mengikuti pengumuman terbaru. Mohon perbarui kartu dan kirim pemberitahuan sebelum ujian.',
  },
  {
    id: 'ASP-055', tanggal: '2026-10-26', minggu_ke: 8, prodi: 'PGSD', angkatan: '2024',
    kategori: 'Fasilitas Kampus', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 9,
    deskripsi: 'Ruang tunggu ujian tidak memiliki tempat duduk yang cukup. Mohon buka ruang tunggu tambahan pada jam pergantian sesi.',
  },

  // ================= MINGGU 9 (2026-10-27 s.d. 2026-11-02) — 11 aspirasi (Puncak UTS) =================
  {
    id: 'ASP-056', tanggal: '2026-10-27', minggu_ke: 9, prodi: 'RPL', angkatan: '2023',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Berkas soal UTS tidak terbuka pada beberapa akun kelas. Mohon bagikan ulang berkas yang dapat diakses dan sesuaikan waktu pengerjaan.',
  },
  {
    id: 'ASP-057', tanggal: '2026-10-27', minggu_ke: 9, prodi: 'Tekkom', angkatan: '2024',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Komputer lab berhenti merespons saat ujian praktik. Mohon sediakan perangkat cadangan dan cara memulihkan berkas ujian.',
  },
  {
    id: 'ASP-058', tanggal: '2026-10-28', minggu_ke: 9, prodi: 'PGSD', angkatan: '2025',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Pengumuman perubahan ruang UTS diterima sebagian kelas setelah ujian dimulai. Mohon gunakan satu kanal dan kirim pemberitahuan lebih awal.',
  },
  {
    id: 'ASP-059', tanggal: '2026-10-28', minggu_ke: 9, prodi: 'Multimedia', angkatan: '2024',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 11,
    deskripsi: 'Mikrofon ruang presentasi ujian sering terputus. Mohon siapkan mikrofon cadangan sebelum penilaian berikutnya.',
  },
  {
    id: 'ASP-060', tanggal: '2026-10-29', minggu_ke: 9, prodi: 'PGPAUD', angkatan: '2022',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Petunjuk pengajuan ujian susulan belum memuat batas waktu dan bukti pendukung. Mohon terbitkan panduan untuk peserta yang berhalangan hadir.',
  },
  {
    id: 'ASP-061', tanggal: '2026-10-30', minggu_ke: 9, prodi: 'RPL', angkatan: '2022',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Selesai', durasi_hari: 13,
    deskripsi: 'Virtual account UKT kedaluwarsa sebelum pembayaran dapat diproses. Mohon terbitkan nomor pembayaran baru dan jelaskan batas waktunya.',
  },
  {
    id: 'ASP-062', tanggal: '2026-10-30', minggu_ke: 9, prodi: 'PGSD', angkatan: '2023',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Contoh latihan penilaian praktik berbeda dengan rubrik UTS yang dibagikan. Mohon jelaskan kriteria penilaian untuk evaluasi berikutnya.',
  },
  {
    id: 'ASP-063', tanggal: '2026-10-31', minggu_ke: 9, prodi: 'Tekkom', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 16,
    deskripsi: 'Koneksi internet di ruang ujian putus saat pengunggahan jawaban. Mohon perbaiki jaringan dan sediakan prosedur pengumpulan cadangan.',
  },
  {
    id: 'ASP-064', tanggal: '2026-11-01', minggu_ke: 9, prodi: 'PGSD', angkatan: '2024',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 7,
    deskripsi: 'Ruang kegiatan himpunan dialihkan selama UTS tanpa lokasi pengganti. Mohon beri pilihan ruang untuk melanjutkan persiapan kegiatan.',
  },
  {
    id: 'ASP-065', tanggal: '2026-11-01', minggu_ke: 9, prodi: 'Multimedia', angkatan: '2025',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 20,
    deskripsi: 'Pengumuman hasil banding UKT belum diterima beberapa mahasiswa. Mohon sediakan cara mengecek hasil dan tanggal berlaku penyesuaian.',
  },
  {
    id: 'ASP-066', tanggal: '2026-11-02', minggu_ke: 9, prodi: 'RPL', angkatan: '2024',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Formulir administratif ujian susulan ditutup sebelum tenggat yang diumumkan. Mohon periksa jadwal portal dan buka kembali bagi mahasiswa yang terdampak.',
  },

  // ================= MINGGU 10 (2026-11-03 s.d. 2026-11-09) — 7 aspirasi =================
  {
    id: 'ASP-067', tanggal: '2026-11-03', minggu_ke: 10, prodi: 'PGSD', angkatan: '2023',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Umpan balik UTS belum menunjukkan bagian jawaban yang perlu diperbaiki. Mohon sediakan pembahasan sebelum materi berikutnya.',
  },
  {
    id: 'ASP-068', tanggal: '2026-11-04', minggu_ke: 10, prodi: 'Tekkom', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 10,
    deskripsi: 'Colokan listrik di koridor lab longgar dan sering memutus daya. Mohon perbaiki dan tandai titik yang sedang ditangani.',
  },
  {
    id: 'ASP-069', tanggal: '2026-11-05', minggu_ke: 10, prodi: 'PGPAUD', angkatan: '2024',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Peserta kegiatan edukasi belum menerima rincian perlengkapan yang perlu dibawa. Mohon bagikan daftar perlengkapan sebelum hari pelaksanaan.',
  },
  {
    id: 'ASP-070', tanggal: '2026-11-06', minggu_ke: 10, prodi: 'RPL', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Sedang', status: 'Dalam Proses', durasi_hari: 9,
    deskripsi: 'Akses ruang belajar bersama ditutup saat mahasiswa masih menyelesaikan proyek sore. Mohon sediakan ruang yang bisa dipakai hingga kelas terakhir selesai.',
  },
  {
    id: 'ASP-071', tanggal: '2026-11-07', minggu_ke: 10, prodi: 'Multimedia', angkatan: '2022',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 15,
    deskripsi: 'Besaran tagihan praktikum tambahan belum disertai rincian. Mohon jelaskan komponen biaya dan cara mengajukan keringanan.',
  },
  {
    id: 'ASP-072', tanggal: '2026-11-08', minggu_ke: 10, prodi: 'PGSD', angkatan: '2022',
    kategori: 'Layanan Administrasi', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 6,
    deskripsi: 'Pengajuan legalisasi dokumen belum memberikan tanda terima. Mohon kirim bukti pengajuan beserta nomor yang bisa dipakai untuk melacaknya.',
  },
  {
    id: 'ASP-073', tanggal: '2026-11-09', minggu_ke: 10, prodi: 'Tekkom', angkatan: '2024',
    kategori: 'Kemahasiswaan', urgensi: 'Sedang', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Peminjaman alat dokumentasi untuk kegiatan mahasiswa belum memiliki jadwal pengembalian yang jelas. Mohon cantumkan waktu pengembalian saat pemesanan.',
  },

  // ================= MINGGU 11 (2026-11-10 s.d. 2026-11-16) — 8 aspirasi =================
  {
    id: 'ASP-074', tanggal: '2026-11-10', minggu_ke: 11, prodi: 'RPL', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 8,
    deskripsi: 'Akses menuju ruang kelas tergenang setelah hujan dan sulit dilalui. Mohon perbaiki saluran air atau sediakan jalur sementara.',
  },
  {
    id: 'ASP-075', tanggal: '2026-11-11', minggu_ke: 11, prodi: 'PGSD', angkatan: '2024',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 4,
    deskripsi: 'Jadwal bimbingan proyek baru diumumkan pada hari yang sama. Mohon bagikan jadwal lebih awal agar mahasiswa bisa mengatur kelas dan perjalanan.',
  },
  {
    id: 'ASP-076', tanggal: '2026-11-12', minggu_ke: 11, prodi: 'Multimedia', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 7,
    deskripsi: 'Warna monitor di studio tidak konsisten saat penilaian desain. Mohon kalibrasi monitor yang dipakai untuk penilaian akhir.',
  },
  {
    id: 'ASP-077', tanggal: '2026-11-12', minggu_ke: 11, prodi: 'PGPAUD', angkatan: '2025',
    kategori: 'Layanan Administrasi', urgensi: 'Rendah', status: 'Selesai', durasi_hari: 5,
    deskripsi: 'Pengajuan surat izin observasi belum menyertakan pilihan lokasi tambahan. Mohon perbarui formulir agar satu surat bisa mencakup lokasi yang disetujui.',
  },
  {
    id: 'ASP-078', tanggal: '2026-11-13', minggu_ke: 11, prodi: 'Tekkom', angkatan: '2022',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 11,
    deskripsi: 'Proses pengembalian kelebihan pembayaran UKT belum memiliki perkiraan waktu. Mohon beri jadwal dan kontak petugas yang bisa dihubungi.',
  },
  {
    id: 'ASP-079', tanggal: '2026-11-14', minggu_ke: 11, prodi: 'PGSD', angkatan: '2025',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Dalam Proses', durasi_hari: 6,
    deskripsi: 'Jadwal observasi sekolah belum mencantumkan lokasi untuk tiap kelompok. Mohon bagikan pembagian lokasi agar mahasiswa bisa mengatur perjalanan.',
  },
  {
    id: 'ASP-080', tanggal: '2026-11-15', minggu_ke: 11, prodi: 'RPL', angkatan: '2024',
    kategori: 'UKT & Keuangan', urgensi: 'Sedang', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Panduan beasiswa belum menjelaskan cara melengkapi berkas setelah verifikasi. Mohon tambahkan tahapan perbaikan dokumen pada halaman pendaftaran.',
  },
  {
    id: 'ASP-081', tanggal: '2026-11-16', minggu_ke: 11, prodi: 'Multimedia', angkatan: '2024',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Mahasiswa kesulitan menemukan kanal pengajuan dana untuk kegiatan prodi. Mohon sediakan daftar kontak dan contoh proposal yang bisa digunakan.',
  },

  // ================= MINGGU 12 (2026-11-17 s.d. 2026-11-23) — 9 aspirasi =================
  {
    id: 'ASP-082', tanggal: '2026-11-17', minggu_ke: 12, prodi: 'PGSD', angkatan: '2023',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 5,
    deskripsi: 'Pegangan tangga di gedung kelas longgar dan berisiko saat jam pergantian kelas. Mohon periksa serta tandai bagian yang perlu dihindari.',
  },
  {
    id: 'ASP-083', tanggal: '2026-11-18', minggu_ke: 12, prodi: 'Tekkom', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Dalam Proses', durasi_hari: 4,
    deskripsi: 'Beberapa komputer lab gagal menyala sejak awal pekan sehingga kelompok harus bergantian. Mohon perbaiki perangkat sebelum praktikum berikutnya.',
  },
  {
    id: 'ASP-084', tanggal: '2026-11-18', minggu_ke: 12, prodi: 'RPL', angkatan: '2022',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Selesai', durasi_hari: 3,
    deskripsi: 'Kriteria penilaian proyek akhir belum menjelaskan porsi kerja individu. Mohon rinci bobot penilaian agar anggota tim tahu tanggung jawab masing-masing.',
  },
  {
    id: 'ASP-085', tanggal: '2026-11-19', minggu_ke: 12, prodi: 'PGPAUD', angkatan: '2024',
    kategori: 'Layanan Administrasi', urgensi: 'Sedang', status: 'Dalam Proses', durasi_hari: 2,
    deskripsi: 'Jadwal pengambilan dokumen bertabrakan dengan jam kuliah beberapa kelas. Mohon sediakan satu slot alternatif pada siang atau sore hari.',
  },
  {
    id: 'ASP-086', tanggal: '2026-11-20', minggu_ke: 12, prodi: 'Multimedia', angkatan: '2025',
    kategori: 'Fasilitas Kampus', urgensi: 'Tinggi', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Ventilasi studio tertutup dan ruangan cepat panas saat sesi produksi. Mohon periksa aliran udara sebelum jadwal penggunaan berikutnya.',
  },
  {
    id: 'ASP-087', tanggal: '2026-11-21', minggu_ke: 12, prodi: 'PGSD', angkatan: '2024',
    kategori: 'UKT & Keuangan', urgensi: 'Tinggi', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Status cicilan UKT belum diperbarui meski setoran sudah dilakukan. Mohon konfirmasi penerimaan setoran sebelum tagihan bulan berikutnya terbit.',
  },
  {
    id: 'ASP-088', tanggal: '2026-11-21', minggu_ke: 12, prodi: 'RPL', angkatan: '2025',
    kategori: 'Akademik & Perkuliahan', urgensi: 'Sedang', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Tenggat revisi proyek belum tercantum pada pengumuman dosen. Mohon beri tanggal dan cara pengumpulan agar tim bisa menyusun jadwal revisi.',
  },
  {
    id: 'ASP-089', tanggal: '2026-11-22', minggu_ke: 12, prodi: 'Tekkom', angkatan: '2023',
    kategori: 'Layanan Administrasi', urgensi: 'Rendah', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Informasi pengambilan kartu pengganti belum memuat syarat identifikasi yang diperlukan. Mohon cantumkan syarat pada pengumuman.',
  },
  {
    id: 'ASP-090', tanggal: '2026-11-23', minggu_ke: 12, prodi: 'PGSD', angkatan: '2022',
    kategori: 'Kemahasiswaan', urgensi: 'Rendah', status: 'Belum Diproses', durasi_hari: null,
    deskripsi: 'Survei evaluasi kegiatan himpunan belum memberi ruang untuk saran terbuka. Mohon tambahkan kolom saran untuk kegiatan berikutnya.',
  },
];

export default defaultDataset;
