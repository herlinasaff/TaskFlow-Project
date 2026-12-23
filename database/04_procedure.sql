USE taskflow;

DROP PROCEDURE IF EXISTS sp_complete_task;
DROP PROCEDURE IF EXISTS sp_delete_completed_tasks;

DELIMITER $$

-- Procedure 1: Selesaikan tugas dengan Transaction + kunci baris (cegah double-claim poin)
CREATE PROCEDURE sp_complete_task(
  IN p_task_id INT,
  IN p_user_id INT
)
BEGIN
  DECLARE v_is_completed TINYINT(1);
  DECLARE v_points INT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT is_completed, points
    INTO v_is_completed, v_points
  FROM tasks
  WHERE id = p_task_id AND user_id = p_user_id
  FOR UPDATE;

  IF v_is_completed IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tugas tidak ditemukan atau bukan milik pengguna ini.';
  ELSEIF v_is_completed = 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tugas sudah selesai sebelumnya (double-claim dicegah).';
  END IF;

  UPDATE tasks
  SET is_completed = 1,
      completed_at = CURRENT_TIMESTAMP
  WHERE id = p_task_id AND user_id = p_user_id;

  UPDATE users
  SET total_points = total_points + v_points
  WHERE id = p_user_id;

  COMMIT;
END$$

-- Procedure 2: Hapus semua tugas yang sudah selesai milik user tertentu
CREATE PROCEDURE sp_delete_completed_tasks(
  IN p_user_id INT
)
BEGIN
  DECLARE v_deleted INT DEFAULT 0;

  START TRANSACTION;

  DELETE FROM tasks
  WHERE user_id = p_user_id AND is_completed = 1;

  SET v_deleted = ROW_COUNT();

  IF v_deleted > 0 THEN
    INSERT INTO activity_logs (user_id, task_id, action_type, description)
    VALUES (
      p_user_id,
      NULL,
      'BULK_DELETE_COMPLETED',
      CONCAT('Menghapus ', v_deleted, ' tugas yang sudah selesai.')
    );
  END IF;

  COMMIT;
END$$

DELIMITER ;