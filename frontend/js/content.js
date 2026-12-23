// Konten Teks, Identitas Merek, Tema & Pesan Antarmuka (Bahasa Indonesia)
export const BRAND_CONTENT = {
  name: 'TaskFlow',
  jargon: 'Alirkan Fokus, Tuntaskan Harimu.',
  mascotGreetingTitle: 'Sapaan Kucing TaskFlow',
  mascotQuotes: [
    'Satu tugas selesai hari ini adalah langkah besar menuju targetmu!',
    'Selesaikan tugas lebih awal sebelum tenggat untuk meraih poin hingga 100!',
    'Tetap tenang, fokus satu per satu, semuanya pasti tuntas.',
    'Kucing TaskFlow percaya kamu bisa menaklukkan jadwal hari ini!',
  ],
};
// Merah Marun → Merah Muda → Ungu Lilak → Biru Lembut → Hijau Segar → Oranye Hangat
export const THEMES = [
  { id: 'maroon', name: 'Merah Marun', dot: '#881337', bg: '#FAF6F6' },
  { id: 'soft-pink', name: 'Merah Muda', dot: '#EC4899', bg: '#FDF5F7' },
  { id: 'lylac', name: 'Ungu Lilak', dot: '#8B5CF6', bg: '#F8F5FD' },
  { id: 'soft-blue', name: 'Biru Lembut', dot: '#3B82F6', bg: '#F4F8FD' },
  { id: 'soft-green', name: 'Hijau Segar', dot: '#10B981', bg: '#F3FAF6' },
  { id: 'soft-orange', name: 'Oranye Hangat', dot: '#F97316', bg: '#FFF8F3' },
];

export const STARTER_CATEGORIES = [
  { name: 'Pekerjaan', color: '#2563EB' },
  { name: 'Belajar', color: '#7C3AED' },
  { name: 'Rumah Tangga', color: '#D97706' },
  { name: 'Pribadi', color: '#0891B2' },
];

export const HEADING_MAP = {
  active: ['Tugas Aktif', 'Prioritas & poin menyesuaikan otomatis dengan jarak tenggat.', 'inbox'],
  today: ['Jadwal Hari Ini', 'Daftar tugas yang jatuh tempo pada hari ini.', 'sun'],
  overdue: ['Tenggat Terlewat', 'Segera selesaikan atau sesuaikan tenggat waktunya.', 'clock'],
  done: ['Riwayat Tugas Selesai', 'Semua tugas yang berhasil diselesaikan tercatat rapi di sini.', 'check-circle-2'],
};

export const PRIORITY_MAP = {
  high: { label: 'Tinggi', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  medium: { label: 'Sedang', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  low: { label: 'Rendah', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const EMPTY_STATE_CONTENT = {
  tasksTitle: 'Belum ada tugas di tampilan ini',
  tasksSubtitle: 'Klik "+ Tugas Baru" atau sesuaikan penyaring kategori & label.',
  categoriesEmpty: 'Belum ada kategori yang dibuat.',
  tagsEmpty: 'Belum ada label.',
  activityEmpty: 'Belum ada aktivitas yang tercatat.',
};
