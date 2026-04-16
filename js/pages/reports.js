(() => {
  const { user, page } = renderLayout("reports");
  const db = getDb();
  let tasks = visibleTasksForUser(db, user, user.role === "employee" ? "mine" : "all");
  const templateKey = `report_template_${user.id}`;

  page.innerHTML = `
    <h1 class="page-title">Отчеты — ${user.role === "manager" ? "Руководитель отдела" : roleLabel(user.role)}</h1>
    <div class="card">
      <div class="toolbar">
        <select id="reportType"><option>Загрузка сотрудников</option><option>Выполненные задачи</option><option>Просроченные задачи</option><option>Отчёт по проекту</option></select>
        <input id="dateFrom" type="date" />
        <input id="dateTo" type="date" />
        ${user.role === "admin" ? `<select id="depFilter"><option value="">Все отделы</option>${[...new Set(db.employees.map(e=>e.department))].map(d=>`<option>${d}</option>`).join("")}</select>` : `<select id="depFilter" disabled><option>${user.department}</option></select>`}
        <select id="assigneeFilter"><option value="">Исполнитель</option>${db.employees.filter(e => user.role === "admin" || e.department === user.department).map(e=>`<option value="${e.id}">${e.fio}</option>`).join("")}</select>
        <select id="projectFilter"><option value="">Проект</option>${db.projects.map(p=>`<option value="${p.id}">${p.name}</option>`).join("")}</select>
        ${user.role === "employee" ? "" : `<button class="btn btn-secondary" id="saveTemplate">Сохранить шаблон</button>`}
        <button class="btn btn-primary" id="csvBtn">Выгрузить в CSV</button>
      </div>
      <table>
        <thead><tr><th>Задача</th><th>Исполнитель</th><th>Проект</th><th>Статус</th><th>Срок</th></tr></thead>
        <tbody id="repRows"></tbody>
      </table>
    </div>
  `;

  function applyFilters() {
    const type = document.getElementById("reportType").value;
    const from = document.getElementById("dateFrom").value;
    const to = document.getElementById("dateTo").value;
    const dep = document.getElementById("depFilter").value;
    const assignee = document.getElementById("assigneeFilter").value;
    const project = document.getElementById("projectFilter").value;
    const base = visibleTasksForUser(db, user, user.role === "employee" ? "mine" : "all");
    tasks = base.filter((t) => {
      const taskDep = db.employees.find((e) => e.id === t.assigneeId)?.department;
      return (!from || t.deadline >= from)
        && (!to || t.deadline <= to)
        && (!dep || taskDep === dep)
        && (!assignee || t.assigneeId === assignee)
        && (!project || t.projectId === project);
    });
    if (type === "Выполненные задачи") tasks = tasks.filter((t) => t.status === "Закрыта");
    if (type === "Просроченные задачи") tasks = tasks.filter((t) => t.deadline < new Date().toISOString().slice(0, 10) && t.status !== "Закрыта");
    renderRows();
  }

  function renderRows() {
    document.getElementById("repRows").innerHTML = tasks.map(t => `<tr><td>${t.title}</td><td>${db.employees.find(e=>e.id===t.assigneeId)?.fio || "—"}</td><td>${db.projects.find(p=>p.id===t.projectId)?.name || "—"}</td><td>${t.status}</td><td>${t.deadline}</td></tr>`).join("");
  }

  ["reportType", "dateFrom", "dateTo", "depFilter", "assigneeFilter", "projectFilter"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", applyFilters);
  });
  document.getElementById("saveTemplate")?.addEventListener("click", () => {
    const model = {
      reportType: document.getElementById("reportType").value,
      dateFrom: document.getElementById("dateFrom").value,
      dateTo: document.getElementById("dateTo").value,
      depFilter: document.getElementById("depFilter").value,
      assigneeFilter: document.getElementById("assigneeFilter").value,
      projectFilter: document.getElementById("projectFilter").value
    };
    localStorage.setItem(templateKey, JSON.stringify(model));
    alert("Шаблон сохранён.");
  });
  document.getElementById("csvBtn").addEventListener("click", () => {
    const rows = [["Задача","Исполнитель","Проект","Статус","Срок"], ...tasks.map(t => [t.title, db.employees.find(e=>e.id===t.assigneeId)?.fio || "", db.projects.find(p=>p.id===t.projectId)?.name || "", t.status, t.deadline])];
    const csv = rows.map(r => r.map(v => `"${String(v).replaceAll('"','""')}"`).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "report.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  const saved = localStorage.getItem(templateKey);
  if (saved) {
    const model = JSON.parse(saved);
    Object.entries(model).forEach(([k, v]) => {
      const el = document.getElementById(k);
      if (el) el.value = v;
    });
  }
  applyFilters();
})();
