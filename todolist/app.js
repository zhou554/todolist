const STORAGE_KEY = "todolist-items";
const DIARY_STORAGE_KEY = "todolist-diaries";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const deadlineField = document.getElementById("deadline-field");
const deadlineYear = document.getElementById("todo-deadline-year");
const deadlineMd = document.getElementById("todo-deadline-md");
const listView = document.getElementById("list-view");
const list = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const countEl = document.getElementById("todo-count");
const panelFooter = document.getElementById("panel-footer");
const clearBtn = document.getElementById("clear-completed");
const filterBtns = document.querySelectorAll(".filter-btn");
const navBtns = document.querySelectorAll(".nav-btn");

const detailView = document.getElementById("detail-view");
const detailBack = document.getElementById("detail-back");
const detailTitle = document.getElementById("detail-title");
const detailMeta = document.getElementById("detail-meta");
const detailProgress = document.getElementById("detail-progress");
const subtaskForm = document.getElementById("subtask-form");
const subtaskInput = document.getElementById("subtask-input");
const subtaskList = document.getElementById("subtask-list");
const subtaskEmpty = document.getElementById("subtask-empty");

const diaryView = document.getElementById("diary-view");
const diaryNewBtn = document.getElementById("diary-new-btn");
const diaryList = document.getElementById("diary-list");
const diaryEmpty = document.getElementById("diary-empty");
const diaryCount = document.getElementById("diary-count");
const diaryDetailView = document.getElementById("diary-detail-view");
const diaryDetailBack = document.getElementById("diary-detail-back");
const diaryEditTitle = document.getElementById("diary-edit-title");
const diaryEditContent = document.getElementById("diary-edit-content");
const diaryDetailMeta = document.getElementById("diary-detail-meta");

let todos = loadTodos();
let diaries = loadDiaries();
let filter = "all";
let currentView = "todos";
let activeTodoId = null;
let detailDraft = null;
let activeDiaryId = null;
let isNewDiary = false;

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const items = raw ? JSON.parse(raw) : [];
    return items.map((todo) => ({
      ...todo,
      subtasks: Array.isArray(todo.subtasks) ? todo.subtasks : [],
    }));
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function loadDiaries() {
  try {
    const raw = localStorage.getItem(DIARY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDiaries() {
  localStorage.setItem(DIARY_STORAGE_KEY, JSON.stringify(diaries));
}

function createId() {
  return crypto.randomUUID();
}

function initYearSelect() {
  const currentYear = new Date().getFullYear();
  deadlineYear.innerHTML = "";

  for (let year = currentYear; year <= currentYear + 5; year += 1) {
    const option = document.createElement("option");
    option.value = String(year);
    option.textContent = `${year}年`;
    deadlineYear.appendChild(option);
  }

  deadlineYear.value = String(currentYear);
}

function parseMonthDay(value) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(\d{1,2})[\/\-.](\d{1,2})$/);
  if (!match) return null;

  return {
    month: Number(match[1]),
    day: Number(match[2]),
  };
}

function isValidDate(year, month, day) {
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function buildDeadline(yearValue, monthDayValue) {
  const trimmed = monthDayValue.trim();
  if (!trimmed) return { deadline: null, error: null };

  const parsed = parseMonthDay(trimmed);
  if (!parsed) {
    return { deadline: null, error: "请按 月/日 格式输入，如 6/11" };
  }

  const year = Number(yearValue);
  if (!isValidDate(year, parsed.month, parsed.day)) {
    return { deadline: null, error: "日期无效，请检查月日" };
  }

  const month = String(parsed.month).padStart(2, "0");
  const day = String(parsed.day).padStart(2, "0");
  return { deadline: `${year}-${month}-${day}`, error: null };
}

function setDeadlineError(message) {
  deadlineField.classList.toggle("invalid", Boolean(message));
  deadlineMd.setCustomValidity(message || "");
}

function getDeadlineFromForm() {
  const result = buildDeadline(deadlineYear.value, deadlineMd.value);
  setDeadlineError(result.error);
  return result;
}

function parseDate(dateStr) {
  if (!dateStr) return null;
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function getDeadlineStatus(deadline, completed) {
  if (!deadline || completed) return null;

  const today = startOfDay(new Date());
  const due = startOfDay(parseDate(deadline));
  const diffDays = Math.round((due - today) / 86400000);

  if (diffDays < 0) return "overdue";
  if (diffDays === 0) return "today";
  return "normal";
}

function formatDeadline(dateStr) {
  const date = parseDate(dateStr);
  const today = startOfDay(new Date());
  const due = startOfDay(date);
  const diffDays = Math.round((due - today) / 86400000);

  if (diffDays === 0) return "今天截止";
  if (diffDays === 1) return "明天截止";
  if (diffDays === -1) return "昨天截止";
  if (diffDays < 0) return `已逾期 ${Math.abs(diffDays)} 天`;

  const sameYear = date.getFullYear() === today.getFullYear();
  const formatted = sameYear
    ? `${date.getMonth() + 1}月${date.getDate()}日`
    : `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;

  return `${formatted} 截止`;
}

function getSubtaskProgress(subtasks) {
  const total = subtasks.length;
  const done = subtasks.filter((item) => item.completed).length;
  return { done, total };
}

function getFilteredTodos() {
  let result;
  if (filter === "active") result = todos.filter((t) => !t.completed);
  else if (filter === "completed") result = todos.filter((t) => t.completed);
  else result = [...todos];

  return result.sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return a.deadline.localeCompare(b.deadline);
  });
}

function render() {
  const filtered = getFilteredTodos();
  const activeCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.filter((t) => t.completed).length;

  list.innerHTML = "";

  filtered.forEach((todo) => {
    const li = document.createElement("li");
    li.className = `todo-item${todo.completed ? " completed" : ""}`;
    li.dataset.id = todo.id;

    const status = getDeadlineStatus(todo.deadline, todo.completed);
    const deadlineHtml = todo.deadline
      ? `<span class="todo-deadline${status ? ` ${status}` : ""}">${escapeHtml(formatDeadline(todo.deadline))}</span>`
      : "";

    const { done, total } = getSubtaskProgress(todo.subtasks);
    const subtaskHtml = total > 0
      ? `<span class="todo-subtask-count">${done}/${total} 子任务</span>`
      : "";

    li.innerHTML = `
      <button class="checkbox" aria-label="${todo.completed ? "标记为未完成" : "标记为已完成"}" aria-pressed="${todo.completed}">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2 6l3 3 5-5" stroke="#0f1117" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <div class="todo-content">
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        ${deadlineHtml}
        ${subtaskHtml}
      </div>
      <button class="delete-btn" aria-label="删除任务">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    `;

    list.appendChild(li);
  });

  const isEmpty = todos.length === 0;
  const filterEmpty = filtered.length === 0 && !isEmpty;

  emptyState.classList.toggle("hidden", !isEmpty && !filterEmpty);
  emptyState.querySelector("p").textContent = filterEmpty ? "没有匹配的任务" : "还没有任务";
  emptyState.querySelector("span").textContent = filterEmpty
    ? "试试切换其他筛选条件"
    : "在上方输入框添加你的第一条待办吧";

  countEl.textContent = `${activeCount} 项待办`;
  panelFooter.hidden = completedCount === 0;
}

function renderDetail() {
  if (!detailDraft) return;

  detailTitle.textContent = detailDraft.text;

  const status = getDeadlineStatus(detailDraft.deadline, detailDraft.completed);
  const deadlineHtml = detailDraft.deadline
    ? `<span class="todo-deadline${status ? ` ${status}` : ""}">${escapeHtml(formatDeadline(detailDraft.deadline))}</span>`
    : '<span class="detail-meta-text">无截止时间</span>';

  detailMeta.innerHTML = deadlineHtml;

  const { done, total } = getSubtaskProgress(detailDraft.subtasks);
  detailProgress.textContent = `${done}/${total} 已完成`;

  subtaskList.innerHTML = "";

  detailDraft.subtasks.forEach((subtask) => {
    const li = document.createElement("li");
    li.className = `subtask-item${subtask.completed ? " completed" : ""}`;
    li.dataset.id = subtask.id;

    li.innerHTML = `
      <button class="checkbox" aria-label="${subtask.completed ? "标记为未完成" : "标记为已完成"}" aria-pressed="${subtask.completed}">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2 6l3 3 5-5" stroke="#0f1117" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <span class="subtask-text">${escapeHtml(subtask.text)}</span>
      <button class="subtask-delete" aria-label="删除子任务">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    `;

    subtaskList.appendChild(li);
  });

  subtaskEmpty.classList.toggle("hidden", detailDraft.subtasks.length > 0);
}

function openDetail(id) {
  const todo = todos.find((item) => item.id === id);
  if (!todo) return;

  activeTodoId = id;
  detailDraft = {
    ...todo,
    subtasks: todo.subtasks.map((subtask) => ({ ...subtask })),
  };

  listView.hidden = true;
  diaryView.hidden = true;
  diaryDetailView.hidden = true;
  detailView.hidden = false;
  document.querySelector(".app-nav").hidden = true;
  renderDetail();
  subtaskInput.focus();
}

function closeDetail() {
  if (!activeTodoId || !detailDraft) return;

  const todo = todos.find((item) => item.id === activeTodoId);
  if (todo) {
    todo.subtasks = detailDraft.subtasks.map((subtask) => ({ ...subtask }));
    saveTodos();
  }

  activeTodoId = null;
  detailDraft = null;
  subtaskInput.value = "";

  detailView.hidden = true;
  document.querySelector(".app-nav").hidden = false;
  switchMainView(currentView);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function addTodo(text, deadline) {
  const trimmed = text.trim();
  if (!trimmed) return;

  todos.unshift({
    id: createId(),
    text: trimmed,
    completed: false,
    deadline: deadline || null,
    subtasks: [],
  });
  saveTodos();
  render();
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveTodos();
    render();
  }
}

function deleteTodo(id) {
  todos = todos.filter((t) => t.id !== id);
  saveTodos();
  render();
}

function clearCompleted() {
  todos = todos.filter((t) => !t.completed);
  saveTodos();
  render();
}

function setFilter(next) {
  filter = next;
  filterBtns.forEach((btn) => {
    const isActive = btn.dataset.filter === next;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", isActive);
  });
  render();
}

function addSubtask(text) {
  const trimmed = text.trim();
  if (!trimmed || !detailDraft) return;

  detailDraft.subtasks.push({
    id: createId(),
    text: trimmed,
    completed: false,
  });
  renderDetail();
}

function toggleSubtask(id) {
  if (!detailDraft) return;

  const subtask = detailDraft.subtasks.find((item) => item.id === id);
  if (subtask) {
    subtask.completed = !subtask.completed;
    renderDetail();
  }
}

function deleteSubtask(id) {
  if (!detailDraft) return;

  detailDraft.subtasks = detailDraft.subtasks.filter((item) => item.id !== id);
  renderDetail();
}

function resetForm() {
  input.value = "";
  deadlineYear.value = String(new Date().getFullYear());
  deadlineMd.value = "";
  setDeadlineError(null);
  input.focus();
}

function getSortedDiaries() {
  return [...diaries].sort((a, b) => b.createdAt - a.createdAt);
}

function formatDiaryDateParts(timestamp) {
  const date = new Date(timestamp);
  return {
    day: String(date.getDate()).padStart(2, "0"),
    month: `${date.getMonth() + 1}月`,
    time: `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`,
    full: `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`,
  };
}

function getDiaryPreview(content) {
  const text = content.replace(/\s+/g, " ").trim();
  if (!text) return "（无内容）";
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}

function renderDiaries() {
  const sorted = getSortedDiaries();
  diaryList.innerHTML = "";

  sorted.forEach((entry) => {
    const li = document.createElement("li");
    li.className = "diary-item";
    li.dataset.id = entry.id;

    const parts = formatDiaryDateParts(entry.createdAt);

    li.innerHTML = `
      <div class="diary-item-date">
        <span class="diary-item-day">${parts.day}</span>
        <span class="diary-item-month">${parts.month}</span>
      </div>
      <div class="diary-item-body">
        <span class="diary-item-title">${escapeHtml(entry.title || "无标题")}</span>
        <span class="diary-item-preview">${escapeHtml(getDiaryPreview(entry.content))}</span>
        <span class="diary-item-time">${parts.time}</span>
      </div>
      <div class="diary-item-actions">
        <button class="diary-delete" aria-label="删除日记">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
    `;

    diaryList.appendChild(li);
  });

  diaryEmpty.classList.toggle("hidden", sorted.length > 0);
  diaryCount.textContent = `${sorted.length} 篇日记`;
}

function addDiary(title, content) {
  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();
  if (!trimmedTitle && !trimmedContent) return null;

  const entry = {
    id: createId(),
    title: trimmedTitle || "无标题",
    content: trimmedContent,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  diaries.unshift(entry);
  saveDiaries();
  return entry;
}

function deleteDiary(id) {
  diaries = diaries.filter((entry) => entry.id !== id);
  saveDiaries();
  renderDiaries();
}

function showDiaryEditor({ id = null, title = "", content = "", createdAt = Date.now(), isNew = false } = {}) {
  activeDiaryId = id;
  isNewDiary = isNew;
  diaryEditTitle.value = title;
  diaryEditContent.value = content;
  diaryDetailMeta.textContent = formatDiaryDateParts(createdAt).full;

  listView.hidden = true;
  diaryView.hidden = true;
  detailView.hidden = true;
  diaryDetailView.hidden = false;
  document.querySelector(".app-nav").hidden = true;
  diaryEditTitle.focus();
}

function openNewDiary() {
  showDiaryEditor({
    id: null,
    title: "",
    content: "",
    createdAt: Date.now(),
    isNew: true,
  });
}

function openDiaryDetail(id) {
  const entry = diaries.find((item) => item.id === id);
  if (!entry) return;

  showDiaryEditor({
    id: entry.id,
    title: entry.title,
    content: entry.content,
    createdAt: entry.createdAt,
    isNew: false,
  });
}

function closeDiaryDetail() {
  const title = diaryEditTitle.value.trim();
  const content = diaryEditContent.value.trim();

  if (isNewDiary) {
    if (title || content) {
      addDiary(title, content);
    }
  } else if (activeDiaryId) {
    const entry = diaries.find((item) => item.id === activeDiaryId);
    if (entry) {
      if (!title && !content) {
        diaries = diaries.filter((item) => item.id !== activeDiaryId);
      } else {
        entry.title = title || "无标题";
        entry.content = content;
        entry.updatedAt = Date.now();
      }
      saveDiaries();
    }
  }

  activeDiaryId = null;
  isNewDiary = false;
  diaryEditTitle.value = "";
  diaryEditContent.value = "";
  diaryDetailView.hidden = true;
  document.querySelector(".app-nav").hidden = false;
  switchMainView("diary");
}

function switchMainView(view) {
  currentView = view;

  navBtns.forEach((btn) => {
    const isActive = btn.dataset.view === view;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", isActive);
  });

  const inDetail = !detailView.hidden || !diaryDetailView.hidden;
  if (inDetail) return;

  listView.hidden = view !== "todos";
  diaryView.hidden = view !== "diary";

  if (view === "todos") {
    render();
    input.focus();
  } else {
    renderDiaries();
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const { deadline, error } = getDeadlineFromForm();
  if (error) {
    deadlineMd.focus();
    return;
  }

  addTodo(input.value, deadline);
  resetForm();
});

deadlineMd.addEventListener("input", () => {
  if (deadlineField.classList.contains("invalid")) {
    setDeadlineError(null);
  }
});

list.addEventListener("click", (e) => {
  const item = e.target.closest(".todo-item");
  if (!item) return;

  const id = item.dataset.id;

  if (e.target.closest(".checkbox")) {
    e.stopPropagation();
    toggleTodo(id);
    return;
  }

  if (e.target.closest(".delete-btn")) {
    e.stopPropagation();
    deleteTodo(id);
    return;
  }

  openDetail(id);
});

subtaskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  addSubtask(subtaskInput.value);
  subtaskInput.value = "";
  subtaskInput.focus();
});

subtaskList.addEventListener("click", (e) => {
  const item = e.target.closest(".subtask-item");
  if (!item) return;

  const id = item.dataset.id;

  if (e.target.closest(".checkbox")) {
    toggleSubtask(id);
  } else if (e.target.closest(".subtask-delete")) {
    deleteSubtask(id);
  }
});

diaryNewBtn.addEventListener("click", openNewDiary);

diaryList.addEventListener("click", (e) => {
  const item = e.target.closest(".diary-item");
  if (!item) return;

  const id = item.dataset.id;

  if (e.target.closest(".diary-delete")) {
    e.stopPropagation();
    deleteDiary(id);
    return;
  }

  openDiaryDetail(id);
});

detailBack.addEventListener("click", closeDetail);
diaryDetailBack.addEventListener("click", closeDiaryDetail);

clearBtn.addEventListener("click", clearCompleted);

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => setFilter(btn.dataset.filter));
});

navBtns.forEach((btn) => {
  btn.addEventListener("click", () => switchMainView(btn.dataset.view));
});

initYearSelect();
switchMainView("todos");