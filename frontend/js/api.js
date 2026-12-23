// Klien REST API & Normalisasi Respons
import { getTodayStr, toDateOnly, formatLogTimestamp, calculatePriorityAndPoints } from './config.js';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Permintaan gagal (${res.status})`);
  }

  return data;
}

export function normalizeUser(raw) {
  if (!raw) return null;
  return {
    id: Number(raw.id ?? raw.user_id),
    name: raw.name ?? raw.full_name ?? '',
    email: raw.email ?? '',
    total_points: Number(raw.total_points ?? 0),
    theme: raw.theme || 'soft-blue',
  };
}

export function normalizeCategory(raw) {
  return {
    id: Number(raw.id ?? raw.category_id),
    user_id: Number(raw.user_id),
    name: raw.name ?? raw.category_name ?? 'Tanpa Kategori',
    color: raw.color ?? raw.color_hex ?? '#64748B',
  };
}

export function normalizeTag(raw) {
  const rawName = String(raw.name ?? raw.tag_name ?? '').trim();
  const displayName = rawName.startsWith('#') ? rawName : `#${rawName}`;
  return {
    id: Number(raw.id ?? raw.tag_id),
    name: rawName.replace(/^#/, '').toLowerCase(),
    label: displayName.toLowerCase(),
    usage_count: Number(raw.usage_count ?? 0),
  };
}

export function normalizeTask(raw, categories = [], isDoneOverride = null) {
  const id = Number(raw.id ?? raw.task_id);
  const categoryId = raw.category_id !== null && raw.category_id !== undefined ? Number(raw.category_id) : null;
  const cat = categories.find((c) => c.id === categoryId);
  const isCompleted = isDoneOverride !== null
    ? isDoneOverride
    : Boolean(Number(raw.is_completed ?? 0)) || raw.status === 'done';
  const deadline = toDateOnly(raw.due_date ?? raw.deadline);

  let deadlineStatus = isCompleted ? 'DONE' : 'NO_DEADLINE';
  if (!isCompleted && deadline) {
    const today = getTodayStr();
    if (deadline < today) deadlineStatus = 'OVERDUE';
    else if (deadline === today) deadlineStatus = 'DUE_TODAY';
    else deadlineStatus = 'ON_TRACK';
  }

  const dynamicRule = calculatePriorityAndPoints(deadline);
  const priority = isCompleted ? (raw.priority || dynamicRule.priority) : dynamicRule.priority;
  const points = isCompleted ? Number(raw.points ?? dynamicRule.points) : dynamicRule.points;

  let tags = [];
  if (Array.isArray(raw.tags)) {
    tags = raw.tags.map((t) =>
      typeof t === 'string'
        ? { id: null, name: t.replace(/^#/, ''), label: t.startsWith('#') ? t : `#${t}` }
        : normalizeTag(t)
    );
  } else if (typeof raw.tag_names === 'string' && raw.tag_names.trim()) {
    tags = raw.tag_names
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ id: null, name: name.replace(/^#/, ''), label: name.startsWith('#') ? name : `#${name}` }));
  }

  return {
    id,
    user_id: Number(raw.user_id),
    category_id: categoryId,
    category_name: raw.category_name ?? cat?.name ?? 'Tanpa Kategori',
    category_color: raw.category_color ?? raw.color_hex ?? cat?.color ?? '#64748B',
    title: raw.title ?? '',
    description: raw.description ?? '',
    priority,
    points,
    due_date: deadline,
    is_completed: isCompleted,
    deadline_status: deadlineStatus,
    completed_at: raw.completed_at ?? null,
    tags,
  };
}

export function normalizeLog(raw) {
  return {
    id: Number(raw.id ?? raw.log_id),
    task_id: raw.task_id ? Number(raw.task_id) : null,
    action_type: raw.action_type ?? raw.action ?? 'TASK_CREATED',
    description: raw.description ?? raw.details ?? raw.message ?? '',
    time_label: formatLogTimestamp(raw.created_at ?? raw.time_label),
  };
}

export const API = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  updateTheme: (userId, theme) =>
    apiRequest(`/auth/theme/${userId}`, { method: 'PATCH', body: JSON.stringify({ theme }) }),

  getActiveTasks: (userId) => apiRequest(`/tasks/active/${userId}`),
  getCompletedTasks: (userId) => apiRequest(`/tasks/completed/${userId}`),
  createTask: (payload) =>
    apiRequest('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (taskId, payload) =>
    apiRequest(`/tasks/${taskId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  completeTask: (taskId, userId, dynamicPoints, dynamicPriority) =>
    apiRequest(`/tasks/${taskId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, points: dynamicPoints, priority: dynamicPriority }),
    }),
  deleteTask: (taskId, userId) =>
    apiRequest(`/tasks/${taskId}`, { method: 'DELETE', body: JSON.stringify({ user_id: userId }) }),
  clearCompletedTasks: (userId) =>
    apiRequest(`/tasks/completed/${userId}`, { method: 'DELETE' }),

  getCategories: (userId) => apiRequest(`/meta/categories/${userId}`),
  createCategory: (payload) =>
    apiRequest('/meta/categories', { method: 'POST', body: JSON.stringify(payload) }),
  deleteCategory: (categoryId, userId) =>
    apiRequest(`/meta/categories/${categoryId}`, { method: 'DELETE', body: JSON.stringify({ user_id: userId }) }),

  getTags: (userId) => apiRequest(`/meta/tags/${userId}`),
  createTag: (payload) =>
    apiRequest('/meta/tags', { method: 'POST', body: JSON.stringify(payload) }),

  getStats: (userId) => apiRequest(`/meta/stats/${userId}`),
  getLogs: (userId) => apiRequest(`/meta/logs/${userId}`),
};
