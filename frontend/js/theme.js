// Manajemen 6 Tema & Sinkronisasi Server
import { THEME_STORAGE_KEY } from './config.js';
import { THEMES } from './content.js';
import { $, refreshIcons } from './ui-helpers.js';
import { getSessionUser, updateSessionUser } from './session.js';
import { API } from './api.js';

let activeTheme = loadTheme();

export function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (THEMES.some((t) => t.id === saved)) return saved;
  } catch (e) {}
  return 'soft-blue';
}

export function getActiveTheme() {
  return activeTheme;
}

export async function applyTheme(themeId, persistRemote = false) {
  if (!THEMES.some((t) => t.id === themeId)) return;
  activeTheme = themeId;
  document.documentElement.setAttribute('data-theme', themeId);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch (e) {}
  renderThemeControls();

  if (persistRemote) {
    const user = getSessionUser();
    if (user?.id) {
      updateSessionUser({ theme: themeId });
      try {
        await API.updateTheme(user.id, themeId);
      } catch (err) {
        console.error('Gagal menyimpan tema ke server:', err.message);
      }
    }
  }
}

export function renderThemeControls() {
  const current = THEMES.find((t) => t.id === activeTheme) || THEMES[1];
  const dotEl = $('active-theme-dot');
  if (dotEl) dotEl.style.backgroundColor = current.dot;

  const grid = $('theme-popover-grid');
  if (grid) {
    grid.innerHTML = THEMES.map((t) => {
      const isActive = t.id === activeTheme;
      return `
        <button type="button" data-theme-select="${t.id}" class="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all ${isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}">
          <span class="flex items-center gap-2.5">
            <span class="w-4 h-4 rounded-full border border-black/10 shrink-0" style="background-color: ${t.dot}"></span>
            <span>${t.name}</span>
          </span>
          ${isActive ? '<i data-lucide="check" class="w-3.5 h-3.5 text-slate-800"></i>' : ''}
        </button>
      `;
    }).join('');
  }

  const authDots = $('auth-theme-dots');
  if (authDots) {
    authDots.innerHTML = THEMES.map((t) => {
      const isActive = t.id === activeTheme;
      return `
        <button type="button" data-theme-dot="${t.id}" title="${t.name}" class="w-5 h-5 rounded-full transition-transform ${isActive ? 'scale-125 ring-2 ring-offset-2 ring-slate-400' : 'hover:scale-110 opacity-85 hover:opacity-100'}" style="background-color: ${t.dot}"></button>
      `;
    }).join('');
  }

  refreshIcons();
}

export function closeThemePopover() {
  const pop = $('theme-popover');
  if (pop) pop.classList.add('hidden');
}

export function initThemeControls() {
  const btn = $('theme-popover-btn');
  if (btn) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = $('theme-popover');
      if (pop) pop.classList.toggle('hidden');
    });
  }

  const grid = $('theme-popover-grid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const target = e.target.closest('[data-theme-select]');
      if (!target) return;
      applyTheme(target.dataset.themeSelect, true);
      closeThemePopover();
    });
  }

  const authDots = $('auth-theme-dots');
  if (authDots) {
    authDots.addEventListener('click', (e) => {
      const target = e.target.closest('[data-theme-dot]');
      if (!target) return;
      applyTheme(target.dataset.themeDot, false);
    });
  }

  document.addEventListener('click', (e) => {
    const wrapper = $('theme-menu-wrapper');
    if (wrapper && !wrapper.contains(e.target)) closeThemePopover();
  });
}
