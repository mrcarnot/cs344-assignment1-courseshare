'use strict';

const STORE_KEY = 'courseshare.materials.v1';
const HELPFUL_KEY = 'courseshare.helpful.v1';

// Seven student-created sample records
const SAMPLE = [
  {id:1,title:'Week 3 HTML Forms Notes',course:'CS344',type:'Notes',week:3,url:'https://example.com/cs344-forms',author:'Ayesha',desc:'Summary of form elements and validation attributes.',helpful:7,created:'2026-10-02'},
  {id:2,title:'CSS Flexbox vs Grid Slides',course:'CS344',type:'Slides',week:4,url:'https://example.com/cs344-layout',author:'Bilal',desc:'Lecture slides with layout diagrams.',helpful:5,created:'2026-10-09'},
  {id:3,title:'Data Structures Midterm 2025',course:'CS201',type:'Past paper',week:8,url:'https://example.com/cs201-mid',author:'Hamza',desc:'Last year midterm with my own solutions.',helpful:12,created:'2026-10-11'},
  {id:4,title:'Linear Algebra Cheat Sheet',course:'MT210',type:'Notes',week:6,url:'https://example.com/mt210-sheet',author:'Sana',desc:'One-page formula sheet for eigenvalues and matrices.',helpful:9,created:'2026-10-05'},
  {id:5,title:'Recursion Visualiser (link)',course:'CS201',type:'Link',week:5,url:'https://example.com/recursion-vis',author:'Usman',desc:'Interactive site to step through recursive calls.',helpful:3,created:'2026-10-14'},
  {id:6,title:'Operating Systems Scheduling Slides',course:'CS310',type:'Slides',week:7,url:'https://example.com/cs310-sched',author:'Fatima',desc:'FCFS, SJF and Round Robin worked examples.',helpful:6,created:'2026-10-16'},
  {id:7,title:'Database Normalisation Notes',course:'CS320',type:'Notes',week:9,url:'https://example.com/cs320-norm',author:'Zain',desc:'1NF to BCNF with examples.',helpful:4,created:'2026-10-18'}
];

const $ = id => document.getElementById(id);
const list = $('materials'), empty = $('empty'), count = $('result-count');
const form = $('share-form'), msg = $('form-msg');

function readJSON(key, fallback){
  try{
    const v = JSON.parse(localStorage.getItem(key));
    return v === null ? fallback : v;
  }catch(e){ return fallback; }   // corrupted storage: use fallback
}

let materials = readJSON(STORE_KEY, null);
if(!Array.isArray(materials) || !materials.length) materials = SAMPLE.map(m => ({...m}));
const helpfulMarked = new Set(readJSON(HELPFUL_KEY, []));

function save(){
  localStorage.setItem(STORE_KEY, JSON.stringify(materials));
  localStorage.setItem(HELPFUL_KEY, JSON.stringify([...helpfulMarked]));
}
const normCourse = c => c.replace(/[\s-]/g, '').toUpperCase();

/* ---------- Interaction 1: filter / search / sort ---------- */
function getFiltered(){
  const q = $('q').value.trim().toLowerCase();
  const course = $('f-course').value, type = $('f-type').value, sort = $('f-sort').value;
  const out = materials.filter(m =>
    (!course || m.course === course) &&
    (!type || m.type === type) &&
    (!q || (m.title + ' ' + m.desc).toLowerCase().includes(q)));
  if(sort === 'helpful') out.sort((a, b) => b.helpful - a.helpful);
  else if(sort === 'title') out.sort((a, b) => a.title.localeCompare(b.title));
  else out.sort((a, b) => b.created.localeCompare(a.created) || b.id - a.id);
  return out;
}

function el(tag, text, cls){
  const e = document.createElement(tag);
  if(text !== undefined) e.textContent = text;   // textContent => user text is never parsed as HTML
  if(cls) e.className = cls;
  return e;
}
function safeUrl(u){ return /^https?:\/\//i.test(u) ? u : '#'; }

function card(m){
  const li = el('li', undefined, 'card');
  li.appendChild(el('h3', m.title));
  const meta = el('div', undefined, 'meta');
  meta.append(el('span', m.course, 'badge'), el('span', m.type, 'badge type'));
  if(m.week) meta.appendChild(el('span', 'Week ' + m.week, 'badge'));
  li.appendChild(meta);
  if(m.desc) li.appendChild(el('p', m.desc));
  li.appendChild(el('p', `Shared by ${m.author} on ${m.created}`));
  const act = el('div', undefined, 'actions');
  const a = el('a', 'Open material', 'open');
  a.href = safeUrl(m.url); a.target = '_blank'; a.rel = 'noopener noreferrer';
  const b = el('button', `Helpful (${m.helpful})`, 'helpful');
  b.type = 'button';
  b.setAttribute('aria-pressed', String(helpfulMarked.has(m.id)));
  b.addEventListener('click', () => toggleHelpful(m.id));
  act.append(a, b);
  li.appendChild(act);
  return li;
}

function toggleHelpful(id){
  const m = materials.find(x => x.id === id);
  if(!m) return;
  if(helpfulMarked.has(id)){ helpfulMarked.delete(id); m.helpful = Math.max(0, m.helpful - 1); }
  else { helpfulMarked.add(id); m.helpful++; }
  save(); render();
}

function fillCourseOptions(){
  const sel = $('f-course'), cur = sel.value;
  const courses = [...new Set(materials.map(m => m.course))].sort();
  sel.replaceChildren(new Option('All courses', ''), ...courses.map(c => new Option(c, c)));
  sel.value = courses.includes(cur) ? cur : '';
}

/* ---------- Summary calculation ---------- */
function renderStats(){
  const total = materials.length;
  const helpfulSum = materials.reduce((s, m) => s + m.helpful, 0);
  const perCourse = {};
  materials.forEach(m => { perCourse[m.course] = (perCourse[m.course] || 0) + 1; });
  const top = Object.entries(perCourse).sort((a, b) => b[1] - a[1])[0];
  const data = [
    ['Total materials', total],
    ['Courses covered', Object.keys(perCourse).length],
    ['Avg. helpful votes', total ? (helpfulSum / total).toFixed(1) : '0.0'],
    ['Most active course', top ? `${top[0]} (${top[1]})` : '—']
  ];
  const dl = $('stats'); dl.replaceChildren();
  data.forEach(([k, v]) => {
    const d = el('div'); d.append(el('dt', k), el('dd', String(v))); dl.appendChild(d);
  });
}

function render(){
  fillCourseOptions();            // first, so the course filter is valid before filtering
  const items = getFiltered();
  list.replaceChildren(...items.map(card));
  empty.hidden = items.length > 0;
  count.textContent = `Showing ${items.length} of ${materials.length} materials`;
  renderStats();
}

/* ---------- Interaction 2: validated sharing with duplicate/conflict check ---------- */
function say(text, kind){ msg.textContent = text; msg.className = kind; }
function updateCount(){ $('desc-count').textContent = `${form.desc.value.length} / 200`; }

form.addEventListener('submit', e => {
  e.preventDefault();
  if(!form.checkValidity()){ form.reportValidity(); say('Please fix the highlighted fields.', 'error'); return; }

  const title = form.title.value.trim(), author = form.author.value.trim();
  if(title.length < 5 || author.length < 2){ say('Title and name cannot be blank or only spaces.', 'error'); return; }

  const course = normCourse(form.course.value);
  const duplicate = materials.some(m => m.course === course && m.title.toLowerCase() === title.toLowerCase());
  if(duplicate){ say(`"${title}" already exists for ${course}. Choose a different title.`, 'error'); return; }

  materials.push({
    id: Math.max(0, ...materials.map(m => m.id)) + 1,
    title, course, type: form.type.value,
    week: form.week.value ? Number(form.week.value) : null,
    url: form.url.value.trim(), author,
    desc: form.desc.value.trim(), helpful: 0,
    created: new Date().toISOString().slice(0, 10)
  });
  save();
  form.reset(); updateCount();
  $('filter-form').reset();       // so the new item is visible
  render();
  say('Material shared! It now appears on the board.', 'ok');
});

form.desc.addEventListener('input', updateCount);

/* filter events */
$('filter-form').addEventListener('input', render);
$('filter-form').addEventListener('change', render);
$('filter-form').addEventListener('reset', () => setTimeout(render, 0));
$('filter-form').addEventListener('submit', e => e.preventDefault());

render();
