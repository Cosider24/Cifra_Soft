const USER_KEY = "cifra_soft_user";

function loginAs(role) {
  const db = getDb();
  const user = db.employees.find((e) => e.role === role);
  if (!user) return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  location.href = "dashboard.html";
}

function getCurrentUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

function requireAuth() {
  const user = getCurrentUser();
  if (!user) location.href = "index.html";
  return user;
}

function logout() {
  localStorage.removeItem(USER_KEY);
  location.href = "index.html";
}
