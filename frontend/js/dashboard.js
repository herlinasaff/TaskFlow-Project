// Koordinasi Dasbor, Perakitan Seksi Modular & Sinkronisasi API
import { mountDashboardLayout } from './layout.js';
import {
  $,
  setFlexVisible,
  refreshIcons,
  showToast,
  setFlashToast,
  consumeFlashToast,
  triggerViewAnimation,
  bindMascotInteraction,
} from './ui-helpers.js';
import { getSessionUser, updateSessionUser, clearSessionUser } from './session.js';
import { API, normalizeCategory, normalizeTag, normalizeTask, normalizeLog } from './api.js';
import { applyTheme, getActiveTheme, initThemeControls, closeThemePopover } from './theme.js';
import { toggleFilterSidebar, closeFilterSidebar, renderSidebar, bindSidebarEvents } from './sidebar.js';
import { closeTaskModal, renderTaskListView, bindTaskEvents } from './tasks.js';
import { renderProgressView, bindProgressEvents } from './progress.js';
import { renderActivityView } from './activity.js';

const state = {
  user: getSessionUser(),
  quickFilter: 'active',
  selectedCategoryId: null,
  selectedTagName: null,
  categories: [],
  tags: [],
  activeTasks: [],
  completedTasks: [],
  logs: [],
};

function renderBottomNav(counts) {
  const updateMobileBadge = (id, count, alwaysShow = false) => {
    const el = $(id);
    if (!el) return;
    el.textContent = count;
    setFlexVisible(el, alwaysShow || count > 0);
  };

  updateMobileBadge('bcount-active', counts.active, true);
  updateMobileBadge('bcount-today', counts.today, false);
  updateMobileBadge('bcount-overdue', counts.overdue, false);

  $('bcount-active-desk').textContent = counts.active;
  $('bcount-today-desk').textContent = counts.today;
  $('bcount-overdue-desk').textContent = counts.overdue;
  $('bcount-done-desk').textContent = counts.done;

  ['active', 'today', 'overdue', 'progress', 'done', 'activity'].forEach((key) => {
    const btn = $(`bnav-${key}`);
    if (!btn) return;
    const isCurrent = key === state.quickFilter;
    btn.classList.toggle('is-active', isCurrent);
    btn.classList.toggle('text-slate-600', !isCurrent);
  });
}

function renderAll(animateTransition = false) {
  if (!state.user) return;

  $('hdr-user-name').textContent = state.user.name;
  $('hdr-points-value').textContent = state.user.total_points;

  const todayTasks = state.activeTasks.filter((t) => t.deadline_status === 'DUE_TODAY');
  const overdueTasks = state.activeTasks.filter((t) => t.deadline_status === 'OVERDUE');
  const isTaskView = ['active', 'today', 'overdue', 'done'].includes(state.quickFilter);

  renderBottomNav({
    active: state.activeTasks.length,
    today: todayTasks.length,
    overdue: overdueTasks.length,
    done: state.completedTasks.length,
  });

  renderSidebar(state);

  const tasksSec = $('view-tasks-section');
  const progressSec = $('view-progress-section');
  const activitySec = $('view-activity-section');

  tasksSec.classList.toggle('hidden', !isTaskView);
  progressSec.classList.toggle('hidden', state.quickFilter !== 'progress');
  activitySec.classList.toggle('hidden', state.quickFilter !== 'activity');

  renderTaskListView(state, { todayTasks, overdueTasks, isTaskView });
  renderProgressView(state, { overdueTasks });
  renderActivityView(state.logs);
  refreshIcons();

  if (animateTransition) {
    const activeSec = isTaskView ? tasksSec : state.quickFilter === 'progress' ? progressSec : activitySec;
    triggerViewAnimation(activeSec);
  }
}

async function syncAll() {
  if (!state.user) return;
  const userId = state.user.id;

  try {
    const [rawCats, rawTags, rawActive, rawDone, rawLogs, rawStats] = await Promise.all([
      API.getCategories(userId),
      API.getTags(userId),
      API.getActiveTasks(userId),
      API.getCompletedTasks(userId),
      API.getLogs(userId),
      API.getStats(userId).catch(() => null),
    ]);

    state.categories = rawCats.map(normalizeCategory);
    state.tags = rawTags.map(normalizeTag);
    state.activeTasks = rawActive.map((t) => normalizeTask(t, state.categories, false));
    state.completedTasks = rawDone.map((t) => normalizeTask(t, state.categories, true));
    state.logs = rawLogs.map(normalizeLog);

    if (rawStats && rawStats.total_points !== undefined) {
      state.user = updateSessionUser({ total_points: Number(rawStats.total_points) });
    }

    renderAll(false);
  } catch (err) {
    showToast('Gagal Memuat Data', err.message || 'Pastikan server aplikasi berjalan di port 3000.', 'error');
  }
}

const ctx = {
  state,
  getUser: () => state.user,
  render: () => renderAll(false),
  syncAll,
  updatePoints: (totalPoints) => {
    state.user = updateSessionUser({ total_points: Number(totalPoints ?? state.user.total_points) });
  },
  setCategoryFilter: (catId) => {
    state.selectedCategoryId = catId === null || state.selectedCategoryId === catId ? null : catId;
    state.selectedTagName = null;
    state.quickFilter = 'active';
    renderAll(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  setTagFilter: (tagName) => {
    state.selectedTagName = tagName === null || state.selectedTagName === tagName ? null : tagName;
    state.selectedCategoryId = null;
    state.quickFilter = 'active';
    renderAll(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  clearAllFilters: () => {
    state.selectedCategoryId = null;
    state.selectedTagName = null;
    renderAll(false);
  },
  jumpToCategory: (catId) => {
    state.selectedCategoryId = catId;
    state.selectedTagName = null;
    state.quickFilter = 'active';
    renderAll(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
};

window.addEventListener('DOMContentLoaded', async () => {
  if (!state.user) {
    window.location.replace('./auth.html');
    return;
  }

  mountDashboardLayout();
  initThemeControls();
  applyTheme(state.user.theme || getActiveTheme(), false);
  bindMascotInteraction('hdr-mascot-btn');

  bindSidebarEvents(ctx);
  bindTaskEvents(ctx);
  bindProgressEvents(ctx);

  document.querySelectorAll('[data-action="toggle-sidebar"]').forEach((el) => {
    el.addEventListener('click', toggleFilterSidebar);
  });
  document.querySelectorAll('[data-action="close-sidebar"]').forEach((el) => {
    el.addEventListener('click', closeFilterSidebar);
  });
  document.querySelectorAll('[data-action="clear-filters"]').forEach((el) => {
    el.addEventListener('click', ctx.clearAllFilters);
  });

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.quickFilter = btn.dataset.nav;
      renderAll(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  $('btn-logout').addEventListener('click', () => {
    closeFilterSidebar();
    clearSessionUser();
    setFlashToast('Berhasil Keluar', 'Anda telah keluar dari sesi saat ini.', 'info');
    window.location.href = './auth.html';
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeFilterSidebar();
    closeTaskModal();
    closeThemePopover();
  });

  renderAll(true);
  consumeFlashToast();
  await syncAll();
});
