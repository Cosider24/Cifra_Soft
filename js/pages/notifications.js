(() => {
  const { user, page } = renderLayout("notifications");
  const db = getDb();
  const list = db.notifications.filter((n) => !n.userIds.length || n.userIds.includes(user.id));
  page.innerHTML = `
    <h1 class="page-title">Уведомления</h1>
    <div class="card">
      <div class="toolbar"><button class="btn btn-secondary" id="readAllBtn">Отметить все как прочитанные</button></div>
      ${list.length ? list.map((n) => `<article style="padding:10px 0"><div>${n.text}</div><div class="muted">${new Date(n.createdAt).toLocaleString("ru-RU")}</div></article>`).join("") : "<p class='muted'>Уведомлений пока нет.</p>"}
    </div>
  `;
  document.getElementById("readAllBtn").onclick = () => {
    markAllNotificationsRead(user.id);
    location.reload();
  };
})();
