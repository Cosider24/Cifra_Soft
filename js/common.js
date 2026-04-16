function roleLabel(role) {
  return role === "employee" ? "Сотрудник" : role === "manager" ? "Руководитель" : "Администратор";
}

function canViewDepartment(user, targetDepartment) {
  return user.role === "admin" || user.department === targetDepartment;
}

function visibleTasksForUser(db, user, mode = "all") {
  if (user.role === "admin") return mode === "mine" ? db.tasks.filter((t) => t.assigneeId === user.id) : db.tasks;
  if (user.role === "manager") {
    if (mode === "mine") return db.tasks.filter((t) => t.assigneeId === user.id);
    return db.tasks.filter((t) => canViewDepartment(user, db.employees.find((e) => e.id === t.assigneeId)?.department));
  }
  return db.tasks.filter((t) => t.assigneeId === user.id);
}

function renderLayout(activePage) {
  const user = requireAuth();
  const db = getDb();
  const unread = (db.notifications || []).filter((n) => !n.readBy?.includes(user.id) && (!n.userIds?.length || n.userIds.includes(user.id))).length;
  const root = document.getElementById("app");
  const links = [
    ["dashboard.html", "Дашборд", "dashboard"],
    ["tasks.html", "Задачи", "tasks"],
    ["projects.html", "Проекты", "projects"],
    ["reports.html", "Отчеты", "reports"],
    ["team.html", "Команда", "team"],
    ["notifications.html", `Уведомления ${unread ? `(${unread})` : ""}`, "notifications"]
  ];
  if (user.role === "admin") links.push(["settings.html", "Настройки", "settings"]);

  root.innerHTML = `
    <header class="topbar">
      <div class="topbar-inner container">
        <div class="brand">Цифра Софт — ${roleLabel(user.role)}</div>
        <nav class="nav">
          ${links.map(([href, title, key]) => `<a href="${href}" class="${activePage === key ? "active" : ""}">${title}</a>`).join("")}
        </nav>
        <button class="btn btn-secondary" id="logoutBtn">Выход</button>
      </div>
    </header>
    <main class="container" id="page"></main>
    <div class="modal" id="globalModal"><div class="modal-content" id="globalModalBody"></div></div>
  `;
  document.getElementById("logoutBtn").onclick = logout;
  return { user, page: document.getElementById("page") };
}

function openModal(html) {
  const modal = document.getElementById("globalModal");
  const body = document.getElementById("globalModalBody");
  body.innerHTML = html;
  modal.classList.add("open");
  modal.onclick = (e) => {
    if (e.target === modal) closeModal();
  };
}

function closeModal() {
  document.getElementById("globalModal").classList.remove("open");
}

function statusClass(status) {
  if (status === "Новая") return "status-new";
  if (status === "В работе") return "status-progress";
  if (status === "На проверке") return "status-review";
  if (status === "Закрыта") return "status-done";
  return "status-overdue";
}

function priorityClass(priority) {
  if (priority === "Прямой эфир") return "priority-live";
  if (priority === "Прайм-тайм") return "priority-prime";
  if (priority === "Дневной слот") return "priority-day";
  return "priority-night";
}

function markAllNotificationsRead(userId) {
  const db = getDb();
  db.notifications = (db.notifications || []).map((n) => {
    const readBy = new Set(n.readBy || []);
    readBy.add(userId);
    return { ...n, readBy: [...readBy] };
  });
  setDb(db);
}
