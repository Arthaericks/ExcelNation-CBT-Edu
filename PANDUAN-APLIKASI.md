# ExcelNation CBT Edu — Panduan Singkat

## Cara menjalankan
**Ujian sebenarnya (disarankan, real-time antar perangkat):**
1. Taruh `server.js` dan `ExcelNation-CBT-Edu.html` di satu folder di laptop guru (butuh Node.js).
2. Jalankan `node server.js` — alamat untuk siswa tampil di layar (mis. `http://192.168.1.10:8080/`).
3. Guru dan siswa membuka alamat itu (siswa lewat Safe Exam Browser).

**Uji coba cepat:** buka `ExcelNation-CBT-Edu.html` langsung di browser (mode lokal, data hanya di perangkat itu).

## Alur guru (kode akses guru tidak ditampilkan di aplikasi)
1. **Unggah Soal** → pilih mapel, jadwal mulai/selesai, durasi, kode ujian → unggah DOCX/PDF/TXT/HTML (tanpa batas jumlah soal).
2. **Proses Soal** → periksa hasil pindai, edit ala Word (tebal/miring/pangkat, sisipkan atau tempel gambar), ubah tipe soal, atur kunci → **Simpan & Terbitkan**. Soal langsung muncul di E-Exam siswa.
3. **Pemantauan Live** → progres, pelanggaran, buka blokir, +5 menit, kumpulkan, reset.
4. **Hasil & Publikasi** → Hitung IRT 2PL + Partial Points (200–800) → Publikasikan → unduh CSV / gambar (untuk WhatsApp).
5. **Pengaturan** → unduh konfigurasi `.seb`, kelola siswa, cadangan data.

## Catatan jujur
- Volume perangkat tidak bisa diatur paksa oleh browser/aplikasi web; siswa diminta tes alarm & memastikan volume maksimum, dan alarm diputar dengan gain maksimum.
- Berkas `.seb` dibuat otomatis tetapi belum saya uji di SEB sungguhan; bila ditolak, buat lewat SEB Config Tool dengan Start URL yang sama.
- PDF hasil scan/foto (tanpa teks) tidak bisa dibaca otomatis (tidak ada OCR); halaman dimasukkan sebagai gambar untuk dibuat soal di editor. Gambar EMF/WMF dari Word perlu disisipkan ulang sebagai PNG/JPG.
- Grafik/diagram vektor di PDF tidak ikut terambil; gunakan DOCX atau tempel tangkapan layar di editor.

## Tampilan HP & ketahanan data
- Di HP, aplikasi memakai tata letak khusus layar sempit. Saat ujian dimulai, aplikasi meminta mode layar penuh otomatis (Chrome Android mendukungnya). Tombol **☰ Navigasi** di bawah layar membuka daftar nomor soal; layar tidak lompat ke atas setelah memilih jawaban.
- File HTML dan `server.js` tidak punya masa kedaluwarsa — selama file-nya disimpan, bisa dipakai berbulan-bulan.
- Yang bisa hilang adalah **data** (soal, jawaban, hasil): di mode lokal tersimpan di browser perangkat itu (hilang bila "hapus data situs"); di mode server tersimpan di `excelnation-data.json` di folder server (di hosting gratis bisa terhapus saat restart). Unduh **cadangan** di Pengaturan secara berkala; dashboard guru mengingatkan bila sudah 7 hari.
- Simpan `manifest.webmanifest` dan `icon-192.png` / `icon-512.png` satu folder dengan `server.js` (untuk ikon & layar penuh saat dipasang ke layar utama; pemasangan ke layar utama paling andal lewat alamat https).

## Bank Soal Kelas XII (menu guru → Bank Soal)
- Simpan soal per **mapel · semester · materi · tingkat kesulitan**. Daftar materi kelas XII sudah terisi sebagai usulan awal (tombol ⚙ *Atur daftar materi* untuk menyesuaikan dengan ATP/silabus sekolah).
- Cara mengisi bank: (1) unggah file DOCX/PDF/TXT langsung di halaman Bank Soal setelah memilih label; (2) tombol **📚 Simpan ke Bank** di Kelola Ujian (dari ujian yang sudah terbit) atau di Unggah/Proses Soal (dari draf). Soal duplikat dilewati otomatis.
- Cara memakai: centang butir lalu **Buat ujian dari pilihan**, atau **🎲 Rakit acak** (jumlah soal, semester, kesulitan, topik, bagi merata antar topik). Hasilnya masuk draf; atur jadwal & kode lalu terbitkan seperti biasa. Teks bacaan bersama tetap utuh.
- Ekspor/Impor bank (JSON) untuk cadangan atau berbagi antar guru. Bank ikut dalam cadangan data. Pada mode server, bank hanya bisa dibaca guru.

## Paket Soal Pemanasan (kelas XII semester 1)
File `bank-pemanasan-kelas12-sem1.json`: 154 soal (±8 per mapel, 19 mapel) untuk latihan awal. Cara pakai: Bank Soal → **Impor bank** → pilih file ini. Semua soal berkunci dan berpembahasan singkat, sudah berlabel mapel/semester/materi/kesulitan.
**Catatan penting:** soal dibuat AI sebagai latihan pemanasan, bukan soal resmi. Mohon guru mapel memeriksa kunci dan kesesuaian dengan ATP sekolah sebelum dipakai untuk penilaian (terutama Bahasa Jawa, Bahasa Arab, PAIBP, dan Seni Musik). Soal bisa diedit lewat Proses Soal setelah dirakit menjadi ujian.

## Dua sistem penilaian (pilih per ujian)
Di **Unggah Soal → Sistem penilaian** (atau Kelola Ujian → Jadwal & kode) pilih:
1. **IRT 2PL + Partial Points (200–800)** — seperti sebelumnya.
2. **Berbobot manual (0–100)** — isi sendiri bobotnya: PG (per soal), PG Kompleks (per soal), Benar/Salah (**per pernyataan**), Menjodohkan (**per pasangan**). Contoh: PG 1,5 · PGK 3 · B/S 1,6 → skor = poin diperoleh ÷ poin maksimum × 100. Koma desimal boleh. PGK bisa diberi poin parsial atau harus tepat semua.
Soal tanpa kunci tidak dihitung. Skor tetap tersembunyi sampai guru klik Hitung lalu Publikasikan. Jika sistem diganti setelah dihitung, klik **Hitung ulang**. Siswa melihat skala sesuai ujian (rata-rata lintas ujian beda skala otomatis dinormalkan 0–100).

## Teka-Teki Pompom (menu siswa → Teka-Teki)
- **Penalaran Cepat:** 41 soal ala Penalaran Umum (deret angka/huruf, analogi, silogisme, logika urutan, sandi, hitungan cerdik) ditambah soal acak otomatis. Mode 10 soal atau Tanpa Batas (3 nyawa). Ada timer, kombo, petunjuk (−5 poin), pembahasan, bintang, dan rekor pribadi.
- **Teka-Teki Silang:** 6 TTS bertema (Biologi, Sejarah/PPKn, Geografi/Ekonomi, Bahasa Indonesia, Matematika/Fisika/Kimia, Galaksi Andromeda). Ada tombol Cek, Bantu huruf, Bantu kata; progres tersimpan otomatis.
- **Musik:** dibuat langsung oleh aplikasi (tanpa file audio): irama seru untuk Penalaran (makin cepat saat waktu hampir habis) dan santai untuk TTS/menu. Tombol 🎵 untuk menyalakan/mematikan. Musik berhenti otomatis saat siswa keluar dari menu ini, dan tidak pernah berbunyi saat ujian.
- Skor dan rekor permainan tersimpan di perangkat siswa, terpisah dari nilai ujian.

## Karakter profil siswa
Setiap siswa otomatis mendapat satu karakter (dari 12 karakter orisinal "Penghuni Andromeda") dan bisa menggantinya di Profile → Ganti karakter. Pilihan tersimpan di perangkat siswa. Karakter tampil di layar pilih nama, bilah atas, dan profil.

## Pembaruan (19 Nov 2026)
- **Tampilan**: otomatis menyesuaikan HP (tab bawah), tablet, dan laptop (menu samping). Tombol *Otomatis / HP / Laptop* di bar atas memaksa mode tertentu. Ada animasi loading saat membuka aplikasi dan saat masuk.
- **Pindai soal lebih teliti**: mengenali bacaan, soal, pernyataan, opsi; kunci jawaban terbaca dari teks **tebal**, **berwarna**, **stabilo/highlight**, atau garis bawah (DOCX & PDF). Setelah pindai, buka *🔎 Peta hasil pindai* untuk melihat peran tiap blok dan tingkat keyakinan; kunci berkeyakinan rendah ditandai agar dicek.
- **Unduhan hasil**: CSV memuat skor mentah (%), butir benar/poin, theta, skor final IRT 200–800 + setara 0–100, dan predikat. Gambar WhatsApp & tabel di layar menampilkan skor mentah + final. Siswa melihat keduanya.
- **Karakter profil**: 61 karakter (49 bergaya anime/AU, putra & putri).
- **Rekap Data** (guru) : Ringkasan, Hasil Ujian, Evaluasi Butir (daya beda, sebaran opsi), Pemetaan Pemahaman (heatmap siswa × topik), Kesalahan Umum, Per Siswa (kelebihan/kekurangan/saran), Gabungan Mapel; KKM bisa diatur; unduh CSV/cetak PDF. Siswa punya **Rekap Saya**.
- **Database ExcelNation**: gabungan CBT + Database Eligible. Guru: tabel gabungan (rata-rata CBT, rapor Eligible, kelengkapan) + buka data Eligible tiap siswa. Siswa: mengisi data Eligible sendiri. Data Eligible disimpan di perangkat dan ikut Cadangan (Pengaturan). Data dari aplikasi Eligible lama bisa dipindah lewat *Cadangkan → Pulihkan*.

## Pembaruan (DIHAPUS 29 Nov): Isian Singkat & Esai — tidak lagi tersedia untuk soal baru; soal lama tetap terbaca.
## Riwayat: Isian Singkat, Esai Kata Kunci, Tema Mistik, Gamifikasi

**Tipe soal baru**
- *Isian Singkat*: kunci = satu/lebih jawaban diterima (satu per baris). Toleransi salah ketik ringan, urutan kata bebas, angka dibandingkan sebagai angka.
- *Esai (Kata Kunci)*: tulis `kata | sinonim *bobot` per baris; skor = bobot kata kunci yang disebut ÷ total bobot. Ada kolom "Minimal kata" dan kotak uji langsung.
- Pemindai dokumen mengenali soal tanpa opsi sebagai isian (titik-titik/"isilah") atau esai, dan membaca baris "Kata kunci:" / "Rubrik:" / "Pedoman penskoran:".
- Guru bisa mengoreksi manual di Hasil & Publikasi → ✍ Koreksi isian & esai (nilai manual menimpa otomatis).

**Tampilan**: nuansa ungu mistik — aurora, lingkaran rune berputar, debu cahaya, kartu kaca bercahaya (mode gelap & terang).

**Fitur siswa**: Peta Galaksi Belajar (planet per mapel), Prestasi (XP, level, streak, 14 lencana, misi), Pompom yang berevolusi (6 tahap), Kartu Prestasi (unduh PNG).

## Pembaruan Versi Final
- Tema lebih gelap (biru-malam) dengan bulan sabit bercahaya dan rasi bintang (Orion, Biduk, Gubug Penceng, Kalajengking, Kassiopeia, Kartika).
- Header ringkas: ExcelNation · status online · nama siswa · Keluar. Tema/tampilan ada di sidebar & halaman Profile.
- Pompom lebih hidup (bernapas, berkedip, melompat saat dicolek), Profile ala kartu karakter anime (stat Ilmu/Teliti/Jujur/Konsisten/Semangat, lencana).
- Tombol Benar/Salah memakai centang.
- Pemindai: bacaan otomatis dipasang ke soal terkait (rentang, teks di atas, nama tokoh/kata kunci, paragraf ke-N); petunjuk tidak lagi jadi bacaan.
- Gambar tidak lagi dikecilkan; notifikasi "penyimpanan penuh" dihapus.
- PWA: bisa dipasang di beranda Android/iPhone/laptop; tetap terbuka saat sinyal putus.
- Performa: sinkronisasi adaptif, kompresi gzip, uji beban 30 siswa serentak (p95 15 ms). Lihat PERBARUI-RAILWAY.md untuk update web app Railway.

## Pembaruan 25 Nov 2026 — Ketahanan, Susulan, Review, Editor
- **Reset siswa diperbaiki:** reset/kumpul-paksa/buka-blokir kini memakai penghitung versi (bukan jam HP), sehingga siswa yang direset bisa langsung mengerjakan lagi dan tidak lagi melihat "ujian selesai".
- **Sesi susulan:** di Pemantauan Live tombol **↺ Susulan** per siswa. Siswa yang terputus/kehabisan waktu **melanjutkan dari soal terakhir dengan jawaban tersimpan**; siswa yang belum mulai mendapat sesi baru. Reset juga membuka satu sesi penuh walau jadwal ujian sudah lewat.
- **Review jawaban:** setelah guru memublikasikan nilai, siswa membuka **📝 Review jawaban** (jawaban, kunci, benar/salah/sebagian, pembahasan). Ujian yang sudah terlanjur dipublikasikan: klik Publikasikan ulang agar kunci ikut tersedia.
- **Editor soal:** toolbar di **tiap kartu soal** (tebal, miring, garis bawah, coret, pangkat/indeks, jenis huruf termasuk Arab, ukuran, warna, stabilo, simbol, daftar, sisipkan gambar). Klik gambar untuk **zoom in/out**, geser, atur ukuran 25–100% atau hapus. Siswa juga bisa zoom gambar saat ujian.
- **Tipe soal dipilih saat membuat ujian** bersama mapel (chip tipe di form jadwal; ubah lewat ⚙ Tipe).
- **Centang Benar/Salah** tepat di tengah kotak.
- **Notifikasi ujian di HP siswa:** pengingat 15 menit, 5 menit, dan saat mulai; kabar ujian baru & nilai dipublikasikan. Siswa menekan 🔔 Aktifkan notifikasi. Web Push (VAPID) butuh https; iPhone: pasang ke Layar Utama dulu (iOS 16.4+).
- **Ketahanan koneksi & performa:** cap waktu memakai jam server, antrean kirim otomatis, pengiriman terakhir saat aplikasi ditutup, uji beban 30 siswa lancar.

## Pembaruan 29 Nov 2026 — Sinkronisasi anti-gagal, Pemantauan Live, Riwayat ujian
- **Pemantauan Live**: status siswa (Belum mulai / Mengerjakan / Terputus / Selesai / Diblokir) tampil dari server, diperbarui tiap 2 detik, lengkap dengan posisi soal. Bila indikator berubah merah (TERPUTUS), tekan **↻ Sinkronkan ulang**.
- **Reset, Susulan, Kumpulkan, Buka blokir, +5 mnt**: dikirim langsung ke server; toast menyebut "(tercatat di server)". Jika gagal, tampil pesan GAGAL dan bisa diulang — tidak ada lagi perintah yang hilang diam-diam.
- **Siswa**: setelah menekan Kumpulkan, tampil status "diterima server". Bila belum tersambung, aplikasi mengirim ulang otomatis; jangan tutup aplikasi sampai muncul ✔.
- **E-Exam siswa** punya dua tab: *Ujian tersedia* dan *Riwayat & selesai* (ujian selesai/terlewat tetap tersimpan walau batas waktu lewat).
- Perangkat dengan jam salah tidak lagi menyebabkan data hilang. HP lama otomatis diperbarui ke versi terbaru.

## Ujian Praktik — Tahap 2
Di editor soal klik **📦 Paket Ujian Praktik**, pilih paket per mapel. Tiap soal punya pilihan **🏛 Ruang ujian** (Masjid, GBK, Lab, dst). Tipe baru: Lab Praktik (bandul, gelombang, farmasi, hitungan), Genetika/Klinik, Pengolah Kata (Word), dan mode Hafalan pada Notasi Musik. Soal Word dan Desain dapat dikoreksi guru dengan rubrik lewat "Koreksi isian, esai & desain". Catatan: notasi Cherry Pink ditranskripsi dari foto, periksa dan sesuaikan di editor bila ada nada yang kurang tepat.

## Pembaruan 21 Des 2026 — Podium & Database
- **Podium Juara (dashboard siswa):** guru membuka *Hasil & Publikasi* → kartu **Podium Dashboard Siswa** → centang ujian yang nilainya di-ACC (hanya yang sudah dipublikasikan). Siswa melihat Top 3 + daftar peringkat berdasarkan rata-rata skor ujian yang dicentang. Bisa disembunyikan dengan tombol *Tampilkan ke siswa*.
- **Tombol Database** kini ada di baris tombol dashboard siswa (di samping Peta Galaksi), berlogo kampus pilihan siswa (dari pilihan SNBP/SNBT/target prodi di Database). Lambang bawaan berupa monogram; guru dapat mengunggah logo resmi di *Database → Logo kampus*.
- **Database Eligible diperbarui:** tabel TKA, Rasionalisasi PTN, komposit SNBP, peta risiko, UKT, cover & PDF baru. Tabel gabungan memakai nilai rapor sem 1–5 (tidak ada lagi proyeksi sem 5).

## Pembaruan 22 Des 2026
- Intro sinematik 10 detik + musik latar samar (tombol 🔊 di bilah atas; lebih pelan saat ujian).
- Ujian praktik kini hanya Biologi & Fisika (Lab layar penuh: kancing genetika, mitosis/meiosis, replikasi-transkripsi-translasi, rakit nukleotida, fotosintesis; gelombang, listrik statis, listrik dinamis). Rotasi layar bukan pelanggaran.
- Animasi kirim jawaban (stopwatch → Pompom) + bukti terima berkode; tombol "Verifikasi kelengkapan kiriman" di Pemantauan guru (cek checksum ke server, unduh CSV).
- Wacana 1 / Wacana 2 pada soal bacaan; kotak bacaan & soal lebih tegas.
- Foto profil siswa; Isi Raport Manual di Database untuk siswa di luar 11 orang.

## Pembaruan 22 Des 2026 (b)
- Intro = video 10 detik dari GIF asli (tanpa layar "ketuk"; bila browser memblokir suara, sentuh layar sekali).
- Musik latar berupa rekaman (bukan sintesis di HP).
- Huruf soal/bacaan/opsi diperkecil.
- Tingkat kesulitan soal diperkirakan otomatis (bisa diubah guru) dan dipakai dalam IRT: b = w·b_awal + (1−w)·b_data, w = 10/(10+N).

## Pembaruan 22 Des 2026 (c) — Intro, tema, data siswa
- Intro baru (10,5 detik): buku jatuh, terbuka tertiup angin, melesat, galaksi, jam berdentang dengan gelombang getaran, logo. Suara harpa + gamelan. Tanpa tombol; bila peramban menahan suara, sentuh layar sekali. Suara di dalam aplikasi diatur tombol 🔊.
- Tema Emas · Perak · Biru Laut, latar lebih gelap, rasi bintang emas-perak. Merah/hijau tetap untuk status salah/benar.
- Guru → Database → **Data rasionalisasi kiriman siswa**: nilai raport isian siswa, mapel pilihan, pilihan SNBP/SNBT. Tombol **Lihat** membuka data lengkapnya. Hanya berjalan lewat server (Railway), dan `server.js` yang baru wajib ikut diunggah.
- Data yang sudah diisi siswa sebelumnya terkirim otomatis saat siswa masuk lagi di perangkat yang sama.
- Perbaikan: foto profil siswa sekarang diterima server.
- Sertifikat yang sangat besar (gabungan > 1,4 MB per siswa) mungkin tampil tanpa gambar di akun guru.

## Pembaruan 23 Des 2026 — Intro HP/laptop, tema ungu, lagu, cetak soal
- Intro mengikuti layar saat aplikasi dibuka: potret di HP, lanskap di laptop. Video dan warnanya sama, suaranya baru (buku jatuh, angin, melesat, jam berputar, dentang).
- Tema kembali ungu gelap galaksi; tulisan ExcelNation bergradasi putih-biru. Logo tetap.
- Musik dalam aplikasi: "The Dream Chaser" (instrumental asli, 72 detik, berulang), lebih pelan saat ujian; tombol 🔊 untuk mematikan.
- Dashboard siswa: menu berbentuk kotak.
- Guru → Kelola Ujian → **📄 Bagikan soal + kunci**: PDF atau Word berkop ExcelNation beserta kriteria ujian. PDF dibuat paling andal di Chrome. Di Word, gambar kadang tidak tampil di sebagian aplikasi HP.

## Pembaruan 23 Desember (b)
- Warna: ungu gelap bercampur navy.
- Intro: suara buku terbuka, melesat, jam berputar (tek), lalu tiga dentang lambat. Durasi 13,6 detik.
- Musik latar: Guru → Pengaturan → Musik latar aplikasi → Pilih lagu (MP3/M4A, maks. 8 MB). Diputar samar; siswa menerimanya otomatis lewat server.
- Unggah ulang seluruh berkas, termasuk server.js dan sw.js.

## Pembaruan 23 Desember (c)
- Warna lebih gelap: ungu tua, navy, biru samudra.
- Suara intro otomatis: pasang aplikasi ke layar utama dari alamat Railway (Android: Chrome > menu > Tambahkan ke layar utama; laptop: ikon Instal di bilah alamat), lalu buka lewat ikonnya. Di tab browser biasa atau iPhone, suara bisa tetap dibisukan sampai layar disentuh.


## GO-UTBK (baru)
**Perlu unggah ulang ke Railway:** ExcelNation-CBT-Edu.html, server.js, dan sw.js.

Guru, menu GO-UTBK:
1. Bank Soal: pindai Word/PDF/TXT (ada template), foto soal, atau ketik manual.
2. Jadwalkan Try Out: pilih subtes, soal per siswa, menit, jeda (min 10 detik), kode.
3. Skor & Laporan: Hitung skor IRT, lihat laporan kelas (CSV/PDF) dan individual (gambar/PDF), lalu Publikasikan.

Siswa: tombol GO-UTBK di dashboard (di sebelah Database). HP otomatis mendatar. Pengawasan Live menampilkan HP/Laptop.

Catatan: skor adalah perkiraan (bukan hasil resmi UTBK). "Baca teks" dari foto butuh internet dan hasilnya perlu diperiksa; gambar dipotong manual.

## Pembaruan 26 Des 2026 (build 2026.12.26-menu)
**Perlu unggah ulang:** ExcelNation-CBT-Edu.html, server.js, sw.js.
- Musik latar sangat pelan selama E-Exam dan GO-UTBK, kembali normal setelah selesai.
- Menu guru di HP/tablet: tombol garis tiga di kiri atas.
- Ujian yang dihapus masuk "Arsip ujian" (Pengaturan) dan bisa dipulihkan. Jawaban yang di-reset tetap disimpan salinannya di server.
- **Penting (Railway):** data hanya awet bila ada Volume di /data dan variabel DATA_DIR=/data. Aplikasi menampilkan peringatan merah di dashboard guru bila belum.

## 26 Desember 2026 — Cadangan otomatis, NISN, analisis butir
- Cadangan otomatis di server: keadaan awal hari (14 hari), keadaan terbaru tiap 15 menit bila berubah (7 hari). Folder DATA_DIR/backups.
- Guru → Pengaturan → Cadangan otomatis: buat sekarang, unduh, pulihkan (hanya data yang hilang), pulihkan dari file.
- Bila berkas data rusak, server memakai cadangan terbaru.
- Cadangan berada di server yang sama: tetap unduh salinan sesekali dan pasang Volume di Railway.
- GO-UTBK: NISN diambil dari database. NISN yang belum ada diisi guru di GO-UTBK → Skor & Laporan.
- Analisis butir soal: GO-UTBK → Skor & Laporan → Lihat analisis.
