const STORAGE_KEY = "vibe-coding-todos";
const THEME_KEY = "vibe-coding-theme";

// 各篩選條件對應的判斷函式與「清單為空」時的提示文字
const FILTERS = {
  all: { match: () => true, empty: "還沒有任何待辦事項，新增一個吧！" },
  active: { match: (todo) => !todo.completed, empty: "沒有未完成的項目，太棒了！" },
  completed: { match: (todo) => todo.completed, empty: "目前沒有已完成的項目" }
};

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const remainingCount = document.querySelector("#remaining-count");
const message = document.querySelector("#message");
const themeToggle = document.querySelector("#theme-toggle");
const themeIcon = document.querySelector("#theme-icon");
const themeLabel = document.querySelector("#theme-label");
const filterButtons = document.querySelectorAll(".filter-button");
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let todos = loadTodos();
let currentFilter = "all"; // 篩選只存在記憶體，重新整理後回到「全部」

// ===== 深色模式 =====
// 回傳使用者手動儲存的主題；沒有（或值不合法）時回傳 null
function getStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch (error) {
    return null;
  }
}

// 套用主題到 <html>，並同步按鈕的圖示與文字
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeIcon.textContent = isDark ? "☀️" : "🌙";
  themeLabel.textContent = isDark ? "淺色模式" : "深色模式";
}

themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (error) {
    showError("無法儲存主題設定，重新整理後會恢復預設。");
  }
});

// 只有在使用者沒手動選過時，才跟隨系統深淺色的變化
darkQuery.addEventListener("change", (event) => {
  if (getStoredTheme() === null) {
    applyTheme(event.matches ? "dark" : "light");
  }
});

// ===== 篩選 =====
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    renderTodos();
  });
});

function showError(text) {
  message.textContent = text;
}

function loadTodos() {
  try {
    const storedTodos = localStorage.getItem(STORAGE_KEY);
    if (storedTodos === null) {
      return [];
    }

    const parsedTodos = JSON.parse(storedTodos);
    if (!Array.isArray(parsedTodos)) {
      throw new TypeError("待辦資料格式不正確。");
    }

    return parsedTodos.filter((todo) =>
      todo &&
      typeof todo.id === "string" &&
      typeof todo.text === "string" &&
      typeof todo.completed === "boolean"
    );
  } catch (error) {
    showError("無法讀取已儲存的待辦事項，請檢查瀏覽器儲存空間設定。");
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    message.textContent = "";
  } catch (error) {
    showError("無法儲存待辦事項，請檢查瀏覽器儲存空間設定。");
  }
}

function renderTodos() {
  list.replaceChildren();

  // 更新篩選按鈕的選中狀態
  filterButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === currentFilter));
  });

  const filter = FILTERS[currentFilter];
  const visibleTodos = todos.filter(filter.match);

  if (visibleTodos.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent = filter.empty;
    list.append(emptyState);
  } else {
    visibleTodos.forEach((todo) => {
      const item = document.createElement("li");
      item.className = "todo-item";
      if (todo.completed) {
        item.classList.add("is-completed");
      }

      const label = document.createElement("label");
      label.className = "todo-label";

      const checkbox = document.createElement("input");
      checkbox.className = "todo-checkbox";
      checkbox.type = "checkbox";
      checkbox.checked = todo.completed;
      checkbox.setAttribute("aria-label", `標記「${todo.text}」為已完成`);
      checkbox.addEventListener("change", () => {
        todo.completed = checkbox.checked;
        saveTodos();
        renderTodos();
      });

      const text = document.createElement("span");
      text.className = "todo-text";
      text.textContent = todo.text;

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete-button";
      deleteButton.type = "button";
      deleteButton.textContent = "刪除";
      deleteButton.setAttribute("aria-label", `刪除：${todo.text}`);
      deleteButton.addEventListener("click", () => {
        todos = todos.filter((itemToKeep) => itemToKeep.id !== todo.id);
        saveTodos();
        renderTodos();
      });

      label.append(checkbox, text);
      item.append(label, deleteButton);
      list.append(item);
    });
  }

  // 底部數字永遠是整體未完成數，不受篩選影響
  const unfinishedCount = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成：${unfinishedCount} 項`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  todos.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false
  });

  saveTodos();
  renderTodos();
  form.reset();
  input.focus();
});

applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
renderTodos();
