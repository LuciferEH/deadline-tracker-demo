const STORAGE_KEY = "onward-deadlines-v1";
const THEME_KEY = "onward-theme";

const lists = [
  { id: "work", name: "Work", color: "#6f82d9" },
  { id: "personal", name: "Personal", color: "#69a98f" },
  { id: "study", name: "Study", color: "#d49a54" }
];

const today = new Date();
today.setHours(0, 0, 0, 0);

function dateOffset(days) {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const defaultDeadlines = [
  { id: 1, title: "Submit quarterly report", date: dateOffset(1), time: "17:00", list: "work", priority: "high", notes: "", completed: false },
  { id: 2, title: "Renew professional license", date: dateOffset(3), time: "12:00", list: "personal", priority: "medium", notes: "", completed: false },
  { id: 3, title: "Prepare project presentation", date: dateOffset(5), time: "10:30", list: "work", priority: "high", notes: "", completed: false },
  { id: 4, title: "Complete economics assignment", date: dateOffset(-1), time: "23:59", list: "study", priority: "medium", notes: "", completed: false },
  { id: 5, title: "Schedule annual health check", date: dateOffset(12), time: "09:00", list: "personal", priority: "low", notes: "", completed: false },
  { id: 6, title: "Review team proposals", date: dateOffset(0), time: "15:00", list: "work", priority: "medium", notes: "", completed: false },
  { id: 7, title: "Archive completed notes", date: dateOffset(-4), time: "18:00", list: "work", priority: "low", notes: "", completed: true }
];

let deadlines = loadDeadlines();
let activeFilter = "all";
let activeList = null;
let searchTerm = "";
let sortAscending = true;

const els = {
  deadlineList: document.querySelector("#deadlineList"),
  emptyState: document.querySelector("#emptyState"),
  deadlineModal: document.querySelector("#deadlineModal"),
  deadlineForm: document.querySelector("#deadlineForm"),
  listSelect: document.querySelector("#listSelect"),
  listNav: document.querySelector("#listNav"),
  searchInput: document.querySelector("#searchInput"),
  toast: document.querySelector("#toast")
};

function loadDeadlines() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : defaultDeadlines;
  } catch {
    return defaultDeadlines;
  }
}

function saveDeadlines() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(deadlines));
}

function parseDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isOverdue(deadline) {
  return !deadline.completed && parseDate(deadline.date) < today;
}

function isToday(deadline) {
  return !deadline.completed && isSameDay(parseDate(deadline.date), today);
}

function formatDate(dateString) {
  const date = parseDate(dateString);
  const diff = Math.round((date - today) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatMonthYear(dateString) {
  return parseDate(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getFilteredDeadlines() {
  let rows = deadlines.filter(deadline => {
    if (activeFilter === "overdue" && !isOverdue(deadline)) return false;
    if (activeFilter === "today" && !isToday(deadline)) return false;
    if (activeFilter === "completed" && !deadline.completed) return false;
    if (activeFilter !== "completed" && deadline.completed) return false;
    if (activeFilter === "all" && deadline.completed) return false;
    if (activeList && deadline.list !== activeList) return false;
    if (searchTerm && !`${deadline.title} ${deadline.notes}`.toLowerCase().includes(searchTerm)) return false;
    return true;
  });

  rows.sort((a, b) => {
    const diff = parseDate(a.date) - parseDate(b.date);
    return sortAscending ? diff : -diff;
  });
  return rows;
}

function renderListNav() {
  els.listNav.innerHTML = lists.map(list => {
    const count = deadlines.filter(d => d.list === list.id && !d.completed).length;
    return `<button class="list-nav-item" data-list="${list.id}">
      <span class="list-dot" style="background:${list.color}"></span>
      <span>${list.name}</span>
      <span class="list-nav-count">${count}</span>
    </button>`;
  }).join("");
  els.listSelect.innerHTML = lists.map(list => `<option value="${list.id}">${list.name}</option>`).join("");
}

function renderStats() {
  const open = deadlines.filter(d => !d.completed);
  const upcoming = open.filter(d => {
    const diff = parseDate(d.date) - today;
    return diff >= 0 && diff <= 7 * 86400000;
  });
  const month = open.filter(d => {
    const date = parseDate(d.date);
    return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  });
  const completed = deadlines.filter(d => d.completed);

  document.querySelector("#dueSoonCount").textContent = upcoming.length;
  document.querySelector("#monthCount").textContent = month.length;
  document.querySelector("#monthLabel").textContent = "deadlines";
  document.querySelector("#completedCount").textContent = completed.length;
  document.querySelector("#completionLabel").textContent = "all time";
  document.querySelector("#deadlineCount").textContent = open.length;

  const overdue = open.filter(isOverdue).length;
  const todayCount = open.filter(isToday).length;
  document.querySelector("#allCount").textContent = open.length;
  document.querySelector("#overdueCount").textContent = overdue;
  document.querySelector("#todayCount").textContent = todayCount;
}

function renderDeadlineRows() {
  const rows = getFilteredDeadlines();
  els.emptyState.hidden = rows.length !== 0;
  els.deadlineList.innerHTML = rows.map(deadline => {
    const list = lists.find(item => item.id === deadline.list) || lists[0];
    const overdue = isOverdue(deadline);
    const todayClass = isToday(deadline) ? "today" : "";
    const dateClass = overdue ? "overdue" : todayClass;
    return `<article class="deadline-row ${deadline.completed ? "completed" : ""}" data-id="${deadline.id}">
      <button class="check-button" title="${deadline.completed ? "Mark incomplete" : "Mark complete"}" aria-label="${deadline.completed ? "Mark incomplete" : "Mark complete"}">
        <svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 7"/></svg>
      </button>
      <div class="deadline-main">
        <span class="deadline-name">${escapeHtml(deadline.title)}</span>
        <div class="deadline-meta">
          <span class="meta-dot" style="background:${list.color}"></span>
          <span>${list.name}</span>
          ${deadline.notes ? "<span>•</span><span>Has notes</span>" : ""}
        </div>
      </div>
      <div class="deadline-date ${dateClass}">
        <strong>${formatDate(deadline.date)}</strong>
        <small>${formatMonthYear(deadline.date)} · ${deadline.time || "No time"}</small>
      </div>
      <span class="priority-badge ${deadline.priority}">${deadline.priority}</span>
      <button class="more-button" title="Delete deadline" aria-label="Delete deadline">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
      </button>
    </article>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function render() {
  renderListNav();
  renderStats();
  renderDeadlineRows();
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("show"), 2200);
}

function openModal() {
  els.deadlineForm.reset();
  els.deadlineForm.elements.date.value = dateOffset(1);
  els.deadlineForm.elements.time.value = "09:00";
  els.deadlineModal.showModal();
  setTimeout(() => els.deadlineForm.elements.title.focus(), 50);
}

function closeModal() {
  els.deadlineModal.close();
}

document.querySelector("#addDeadlineButton").addEventListener("click", openModal);
document.querySelector("#closeModal").addEventListener("click", closeModal);
document.querySelector("#cancelModal").addEventListener("click", closeModal);

els.deadlineForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(els.deadlineForm);
  deadlines.push({
    id: Date.now(),
    title: data.get("title").trim(),
    date: data.get("date"),
    time: data.get("time"),
    list: data.get("list"),
    priority: data.get("priority"),
    notes: data.get("notes").trim(),
    completed: false
  });
  saveDeadlines();
  closeModal();
  render();
  showToast("Deadline added");
});

els.deadlineList.addEventListener("click", event => {
  const row = event.target.closest(".deadline-row");
  if (!row) return;
  const id = Number(row.dataset.id);
  const deadline = deadlines.find(item => item.id === id);
  if (!deadline) return;

  if (event.target.closest(".check-button")) {
    deadline.completed = !deadline.completed;
    saveDeadlines();
    render();
    showToast(deadline.completed ? "Marked complete" : "Moved back to active");
  }

  if (event.target.closest(".more-button")) {
    deadlines = deadlines.filter(item => item.id !== id);
    saveDeadlines();
    render();
    showToast("Deadline deleted");
  }
});

document.querySelector("#filterTabs").addEventListener("click", event => {
  const button = event.target.closest(".filter-tab");
  if (!button) return;
  activeFilter = button.dataset.filter;
  activeList = null;
  document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab === button));
  renderDeadlineRows();
});

els.listNav.addEventListener("click", event => {
  const button = event.target.closest(".list-nav-item");
  if (!button) return;
  activeList = button.dataset.list;
  activeFilter = "all";
  document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.filter === "all"));
  const list = lists.find(item => item.id === activeList);
  document.querySelector("#pageTitle").textContent = list ? list.name : "My deadlines";
  renderDeadlineRows();
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    const view = button.dataset.view;
    activeList = null;
    if (view === "completed") {
      activeFilter = "completed";
      document.querySelector("#pageTitle").textContent = "Completed";
    } else if (view === "deadlines") {
      activeFilter = "all";
      document.querySelector("#pageTitle").textContent = "All deadlines";
    } else {
      activeFilter = "all";
      document.querySelector("#pageTitle").textContent = "My deadlines";
    }
    document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.filter === "all"));
    renderDeadlineRows();
  });
});

els.searchInput.addEventListener("input", event => {
  searchTerm = event.target.value.trim().toLowerCase();
  renderDeadlineRows();
});

document.querySelector("#sortButton").addEventListener("click", () => {
  sortAscending = !sortAscending;
  document.querySelector("#sortButton span").textContent = sortAscending ? "Due date" : "Due date ↓";
  renderDeadlineRows();
});

document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    els.searchInput.focus();
  }
  if (event.key === "n" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    openModal();
  }
});

document.querySelector("#addListButton").addEventListener("click", () => showToast("Lists are ready to organize your deadlines"));

const themeToggle = document.querySelector("#themeToggle");

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    themeToggle.setAttribute("aria-label", "Switch to light mode");
  } else {
    document.documentElement.removeAttribute("data-theme");
    themeToggle.setAttribute("aria-label", "Switch to dark mode");
  }
}

const savedTheme = localStorage.getItem(THEME_KEY);
const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
applyTheme(savedTheme || preferredTheme);

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  localStorage.setItem(THEME_KEY, nextTheme);
  showToast(`${nextTheme === "dark" ? "Dark" : "Light"} mode enabled`);
});

const hour = new Date().getHours();
document.querySelector("#greeting").textContent =
  hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

render();
