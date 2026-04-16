(() => {
  const { user, page } = renderLayout("tasks");
  const db = getDb();
  let mode = user.role === "employee" ? "mine" : "all";

  function employeesForRole() {
    if (user.role === "admin") return db.employees;
    if (user.role === "manager") return db.employees.filter((e) => e.department === user.department);
    return [db.employees.find((e) => e.id === user.id)];
  }

  function render() {
    const params = {
      status: document.getElementById("fStatus")?.value || "",
      assignee: document.getElementById("fAssignee")?.value || "",
      project: document.getElementById("fProject")?.value || "",
      priority: document.getElementById("fPriority")?.value || "",
      deadline: document.getElementById("fDeadline")?.value || ""
    };

    let tasks = visibleTasksForUser(db, user, mode).filter((t) => {
      const dayFilterOk = (() => {
        if (!params.deadline) return true;
        const today = new Date().toISOString().slice(0, 10);
        if (params.deadline === "today") return t.deadline === today;
        if (params.deadline === "tomorrow") {
          const d = new Date();
          d.setDate(d.getDate() + 1);
          return t.deadline === d.toISOString().slice(0, 10);
        }
        if (params.deadline === "overdue") return t.deadline < today && t.status !== "Закрыта";
        return t.deadline === params.deadline;
      })();
      return (!params.status || t.status === params.status)
        && (!params.assignee || t.assigneeId === params.assignee)
        && (!params.project || t.projectId === params.project)
        && (!params.priority || t.priority === params.priority)
        && dayFilterOk;
    });

    document.getElementById("rows").innerHTML = tasks.map((t) => {
      const assignee = db.employees.find((e) => e.id === t.assigneeId)?.fio || "—";
      const project = db.projects.find((p) => p.id === t.projectId)?.name || "—";
      const employeeStatuses = Array.from(new Set([t.status, "На проверке"]));
      const statusOptions = (user.role === "employee" ? employeeStatuses : STATUS)
        .map((s) => `<option ${s === t.status ? "selected" : ""}>${s}</option>`).join("");
      return `<tr>
        <td><a href="task-detail.html?id=${t.id}" style="color:#0d47a1">${t.title}</a></td>
        ${user.role === "employee" ? "" : `<td>${assignee}</td>`}
        <td>${project}</td>
        <td><span class="status-chip ${priorityClass(t.priority)}">${t.priority}</span></td>
        <td>${t.deadline}</td>
        <td><select data-id="${t.id}" class="statusSelect">${statusOptions}</select></td>
      </tr>`;
    }).join("");

    document.querySelectorAll(".statusSelect").forEach((sel) => {
      sel.onchange = () => {
        const task = db.tasks.find((t) => t.id === sel.dataset.id);
        const prev = task.status;
        task.status = sel.value;
        addTaskHistory(task, `Статус изменен: ${prev} -> ${task.status}`, user.fio);
        setDb(db);
        addNotification(`Статус задачи "${task.title}" изменен на "${task.status}"`, [task.assigneeId]);
        render();
      };
    });
  }

  page.innerHTML = `
    <h1 class="page-title">Список задач — ${roleLabel(user.role)}</h1>
    <div class="card">
      <div class="toolbar">
        ${user.role === "employee" ? "" : `<button class="btn btn-secondary" id="modeMine">Мои задачи</button><button class="btn btn-secondary" id="modeAll">${user.role === "manager" ? "Задачи отдела" : "Все задачи"}</button>`}
        <button class="btn btn-primary" id="createTaskBtn">Создать задачу</button>
      </div>
      <div class="grid ${user.role === "employee" ? "grid-3" : "grid-3"}">
        <select id="fStatus"><option value="">Статус</option>${STATUS.map((s) => `<option>${s}</option>`).join("")}</select>
        ${user.role === "employee" ? "" : `<select id="fAssignee"><option value="">Исполнитель</option>${employeesForRole().map((e) => `<option value="${e.id}">${e.fio}</option>`).join("")}</select>`}
        <select id="fProject"><option value="">Проект</option>${db.projects.map((p) => `<option value="${p.id}">${p.name}</option>`).join("")}</select>
        <select id="fPriority"><option value="">Приоритет</option>${PRIORITIES.map((p) => `<option>${p}</option>`).join("")}</select>
        <select id="fDeadline"><option value="">Срок</option><option value="today">Сегодня</option><option value="tomorrow">Завтра</option><option value="overdue">Просроченные</option></select>
      </div>
    </div>
    <div class="card" style="margin-top:16px;overflow:auto">
      <table>
        <thead><tr><th>Задача</th>${user.role === "employee" ? "" : "<th>Исполнитель</th>"}<th>Проект</th><th>Приоритет</th><th>Срок</th><th>Статус</th></tr></thead>
        <tbody id="rows"></tbody>
      </table>
    </div>
  `;

  ["fStatus", "fAssignee", "fProject", "fPriority", "fDeadline"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.onchange = render;
  });
  document.getElementById("modeMine")?.addEventListener("click", () => { mode = "mine"; render(); });
  document.getElementById("modeAll")?.addEventListener("click", () => { mode = "all"; render(); });
  document.getElementById("createTaskBtn").onclick = () => {
    const preAssignee = new URLSearchParams(location.search).get("assignee") || "";
    openModal(`
      <h3>Создание задачи</h3>
      <div class="grid grid-2">
        <input id="mTitle" placeholder="Название"/>
        <textarea id="mDesc" placeholder="Описание"></textarea>
        <select id="mAssignee">${employeesForRole().map((e) => `<option value="${e.id}" ${preAssignee === e.id ? "selected" : ""}>${e.fio}</option>`).join("")}</select>
        <select id="mProject">${db.projects.map((p) => `<option value="${p.id}">${p.name}</option>`).join("")}</select>
        <select id="mPriority">${PRIORITIES.map((p) => `<option>${p}</option>`).join("")}</select>
        <select id="mStatus">${STATUS.map((s) => `<option>${s}</option>`).join("")}</select>
        <input id="mDeadline" type="date" value="${new Date().toISOString().slice(0,10)}"/>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
        <button class="btn btn-secondary" id="cancelCreate">Отмена</button>
        <button class="btn btn-primary" id="saveCreate">Создать</button>
      </div>
    `);
    document.getElementById("cancelCreate").onclick = closeModal;
    document.getElementById("saveCreate").onclick = () => {
      const t = {
        id: crypto.randomUUID(),
        title: document.getElementById("mTitle").value || "Новая задача",
        assigneeId: document.getElementById("mAssignee").value,
        projectId: document.getElementById("mProject").value,
        deadline: document.getElementById("mDeadline").value,
        creatorId: user.id,
        priority: document.getElementById("mPriority").value,
        status: document.getElementById("mStatus").value,
        description: document.getElementById("mDesc").value,
        comments: [],
        createdAt: new Date().toISOString(),
        history: []
      };
      addTaskHistory(t, "Задача создана", user.fio);
      db.tasks.unshift(t);
      setDb(db);
      addNotification(`Назначена новая задача "${t.title}"`, [t.assigneeId]);
      closeModal();
      render();
    };
  };

  if (new URLSearchParams(location.search).get("create") === "1") {
    setTimeout(() => document.getElementById("createTaskBtn").click(), 100);
  }
  render();
})();
