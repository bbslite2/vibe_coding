const STORAGE_KEY = "vibe-coding-todos";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const remainingCount = document.querySelector("#remaining-count");
const message = document.querySelector("#message");

let todos = loadTodos();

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

  if (todos.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent = "還沒有任何待辦事項，新增一個吧！";
    list.append(emptyState);
  } else {
    todos.forEach((todo) => {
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

renderTodos();
