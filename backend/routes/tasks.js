// Setup Router & Helper Tag
const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

async function attachTaskTags(rows) {
  if (!rows.length) return [];
  const taskIds = rows.map((r) => r.id ?? r.task_id);
  const [tagRows] = await pool.query(
    `SELECT tt.task_id, tg.id, tg.name
     FROM task_tags tt
     JOIN tags tg ON tt.tag_id = tg.id
     WHERE tt.task_id IN (?)`,
    [taskIds]
  );

  const tagMap = new Map();
  for (const row of tagRows) {
    if (!tagMap.has(row.task_id)) tagMap.set(row.task_id, []);
    tagMap.get(row.task_id).push({ id: row.id, name: row.name });
  }

  return rows.map((r) => ({ ...r, tags: tagMap.get(r.id ?? r.task_id) || [] }));
}

async function syncTaskTags(conn, userId, taskId, tags) {
  await conn.query('DELETE FROM task_tags WHERE task_id = ?', [taskId]);
  if (!Array.isArray(tags) || tags.length === 0) return;

  for (const rawTag of tags) {
    const tagName = String(rawTag).trim().replace(/^#/, '').toLowerCase();
    if (!tagName) continue;

    await conn.query('INSERT IGNORE INTO tags (user_id, name) VALUES (?, ?)', [userId, tagName]);
    const [tagRows] = await conn.query(
      'SELECT id FROM tags WHERE user_id = ? AND name = ?',
      [userId, tagName]
    );
    if (tagRows.length > 0) {
      await conn.query('INSERT IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)', [
        taskId,
        tagRows[0].id,
      ]);
    }
  }
}

// Ambil Daftar Tugas Aktif & Selesai
router.get('/active/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM v_active_tasks WHERE user_id = ? ORDER BY due_date IS NULL, due_date ASC, created_at DESC',
      [req.params.userId]
    );
    res.json(await attachTaskTags(rows));
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil tugas aktif.', error: err.message });
  }
});

router.get('/completed/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, COALESCE(c.name, 'Tanpa Kategori') AS category_name, COALESCE(c.color, '#64748B') AS category_color
       FROM tasks t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ? AND t.is_completed = 1
       ORDER BY t.completed_at DESC`,
      [req.params.userId]
    );
    res.json(await attachTaskTags(rows));
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil tugas selesai.', error: err.message });
  }
});

// Tambah & Edit Tugas dengan Transaksi Multi-Tag
router.post('/', async (req, res) => {
  const { user_id, category_id, title, description, priority, points, due_date, tags } = req.body;
  if (!user_id || !title) {
    return res.status(400).json({ message: 'user_id dan title wajib diisi.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [taskResult] = await conn.query(
      `INSERT INTO tasks (user_id, category_id, title, description, priority, points, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user_id, category_id || null, title.trim(), description || null, priority || 'medium', points || 20, due_date || null]
    );
    await syncTaskTags(conn, user_id, taskResult.insertId, tags);
    await conn.commit();
    res.status(201).json({ id: taskResult.insertId, message: 'Tugas berhasil ditambahkan.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Gagal menambahkan tugas.', error: err.message });
  } finally {
    conn.release();
  }
});

router.put('/:taskId', async (req, res) => {
  const { user_id, category_id, title, description, priority, points, due_date, tags } = req.body;
  if (!user_id || !title) {
    return res.status(400).json({ message: 'user_id dan title wajib diisi.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      `UPDATE tasks
       SET category_id = ?, title = ?, description = ?, priority = ?, points = ?, due_date = ?
       WHERE id = ? AND user_id = ?`,
      [category_id || null, title.trim(), description || null, priority || 'medium', points || 20, due_date || null, req.params.taskId, user_id]
    );
    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
    }
    await syncTaskTags(conn, user_id, Number(req.params.taskId), tags);
    await conn.commit();
    res.json({ message: 'Tugas berhasil diperbarui.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Gagal memperbarui tugas.', error: err.message });
  } finally {
    conn.release();
  }
});

// Stored Procedures & Hapus Tugas
router.post('/:taskId/complete', async (req, res) => {
  const { user_id } = req.body;
  try {
    await pool.query('CALL sp_complete_task(?, ?)', [req.params.taskId, user_id]);
    const [userRows] = await pool.query('SELECT total_points FROM users WHERE id = ?', [user_id]);
    res.json({
      message: 'Tugas selesai dan poin ditambahkan.',
      total_points: userRows[0]?.total_points ?? 0,
    });
  } catch (err) {
    res.status(400).json({ message: err.sqlMessage || 'Gagal menyelesaikan tugas.' });
  }
});

router.delete('/completed/:userId', async (req, res) => {
  try {
    await pool.query('CALL sp_delete_completed_tasks(?)', [req.params.userId]);
    res.json({ message: 'Semua tugas selesai telah dibersihkan.' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal membersihkan tugas selesai.', error: err.message });
  }
});

router.delete('/:taskId', async (req, res) => {
  const { user_id } = req.body;
  try {
    const [result] = await pool.query(
      'DELETE FROM tasks WHERE id = ? AND user_id = ?',
      [req.params.taskId, user_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
    }
    res.json({ message: 'Tugas dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menghapus tugas.', error: err.message });
  }
});

module.exports = router;