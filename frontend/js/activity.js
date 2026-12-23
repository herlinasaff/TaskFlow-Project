// Render Aktivitas Terakhir
import { ACTIVITY_ICON_MAP, escapeHtml } from './config.js';
import { EMPTY_STATE_CONTENT } from './content.js';
import { $ } from './ui-helpers.js';

export function renderActivityView(logs) {
  const recentLogs = logs.slice(0, 25);
  $('activity-total-pill').textContent = `${recentLogs.length} catatan`;

  const actEl = $('recent-activity-list');
  if (recentLogs.length === 0) {
    actEl.innerHTML = `<p class="text-xs text-slate-400 text-center py-8">${EMPTY_STATE_CONTENT.activityEmpty}</p>`;
    return;
  }

  actEl.innerHTML = recentLogs
    .map((log) => {
      const meta = ACTIVITY_ICON_MAP[log.action_type] || ACTIVITY_ICON_MAP.TASK_CREATED;
      return `
        <div class="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100">
          <div class="w-8 h-8 rounded-xl border ${meta.color} flex items-center justify-center shrink-0 mt-0.5">
            <i data-lucide="${meta.icon}" class="w-4 h-4"></i>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-xs sm:text-sm font-medium text-slate-800 leading-snug">${escapeHtml(log.description)}</p>
            <p class="text-[11px] text-slate-400 mt-1">${escapeHtml(log.time_label || '')}</p>
          </div>
        </div>
      `;
    })
    .join('');
}
