// Pengalihan Awal Sesuai Sesi Pengguna
import { getSessionUser } from './session.js';

window.location.replace(getSessionUser() ? './html/dashboard.html' : './html/auth.html');
