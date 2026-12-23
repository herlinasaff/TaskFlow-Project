USE taskflow;

DROP TRIGGER IF EXISTS trg_tasks_after_insert;
DROP TRIGGER IF EXISTS trg_tasks_after_update;

DELIMITER $$

-- Trigger 1: Catat log otomatis saat tugas baru ditambahkan
CREATE TRIGGER trg_tasks_after_insert
AFTER INSERT ON tasks
FOR EACH ROW
BEGIN
  INSERT INTO activity_logs (user_id, task_id, action_type, description)
  VALUES (
    NEW.user_id,
    NEW.id,
    'TASK_CREATED',
    CONCAT('Menambahkan tugas baru: "', NEW.title, '" (+', NEW.points, ' poin)')
  );
END$$

-- Trigger 2: Catat log otomatis saat status selesai atau judul tugas berubah
CREATE TRIGGER trg_tasks_after_update
AFTER UPDATE ON tasks
FOR EACH ROW
BEGIN
  IF OLD.is_completed = 0 AND NEW.is_completed = 1 THEN
    INSERT INTO activity_logs (user_id, task_id, action_type, description)
    VALUES (
      NEW.user_id,
      NEW.id,
      'TASK_COMPLETED',
      CONCAT('Menyelesaikan tugas: "', NEW.title, '" (+', NEW.points, ' poin)')
    );
  ELSEIF OLD.title <> NEW.title THEN
    INSERT INTO activity_logs (user_id, task_id, action_type, description)
    VALUES (
      NEW.user_id,
      NEW.id,
      'TASK_UPDATED',
      CONCAT('Memperbarui tugas "', OLD.title, '" menjadi "', NEW.title, '"')
    );
  END IF;
END$$

DELIMITER ;