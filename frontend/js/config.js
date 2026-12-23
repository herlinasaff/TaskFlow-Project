// Konfigurasi Teknis, Pemetaan Ikon & Utilitas Perhitungan
export const THEME_STORAGE_KEY = 'taskflow_theme_pref';
export const SESSION_STORAGE_KEY = 'taskflow_active_user';
export const FLASH_TOAST_KEY = 'taskflow_flash_toast';

export const CATEGORY_COLOR_PALETTE = [
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#059669',
  '#0891B2',
  '#D97706',
  '#4F46E5',
];

export const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const ACTIVITY_ICON_MAP = {
  TASK_CREATED: { icon: 'plus-circle', color: 'text-sky-600 bg-sky-50 border-sky-100' },
  CREATED: { icon: 'plus-circle', color: 'text-sky-600 bg-sky-50 border-sky-100' },
  TASK_COMPLETED: { icon: 'check-circle-2', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
  STATUS_CHANGED: { icon: 'check-circle-2', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
  TASK_UPDATED: { icon: 'calendar-clock', color: 'text-amber-600 bg-amber-50 border-amber-100' },
  DEADLINE_UPDATED: { icon: 'calendar-clock', color: 'text-amber-600 bg-amber-50 border-amber-100' },
  BULK_CLEANUP: { icon: 'sparkles', color: 'text-rose-600 bg-rose-50 border-rose-100' },
};

export function getRelativeDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getTodayStr() {
  return getRelativeDate(0);
}

export function toDateOnly(value) {
  if (!value) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDaysUntilDeadline(dateStr) {
  const clean = toDateOnly(dateStr);
  if (!clean) return null;
  const [y, m, d] = clean.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function calculatePriorityAndPoints(dateStr) {
  const diffDays = getDaysUntilDeadline(dateStr);
  if (diffDays === null) {
    return { priority: 'low', points: 20, diffDays: null };
  }

  let priority = 'low';
  if (diffDays <= 1) priority = 'high';
  else if (diffDays <= 5) priority = 'medium';

  let points = 10;
  if (diffDays < 0) points = 10;
  else if (diffDays === 0) points = 15;
  else if (diffDays === 1) points = 25;
  else points = Math.min(100, 15 + diffDays * 10);

  return { priority, points, diffDays };
}

export function formatFriendlyDate(dateStr) {
  const clean = toDateOnly(dateStr);
  if (!clean) return 'Tanpa tenggat';
  if (clean === getTodayStr()) return 'Hari ini';
  if (clean === getRelativeDate(-1)) return 'Kemarin';
  if (clean === getRelativeDate(1)) return 'Besok';
  const [year, month, day] = clean.split('-');
  return `${parseInt(day, 10)} ${MONTHS_ID[parseInt(month, 10) - 1]} ${year}`;
}

export function formatLogTimestamp(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const datePart = formatFriendlyDate(toDateOnly(d));
  const timePart = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${datePart}, ${timePart}`;
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
