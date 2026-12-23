// Route Kategori & Tag
const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

router.get('/categories/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE user_id = ? ORDER BY name ASC',
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil kategori.', error: err.message });
  }
});

router.post('/categories', async (req, res) => {
  const { user_id, name, color } = req.body;
  if (!user_id || !name) {
    return res.status(400).json({ message: 'user_id dan nama kategori wajib diisi.' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)',
      [user_id, name.trim(), color || '#2563EB']
    );
    res.status(201).json({ id: result.insertId, name: name.trim(), color: color || '#2563EB' });
  } catch (err) {
    res.status(400).json({ message: err.code === 'ER_DUP_ENTRY' ? 'Kategori sudah ada.' : err.message });
  }
});

router.delete('/categories/:categoryId', async (req, res) => {
  const { user_id } = req.body;
  try {
    const [result] = await pool.query(
      'DELETE FROM categories WHERE id = ? AND user_id = ?',
      [req.params.categoryId, user_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan.' });
    }
    res.json({ message: 'Kategori dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menghapus kategori.', error: err.message });
  }
});

router.get('/tags/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT tg.id, tg.name, COUNT(tt.task_id) AS usage_count
       FROM tags tg
       LEFT JOIN task_tags tt ON tg.id = tt.tag_id
       WHERE tg.user_id = ?
       GROUP BY tg.id, tg.name
       ORDER BY usage_count DESC, tg.name ASC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil tag.', error: err.message });
  }
});

router.post('/tags', async (req, res) => {
  const { user_id, name } = req.body;
  const clean = String(name || '').trim().replace(/^#/, '').toLowerCase();
  if (!user_id || !clean) {
    return res.status(400).json({ message: 'user_id dan nama tag wajib diisi.' });
  }
  try {
    await pool.query('INSERT IGNORE INTO tags (user_id, name) VALUES (?, ?)', [user_id, clean]);
    const [rows] = await pool.query(
      'SELECT id, name FROM tags WHERE user_id = ? AND name = ?',
      [user_id, clean]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Gagal menambahkan tag.', error: err.message });
  }
});

// Route Statistik View & Log Trigger
router.get('/stats/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM v_user_productivity WHERE user_id = ?',
      [req.params.userId]
    );
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil statistik.', error: err.message });
  }
});

router.get('/logs/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil log aktivitas.', error: err.message });
  }
});

module.exports = router;