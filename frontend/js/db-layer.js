// Views, Triggers & Stored Procedures
function enrichTask(task, deadlineStatusOverride = null) {
  const cat = appState.db.categories.find((c) => c.category_id === task.category_id);
  const tagIds = appState.db.task_tags
    .filter((tt) => tt.task_id === task.task_id)
    .map((tt) => tt.tag_id);
  const tags = appState.db.tags.filter((tg) => tagIds.includes(tg.tag_id));

  let deadlineStatus = deadlineStatusOverride || 'NO_DEADLINE';
  if (!deadlineStatusOverride && task.deadline) {
    const today = getTodayStr();
    if (task.deadline < today) deadlineStatus = 'OVERDUE';
    else if (task.deadline === today) deadlineStatus = 'DUE_TODAY';
    else deadlineStatus = 'ON_TRACK';
  }

  return {
    ...task,
    category_name: cat ? cat.category_name : 'Tanpa Kategori',
    color_hex: cat ? cat.color_hex : '#64748B',
    deadline_status: deadlineStatus,
    tags,
  };
}

function queryViewActiveTasks(userId) {
  return appState.db.tasks
    .filter((t) => t.user_id === userId && t.status !== 'done')
    .map((t) => enrichTask(t));
}

function queryViewUserProductivity(userId) {
  return appState.db.categories
    .filter((c) => c.user_id === userId)
    .map((cat) => {
      const catTasks = appState.db.tasks.filter(
        (t) => t.user_id === userId && t.category_id === cat.category_id
      );
      const total = catTasks.length;
      const completed = catTasks.filter((t) => t.status === 'done').length;
      return {
        category_id: cat.category_id,
        category_name: cat.category_name,
        color_hex: cat.color_hex,
        total_tasks: total,
        completed_tasks: completed,
        active_tasks: total - completed,
        completion_rate_pct: total === 0 ? 0 : Math.round((completed / total) * 100),
      };
    });
}

function recordActivityTrigger(taskId, userId, actionType, description) {
  appState.db.activity_logs.unshift({
    log_id: appState.nextIds.log++,
    task_id: taskId,
    user_id: userId,
    action_type: actionType,
    description,
    time_label: `Hari ini, ${getNowTimeShort()}`,
  });
}

function spCompleteTask(taskId) {
  const user = getCurrentUser();
  if (!user) return;

  const task = appState.db.tasks.find(
    (t) => t.task_id === taskId && t.user_id === user.user_id
  );
  if (!task) return;

  if (task.status === 'done') {
    showToast('Sudah Selesai', 'Tugas ini sudah ditandai selesai sebelumnya.', 'info');
    return;
  }

  try {
    task.status = 'done';
    task.completed_at = `${getTodayStr()} ${getNowTimeShort()}`;
    user.total_points += Number(task.points || 0);

    recordActivityTrigger(
      task.task_id,
      user.user_id,
      'STATUS_CHANGED',
      `Menyelesaikan tugas "${task.title}" (+${task.points} poin)`
    );

    saveState();
    renderAll();

    const badge = $('hdr-points-badge');
    if (badge) {
      badge.classList.remove('animate-point-pop');
      void badge.offsetWidth;
      badge.classList.add('animate-point-pop');
    }

    showToast('Tugas Selesai!', `Selamat! Kamu mendapatkan +${task.points} poin.`, 'success');
  } catch (err) {
    console.error(err);
    showToast('Gagal Menyelesaikan', 'Terjadi kendala saat menyimpan perubahan.', 'error');
  }
}

function executeBulkDeleteCompleted() {
  const user = getCurrentUser();
  if (!user) return;

  const doneIds = appState.db.tasks
    .filter((t) => t.user_id === user.user_id && t.status === 'done')
    .map((t) => t.task_id);
  if (doneIds.length === 0) return;

  try {
    appState.db.tasks = appState.db.tasks.filter((t) => !doneIds.includes(t.task_id));
    appState.db.task_tags = appState.db.task_tags.filter((tt) => !doneIds.includes(tt.task_id));
    appState.db.activity_logs.forEach((log) => {
      if (doneIds.includes(log.task_id)) log.task_id = null;
    });

    recordActivityTrigger(
      null,
      user.user_id,
      'BULK_CLEANUP',
      `Membersihkan ${doneIds.length} tugas selesai dari history.`
    );

    saveState();
    renderAll();
    showToast('History Dibersihkan', `${doneIds.length} tugas selesai telah dihapus.`, 'info');
  } catch (err) {
    console.error(err);
    showToast('Gagal Membersihkan', 'Terjadi kendala saat membersihkan history.', 'error');
  }
}
