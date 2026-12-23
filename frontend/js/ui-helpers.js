// Pembantu DOM, Ikon, Efek Interaktif & Notifikasi
import { FLASH_TOAST_KEY, escapeHtml } from './config.js';
import { BRAND_CONTENT } from './content.js';

export const $ = (id) => document.getElementById(id);

export function setFlexVisible(el, visible, displayClass = 'flex') {
  if (!el) return;
  el.classList.toggle('hidden', !visible);
  el.classList.toggle(displayClass, visible);
}

export function refreshIcons() {
  if (typeof window.lucide !== 'undefined') window.lucide.createIcons();
}

export function triggerViewAnimation(sectionEl) {
  if (!sectionEl) return;
  sectionEl.classList.remove('view-enter');
  void sectionEl.offsetWidth;
  sectionEl.classList.add('view-enter');
}

export function spawnCelebrationBurst(originEl) {
  const rect = originEl
    ? originEl.getBoundingClientRect()
    : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const styles = getComputedStyle(document.documentElement);
  const colors = [
    styles.getPropertyValue('--primary').trim() || '#2563EB',
    styles.getPropertyValue('--dot-color').trim() || '#3B82F6',
    '#10B981',
    '#F59E0B',
    '#EC4899',
  ];

  for (let i = 0; i < 16; i += 1) {
    const p = document.createElement('span');
    const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.4;
    const dist = 36 + Math.random() * 48;
    p.className = 'confetti-particle';
    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    p.style.backgroundColor = colors[i % colors.length];
    p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--ty', `${Math.sin(angle) * dist - 14}px`);
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 780);
  }
}

export function bindMascotInteraction(btnId) {
  const btn = $(btnId);
  if (!btn) return;
  btn.addEventListener('click', () => {
    btn.classList.remove('is-wiggling');
    void btn.offsetWidth;
    btn.classList.add('is-wiggling');
    const quotes = BRAND_CONTENT.mascotQuotes;
    const quote = quotes[Math.floor(Math.random() * quotes.length)];
    showToast(BRAND_CONTENT.mascotGreetingTitle, quote, 'info');
  });
}

export function showToast(title, message, type = 'info') {
  const container = $('toast-container');
  if (!container) return;

  const iconStyles = {
    success: { icon: 'check-circle-2', cls: 'bg-emerald-50 text-emerald-600' },
    error: { icon: 'alert-circle', cls: 'bg-rose-50 text-rose-600' },
    info: { icon: 'info', cls: 'bg-theme-soft' },
  };
  const style = iconStyles[type] || iconStyles.info;

  const toast = document.createElement('div');
  toast.className = 'pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-lg transition-all duration-300 translate-y-2 opacity-0';
  toast.innerHTML = `
    <div class="w-8 h-8 rounded-xl ${style.cls} flex items-center justify-center shrink-0">
      <i data-lucide="${style.icon}" class="w-4 h-4"></i>
    </div>
    <div class="min-w-0 flex-1">
      <p class="text-xs font-bold text-slate-900">${escapeHtml(title)}</p>
      <p class="text-[11px] text-slate-600 mt-0.5 leading-snug">${escapeHtml(message)}</p>
    </div>
  `;

  container.appendChild(toast);
  refreshIcons();

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

export function setFlashToast(title, message, type = 'info') {
  try {
    sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify({ title, message, type }));
  } catch (e) {}
}

export function consumeFlashToast() {
  try {
    const raw = sessionStorage.getItem(FLASH_TOAST_KEY);
    if (!raw) return;
    sessionStorage.removeItem(FLASH_TOAST_KEY);
    const { title, message, type } = JSON.parse(raw);
    showToast(title, message, type);
  } catch (e) {}
}
