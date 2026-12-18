'use strict';

const SORT_KEY = 'courseshare.sort';   // the only thing kept in browser storage
const $ = id => document.getElementById(id);
const token = document.querySelector('meta[name="csrf-token"]').content;
const form = $('share-form'), filters = $('filter-form'), list = $('materials');
const submitBtn = $('submit-btn'), cancelBtn = $('cancel-btn');

let editingId = null;
let request = null;     // the list request in progress, so older ones can be cancelled
let searchTimer;

async function api(query = '', { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (method !== 'GET') headers['X-CSRF-Token'] = token;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch('api.php' + query, { method, headers, signal, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const err = new Error(data?.error || 'The server did not respond correctly.');
    err.fields = data?.fields;
    throw err;
  }
  return data;
}

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;   // user text is never parsed as HTML
  if (cls) node.className = cls;
  return node;
}

function button(text, cls, onClick, label) {
  const b = el('button', text, cls);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  return b;
}

function card(m) {
  const li = el('li', undefined, 'card');
  const meta = el('div', undefined, 'meta');
  meta.append(el('span', m.course, 'badge'), el('span', m.type, 'badge type'));
  if (m.week) meta.append(el('span', 'Week ' + m.week, 'badge'));
  li.append(el('h3', m.title), meta);
  if (m.desc) li.append(el('p', m.desc));
  li.append(el('p', `Shared by ${m.author} on ${m.created}${m.mine ? ' (you)' : ''}`));

  const actions = el('div', undefined, 'actions');
  const link = el('a', 'Open material', 'open');
  link.href = /^https?:\/\//i.test(m.url) ? m.url : '#';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const helpful = button(`Helpful (${m.helpful})`, 'helpful', () => toggleHelpful(m.id, helpful));
  helpful.setAttribute('aria-pressed', String(m.marked));
  actions.append(link, helpful);
  if (m.mine) {
    actions.append(
      button('Edit', 'secondary', () => startEdit(m.id), `Edit ${m.title}`),
      button('Delete', 'danger', () => remove(m), `Delete ${m.title}`));
  }
  li.append(actions);
  return li;
}

function showState(text, isError = false) {
  const box = $('load-state');
  box.textContent = text;
  box.classList.toggle('error', isError);
}

function showSummary(s) {
  const rows = [['Total materials', s.total], ['Courses covered', s.courses],
                ['Avg. helpful votes', s.average.toFixed(1)], ['Most active course', s.top]];
  $('stats').replaceChildren(...rows.map(([name, value]) => {
    const box = el('div');
    box.append(el('dt', name), el('dd', String(value)));
    return box;
  }));
}

function showCourses(courses) {
  const select = $('f-course'), current = select.value;
  select.replaceChildren(new Option('All courses', ''), ...courses.map(c => new Option(c, c)));
  select.value = courses.includes(current) ? current : '';
  return current !== select.value;   // true if the chosen course has disappeared
}

async function load() {
  request?.abort();
  const mine = request = new AbortController();
  showState('Loading materials…');
  $('empty').hidden = true;
  try {
    const query = new URLSearchParams(new FormData(filters));
    const data = await api('?' + query, { signal: mine.signal });
    if (showCourses(data.courses)) return load();
    list.replaceChildren(...data.materials.map(card));
    $('empty').hidden = data.materials.length > 0;
    $('result-count').textContent = `Showing ${data.materials.length} of ${data.summary.total} materials`;
    showSummary(data.summary);
    showState('');
  } catch (err) {
    if (err.name === 'AbortError') return;
    list.replaceChildren();
    $('result-count').textContent = '';
    showState(`Could not load materials. ${err.message} `, true);
    $('load-state').append(button('Try again', 'secondary', load));
  }
}

function say(text, kind = '') {
  $('form-msg').textContent = text;
  $('form-msg').className = kind;
}

function clearFieldErrors() {
  form.querySelectorAll('[aria-invalid]').forEach(f => f.removeAttribute('aria-invalid'));
}

function updateCount() {
  $('desc-count').textContent = `${form.elements.desc.value.length} / 200`;
}

function stopEditing() {
  editingId = null;
  form.reset();
  clearFieldErrors();
  updateCount();
  $('share-h').textContent = 'Share a material';
  submitBtn.textContent = 'Share material';
  cancelBtn.hidden = true;
}

async function startEdit(id) {
  try {
    const { material } = await api(`?id=${id}`);
    stopEditing();
    editingId = id;
    for (const name of ['title', 'course', 'type', 'week', 'url', 'author', 'desc']) {
      form.elements[name].value = material[name] ?? '';
    }
    updateCount();
    say('');
    $('share-h').textContent = 'Edit your material';
    submitBtn.textContent = 'Save changes';
    cancelBtn.hidden = false;
    form.elements.title.focus();
  } catch (err) {
    showState(err.message, true);
  }
}

async function remove(m) {
  if (!confirm(`Delete "${m.title}"?`)) return;
  try {
    await api(`?id=${m.id}`, { method: 'DELETE' });
    if (editingId === m.id) stopEditing();
    await load();
    say('Material deleted.', 'ok');
  } catch (err) {
    showState(err.message, true);
  }
}

async function toggleHelpful(id, btn) {
  if (btn.dataset.busy) return;
  btn.dataset.busy = '1';
  try {
    const { material, summary } = await api(`?action=helpful&id=${id}`, { method: 'POST' });
    btn.textContent = `Helpful (${material.helpful})`;   // update in place so focus stays here
    btn.setAttribute('aria-pressed', String(material.marked));
    showSummary(summary);
    showState('');
  } catch (err) {
    showState(err.message, true);
  } finally {
    delete btn.dataset.busy;
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  clearFieldErrors();
  const editing = editingId !== null;
  const body = Object.fromEntries(new FormData(form));
  submitBtn.disabled = true;
  say(editing ? 'Saving…' : 'Sharing…');
  try {
    await api(editing ? `?id=${editingId}` : '', { method: editing ? 'PUT' : 'POST', body });
    stopEditing();
    if (!editing) filters.reset();   // so the new item is visible
    await load();
    say(editing ? 'Changes saved.' : 'Material shared! It now appears on the board.', 'ok');
  } catch (err) {
    const names = Object.keys(err.fields || {});
    names.forEach(n => form.elements[n]?.setAttribute('aria-invalid', 'true'));
    say([err.message, ...Object.values(err.fields || {})].join(' '), 'error');
    form.elements[names[0]]?.focus();
  } finally {
    submitBtn.disabled = false;
  }
});

form.addEventListener('invalid', () => say('Please fix the highlighted fields.', 'error'), true);
form.elements.desc.addEventListener('input', updateCount);
cancelBtn.addEventListener('click', () => { stopEditing(); say(''); });

filters.addEventListener('input', event => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(load, event.target.id === 'q' ? 250 : 0);
});
filters.addEventListener('reset', () => setTimeout(load, 0));
filters.addEventListener('submit', event => event.preventDefault());
$('f-sort').addEventListener('change', event => localStorage.setItem(SORT_KEY, event.target.value));

const savedSort = localStorage.getItem(SORT_KEY);
const savedOption = [...$('f-sort').options].find(o => o.value === savedSort);
if (savedOption) savedOption.defaultSelected = savedOption.selected = true;   // survives "Clear filters"
load();
