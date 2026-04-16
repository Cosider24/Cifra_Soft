(() => {
  const { user, page } = renderLayout("tasks");
  const db = getDb();
  const id = new URLSearchParams(location.search).get("id") || db.tasks[0]?.id;
  const task = db.tasks.find((t) => t.id === id);
  if (!task) return (page.innerHTML = "<div class='card'>Задача не найдена.</div>");
  const assignee = db.employees.find((e) => e.id === task.assigneeId);

  function updateStatus(s) {
    const prev = task.status;
    task.status = s;
    addTaskHistory(task, `Статус изменен: ${prev} -> ${s}`, user.fio);
    setDb(db);
    addNotification(`Задача "${task.title}" переведена в статус "${s}"`, [task.assigneeId]);
    render();
  }

  function render() {
    page.innerHTML = `
      <h1 class="page-title">Карточка задачи — ${roleLabel(user.role)}</h1>
      <div class="card">
        <h2>${task.title}</h2>
        <p class="muted">${task.description || "Описание не заполнено"}</p>
        <p><b>Исполнитель:</b> ${assignee?.fio || "—"} · <b>Проект:</b> ${db.projects.find(p=>p.id===task.projectId)?.name || "—"}</p>
        <p><b>Приоритет:</b> <span class="status-chip ${priorityClass(task.priority)}">${task.priority}</span></p>
        <p><b>Срок:</b> ${task.deadline} · <b>Статус:</b> <span class="status-chip ${statusClass(task.status)}">${task.status}</span></p>
        <div class="toolbar">
          ${user.role === "employee" ? `<button class="btn btn-primary" id="toReview">На проверке</button>` : `<button class="btn btn-secondary" id="reassign">Переложить задачу</button><button class="btn btn-danger" id="rework">Отправить на доработку</button><button class="btn btn-primary" id="closeTask">Закрыть задачу</button>`}
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <button class="btn btn-secondary" id="toggleHistory">История изменений</button>
        <div id="historyBlock" class="hidden" style="margin-top:10px">
          ${(task.history || []).map(h => `<p><b>${new Date(h.date).toLocaleString("ru-RU")}</b> — ${h.action} <span class="muted">(${h.by})</span></p>`).join("") || "<p class='muted'>История пока пустая</p>"}
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <h3>Комментарии</h3>
        <div id="comments">${(task.comments || []).map(c => `<p><b>${c.author}</b>: ${c.text}</p>`).join("") || "<p class='muted'>Комментариев пока нет</p>"}</div>
        <div class="toolbar">
          <input id="commentText" placeholder="Введите комментарий" />
          <button class="btn btn-primary" id="addComment">Добавить</button>
        </div>
      </div>
    `;
    document.getElementById("toReview")?.addEventListener("click", () => updateStatus("На проверке"));
    document.getElementById("closeTask")?.addEventListener("click", () => updateStatus("Закрыта"));
    document.getElementById("rework")?.addEventListener("click", () => {
      openModal(`<h3>Отправка на доработку</h3><textarea id="rwReason" placeholder="Причина"></textarea><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-secondary" id="rwCancel">Отмена</button><button class="btn btn-primary" id="rwSave">Отправить</button></div>`);
      document.getElementById("rwCancel").onclick = closeModal;
      document.getElementById("rwSave").onclick = () => {
        const reason = document.getElementById("rwReason").value.trim();
        if (reason) addTaskHistory(task, `Отправлено на доработку: ${reason}`, user.fio);
        updateStatus("В работе");
        closeModal();
      };
    });
    document.getElementById("reassign")?.addEventListener("click", () => {
      const list = user.role === "admin" ? db.employees : db.employees.filter(e => e.department === user.department);
      openModal(`<h3>Переложить задачу</h3><select id="newAssignee">${list.map(e=>`<option value="${e.id}">${e.fio}</option>`).join("")}</select><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-secondary" id="raCancel">Отмена</button><button class="btn btn-primary" id="raSave">Переложить</button></div>`);
      document.getElementById("raCancel").onclick = closeModal;
      document.getElementById("raSave").onclick = () => {
        const prevAssignee = db.employees.find((e) => e.id === task.assigneeId)?.fio || "";
        task.assigneeId = document.getElementById("newAssignee").value;
        const nextAssignee = db.employees.find((e) => e.id === task.assigneeId)?.fio || "";
        addTaskHistory(task, `Исполнитель изменен: ${prevAssignee} -> ${nextAssignee}`, user.fio);
        setDb(db);
        addNotification(`Вам назначена задача "${task.title}"`, [task.assigneeId]);
        closeModal();
        render();
      };
    });
    document.getElementById("addComment").onclick = () => {
      const txt = document.getElementById("commentText").value.trim();
      if (!txt) return;
      task.comments = task.comments || [];
      task.comments.push({ author: getCurrentUser().fio, text: txt, date: new Date().toISOString() });
      addTaskHistory(task, "Добавлен комментарий", getCurrentUser().fio);
      setDb(db);
      render();
    };
    document.getElementById("toggleHistory").onclick = () => document.getElementById("historyBlock").classList.toggle("hidden");
  }

  render();
})();
