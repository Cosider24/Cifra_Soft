(() => {
  const { user, page } = renderLayout("dashboard");
  const db = getDb();
  const isoToday = new Date().toISOString().slice(0, 10);
  const tasks = visibleTasksForUser(db, user, "all");
  const personalToday = db.tasks.filter((t) => t.assigneeId === user.id && t.deadline === isoToday);
  const overdue = tasks.filter((t) => t.deadline < isoToday && t.status !== "Закрыта");
  const new24h = tasks.filter((t) => new Date(t.createdAt || 0).getTime() >= Date.now() - 24 * 60 * 60 * 1000);
  const soon = tasks.filter((t) => {
    const delta = new Date(t.deadline).getTime() - Date.now();
    return delta > 0 && delta < 24 * 60 * 60 * 1000 && t.status !== "Закрыта";
  });
  const scopeLabel = user.role === "admin" ? "компании" : "отдела";
  const title = user.role === "employee" ? "Дашборд — Сотрудник" : user.role === "manager" ? "Дашборд — Руководитель" : "Дашборд — Администратор";

  page.innerHTML = `
    <h1 class="page-title">${title}</h1>
    <div class="dashboard-grid">
      <div class="grid">
        <section class="card">
          <h3>${user.role === "employee" ? "Мои задачи на сегодня" : `Задачи ${scopeLabel} на сегодня`}</h3>
          <ul class="widget-list">${(user.role === "employee" ? personalToday : tasks.filter(t => t.deadline === isoToday)).slice(0, 5).map(t => `<li><a href="task-detail.html?id=${t.id}" style="color:#0d47a1">${t.title}</a></li>`).join("") || "<li class='muted'>Нет задач на сегодня</li>"}</ul>
        </section>
        <section class="card">
          <h3>${user.role === "employee" ? "Просроченные задачи" : `Просроченные задачи ${scopeLabel}`}</h3>
          <div class="metric metric-danger">${overdue.length}</div>
          <ul class="widget-list">${overdue.slice(0, 5).map(t => `<li><a href="task-detail.html?id=${t.id}" style="color:#b71c1c">${t.title}</a></li>`).join("") || "<li class='muted'>Нет просроченных</li>"}</ul>
        </section>
        <section class="card">
          <h3>${user.role === "employee" ? "Новые задачи за 24 часа" : "Приближающиеся дедлайны"}</h3>
          <div class="metric ${user.role === "employee" ? "" : "metric-warn"}">${user.role === "employee" ? new24h.length : soon.length}</div>
          <ul class="widget-list">${(user.role === "employee" ? new24h : soon).slice(0, 5).map(t => `<li><a href="task-detail.html?id=${t.id}" style="color:#0d47a1">${t.title}</a></li>`).join("") || "<li class='muted'>Пусто</li>"}</ul>
        </section>
      </div>
      <div class="grid">
        <section class="card">
          <h3>${user.role === "employee" ? "Моя загрузка" : user.role === "manager" ? "Загрузка отдела" : "Загрузка компании"}</h3>
          <canvas id="loadChart" height="220"></canvas>
        </section>
        <section class="card">
          <h3>Календарь</h3>
          <div id="calendarGrid" class="calendar"></div>
          ${user.role !== "employee" ? `<div style="margin-top:10px"><button class="btn btn-primary" id="quickCreate">Быстрое создание задачи</button></div>` : ""}
        </section>
      </div>
    </div>
  `;

  function drawEmployeePie() {
    const c = document.getElementById("loadChart");
    const ctx = c.getContext("2d");
    const src = db.tasks.filter((t) => t.assigneeId === user.id);
    const chunks = [
      { label: "Новая", value: src.filter((t) => t.status === "Новая").length, color: "#1976d2" },
      { label: "В работе", value: src.filter((t) => t.status === "В работе").length, color: "#ff9800" },
      { label: "На проверке", value: src.filter((t) => t.status === "На проверке").length, color: "#7e57c2" }
    ];
    const total = Math.max(1, chunks.reduce((s, x) => s + x.value, 0));
    let start = -Math.PI / 2;
    chunks.forEach((x, idx) => {
      const angle = (x.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(120, 110);
      ctx.arc(120, 110, 80, start, start + angle);
      ctx.closePath();
      ctx.fillStyle = x.color;
      ctx.fill();
      ctx.fillStyle = "#1a1c1c";
      ctx.fillText(`${x.label}: ${x.value}`, 230, 60 + idx * 24);
      start += angle;
    });
  }

  function drawScopeBars() {
    const c = document.getElementById("loadChart");
    const ctx = c.getContext("2d");
    const members = user.role === "manager"
      ? db.employees.filter((e) => e.department === user.department)
      : db.employees;
    const rows = members.map((m) => {
      const count = tasks.filter((t) => t.assigneeId === m.id && t.status !== "Закрыта").length;
      return { name: m.fio.split(" ")[0], count };
    }).sort((a, b) => b.count - a.count).slice(0, 6);
    const max = Math.max(1, ...rows.map((r) => r.count));
    rows.forEach((r, i) => {
      const y = 24 + i * 30;
      const w = (r.count / max) * 220;
      ctx.fillStyle = "#e3edf8";
      ctx.fillRect(120, y, 220, 18);
      ctx.fillStyle = "#1976d2";
      ctx.fillRect(120, y, w, 18);
      ctx.fillStyle = "#1a1c1c";
      ctx.fillText(r.name, 10, y + 14);
      ctx.fillText(`${r.count}`, 350, y + 14);
    });
  }

  function renderCalendar() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const first = new Date(y, m, 1).getDay() || 7;
    const days = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 1; i < first; i += 1) cells.push("<div class='calendar-cell'></div>");
    for (let d = 1; d <= days; d += 1) {
      cells.push(`<div class="calendar-cell ${d === now.getDate() ? "today" : ""}">${d}</div>`);
    }
    document.getElementById("calendarGrid").innerHTML = cells.join("");
  }

  if (user.role === "employee") drawEmployeePie(); else drawScopeBars();
  renderCalendar();
  document.getElementById("quickCreate")?.addEventListener("click", () => location.href = "tasks.html?create=1");
})();
