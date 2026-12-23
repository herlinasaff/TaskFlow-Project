// Modal, Kategori Kustom, Prioritas/Poin Dinamis & Daftar Tugas
import {
  CATEGORY_COLOR_PALETTE,
  getTodayStr,
  formatFriendlyDate,
  calculatePriorityAndPoints,
  escapeHtml,
} from './config.js';
import { HEADING_MAP, PRIORITY_MAP, EMPTY_STATE_CONTENT } from './content.js';
import { $, setFlexVisible, refreshIcons, showToast, spawnCelebrationBurst } from './ui-helpers.js';
import { API } from './api.js';

function getCheckedModalTagNames() {
  return Array.from(document.querySelectorAll('input[name="modal-task-tags"]:checked')).map(
    (el) => el.value
  );
}

function updateModalRewardPreview(dateStr) {
  const { priority, points, diffDays } = calculatePriorityAndPoints(dateStr);
  const prio = PRIORITY_MAP[priority] || PRIORITY_MAP.low;

  let hintText = 'Tanpa tenggat waktu';
  if (diffDays !== null) {
    if (diffDays < 0) hintText = `Terlewat ${Math.abs(diffDays)} hari`;
    else if (diffDays === 0) hintText = 'Jatuh tempo hari ini';
    else if (diffDays === 1) hintText = 'Tenggat besok (1 hari lagi)';
    else hintText = `Tenggat ${diffDays} hari lagi`;
  }

  $('form-auto-hint-text').textContent = hintText;
  const prioBadge = $('form-auto-priority-badge');
  prioBadge.className = `px-2 py-0.5 rounded-full text-[11px] font-semibold border ${prio.cls}`;
  prioBadge.textContent = `Prioritas ${prio.label}`;
  $('form-auto-points-badge').textContent = `+${points} Poin`;
}

function renderCategorySuggestions(categories, activeName = '') {
  const wrap = $('form-category-suggestions-wrap');
  const container = $('form-category-suggestions');
  if (!wrap || !container) return;

  if (!categories.length) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  const cleanActive = activeName.trim().toLowerCase();
  container.innerHTML = categories
    .map((cat) => {
      const isSelected = cat.name.toLowerCase() === cleanActive;
      return `
        <button type="button" data-pick-category="${escapeHtml(cat.name)}" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all ${isSelected ? 'bg-theme-soft border-theme-accent' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
          <span class="w-2 h-2 rounded-full" style="background-color: ${cat.color}"></span>
          ${escapeHtml(cat.name)}
        </button>
      `;
    })
    .join('');
}

function renderModalTagOptions(tags, checkedNames = []) {
  const container = $('form-tags-list');
  if (!container) return;

  const uniqueMap = new Map();
  tags.forEach((tg) => uniqueMap.set(tg.name, tg.label));
  checkedNames.forEach((name) => {
    const clean = name.replace(/^#/, '').toLowerCase();
    if (clean && !uniqueMap.has(clean)) uniqueMap.set(clean, `#${clean}`);
  });

  container.innerHTML = Array.from(uniqueMap.entries())
    .map(([name, label]) => {
      const checked = checkedNames.includes(name) ? 'checked' : '';
      return `
        <label class="cursor-pointer select-none">
          <input type="checkbox" name="modal-task-tags" value="${escapeHtml(name)}" ${checked} class="sr-only peer">
          <span class="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-600 peer-checked:bg-slate-900 peer-checked:text-white peer-checked:border-slate-900 transition-all">
            ${escapeHtml(label)}
          </span>
        </label>
      `;
    })
    .join('');
}

export function openTaskModal(state, taskId = null) {
  const { categories, tags, activeTasks, completedTasks, selectedCategoryId } = state;

  let selectedTags = [];
  let initialCategoryName = '';

  if (taskId) {
    const task = [...activeTasks, ...completedTasks].find((t) => t.id === taskId);
    if (!task) return;

    $('modal-title').textContent = 'Ubah Tugas';
    $('form-task-id').value = task.id;
    $('form-title').value = task.title;
    $('form-desc').value = task.description || '';
    initialCategoryName = task.category_id ? task.category_name : '';
    $('form-category-input').value = initialCategoryName;
    $('form-deadline').value = task.due_date || '';
    selectedTags = task.tags.map((tg) => tg.name);
  } else {
    $('modal-title').textContent = 'Tambah Tugas Baru';
    $('task-form').reset();
    $('form-task-id').value = '';
    if (selectedCategoryId !== null) {
      const activeCat = categories.find((c) => c.id === selectedCategoryId);
      initialCategoryName = activeCat ? activeCat.name : '';
    }
    $('form-category-input').value = initialCategoryName;
    $('form-deadline').value = getTodayStr();
  }

  renderCategorySuggestions(categories, initialCategoryName);
  updateModalRewardPreview($('form-deadline').value);
  renderModalTagOptions(tags, selectedTags);
  setFlexVisible($('task-modal'), true);
  refreshIcons();
}

export function closeTaskModal() {
  setFlexVisible($('task-modal'), false);
}

async function resolveCustomCategoryId(userId, rawName, existingCategories) {
  const cleanName = String(rawName || '').trim();
  if (!cleanName) return null;

  const existing = existingCategories.find(
    (c) => c.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) return existing.id;

  const color = CATEGORY_COLOR_PALETTE[existingCategories.length % CATEGORY_COLOR_PALETTE.length];
  const created = await API.createCategory({ user_id: userId, name: cleanName, color });
  return Number(created.id);
}

function renderActiveFilterChips(state) {
  const { categories, tags, selectedCategoryId, selectedTagName } = state;
  const bar = $('active-filters-bar');
  const chipsEl = $('active-filters-chips');
  const hasFilter = selectedCategoryId !== null || selectedTagName !== null;

  if (!hasFilter) {
    setFlexVisible(bar, false);
    return;
  }

  let chipHtml = '';
  if (selectedCategoryId !== null) {
    const cat = categories.find((c) => c.id === selectedCategoryId);
    if (cat) {
      chipHtml = `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-theme-soft border border-theme-accent/60">
          <span class="w-2 h-2 rounded-full" style="background-color: ${cat.color}"></span>
          Kategori: ${escapeHtml(cat.name)}
          <button type="button" data-clear-chip="category" class="hover:opacity-70" aria-label="Hapus saringan kategori"><i data-lucide="x" class="w-3 h-3"></i></button>
        </span>
      `;
    }
  } else if (selectedTagName !== null) {
    const tg = tags.find((t) => t.name === selectedTagName);
    const label = tg ? tg.label : `#${selectedTagName}`;
    chipHtml = `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        Label: ${escapeHtml(label)}
        <button type="button" data-clear-chip="tag" class="hover:opacity-70" aria-label="Hapus saringan label"><i data-lucide="x" class="w-3 h-3"></i></button>
      </span>
    `;
  }

  chipsEl.innerHTML = chipHtml;
  setFlexVisible(bar, Boolean(chipHtml));
}

function buildTaskCardHtml(task) {
  const isDone = task.is_completed;
  const isOverdue = task.deadline_status === 'OVERDUE';
  const isToday = task.deadline_status === 'DUE_TODAY';
  const prio = PRIORITY_MAP[task.priority] || PRIORITY_MAP.medium;

  let deadlineBadge = '';
  if (!isDone) {
    if (isOverdue) {
      deadlineBadge = '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-700">Terlewat</span>';
    } else if (isToday) {
      deadlineBadge = '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">Hari Ini</span>';
    } else if (task.due_date) {
      deadlineBadge = '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700">Terjadwal</span>';
    }
  }

  const statusButton = !isDone
    ? `<button type="button" data-complete-task="${task.id}" data-points="${task.points}" data-priority="${task.priority}" title="Tandai selesai (+${task.points} poin)" class="mt-0.5 w-6 h-6 rounded-full border-2 border-slate-300 hover:border-emerald-500 hover:bg-emerald-50 flex items-center justify-center text-transparent hover:text-emerald-600 transition-all shrink-0"><i data-lucide="check" class="w-3.5 h-3.5"></i></button>`
    : '<div class="mt-0.5 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><i data-lucide="check" class="w-3.5 h-3.5"></i></div>';

  return `
    <div class="task-card bg-white rounded-2xl border ${isOverdue ? 'border-rose-200' : 'border-slate-200/80'} p-4 shadow-xs hover:shadow-md ${isDone ? 'opacity-80' : ''}">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0 flex-1">
          ${statusButton}
          <div class="min-w-0 flex-1 space-y-1.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                <span class="w-2 h-2 rounded-full" style="background-color: ${task.category_color}"></span>
                ${escapeHtml(task.category_name)}
              </span>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${prio.cls}">${prio.label}</span>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-theme-soft">+${task.points} Poin</span>
            </div>

            <h3 class="text-sm sm:text-[15px] font-bold ${isDone ? 'line-through text-slate-500' : 'text-slate-900'} leading-snug">
              ${escapeHtml(task.title)}
            </h3>
            ${task.description ? `<p class="text-xs text-slate-500 leading-relaxed">${escapeHtml(task.description)}</p>` : ''}

            <div class="flex flex-wrap items-center gap-2 pt-1">
              <span class="inline-flex items-center gap-1 text-xs font-medium ${isOverdue ? 'text-rose-600' : 'text-slate-500'}">
                <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
                ${formatFriendlyDate(task.due_date)}
              </span>
              ${deadlineBadge}
              ${task.tags.map((tg) => `<span class="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600">${escapeHtml(tg.label)}</span>`).join('')}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-edit-task="${task.id}" title="Ubah tugas" class="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" data-delete-task="${task.id}" title="Hapus tugas" class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderTaskListView(state, { todayTasks, overdueTasks, isTaskView }) {
  const { quickFilter, activeTasks, completedTasks, selectedCategoryId, selectedTagName } = state;

  if (isTaskView) {
    const [title, subtitle, iconName] = HEADING_MAP[quickFilter];
    $('list-heading-title').textContent = title;
    $('list-heading-subtitle').textContent = subtitle;
    $('list-heading-icon-box').innerHTML = `<i data-lucide="${iconName}" class="w-5 h-5"></i>`;
  }

  $('btn-bulk-clean').classList.toggle('hidden', !(quickFilter === 'done' && completedTasks.length > 0));
  renderActiveFilterChips(state);

  let listData = activeTasks;
  if (quickFilter === 'today') listData = todayTasks;
  else if (quickFilter === 'overdue') listData = overdueTasks;
  else if (quickFilter === 'done') listData = completedTasks;

  const searchInput = $('search-input');
  const searchQuery = (searchInput.value || '').toLowerCase().trim();
  $('btn-clear-search').classList.toggle('hidden', !searchQuery);

  if (selectedCategoryId !== null) {
    listData = listData.filter((t) => t.category_id === selectedCategoryId);
  } else if (selectedTagName !== null) {
    listData = listData.filter((t) => t.tags.some((tg) => tg.name === selectedTagName));
  }

  if (searchQuery) {
    listData = listData.filter(
      (t) =>
        t.title.toLowerCase().includes(searchQuery) ||
        (t.description || '').toLowerCase().includes(searchQuery)
    );
  }

  const sidebarResCount = $('sidebar-result-count');
  if (sidebarResCount) sidebarResCount.textContent = listData.length;

  const cardsEl = $('task-cards-list');
  if (listData.length === 0) {
    cardsEl.innerHTML = `
      <div class="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
        <div class="w-12 h-12 rounded-2xl bg-theme-soft flex items-center justify-center mx-auto mb-3">
          <i data-lucide="check-check" class="w-6 h-6"></i>
        </div>
        <p class="text-sm font-bold text-slate-800">${EMPTY_STATE_CONTENT.tasksTitle}</p>
        <p class="text-xs text-slate-500 mt-1">${EMPTY_STATE_CONTENT.tasksSubtitle}</p>
      </div>
    `;
    return;
  }

  cardsEl.innerHTML = listData.map(buildTaskCardHtml).join('');
}

export function bindTaskEvents(ctx) {
  $('btn-open-task-modal').addEventListener('click', () => openTaskModal(ctx.state));
  $('search-input').addEventListener('input', () => ctx.render());
  $('btn-clear-search').addEventListener('click', () => {
    $('search-input').value = '';
    ctx.render();
    $('search-input').focus();
  });

  $('form-deadline').addEventListener('change', (e) => {
    updateModalRewardPreview(e.target.value);
  });

  $('form-category-input').addEventListener('input', (e) => {
    renderCategorySuggestions(ctx.state.categories, e.target.value);
  });

  $('form-category-suggestions').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-category]');
    if (!btn) return;
    $('form-category-input').value = btn.dataset.pickCategory;
    renderCategorySuggestions(ctx.state.categories, btn.dataset.pickCategory);
  });

  document.querySelectorAll('[data-action="close-modal"]').forEach((btn) => {
    btn.addEventListener('click', closeTaskModal);
  });

  $('active-filters-chips').addEventListener('click', (e) => {
    const chipBtn = e.target.closest('[data-clear-chip]');
    if (!chipBtn) return;
    if (chipBtn.dataset.clearChip === 'category') ctx.setCategoryFilter(null);
    if (chipBtn.dataset.clearChip === 'tag') ctx.setTagFilter(null);
  });

  $('btn-inline-add-tag').addEventListener('click', async () => {
    const input = $('form-new-tag-input');
    const clean = (input.value || '').trim().replace(/^#/, '').replace(/\s+/g, '').toLowerCase();
    if (!clean) return;

    const checked = getCheckedModalTagNames();
    if (!checked.includes(clean)) checked.push(clean);

    const user = ctx.getUser();
    if (user && !ctx.state.tags.some((t) => t.name === clean)) {
      try {
        await API.createTag({ user_id: user.id, name: clean });
      } catch (err) {
        console.warn('Label baru akan disimpan bersama tugas:', err.message);
      }
      ctx.state.tags.push({ id: null, name: clean, label: `#${clean}`, usage_count: 0 });
    }

    input.value = '';
    renderModalTagOptions(ctx.state.tags, checked);
  });

  $('task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = ctx.getUser();
    if (!user) return;

    const taskIdRaw = $('form-task-id').value;
    const title = $('form-title').value.trim();
    const description = $('form-desc').value.trim();
    const customCategoryName = $('form-category-input').value.trim();
    const due_date = $('form-deadline').value || null;
    const { priority, points } = calculatePriorityAndPoints(due_date);
    const tags = getCheckedModalTagNames();
    if (!title) return;

    const btn = $('btn-save-task');
    btn.disabled = true;
    try {
      const category_id = await resolveCustomCategoryId(user.id, customCategoryName, ctx.state.categories);
      const payload = { user_id: user.id, category_id, title, description, priority, points, due_date, tags };
      if (taskIdRaw) {
        await API.updateTask(Number(taskIdRaw), payload);
        showToast('Tugas Diperbarui', `Perubahan pada "${title}" telah disimpan.`, 'success');
      } else {
        await API.createTask(payload);
        showToast('Tugas Ditambahkan', `"${title}" siap dikerjakan (+${points} poin jika tuntas).`, 'success');
      }
      closeTaskModal();
      await ctx.syncAll();
    } catch (err) {
      showToast('Gagal Menyimpan Tugas', err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  $('task-cards-list').addEventListener('click', async (e) => {
    const completeBtn = e.target.closest('[data-complete-task]');
    if (completeBtn) {
      const taskId = Number(completeBtn.dataset.completeTask);
      const pts = Number(completeBtn.dataset.points || 0);
      const prio = completeBtn.dataset.priority || 'medium';
      const user = ctx.getUser();
      try {
        spawnCelebrationBurst(completeBtn);
        const res = await API.completeTask(taskId, user.id, pts, prio);
        ctx.updatePoints(res.total_points);
        await ctx.syncAll();
        const badge = $('hdr-points-badge');
        if (badge) {
          badge.classList.remove('animate-point-pop');
          void badge.offsetWidth;
          badge.classList.add('animate-point-pop');
        }
        showToast('Tugas Selesai!', `Luar biasa! Kamu meraih +${pts} poin.`, 'success');
      } catch (err) {
        showToast('Gagal Menyelesaikan', err.message, 'error');
      }
      return;
    }

    const editBtn = e.target.closest('[data-edit-task]');
    if (editBtn) {
      openTaskModal(ctx.state, Number(editBtn.dataset.editTask));
      return;
    }

    const deleteBtn = e.target.closest('[data-delete-task]');
    if (deleteBtn) {
      const taskId = Number(deleteBtn.dataset.deleteTask);
      const user = ctx.getUser();
      try {
        await API.deleteTask(taskId, user.id);
        await ctx.syncAll();
        showToast('Tugas Dihapus', 'Tugas telah dihapus dari daftar.', 'info');
      } catch (err) {
        showToast('Gagal Menghapus', err.message, 'error');
      }
    }
  });

  $('btn-bulk-clean').addEventListener('click', async () => {
    const user = ctx.getUser();
    if (!user || ctx.state.completedTasks.length === 0) return;

    const count = ctx.state.completedTasks.length;
    try {
      await API.clearCompletedTasks(user.id);
      await ctx.syncAll();
      showToast('Riwayat Dibersihkan', `${count} tugas selesai telah dihapus.`, 'info');
    } catch (err) {
      showToast('Gagal Membersihkan', err.message, 'error');
    }
  });
}
