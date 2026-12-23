// Panel Samping Kategori & Label (Pilihan Eksklusif)
import { escapeHtml } from './config.js';
import { EMPTY_STATE_CONTENT } from './content.js';
import { $, setFlexVisible, refreshIcons, showToast } from './ui-helpers.js';
import { API } from './api.js';

let isFilterSidebarOpen = false;

export function openFilterSidebar() {
  isFilterSidebarOpen = true;
  const drawer = $('filter-sidebar-drawer');
  const backdrop = $('filter-sidebar-backdrop');
  if (backdrop) backdrop.classList.remove('hidden');
  if (drawer) {
    drawer.classList.remove('pointer-events-none');
    requestAnimationFrame(() => drawer.classList.add('is-open'));
  }
  refreshIcons();
}

export function closeFilterSidebar() {
  isFilterSidebarOpen = false;
  const drawer = $('filter-sidebar-drawer');
  const backdrop = $('filter-sidebar-backdrop');
  if (drawer) {
    drawer.classList.remove('is-open');
    drawer.classList.add('pointer-events-none');
  }
  if (backdrop) backdrop.classList.add('hidden');
}

export function toggleFilterSidebar() {
  if (isFilterSidebarOpen) closeFilterSidebar();
  else openFilterSidebar();
}

export function toggleAddCategoryForm() {
  const form = $('add-category-form');
  if (!form) return;
  form.classList.toggle('hidden');
  if (!form.classList.contains('hidden')) $('new-category-name').focus();
}

export function renderSidebar(state) {
  const { categories, tags, activeTasks, selectedCategoryId, selectedTagName } = state;
  const hasActiveFilter = selectedCategoryId !== null || selectedTagName !== null;

  const filterBadgeEl = $('sidebar-active-filter-badge');
  if (filterBadgeEl) {
    filterBadgeEl.textContent = hasActiveFilter ? '1' : '0';
    setFlexVisible(filterBadgeEl, hasActiveFilter, 'inline-flex');
  }

  const resetAllBtn = $('sidebar-reset-all-btn');
  if (resetAllBtn) resetAllBtn.classList.toggle('hidden', !hasActiveFilter);

  $('sidebar-categories-list').innerHTML = `
    <button type="button" data-select-category="" class="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${selectedCategoryId === null && selectedTagName === null ? 'bg-theme-soft' : 'text-slate-600 hover:bg-slate-50'}">
      <span>Semua Tugas Aktif</span>
      <span class="text-[11px] opacity-75">${activeTasks.length}</span>
    </button>
    ${categories
      .map((c) => {
        const count = activeTasks.filter((t) => t.category_id === c.id).length;
        const isSelected = selectedCategoryId === c.id;
        return `
          <div data-select-category="${c.id}" class="group cursor-pointer w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${isSelected ? 'bg-theme-soft' : 'text-slate-600 hover:bg-slate-50'}">
            <span class="flex items-center gap-2.5 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${c.color}"></span>
              <span class="truncate">${escapeHtml(c.name)}</span>
            </span>
            <span class="flex items-center gap-1.5 shrink-0">
              <span class="text-[11px] opacity-75">${count}</span>
              <button type="button" data-delete-category="${c.id}" title="Hapus kategori" class="opacity-60 lg:opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-rose-100 hover:text-rose-600 transition-all">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </span>
          </div>
        `;
      })
      .join('')}
  `;

  $('clear-tag-btn').classList.toggle('hidden', selectedTagName === null);
  $('sidebar-tags-list').innerHTML = tags.length === 0
    ? `<p class="text-xs text-slate-400 px-1">${EMPTY_STATE_CONTENT.tagsEmpty}</p>`
    : tags
        .map((tg) => {
          const active = selectedTagName === tg.name;
          return `
            <button type="button" data-select-tag="${escapeHtml(tg.name)}" class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${active ? 'btn-theme-primary border-transparent shadow-xs' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
              ${escapeHtml(tg.label)}
            </button>
          `;
        })
        .join('');
}

export function bindSidebarEvents(ctx) {
  $('btn-toggle-add-category').addEventListener('click', toggleAddCategoryForm);
  $('btn-cancel-add-category').addEventListener('click', toggleAddCategoryForm);
  $('clear-tag-btn').addEventListener('click', () => {
    ctx.setTagFilter(null);
    closeFilterSidebar();
  });

  $('add-category-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = ctx.getUser();
    const nameInput = $('new-category-name');
    const name = nameInput.value.trim();
    const color = $('new-category-color').value || '#6366F1';
    if (!user || !name) return;

    try {
      await API.createCategory({ user_id: user.id, name, color });
      nameInput.value = '';
      $('add-category-form').classList.add('hidden');
      await ctx.syncAll();
      showToast('Kategori Ditambahkan', `Kategori "${name}" siap digunakan.`, 'success');
    } catch (err) {
      showToast('Gagal Menambah Kategori', err.message, 'error');
    }
  });

  $('sidebar-categories-list').addEventListener('click', async (e) => {
    const deleteBtn = e.target.closest('[data-delete-category]');
    if (deleteBtn) {
      e.stopPropagation();
      const catId = Number(deleteBtn.dataset.deleteCategory);
      const user = ctx.getUser();
      try {
        await API.deleteCategory(catId, user.id);
        if (ctx.state.selectedCategoryId === catId) ctx.state.selectedCategoryId = null;
        await ctx.syncAll();
        showToast('Kategori Dihapus', 'Kategori dihapus. Tugas di dalamnya tetap aman.', 'info');
      } catch (err) {
        showToast('Gagal Menghapus Kategori', err.message, 'error');
      }
      return;
    }

    const selectEl = e.target.closest('[data-select-category]');
    if (!selectEl) return;
    const rawId = selectEl.dataset.selectCategory;
    ctx.setCategoryFilter(rawId ? Number(rawId) : null);
    closeFilterSidebar();
  });

  $('sidebar-tags-list').addEventListener('click', (e) => {
    const tagBtn = e.target.closest('[data-select-tag]');
    if (!tagBtn) return;
    ctx.setTagFilter(tagBtn.dataset.selectTag);
    closeFilterSidebar();
  });
}
