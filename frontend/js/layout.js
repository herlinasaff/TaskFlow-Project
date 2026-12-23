// Perakitan Potongan HTML Modular (Native Vite ?raw)
import mascotSvg from '../html/sections/mascot-svg.html?raw';
import authCardHtml from '../html/sections/auth-card.html?raw';
import authLoginHtml from '../html/sections/auth-login.html?raw';
import authRegisterHtml from '../html/sections/auth-register.html?raw';
import headerHtml from '../html/sections/header.html?raw';
import sidebarHtml from '../html/sections/sidebar.html?raw';
import tasksHtml from '../html/sections/tasks.html?raw';
import progressHtml from '../html/sections/progress.html?raw';
import activityHtml from '../html/sections/activity.html?raw';
import bottomNavHtml from '../html/sections/bottom-nav.html?raw';
import taskModalHtml from '../html/sections/task-modal.html?raw';
import { BRAND_CONTENT } from './content.js';
import { $ } from './ui-helpers.js';

function applyBrandTokens(markup) {
  return markup
    .replaceAll('{{MASCOT_SVG}}', mascotSvg)
    .replaceAll('{{BRAND_NAME}}', BRAND_CONTENT.name)
    .replaceAll('{{BRAND_JARGON}}', BRAND_CONTENT.jargon);
}

export function mountAuthLayout() {
  const root = $('auth-root');
  if (!root) return;
  root.innerHTML = applyBrandTokens(authCardHtml)
    .replace('{{AUTH_LOGIN_FORM}}', authLoginHtml)
    .replace('{{AUTH_REGISTER_FORM}}', authRegisterHtml);
}

export function mountDashboardLayout() {
  const slots = {
    'slot-header': applyBrandTokens(headerHtml),
    'slot-sidebar': sidebarHtml,
    'slot-tasks': tasksHtml,
    'slot-progress': progressHtml,
    'slot-activity': activityHtml,
    'slot-bottom-nav': bottomNavHtml,
    'slot-task-modal': taskModalHtml,
  };

  Object.entries(slots).forEach(([slotId, html]) => {
    const el = $(slotId);
    if (el) el.innerHTML = html;
  });
}
