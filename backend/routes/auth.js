// Route Autentikasi & Preferensi Tema
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { name, email, password, theme } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Nama, email, dan password wajib diisi.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const selectedTheme = theme || 'soft-blue';

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, theme) VALUES (?, ?, ?, ?)',
      [name.trim(), normalizedEmail, passwordHash, selectedTheme]
    );

    res.status(201).json({
      id: result.insertId,
      name: name.trim(),
      email: normalizedEmail,
      total_points: 0,
      theme: selectedTheme,
    });
  } catch (err) {
    res.status(500).json({ message: 'Gagal mendaftar.', error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash, total_points, theme FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      total_points: user.total_points,
      theme: user.theme,
    });
  } catch (err) {
    res.status(500).json({ message: 'Gagal login.', error: err.message });
  }
});

router.patch('/theme/:userId', async (req, res) => {
  const { theme } = req.body;
  if (!theme) {
    return res.status(400).json({ message: 'Tema wajib diisi.' });
  }

  try {
    await pool.query('UPDATE users SET theme = ? WHERE id = ?', [theme, req.params.userId]);
    res.json({ message: 'Tema diperbarui.', theme });
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui tema.', error: err.message });
  }
});

module.exports = router;