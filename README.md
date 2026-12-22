# Ringkasan PRD: TaskFlow

**Aplikasi:** Web To-Do List Harian untuk Semua Kalangan (Pelajar, Pekerja, Masyarakat Umum)  
**Arsitektur Basis Data:** mysql 10.4.32-MariaDB (`InnoDB`) — Normalisasi 3NF  
**Model Akses:** Single-Role / Tanpa RBAC (Pemeliharaan database langsung oleh developer)

---

## 1. Tujuan Produk & Ruang Lingkup

- **Fungsional (Sisi Pengguna):** Membantu pengguna dari segala usia mengelola tugas harian (pekerjaan, belajar, rumah tangga, kesehatan, maupun urusan pribadi) secara rapi berdasarkan kategori, multi-tag, prioritas, dan tenggat waktu, dilengkapi sistem poin sebagai motivasi ringan.
- **Teknis (Sisi Arsitektur DBMS):** Menerapkan prinsip basis data relasional secara nyata di balik layar—meliputi normalisasi **UNF → 3NF**, relasi antar tabel (_1:N_ & _M:N_), serta nilai tambah **View**, **Trigger**, **Stored Procedure**, dan **Transaction (ACID)**.
- **Kebijakan Tanpa RBAC:** Sistem tidak menerapkan _Role-Based Access Control_ (tidak ada halaman admin, moderator, atau kolom `role`). Seluruh pengguna memiliki hak akses setara atas data miliknya sendiri (`user_id`). Pemeliharaan sistem (audit data, pembersihan master tag, backup, dan _troubleshooting_) dilakukan langsung oleh developer melalui _database client_ (MySQL DBeaver dan phpMyAdmin).

---

## 2. Fitur Utama (Functional Requirements)

1. **Autentikasi Pengguna (`users`):** Halaman Masuk dan Daftar Akun sebelum menuju menu utama, dengan isolasi data per akun (`user_id`), serta tombol Keluar (_Logout_).
2. **Profil & Poin Saya (`users`):** Menampilkan nama pengguna dan akumulasi `total_points` secara real-time di header dengan animasi umpan balik saat poin bertambah.
3. **Kustomisasi Tema Warna:** 6 pilihan tema kustom (_Soft Pink_, _Soft Blue_, _Lylac_, _Soft Orange_, _Soft Green_, dan _Maroon_) yang mengubah palet aksen, latar, dan maskot aplikasi secara adaptif.
4. **Kategori & Multi-Tag (`categories`, `tags`, `task_tags`):** Pengguna dapat mengelompokkan tugas ke dalam 1 kategori (1:N), membuat/menghapus kategori sendiri, dan menempelkan banyak tag sekaligus (M:N).
5. **Manajemen Tugas / CRUD (`tasks`):** Tambah, ubah, hapus, cari, dan filter tugas berdasarkan tampilan (_Aktif_, _Hari Ini_, _Terlewat_, _History_), kategori, atau tag.
6. **Penyelesaian Tugas Atomik (`sp_complete_task`):** Saat pengguna menyelesaikan tugas, status berubah menjadi `done` sekaligus poin bertambah dalam satu transaksi atomik (ACID) yang aman dari _double-claim_ poin.
7. **Pembersihan History (`sp_delete_completed_tasks`):** Pengguna dapat membersihkan seluruh tugas berstatus `done` di halaman _History_ dalam satu klik secara transaksional.
8. **Aktivitas Terakhir Otomatis (`activity_logs`):** Menampilkan linimasa aktivitas terbaru pengguna (pembuatan tugas, perubahan status, perubahan tenggat waktu, pembersihan history) yang tercatat otomatis oleh _Trigger_ database.
9. **Ringkasan Progres & Status Tenggat (`v_active_tasks`, `v_user_productivity`):** Menampilkan label tenggat ramah (_Terlewat_, _Hari Ini_, _Terjadwal_) serta halaman khusus _Ringkasan Progres_ berisi metrik dan bilah persentase penyelesaian per kategori.

---

## 3. Spesifikasi UI/UX & Desain Multi-Device

Antarmuka **TaskFlow** dirancang agar ramah di perangkat mobile sekaligus tampil unik dan terstruktur di desktop:

- **Identitas & Maskot Adaptif:** Menggunakan branding murni **TaskFlow** dengan maskot **kucing imut berkacamata** (SVG) yang elemen warnanya otomatis menyesuaikan tema aktif, tampil konsisten di halaman autentikasi dan header aplikasi.
- **Halaman Masuk & Daftar Akun:** Tata letak kartu tunggal yang bersih dengan input berikon, tombol tampil/sembunyikan password, kartu peralihan akun (_"Belum punya akun? Daftar Akun Baru"_ / _"Sudah punya akun? Masuk ke Akun Anda"_) yang diletakkan di antara kolom password dan tombol aksi utama, serta akses cepat _Akun Demo_ dan pemilih titik warna tema.
- **Header Ringkas & Menu Kustom Tema:** Menyajikan tombol pemicu _Sidebar Kategori & Tag_, identitas maskot + sapaan pengguna, _badge_ total poin, **Menu Kustom Tema (6 warna)** sejajar dengan tombol **+ Tugas Baru**, dan tombol **Keluar**.
- **Navigasi Bawah (_Bottom Navigation Dock_):** Memuat 6 menu utama: **Aktif**, **Hari Ini**, **Terlewat**, **Progres**, **History**, dan **Aktivitas**.
  - _Mobile:_ Tampil sebagai bilah navigasi bawah penuh (_bottom bar_) yang mudah dijangkau ibu jari lengkap dengan _badge_ jumlah tugas.
  - _Desktop:_ Tampil sebagai _floating glass dock_ melayang di bagian tengah bawah layar agar ruang kerja tetap lapang dan modern.
- **Sidebar On-Demand (Kategori & Tag Populer):** Disembunyikan secara default agar fokus tetap pada daftar tugas, lalu muncul dari sisi kiri saat dibutuhkan (melalui tombol _Kategori & Tag_ di header atau tombol _Filter_ di sebelah pencarian)—berupa _slide-over drawer_ di mobile dan panel melayang di desktop. Filter yang aktif juga tampil sebagai _chip_ ringkas yang mudah di-reset di atas daftar tugas.

---

## 4. Ringkasan Normalisasi (UNF → 3NF)

- **UNF:** Semua data (pengguna, kategori, tugas, multi-tag dipisah koma, dan riwayat aktivitas) berada dalam satu tabel datar.
- **1NF:** Memecah kolom multi-nilai `tags` menjadi baris atomik dan memisahkan `activity_logs` ke tabel sendiri.
- **2NF:** Menghilangkan _Partial Dependency_ dengan memisahkan master `tags` dan membentuk tabel pivot `task_tags` (_Composite PK_: `task_id`, `tag_id`).
- **3NF:** Menghilangkan _Transitive Dependency_ dengan memisahkan data `users` dan `categories` ke tabel masing-masing yang dihubungkan via _Foreign Key_ di `tasks`.

---

## 7. Tech Stack, Dependencies & Struktur Proyek

### Backend (`Node.js` + `Express`)

**Dependencies (`npm install express mysql2 cors dotenv bcryptjs`):**
| Package | Fungsi |
| :--- | :--- |
| `express` | Server HTTP dan routing REST API |
| `mysql2` | Driver koneksi MySQL/MariaDB (mendukung `mysql2/promise` untuk _async/await_ dan _Transaction_) |
| `cors` | Mengizinkan permintaan (_request_) lintas origin dari folder `frontend/` ke backend |
| `dotenv` | Membaca kredensial database & konfigurasi port dari file `.env` |
| `bcryptjs` | _Hashing_ dan verifikasi password untuk fitur masuk & daftar akun |

**DevDependencies (`npm install --save-dev nodemon`):**
| Package | Fungsi |
| :--- | :--- |
| `nodemon` | Me-restart server backend secara otomatis setiap kali ada perubahan kode selama pengembangan |

### Frontend (Tanpa Instalasi `npm` Lokal)

Seluruh kebutuhan tampilan dimuat langsung melalui browser menggunakan file lokal dan CDN:

- **HTML5 & Vanilla JavaScript** — struktur halaman dan logika interaksi modular (`api.js`, `auth.js`, `theme.js`, `app.js`)
- **Tailwind CSS (CDN)** — _utility-first CSS_ untuk tata letak responsif mobile dan desktop
- **Lucide Icons** — ikon antarmuka yang ringan dan konsisten
- **CSS Kustom (`themes.css`, `style.css`)** — variabel 6 tema (Soft Pink, Soft Blue, Lylac, Soft Orange, Soft Green, Maroon), animasi, dan _layout_ khusus _bottom dock_ serta _sidebar on-demand_

### Database & Tools Pendukung

- **RDBMS:** MySQL 10+ / MariaDB (via XAMPP)
- **GUI Database:** DBeaver Community (pemeliharaan oleh developer)
- **Version Control & Dokumentasi:** Git, GitHub, dan dbdiagram.io (ERD 3NF)
- **Konfigurasi Lingkungan:** Kredensial database disimpan di `backend/.env` dan dikecualikan dari Git melalui `.gitignore` (`node_modules/` dan `backend/.env`)

---
