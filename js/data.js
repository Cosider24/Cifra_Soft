const DB_KEY = "cifra_soft_db_v1";

const STATUS = ["Новая", "В работе", "На проверке", "Закрыта"];
const PRIORITIES = ["Прямой эфир", "Прайм-тайм", "Дневной слот", "Ночной слот"];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function seedDb() {
  const employees = [
    { id: "u1", fio: "Иванов Иван Иванович", role: "employee", department: "Разработка", position: "Frontend-разработчик" },
    { id: "u2", fio: "Петров Петр Петрович", role: "employee", department: "Разработка", position: "Backend-разработчик" },
    { id: "u3", fio: "Смирнова Анна Олеговна", role: "manager", department: "Разработка", position: "Руководитель отдела" },
    { id: "u4", fio: "Козлов Дмитрий Сергеевич", role: "employee", department: "Маркетинг", position: "Аналитик" },
    { id: "u5", fio: "Соколова Мария Андреевна", role: "admin", department: "Администрация", position: "Системный администратор" }
  ];

  const projects = [
    { id: "p1", name: "CRM редизайн", department: "Разработка", deadline: "2026-05-12" },
    { id: "p2", name: "Мобильный кабинет", department: "Разработка", deadline: "2026-05-20" },
    { id: "p3", name: "Интеграция BI-отчетности", department: "Маркетинг", deadline: "2026-05-28" }
  ];

  const tasks = [
    { id: "t1", title: "Сверстать экран авторизации", status: "В работе", assigneeId: "u1", creatorId: "u3", projectId: "p1", priority: "Прямой эфир", deadline: todayIso(), description: "Сделать адаптивно", comments: [], createdAt: new Date().toISOString(), history: [] },
    { id: "t2", title: "Подключить API задач", status: "Новая", assigneeId: "u2", creatorId: "u3", projectId: "p1", priority: "Прайм-тайм", deadline: "2026-04-20", description: "REST + обработка ошибок", comments: [], createdAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(), history: [] },
    { id: "t3", title: "Проверить рекламные UTM", status: "На проверке", assigneeId: "u4", creatorId: "u5", projectId: "p3", priority: "Дневной слот", deadline: "2026-04-22", description: "Сверка отчетов", comments: [], createdAt: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(), history: [] },
    { id: "t4", title: "Дашборд KPI отдела", status: "В работе", assigneeId: "u1", creatorId: "u3", projectId: "p2", priority: "Ночной слот", deadline: "2026-04-18", description: "Графики и фильтры", comments: [], createdAt: new Date().toISOString(), history: [] },
    { id: "t5", title: "Подготовить регламент деплоя", status: "Новая", assigneeId: "u5", creatorId: "u5", projectId: "p2", priority: "Прайм-тайм", deadline: "2026-04-25", description: "Документация", comments: [], createdAt: new Date().toISOString(), history: [] }
  ];

  tasks.forEach((task) => {
    task.history.push({
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      action: "Задача создана",
      by: employees.find((e) => e.id === task.creatorId)?.fio || "Система"
    });
  });

  return { employees, projects, tasks, notifications: [], dictionaries: { priorities: [...PRIORITIES], statuses: [...STATUS] } };
}

function getDb() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const data = seedDb();
    localStorage.setItem(DB_KEY, JSON.stringify(data));
    return data;
  }
  const db = JSON.parse(raw);
  db.tasks = (db.tasks || []).map((t) => ({
    comments: [],
    history: [],
    createdAt: new Date().toISOString(),
    ...t
  }));
  db.dictionaries = db.dictionaries || { priorities: [...PRIORITIES], statuses: [...STATUS] };
  db.notifications = (db.notifications || []).map((n) => ({ readBy: [], ...n }));
  return db;
}

function setDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function addNotification(text, userIds = []) {
  const db = getDb();
  db.notifications.unshift({
    id: crypto.randomUUID(),
    text,
    userIds,
    createdAt: new Date().toISOString(),
    readBy: []
  });
  setDb(db);
}

function addTaskHistory(task, action, by) {
  task.history = task.history || [];
  task.history.unshift({
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    action,
    by
  });
}
