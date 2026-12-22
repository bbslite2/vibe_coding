const STORAGE_KEY = 'openspec-todo-items';

const FILTERS = {
  all: { test: () => true, empty: '還沒有待辦，先新增一個吧' },
  active: { test: (todo) => !todo.completed, empty: '沒有未完成的項目' },
  completed: { test: (todo) => todo.completed, empty: '沒有已完成的項目' },
};

let todos = loadTodos();
let currentFilter = 'all';
let editingId = null;

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const message = document.getElementById('message');
const count = document.getElementById('count');
const clearBtn = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('.filter');

function showMessage(text) {
  message.textContent = text;
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('格式不符');
    return data.filter((t) => t && typeof t.id === 'string' && typeof t.text === 'string');
  } catch (err) {
    setTimeout(() => showMessage('讀取資料失敗，已以空清單繼續'), 0);
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (err) {
    showMessage('儲存失敗，資料可能不會保留');
  }
}

function update() {
  saveTodos();
  renderTodos();
}

function startEdit(id) {
  editingId = id;
  renderTodos();
  const editInput = list.querySelector('.edit-input');
  if (editInput) {
    editInput.focus();
    editInput.select();
  }
}

function finishEdit(id, newText, save) {
  if (save) {
    const text = newText.trim();
    if (!text) {
      showMessage('內容不可為空');
      return;
    }
    const todo = todos.find((t) => t.id === id);
    if (todo) todo.text = text;
  }
  editingId = null;
  showMessage('');
  update();
}

function createItem(todo) {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.completed ? ' completed' : '');

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = todo.completed;
  checkbox.setAttribute('aria-label', '完成');
  checkbox.addEventListener('change', () => {
    todo.completed = checkbox.checked;
    update();
  });
  li.appendChild(checkbox);

  if (editingId === todo.id) {
    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'edit-input';
    editInput.maxLength = 200;
    editInput.value = todo.text;
    editInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') finishEdit(todo.id, editInput.value, true);
      if (e.key === 'Escape') finishEdit(todo.id, '', false);
    });
    li.appendChild(editInput);
  } else {
    const span = document.createElement('span');
    span.className = 'text';
    span.textContent = todo.text;
    span.addEventListener('dblclick', () => startEdit(todo.id));
    li.appendChild(span);
  }

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'delete-btn';
  del.textContent = '刪除';
  del.addEventListener('click', () => {
    todos = todos.filter((t) => t.id !== todo.id);
    update();
  });
  li.appendChild(del);

  return li;
}

function renderTodos() {
  list.textContent = '';
  const visible = todos.filter(FILTERS[currentFilter].test);

  if (visible.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = FILTERS[currentFilter].empty;
    list.appendChild(empty);
  } else {
    visible.forEach((todo) => list.appendChild(createItem(todo)));
  }

  count.textContent = '未完成：' + todos.filter((t) => !t.completed).length + ' 項';
  filterButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === currentFilter);
  });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) {
    showMessage('請輸入內容');
    return;
  }
  todos.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, completed: false });
  input.value = '';
  showMessage('');
  update();
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    editingId = null;
    renderTodos();
  });
});

clearBtn.addEventListener('click', () => {
  todos = todos.filter((t) => !t.completed);
  update();
});

// 主題：儲存鍵與判斷順序（已保存選擇 → 系統設定）必須與 index.html <head> 內嵌 script 一致
const THEME_KEY = 'openspec-todo-theme';
const themeToggle = document.getElementById('theme-toggle');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch (err) {
    return null;
  }
}

// 套用主題並同步按鈕：可見文字顯示點擊後會切換到的主題，aria-label 帶出目前主題
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '淺色' : '深色';
  themeToggle.setAttribute('aria-label', '切換主題，目前為' + (theme === 'dark' ? '深色' : '淺色'));
}

themeToggle.addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (err) {
    // 無法保存時仍保留本次切換
  }
});

// 未手動選擇時跟隨系統設定；已選擇則忽略
darkQuery.addEventListener('change', (e) => {
  if (getSavedTheme()) return;
  applyTheme(e.matches ? 'dark' : 'light');
});

applyTheme(getSavedTheme() || (darkQuery.matches ? 'dark' : 'light'));
renderTodos();
