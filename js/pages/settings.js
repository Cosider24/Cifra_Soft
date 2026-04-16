(() => {
  const { user, page } = renderLayout("settings");
  if (user.role !== "admin") {
    page.innerHTML = `<div class="card"><h2>Доступ запрещен</h2><p class="muted">Настройки доступны только администратору.</p></div>`;
    return;
  }
  const db = getDb();
  page.innerHTML = `
    <h1 class="page-title">Настройки — Администратор</h1>
    <div class="card">
      <div class="toolbar">
        <button class="btn btn-secondary tabBtn" data-tab="users">Пользователи</button>
        <button class="btn btn-secondary tabBtn" data-tab="dict">Справочники</button>
        <button class="btn btn-secondary tabBtn" data-tab="notify">Настройки уведомлений</button>
      </div>
      <div id="tabUsers"></div>
      <div id="tabDict" class="hidden"></div>
      <div id="tabNotify" class="hidden"></div>
      <div style="margin-top:14px;display:flex;gap:8px"><button class="btn btn-danger" id="resetDb">Сбросить все данные</button></div>
    </div>
  `;

  function renderUsers() {
    document.getElementById("tabUsers").innerHTML = `
      <table>
        <thead><tr><th>ФИО</th><th>Роль</th><th>Отдел</th><th>Действия</th></tr></thead>
        <tbody>${db.employees.map((e) => `<tr>
          <td>${e.fio}</td>
          <td><select class="roleSel" data-id="${e.id}"><option value="employee" ${e.role === "employee" ? "selected" : ""}>Сотрудник</option><option value="manager" ${e.role === "manager" ? "selected" : ""}>Руководитель</option><option value="admin" ${e.role === "admin" ? "selected" : ""}>Администратор</option></select></td>
          <td>${e.department}</td>
          <td><button class="btn btn-danger delUser" data-id="${e.id}">Удалить</button></td>
        </tr>`).join("")}</tbody>
      </table>
    `;
    document.querySelectorAll(".roleSel").forEach((s) => {
      s.onchange = () => {
        const emp = db.employees.find((e) => e.id === s.dataset.id);
        emp.role = s.value;
        setDb(db);
      };
    });
    document.querySelectorAll(".delUser").forEach((b) => {
      b.onclick = () => {
        db.employees = db.employees.filter((e) => e.id !== b.dataset.id);
        setDb(db);
        renderUsers();
      };
    });
  }

  function renderDict() {
    document.getElementById("tabDict").innerHTML = `
      <h3>Приоритеты</h3>
      <div id="priorityList">${db.dictionaries.priorities.map((p, i) => `<div class="toolbar"><input value="${p}" data-index="${i}" class="priorityInput"/><button class="btn btn-danger delPriority" data-index="${i}">Удалить</button></div>`).join("")}</div>
      <button class="btn btn-secondary" id="addPriority">Добавить приоритет</button>
      <h3>Статусы</h3>
      <div id="statusList">${db.dictionaries.statuses.map((s, i) => `<div class="toolbar"><input value="${s}" data-index="${i}" class="statusInput"/><button class="btn btn-danger delStatus" data-index="${i}">Удалить</button></div>`).join("")}</div>
      <button class="btn btn-secondary" id="addStatus">Добавить статус</button>
      <div style="margin-top:10px"><button class="btn btn-primary" id="saveDict">Сохранить справочники</button></div>
    `;
    document.getElementById("addPriority").onclick = () => { db.dictionaries.priorities.push("Новый приоритет"); renderDict(); };
    document.getElementById("addStatus").onclick = () => { db.dictionaries.statuses.push("Новый статус"); renderDict(); };
    document.querySelectorAll(".delPriority").forEach((b) => b.onclick = () => { db.dictionaries.priorities.splice(Number(b.dataset.index), 1); renderDict(); });
    document.querySelectorAll(".delStatus").forEach((b) => b.onclick = () => { db.dictionaries.statuses.splice(Number(b.dataset.index), 1); renderDict(); });
    document.getElementById("saveDict").onclick = () => {
      db.dictionaries.priorities = Array.from(document.querySelectorAll(".priorityInput")).map((x) => x.value.trim()).filter(Boolean);
      db.dictionaries.statuses = Array.from(document.querySelectorAll(".statusInput")).map((x) => x.value.trim()).filter(Boolean);
      setDb(db);
      alert("Справочники сохранены");
    };
  }

  function renderNotify() {
    const prefs = JSON.parse(localStorage.getItem("notify_prefs") || "{\"email\":true,\"telegram\":false}");
    document.getElementById("tabNotify").innerHTML = `
      <label><input type="checkbox" id="notifyEmail" ${prefs.email ? "checked" : ""}/> Email уведомления</label><br/>
      <label><input type="checkbox" id="notifyTelegram" ${prefs.telegram ? "checked" : ""}/> Telegram уведомления</label><br/>
      <div style="margin-top:10px"><button class="btn btn-primary" id="saveNotify">Сохранить</button></div>
    `;
    document.getElementById("saveNotify").onclick = () => {
      localStorage.setItem("notify_prefs", JSON.stringify({
        email: document.getElementById("notifyEmail").checked,
        telegram: document.getElementById("notifyTelegram").checked
      }));
      alert("Настройки уведомлений сохранены");
    };
  }

  function switchTab(tab) {
    document.getElementById("tabUsers").classList.toggle("hidden", tab !== "users");
    document.getElementById("tabDict").classList.toggle("hidden", tab !== "dict");
    document.getElementById("tabNotify").classList.toggle("hidden", tab !== "notify");
  }

  document.querySelectorAll(".tabBtn").forEach((b) => b.onclick = () => switchTab(b.dataset.tab));
  document.getElementById("resetDb").onclick = () => {
    localStorage.removeItem(DB_KEY);
    location.reload();
  };
  renderUsers();
  renderDict();
  renderNotify();
})();
