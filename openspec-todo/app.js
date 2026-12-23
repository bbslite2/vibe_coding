const STORAGE_KEY = 'openspec-todo-items';

const FILTERS = {
  all: { test: () => true, empty: '還沒有待辦，先新增一個吧' },
  active: { test: (todo) => !todo.completed, empty: '沒有未完成的項目' },
  completed: { test: (todo) => todo.completed, empty: '沒有已完成的項目' },
};

const NOTE_MAX = 200;
const REMIND_HOUR = 9;
const NOTIFY_ASKED_KEY = 'openspec-todo-notify-asked';

let todos = loadTodos();
let currentFilter = 'all';
let editingId = null;
let dateEditId = null;

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const message = document.getElementById('message');
const count = document.getElementById('count');
const clearBtn = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('.filter');
const todoDate = document.getElementById('todo-date');
const remindersBox = document.getElementById('reminders');

// 日期一律用本地時間的 YYYY-MM-DD 字串，避免時區換算讓日期跳一天
function formatDate(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + m + '-' + d;
}

// 每次使用時重新計算「明天」，跨午夜開著頁面也正確
function getTomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatDate(d);
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

// 新日期必須是合法日期且最早明天（字串比較在 YYYY-MM-DD 格式下等同日期比較）
function isAllowedNewDate(value) {
  return isValidDateString(value) && value >= getTomorrow();
}

// 待回答：未完成、有日期，且現在已到該日 09:00
function isPending(todo, now) {
  if (todo.completed || !todo.dueDate) return false;
  const [y, m, d] = todo.dueDate.split('-').map(Number);
  return now >= new Date(y, m - 1, d, REMIND_HOUR, 0, 0);
}

function showMessage(text) {
  message.textContent = text;
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('格式不符');
    return data
      .filter((t) => t && typeof t.id === 'string' && typeof t.text === 'string')
      .map((t) => {
        // 不合法的日期視為無日期，備註截至上限
        if (!isValidDateString(t.dueDate)) delete t.dueDate;
        if (typeof t.note === 'string' && t.note) t.note = t.note.slice(0, NOTE_MAX);
        else delete t.note;
        return t;
      });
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
  renderReminders();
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

function maybeAskNotifyPermission() {
  try {
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    if (localStorage.getItem(NOTIFY_ASKED_KEY)) return;
    localStorage.setItem(NOTIFY_ASKED_KEY, '1');
    Notification.requestPermission();
  } catch (err) {
    // 不支援或無法保存時靜默略過
  }
}

function saveDate(todo, value) {
  if (!isAllowedNewDate(value)) {
    showMessage('日期最早從明天起');
    return;
  }
  todo.dueDate = value;
  dateEditId = null;
  showMessage('');
  maybeAskNotifyPermission();
  update();
}

function createDateEditor(todo) {
  const box = document.createElement('div');
  box.className = 'date-editor';

  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.min = getTomorrow();
  dateInput.value = todo.dueDate || '';
  dateInput.setAttribute('aria-label', '到期日期');
  box.appendChild(dateInput);

  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = '儲存';
  save.addEventListener('click', () => saveDate(todo, dateInput.value));
  box.appendChild(save);

  if (todo.dueDate) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '移除日期';
    remove.addEventListener('click', () => {
      delete todo.dueDate;
      dateEditId = null;
      showMessage('');
      update();
    });
    box.appendChild(remove);
  }

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = '取消';
  cancel.addEventListener('click', () => {
    dateEditId = null;
    showMessage('');
    renderTodos();
  });
  box.appendChild(cancel);

  return box;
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

  const main = document.createElement('div');
  main.className = 'item-main';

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
    main.appendChild(editInput);
  } else {
    const span = document.createElement('span');
    span.className = 'text';
    span.textContent = todo.text;
    span.addEventListener('dblclick', () => startEdit(todo.id));
    main.appendChild(span);
  }

  if (todo.note) {
    const noteEl = document.createElement('span');
    noteEl.className = 'todo-note';
    noteEl.textContent = '結果：' + todo.note;
    main.appendChild(noteEl);
  }
  if (todo.dueDate) {
    const due = document.createElement('span');
    due.className = 'todo-due';
    due.textContent = '到期：' + todo.dueDate;
    main.appendChild(due);
  }
  if (dateEditId === todo.id) main.appendChild(createDateEditor(todo));
  li.appendChild(main);

  const dateBtn = document.createElement('button');
  dateBtn.type = 'button';
  dateBtn.className = 'date-btn';
  dateBtn.textContent = todo.dueDate ? '改日期' : '設日期';
  dateBtn.addEventListener('click', () => {
    dateEditId = dateEditId === todo.id ? null : todo.id;
    renderTodos();
    const dateInput = list.querySelector('.date-editor input');
    if (dateInput) dateInput.focus();
  });
  li.appendChild(dateBtn);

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

todoDate.addEventListener('focus', () => {
  todoDate.min = getTomorrow();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) {
    showMessage('請輸入內容');
    return;
  }
  const dueDate = todoDate.value;
  if (dueDate && !isAllowedNewDate(dueDate)) {
    showMessage('日期最早從明天起');
    return;
  }
  const todo = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, completed: false };
  if (dueDate) {
    todo.dueDate = dueDate;
    maybeAskNotifyPermission();
  }
  todos.push(todo);
  input.value = '';
  todoDate.value = '';
  showMessage('');
  update();
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    editingId = null;
    dateEditId = null;
    renderTodos();
  });
});

clearBtn.addEventListener('click', () => {
  todos = todos.filter((t) => !t.completed);
  update();
});

// 提醒區：每個待回答的待辦對應一個元素，以 id 對應；只增減元素，不整份重繪，
// 這樣定時檢查不會洗掉使用者正在輸入的備註
const reminderEls = new Map();
const notifiedKeys = new Set();

function finishReminder(todo, apply) {
  const noteInput = reminderEls.get(todo.id).querySelector('.reminder-note');
  const note = noteInput.value.trim();
  if (note) todo.note = note.slice(0, NOTE_MAX);
  if (!apply()) return;
  showMessage('');
  update();
}

function createReminder(todo) {
  const box = document.createElement('div');
  box.className = 'reminder';
  box.setAttribute('role', 'group');

  const title = document.createElement('p');
  title.className = 'reminder-title';
  box.appendChild(title);

  const noteInput = document.createElement('input');
  noteInput.type = 'text';
  noteInput.className = 'reminder-note';
  noteInput.maxLength = NOTE_MAX;
  noteInput.placeholder = '結果備註（選填）';
  noteInput.setAttribute('aria-label', '結果備註');
  box.appendChild(noteInput);

  const actions = document.createElement('div');
  actions.className = 'reminder-actions';

  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.textContent = '已完成';
  doneBtn.addEventListener('click', () => {
    finishReminder(todo, () => {
      todo.completed = true;
      return true;
    });
  });
  actions.appendChild(doneBtn);

  const notYetBtn = document.createElement('button');
  notYetBtn.type = 'button';
  notYetBtn.textContent = '還沒';
  actions.appendChild(notYetBtn);
  box.appendChild(actions);

  const resched = document.createElement('div');
  resched.className = 'reminder-resched';
  resched.hidden = true;

  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.setAttribute('aria-label', '新的到期日期');
  resched.appendChild(dateInput);

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.textContent = '確認';
  confirmBtn.addEventListener('click', () => {
    if (!isAllowedNewDate(dateInput.value)) {
      showMessage('請選擇明天或之後的新日期');
      return;
    }
    finishReminder(todo, () => {
      todo.dueDate = dateInput.value;
      return true;
    });
  });
  resched.appendChild(confirmBtn);

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.textContent = '取消';
  cancelBtn.addEventListener('click', () => {
    resched.hidden = true;
    actions.hidden = false;
    showMessage('');
  });
  resched.appendChild(cancelBtn);

  const stopBtn = document.createElement('button');
  stopBtn.type = 'button';
  stopBtn.textContent = '不再提醒';
  stopBtn.addEventListener('click', () => {
    finishReminder(todo, () => {
      delete todo.dueDate;
      return true;
    });
  });
  resched.appendChild(stopBtn);
  box.appendChild(resched);

  notYetBtn.addEventListener('click', () => {
    dateInput.min = getTomorrow();
    dateInput.value = '';
    actions.hidden = true;
    resched.hidden = false;
    dateInput.focus();
  });

  return box;
}

function sendNotification(todo) {
  const key = todo.id + '|' + todo.dueDate;
  if (notifiedKeys.has(key)) return;
  notifiedKeys.add(key);
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('待辦到期', { body: todo.text });
    }
  } catch (err) {
    // 通知失敗時靜默，頁面內提醒仍在
  }
}

function renderReminders() {
  const now = new Date();
  const pending = todos
    .filter((t) => isPending(t, now))
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  const ids = new Set(pending.map((t) => t.id));

  reminderEls.forEach((el, id) => {
    if (!ids.has(id)) {
      el.remove();
      reminderEls.delete(id);
    }
  });
  pending.forEach((todo) => {
    let el = reminderEls.get(todo.id);
    if (!el) {
      el = createReminder(todo);
      reminderEls.set(todo.id, el);
      remindersBox.appendChild(el);
    }
    el.querySelector('.reminder-title').textContent = '「' + todo.text + '」已到期（' + todo.dueDate + '），完成了嗎？';
    sendNotification(todo);
  });
  remindersBox.hidden = pending.length === 0;
}

// 頁面開著時定時檢查，到 09:00 後新增的待回答項目會自動出現
setInterval(renderReminders, 30000);

// 主題：儲存鍵與判斷規則（偏好 light / dark / system，無值或不認得一律視為 system）必須與 index.html <head> 內嵌 script 一致
const THEME_KEY = 'openspec-todo-theme';
const themeRadios = document.querySelectorAll('input[name="theme"]');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let themePreference = getThemePreference();

function getThemePreference() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch (err) {
    return 'system';
  }
}

// 偏好換算成實際主題（只有 light / dark）
function resolveTheme(preference) {
  if (preference === 'system') return darkQuery.matches ? 'dark' : 'light';
  return preference;
}

// 套用偏好：寫入 data-theme 並同步 radio 選中狀態
function applyTheme() {
  document.documentElement.setAttribute('data-theme', resolveTheme(themePreference));
  themeRadios.forEach((radio) => {
    radio.checked = radio.value === themePreference;
  });
}

themeRadios.forEach((radio) => {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    themePreference = radio.value;
    applyTheme();
    try {
      localStorage.setItem(THEME_KEY, themePreference);
    } catch (err) {
      // 無法保存時仍保留本次選擇
    }
  });
});

// 僅在偏好為跟隨系統時隨系統設定更新
darkQuery.addEventListener('change', () => {
  if (themePreference === 'system') applyTheme();
});

applyTheme();
renderTodos();
renderReminders();
