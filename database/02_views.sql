USE taskflow;

-- View 1: Daftar tugas aktif lengkap dengan nama kategori, tag, dan status tenggat
CREATE OR REPLACE VIEW v_active_tasks AS
SELECT
  t.id,
  t.user_id,
  t.title,
  t.description,
  t.priority,
  t.points,
  t.due_date,
  t.is_completed,
  t.created_at,
  c.id AS category_id,
  COALESCE(c.name, 'Umum') AS category_name,
  COALESCE(c.color, '#94a3b8') AS category_color,
  GROUP_CONCAT(tg.name ORDER BY tg.name SEPARATOR ', ') AS tag_list,
  CASE
    WHEN t.due_date IS NULL THEN 'tanpa_tenggat'
    WHEN t.due_date < CURDATE() THEN 'terlewat'
    WHEN t.due_date = CURDATE() THEN 'hari_ini'
    ELSE 'mendatang'
  END AS due_status
FROM tasks t
LEFT JOIN categories c ON t.category_id = c.id
LEFT JOIN task_tags tt ON t.id = tt.task_id
LEFT JOIN tags tg ON tt.tag_id = tg.id
WHERE t.is_completed = 0
GROUP BY t.id, t.user_id, t.title, t.description, t.priority, t.points,
         t.due_date, t.is_completed, t.created_at, c.id, c.name, c.color;

-- View 2: Ringkasan produktivitas per pengguna
CREATE OR REPLACE VIEW v_user_productivity AS
SELECT
  u.id AS user_id,
  u.name,
  u.total_points,
  COUNT(t.id) AS total_tasks,
  SUM(CASE WHEN t.is_completed = 1 THEN 1 ELSE 0 END) AS completed_tasks,
  SUM(CASE WHEN t.is_completed = 0 THEN 1 ELSE 0 END) AS active_tasks,
  SUM(CASE WHEN t.is_completed = 0 AND t.due_date < CURDATE() THEN 1 ELSE 0 END) AS overdue_tasks,
  SUM(CASE WHEN t.is_completed = 0 AND t.due_date = CURDATE() THEN 1 ELSE 0 END) AS today_tasks
FROM users u
LEFT JOIN tasks t ON u.id = t.user_id
GROUP BY u.id, u.name, u.total_points;