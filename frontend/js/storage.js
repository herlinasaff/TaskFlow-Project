// Seed Data 3NF
function createSeedState() {
  const yesterday = getRelativeDate(-1);
  const today = getTodayStr();
  return {
    nextIds: { user: 2, category: 6, task: 107, tag: 6, log: 3 },
    db: {
      users: [
        {
          user_id: 1,
          full_name: 'Sinta Maharani',
          email: 'sinta@email.com',
          password_hash: '123456',
          total_points: 120,
        },
      ],
      categories: [
        { category_id: 1, user_id: 1, category_name: 'Pekerjaan', color_hex: '#2563EB' },
        { category_id: 2, user_id: 1, category_name: 'Belajar', color_hex: '#7C3AED' },
        { category_id: 3, user_id: 1, category_name: 'Rumah Tangga', color_hex: '#D97706' },
        { category_id: 4, user_id: 1, category_name: 'Kesehatan', color_hex: '#059669' },
        { category_id: 5, user_id: 1, category_name: 'Pribadi', color_hex: '#0891B2' },
      ],
      tags: [
        { tag_id: 1, tag_name: '#penting' },
        { tag_id: 2, tag_name: '#cepat' },
        { tag_id: 3, tag_name: '#rutin' },
        { tag_id: 4, tag_name: '#keluarga' },
        { tag_id: 5, tag_name: '#target' },
      ],
      tasks: [
        {
          task_id: 101,
          user_id: 1,
          category_id: 3,
          title: 'Bayar tagihan listrik dan air bulan ini',
          description: 'Cek meteran dan simpan bukti pembayaran bulanan.',
          priority: 'high',
          deadline: yesterday,
          status: 'todo',
          points: 20,
          completed_at: null,
        },
        {
          task_id: 102,
          user_id: 1,
          category_id: 1,
          title: 'Kirim ringkasan laporan mingguan',
          description: 'Lampirkan catatan progres dan rencana minggu depan.',
          priority: 'high',
          deadline: today,
          status: 'in_progress',
          points: 35,
          completed_at: null,
        },
        {
          task_id: 103,
          user_id: 1,
          category_id: 4,
          title: 'Jalan santai sore 30 menit',
          description: 'Keliling taman sekitar rumah untuk menjaga kebugaran.',
          priority: 'medium',
          deadline: today,
          status: 'todo',
          points: 15,
          completed_at: null,
        },
        {
          task_id: 104,
          user_id: 1,
          category_id: 2,
          title: 'Baca 1 bab buku pengembangan diri',
          description: 'Catat 3 poin penting yang bisa langsung diterapkan.',
          priority: 'low',
          deadline: getRelativeDate(2),
          status: 'todo',
          points: 20,
          completed_at: null,
        },
        {
          task_id: 105,
          user_id: 1,
          category_id: 5,
          title: 'Belanja bahan masakan untuk akhir pekan',
          description: 'Sayur segar, buah, telur, dan bumbu dapur.',
          priority: 'medium',
          deadline: getRelativeDate(3),
          status: 'todo',
          points: 15,
          completed_at: null,
        },
        {
          task_id: 106,
          user_id: 1,
          category_id: 3,
          title: 'Rapikan meja kerja dan berkas penting',
          description: 'Pisahkan dokumen lama agar mudah dicari.',
          priority: 'low',
          deadline: yesterday,
          status: 'done',
          points: 15,
          completed_at: `${yesterday} 18:30`,
        },
      ],
      task_tags: [
        { task_id: 101, tag_id: 1 },
        { task_id: 101, tag_id: 3 },
        { task_id: 102, tag_id: 1 },
        { task_id: 102, tag_id: 5 },
        { task_id: 103, tag_id: 3 },
        { task_id: 104, tag_id: 5 },
        { task_id: 105, tag_id: 4 },
        { task_id: 106, tag_id: 2 },
      ],
      activity_logs: [
        {
          log_id: 2,
          task_id: 106,
          user_id: 1,
          action_type: 'STATUS_CHANGED',
          description: 'Menyelesaikan tugas "Rapikan meja kerja dan berkas penting"',
          time_label: 'Kemarin',
        },
        {
          log_id: 1,
          task_id: 102,
          user_id: 1,
          action_type: 'CREATED',
          description: 'Membuat tugas baru "Kirim ringkasan laporan mingguan"',
          time_label: 'Kemarin',
        },
      ],
    },
  };
}

// Manajemen State & Sesi
let appState = loadState();
let activeUserId = loadSession();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

function saveState(state = appState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error(e);
  }
}

function loadSession() {
  try {
    const id = localStorage.getItem(SESSION_STORAGE_KEY);
    return id ? parseInt(id, 10) : null;
  } catch (e) {
    return null;
  }
}

function saveSession(userId) {
  activeUserId = userId;
  try {
    if (userId) localStorage.setItem(SESSION_STORAGE_KEY, String(userId));
    else localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (e) {
    console.error(e);
  }
}

function getCurrentUser() {
  return appState.db.users.find((u) => u.user_id === activeUserId) || null;
}
