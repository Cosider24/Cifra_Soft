(() => {
  const { user, page } = renderLayout("projects");
  const db = getDb();
  const projects = user.role === "admin" ? db.projects : db.projects.filter((p) => p.department === user.department);
  page.innerHTML = `
    <h1 class="page-title">Список проектов — ${roleLabel(user.role)}</h1>
    <div class="grid grid-3">
      ${projects.map((p) => `<article class="card"><h3>${p.name}</h3><p class="muted">Отдел: ${p.department}</p><p>Дедлайн: ${p.deadline}</p><a class="btn btn-primary" href="project-detail.html?id=${p.id}">Открыть канбан</a></article>`).join("")}
    </div>
  `;
})();
