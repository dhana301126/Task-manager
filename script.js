const STORAGE_KEY = 'mesmerizing_todos_v1';
let tasks = [];
let filter = 'all';

const listEl = document.getElementById('list');
const newTaskInput = document.getElementById('newTask');
const addBtn = document.getElementById('addBtn');
const addForm = document.getElementById('addForm');
const countRemaining = document.getElementById('countRemaining');
const totalCount = document.getElementById('totalCount');

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
  } catch (e) {
    tasks = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
  listEl.innerHTML = '';
  const visible = tasks.filter(t => filter === 'all' || (filter === 'active' && !t.done) || (filter === 'completed' && t.done));
  visible.forEach(t => {
    const item = document.createElement('div');
    item.className = 'item';
    item.draggable = true;
    item.dataset.id = t.id;

    const cb = document.createElement('div');
    cb.className = 'checkbox' + (t.done ? ' done' : '');
    cb.title = 'Toggle complete';
    cb.innerHTML = '<svg class="checkmark" viewBox="0 0 24 24" width="14" height="14"><path fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M4 12l5 5L20 6"/></svg>';
    cb.addEventListener('click', () => {
      t.done = !t.done;
      save();
      render();
      pulseWhenDone(cb, t.done);
    });

    const title = document.createElement('div');
    title.className = 'title' + (t.done ? ' done' : '');
    title.textContent = t.text;
    title.title = 'Double-click to edit';
    title.addEventListener('dblclick', () => { enableEdit(title, t); });

    const controls = document.createElement('div');
    controls.className = 'controls';
    const del = document.createElement('button');
    del.className = 'control-btn';
    del.innerHTML = '✕';
    del.title = 'Delete';
    del.addEventListener('click', () => {
      tasks = tasks.filter(x => x.id !== t.id);
      save();
      render();
    });
    controls.appendChild(del);

    item.appendChild(cb);
    item.appendChild(title);
    item.appendChild(controls);

    item.addEventListener('dragstart', (e) => {
      item.classList.add('dragging');
      e.dataTransfer.setData('text/plain', t.id);
      setTimeout(() => item.style.display = 'none', 0);
    });

    item.addEventListener('dragend', () => { item.classList.remove('dragging'); item.style.display = 'flex'; });

    listEl.appendChild(item);
  });

  totalCount.textContent = tasks.length;
  countRemaining.textContent = tasks.filter(t => !t.done).length;
}

function addTask(text) {
  if (!text || !text.trim()) return;
  tasks.unshift({ id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), text: text.trim(), done: false });
  save();
  render();
}

addBtn.addEventListener('click', () => { addTask(newTaskInput.value); newTaskInput.value = ''; newTaskInput.focus(); });
addForm.addEventListener('submit', (e) => { e.preventDefault(); addTask(newTaskInput.value); newTaskInput.value = ''; });

function enableEdit(titleEl, task) {
  const input = document.createElement('input');
  input.value = task.text;
  input.className = 'add-input';
  titleEl.replaceWith(input);
  input.focus();
  input.addEventListener('blur', () => { finishEdit(input, task); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); if (e.key === 'Escape') { input.value = task.text; input.blur(); } });
}

function finishEdit(input, task) {
  task.text = input.value.trim() || task.text;
  save();
  render();
}

document.querySelectorAll('.filter-btn').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.filter-btn').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  filter = b.dataset.filter;
  render();
}));

document.getElementById('clearCompleted').addEventListener('click', () => { tasks = tasks.filter(t => !t.done); save(); render(); });

document.getElementById('exportJSON').addEventListener('click', () => {
  const data = JSON.stringify(tasks, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'todos.json';
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('softTheme').addEventListener('click', () => {
  document.documentElement.style.setProperty('--accent', '#9ad3c7');
  document.documentElement.style.setProperty('--accent-2', '#ffd6e0');
  document.documentElement.style.setProperty('--accent-3', '#c6b8ff');
});

document.getElementById('vividTheme').addEventListener('click', () => {
  document.documentElement.style.setProperty('--accent', '#6ee7b7');
  document.documentElement.style.setProperty('--accent-2', '#ff7ab6');
  document.documentElement.style.setProperty('--accent-3', '#9b8cff');
});

listEl.addEventListener('dragover', (e) => {
  e.preventDefault();
  const afterEl = getDragAfterElement(listEl, e.clientY);
  const dragging = document.querySelector('.dragging');
  if (!dragging) return;
  if (afterEl == null) listEl.appendChild(dragging);
  else listEl.insertBefore(dragging, afterEl);
});

listEl.addEventListener('drop', (e) => {
  e.preventDefault();
  const id = e.dataTransfer.getData('text/plain');
  const draggedIndex = tasks.findIndex(t => t.id === id);
  if (draggedIndex === -1) return;
  const orderIds = Array.from(listEl.children).map(ch => ch.dataset.id);
  const newTasks = orderIds.map(id => tasks.find(t => t.id === id)).filter(Boolean);
  tasks = newTasks;
  save();
  render();
});

function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('.item:not(.dragging)')];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) return { offset, element: child };
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function pulseWhenDone(el, done) {
  if (done) {
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.2,1)' });
  }
}

load();
render();

window.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'n' && document.activeElement.tagName !== 'INPUT') { newTaskInput.focus(); e.preventDefault(); } });

// Background animation
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = innerWidth;
let h = canvas.height = innerHeight;

window.addEventListener('resize', () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; initBlobs(); });

const palettes = [
  ['#ffd6e0', '#9ad3c7', '#c6b8ff'],
  ['#ffd8b6', '#c7f0ff', '#e2c3ff'],
  ['#c6f6d5', '#ffd6f0', '#d6e0ff']
];
let currentPalette = palettes[0];
const blobs = [];
const BLOBS = 6;

function rand(min, max) { return Math.random() * (max - min) + min; }

function initBlobs() {
  blobs.length = 0;
  for (let i = 0; i < BLOBS; i++) {
    blobs.push({
      x: rand(0, w), y: rand(0, h),
      vx: rand(-0.25, 0.25), vy: rand(-0.15, 0.15),
      r: rand(Math.max(w, h) * 0.12, Math.max(w, h) * 0.28),
      col: currentPalette[i % currentPalette.length],
      phase: rand(0, Math.PI * 2)
    });
  }
}

initBlobs();

function draw() {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgba(10,12,20,1)');
  g.addColorStop(1, 'rgba(5,8,18,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'lighter';
  blobs.forEach((b, i) => {
    const oscillate = Math.sin(performance.now() * 0.0006 + b.phase) * 0.06 + 1;
    const r = b.r * oscillate;
    const grd = ctx.createRadialGradient(b.x, b.y, r * 0.08, b.x, b.y, r);
    const c = hexToRgba(b.col, 0.95);
    grd.addColorStop(0, c(0.95));
    grd.addColorStop(0.4, c(0.55));
    grd.addColorStop(1, c(0));
    ctx.beginPath();
    ctx.fillStyle = grd;
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fill();

    b.x += b.vx * (1 + 0.25 * Math.sin(performance.now() * 0.0004 + i));
    b.y += b.vy * (1 + 0.25 * Math.cos(performance.now() * 0.0002 + i));

    if (b.x < -r) b.x = w + r;
    if (b.x > w + r) b.x = -r;
    if (b.y < -r) b.y = h + r;
    if (b.y > h + r) b.y = -r;
  });
  requestAnimationFrame(draw);
}

function hexToRgba(hex, alpha) {
  const bigint = parseInt(hex.slice(1), 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return a => `rgba(${r},${g},${b},${a * alpha})`;
}

draw();
