// Impor Modul Autentikasi
import { STARTER_CATEGORIES } from './content.js';
import { mountAuthLayout } from './layout.js';
import { $, setFlexVisible, refreshIcons, setFlashToast, consumeFlashToast, bindMascotInteraction } from './ui-helpers.js';
import { getSessionUser, saveSessionUser } from './session.js';
import { API, normalizeUser } from './api.js';
import { applyTheme, getActiveTheme, initThemeControls } from './theme.js';

// Kontrol Tampilan Formulir
function showAuthError(msg) {
  $('auth-error-text').textContent = msg;
  setFlexVisible($('auth-error-box'), true);
}

function clearAuthError() {
  setFlexVisible($('auth-error-box'), false);
}

function switchAuthTab(mode) {
  clearAuthError();
  $('login-form').classList.toggle('hidden', mode !== 'login');
  $('register-form').classList.toggle('hidden', mode === 'login');
  refreshIcons();
}

function togglePasswordVisibility(inputId, btnEl) {
  const input = $(inputId);
  if (!input) return;
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';
  btnEl.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>`;
  refreshIcons();
}

async function seedStarterCategories(userId) {
  await Promise.allSettled(
    STARTER_CATEGORIES.map((cat) =>
      API.createCategory({ user_id: userId, name: cat.name, color: cat.color })
    )
  );
}

// Aksi Masuk & Daftar Akun
async function handleLogin(e) {
  e.preventDefault();
  clearAuthError();

  const email = $('login-email').value.trim().toLowerCase();
  const password = $('login-password').value;
  const btn = $('login-submit-btn');

  btn.disabled = true;
  try {
    const rawUser = await API.login({ email, password });
    const user = normalizeUser(rawUser);
    saveSessionUser(user);
    if (user.theme) applyTheme(user.theme, false);
    setFlashToast('Selamat Datang Kembali', `Halo ${user.name}, selamat beraktivitas!`, 'success');
    window.location.href = './dashboard.html';
  } catch (err) {
    showAuthError(err.message || 'Alamat surel atau kata sandi tidak sesuai.');
  } finally {
    btn.disabled = false;
  }
}

async function handleRegister(e) {
  e.preventDefault();
  clearAuthError();

  const name = $('reg-name').value.trim();
  const email = $('reg-email').value.trim().toLowerCase();
  const password = $('reg-password').value;
  const btn = $('register-submit-btn');

  if (!name || !email || password.length < 6) {
    showAuthError('Lengkapi nama, alamat surel yang sah, dan kata sandi minimal 6 karakter.');
    return;
  }

  btn.disabled = true;
  try {
    const rawUser = await API.register({ name, email, password, theme: getActiveTheme() });
    const user = normalizeUser(rawUser);
    await seedStarterCategories(user.id);
    saveSessionUser(user);
    setFlashToast('Akun Berhasil Dibuat', `Selamat datang di TaskFlow, ${user.name}!`, 'success');
    window.location.href = './dashboard.html';
  } catch (err) {
    showAuthError(err.message || 'Gagal mendaftar akun baru.');
  } finally {
    btn.disabled = false;
  }
}

// Inisialisasi Halaman Autentikasi
window.addEventListener('DOMContentLoaded', () => {
  if (getSessionUser()) {
    window.location.replace('./dashboard.html');
    return;
  }

  mountAuthLayout();
  initThemeControls();
  applyTheme(getActiveTheme(), false);
  switchAuthTab('login');
  bindMascotInteraction('auth-mascot-btn');
  consumeFlashToast();

  $('login-form').addEventListener('submit', handleLogin);
  $('register-form').addEventListener('submit', handleRegister);

  document.querySelectorAll('[data-switch-auth]').forEach((btn) => {
    btn.addEventListener('click', () => switchAuthTab(btn.dataset.switchAuth));
  });

  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => togglePasswordVisibility(btn.dataset.togglePassword, btn));
  });
});