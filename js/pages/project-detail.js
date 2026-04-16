(() => {
  const { user, page } = renderLayout("projects");
  const db = getDb();
  const projectId = new URLSearchParams(location.search).get("id") || db.projects[0]?.id;
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) return (page.innerHTML = "<div class='card'>Проект не найден.</div>");
  const canMoveAny = user.role !== "employee";

  function allowedEmployeeMove(from, to) {
    return from === "В работе" && to === "На проверке";
  }

  function moveTask(taskId, to) {
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) return;
    if (user.role === "employee" && !allowedEmployeeMove(t.status, to)) return;
    const prev = t.status;
    t.status = to;
    addTaskHistory(t, `Канбан: ${prev} -> ${to}`, user.fio);
    setDb(db);
    addNotification(`Задача "${t.title}" перемещена в "${to}"`, [t.assigneeId]);
    render();
  }

  function tasksForBoard() {
    const list = db.tasks.filter((t) => t.projectId === project.id);
    if (user.role === "employee") return list.filter((t) => t.assigneeId === user.id);
    if (user.role === "manager") return list.filter((t) => db.employees.find((e) => e.id === t.assigneeId)?.department === user.department);
    return list;
  }

  function col(name, items) {
    return `<div class="kanban-col" data-status="${name}">
      <h4>${name}</h4>
      ${items.map((t) => `<div class="task-item" draggable="${canMoveAny || user.id === t.assigneeId}" data-id="${t.id}"><b>${t.title}</b><div class="muted">${db.employees.find(e=>e.id===t.assigneeId)?.fio || "—"}</div></div>`).join("")}
    </div>`;
  }

  function render() {
    const list = tasksForBoard();
    const total = Math.max(1, list.length);
    const donePercent = Math.round((list.filter((t) => t.status === "Закрыта").length / total) * 100);
    page.innerHTML = `
      <h1 class="page-title">${user.role === "employee" ? "Проект детально — Сотрудник" : "Детали проекта (Канбан) — Руководитель/Администратор"}</h1>
      <div class="card">
        <h3>${project.name}</h3>
        <p class="muted">Дедлайн: ${project.deadline}</p>
        <p><b>Прогресс проекта:</b> ${donePercent}%</p>
        <div style="height:12px;background:#e3edf8;border-radius:8px;overflow:hidden"><div style="height:12px;background:#1976d2;width:${donePercent}%"></div></div>
        ${user.role === "employee" ? "" : `<button class="btn btn-primary" id="addInProject">Добавить задачу в проект</button>`}
      </div>
      <div class="kanban" style="margin-top:16px">
        ${col("Новая", list.filter((t) => t.status === "Новая"))}
        ${col("В работе", list.filter((t) => t.status === "В работе"))}
        ${col("На проверке", list.filter((t) => t.status === "На проверке"))}
        ${col("Закрыта", list.filter((t) => t.status === "Закрыта"))}
      </div>
    `;
    document.querySelectorAll(".task-item").forEach((el) => {
      el.addEventListener("dragstart", () => el.classList.add("dragging"));
      el.addEventListener("dragend", () => el.classList.remove("dragging"));
    });
    document.querySelectorAll(".kanban-col").forEach((c) => {
      c.addEventListener("dragover", (e) => e.preventDefault());
      c.addEventListener("drop", () => {
        const drag = document.querySelector(".dragging");
        if (drag) moveTask(drag.dataset.id, c.dataset.status);
      });
    });
    document.getElementById("addInProject")?.addEventListener("click", () => location.href = "tasks.html?create=1");
  }

  render();
})();
