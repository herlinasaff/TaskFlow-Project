// Render Ringkasan Progres
import { escapeHtml } from './config.js';
import { EMPTY_STATE_CONTENT } from './content.js';
import { $ } from './ui-helpers.js';

export function renderProgressView(state, { overdueTasks }) {
  const { activeTasks, completedTasks, categories } = state;
  const totalAll = activeTasks.length + completedTasks.length;
  const overallPct = totalAll === 0 ? 0 : Math.round((completedTasks.length / totalAll) * 100);

  $('overall-progress-pill').textContent = `${overallPct}%`;
  $('overall-progress-bar').style.width = `${overallPct}%`;
  $('overall-progress-caption').textContent = `${completedTasks.length} dari ${totalAll} tugas selesai`;
  $('prog-stat-total').textContent = totalAll;
  $('prog-stat-done').textContent = completedTasks.length;
  $('prog-stat-active').textContent = activeTasks.length;
  $('prog-stat-overdue').textContent = overdueTasks.length;

  const prodEl = $('productivity-progress-list');
  if (categories.length === 0) {
    prodEl.innerHTML = `<p class="text-xs text-slate-400 text-center py-6 col-span-full">${EMPTY_STATE_CONTENT.categoriesEmpty}</p>`;
    return;
  }

  prodEl.innerHTML = categories
    .map((cat) => {
      const activeCount = activeTasks.filter((t) => t.category_id === cat.id).length;
      const completedCount = completedTasks.filter((t) => t.category_id === cat.id).length;
      const total = activeCount + completedCount;
      const pct = total === 0 ? 0 : Math.round((completedCount / total) * 100);

      return `
        <button type="button" data-jump-category="${cat.id}" class="task-card text-left p-4 rounded-2xl bg-slate-50/80 hover:bg-white border border-slate-200/80 hover:border-theme-accent hover:shadow-sm space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="flex items-center gap-2 text-xs font-bold text-slate-800 truncate">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${cat.color}"></span>
              <span class="truncate">${escapeHtml(cat.name)}</span>
            </span>
            <span class="text-xs font-extrabold text-slate-700 shrink-0">${pct}%</span>
          </div>
          <div class="w-full h-2.5 bg-slate-200/70 rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500" style="width: ${pct}%; background-color: ${cat.color}"></div>
          </div>
          <div class="flex items-center justify-between text-[11px] text-slate-500">
            <span>${completedCount} selesai</span>
            <span>${activeCount} aktif tersisa</span>
          </div>
        </button>
      `;
    })
    .join('');
}

export function bindProgressEvents(ctx) {
  $('productivity-progress-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump-category]');
    if (!btn) return;
    ctx.jumpToCategory(Number(btn.dataset.jumpCategory));
  });
}
