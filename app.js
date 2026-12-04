const paths = {
  layers: '<path d="m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  chart: '<path d="M4 4v16h16M8 15v-4m5 4V8m5 7V5"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-4-14-2 18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'
};
function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>';
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const byId = id => document.getElementById(id);
const key = 'himanshu.dsa-desk.v1';
const legacyIds = new Map();
function readState() {
  try {
    const state = JSON.parse(localStorage.getItem(key)) || {};
    const restore = ids => new Set((ids || []).map(id => legacyIds.get(id) || id));
    return {done: restore(state.done), saved: restore(state.saved), revision: state.revision || {}, status: state.status || {}, notes: state.notes || {}};
  } catch { return {done: new Set(), saved: new Set(), revision: {}, status: {}, notes: {}}; }
}
let state = readState();
let view = 'all';
let catalog = [];
let groups = new Map();
const topicOpen = new Set();
const sectionOpen = new Set();
const names = {all:'Practice topics', saved:'Bookmarks', done:'Completed'};
const escapeText = text => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function updateState(group, id, on) {
  state = readState();
  if (group === 'status' || group === 'done') {
    const completed = group === 'status' ? on === 'done' : on;
    if (completed) state.done.add(id); else state.done.delete(id);
    if (group === 'status' && on && !completed) state.status[id] = on;
    else delete state.status[id];
  } else if (group === 'revision' || group === 'notes') {
    if (on) state[group][id] = on; else delete state[group][id];
  } else if (on) state[group].add(id); else state[group].delete(id);
  try {
    localStorage.setItem(key, JSON.stringify({done:[...state.done], saved:[...state.saved], revision:state.revision, status:state.status, notes:state.notes}));
  } catch { document.querySelector('footer span').textContent = 'Browser storage unavailable'; }
}
function progress() {
  const count = catalog.filter(p => state.done.has(p.id)).length;
  const percent = catalog.length ? Math.round(1000 * count / catalog.length) / 10 : 0;
  byId('progress').value = percent;
  byId('progress').setAttribute('aria-label', 'Overall completion');
  byId('pct').textContent = percent + '%';
  byId('ratio').innerHTML = '<b>' + count + '</b> / ' + catalog.length + ' completed';
  byId('doneCount').textContent = count;
  byId('savedCount').textContent = catalog.filter(p => state.saved.has(p.id)).length;
}
const platformLogos = {LeetCode: 'leetcode.svg', GeeksforGeeks: 'geeksforgeeks.svg'};
const difficultyStars = {Basic: 1, Easy: 2, Medium: 3, Hard: 4};

const revisionLabels = {'': 'Not Attempted', revisit: 'Revisit', visited: 'Can Revisit', revised: 'No Revisit Required'};
const statusLabels = {'': 'Not Attempted', tried: "Tried (couldn't think of logic)", logic: "Logic Done (couldn't code)", code: 'Code Done (but has error)', done: 'Done'};

function trackingSelect(field, caption, labels, selected, id) {
  const options = Object.entries(labels).map(([value, label]) =>
    '<option value="' + value + '"' + (value === selected ? ' selected' : '') + '>' + escapeText(label) + '</option>'
  ).join('');
  return '<label class="field"><span>' + caption + '</span><select data-' + field + '="' + id + '" data-tone="' + selected + '">' + options + '</select></label>';
}

function row(p) {
  const title = escapeText(p.title);
  const status = trackingSelect('status', 'Status', statusLabels, state.done.has(p.id) ? 'done' : state.status[p.id] || '', p.id);
  const revisit = trackingSelect('revision', 'Revisit', revisionLabels, state.revision[p.id] || '', p.id);
  const notes = '<label class="field"><span>Notes</span><textarea rows="1" data-notes="' + p.id + '">' + escapeText(state.notes[p.id] || '') + '</textarea></label>';
  const primary = p.platform;
  const level = difficultyStars[p.difficulty];
  const stars = '★'.repeat(level) + '☆'.repeat(4 - level);
  const difficulty = '<span class="difficulty" title="' + escapeText(p.difficulty) + '"><span class="stars" aria-hidden="true">' + stars + '</span> ' + escapeText(p.difficulty) + '</span>';
  const link = (url, text) => '<a class="practice" target="_blank" rel="noopener" href="' + escapeText(url) + '" aria-label="' + text + ' · ' + title + '"><img width="18" height="18" alt="" src="' + platformLogos[text] + '"></a>';
  return '<div class="row"><input type="checkbox" id="p' + p.id + '" data-done="' + p.id + '" ' + (state.done.has(p.id) ? 'checked' : '') + '><label for="p' + p.id + '">' + title + '</label>' + difficulty + link(p.url,primary) + '<button class="save" data-save="' + p.id + '" aria-label="Bookmark ' + title + '" aria-pressed="' + state.saved.has(p.id) + '">' + icon('bookmark') + '</button><div class="tracking">' + status + notes + revisit + '</div></div>';
}
function tally(items) { return items.filter(p => state.done.has(p.id)).length + ' / ' + items.length; }
function render() {
  progress();
  const term = byId('search').value.trim().toLowerCase();
  const revisionFilter = byId('revisionFilter').value;
  const filtered = !!term || view !== 'all' || revisionFilter !== 'all';
  let html = '', matches = 0, index = 0;
  for (const [topic, sections] of groups) {
    index++;
    let body = '', items = [], sectionIndex = 0;
    for (const [section, rows] of sections) {
      const sid = index + '-' + (++sectionIndex);
      const visible = rows.filter(p => (revisionFilter === 'all' || (state.revision[p.id] || '') === revisionFilter) && (view === 'all' || state[view].has(p.id)) && (topic + ' ' + section + ' ' + p.title).toLowerCase().includes(term));
      if (!visible.length) continue;
      items.push(...visible);
      body += '<details class="section" data-section="' + sid + '" ' + (filtered || sectionOpen.has(sid) ? 'open' : '') + '><summary>' + escapeText(section) + '<span class="count">' + tally(rows) + '</span></summary>' + visible.map(row).join('') + '</details>';
    }
    if (!items.length) continue;
    matches += items.length;
    html += '<details class="topic" data-topic="' + index + '" ' + (filtered || topicOpen.has(String(index)) ? 'open' : '') + '><summary><span class="num">' + String(index).padStart(2,'0') + '</span>' + escapeText(topic) + '<span class="count">' + tally([...sections.values()].flat()) + '</span></summary>' + body + '</details>';
  }
  const empty = revisionFilter !== 'all' ? 'No questions match this revision filter.' : term ? 'No questions match your search.' : view === 'saved' ? 'Bookmark a question to revisit it here.' : 'Check off a question to see it here.';
  byId('topics').innerHTML = html || '<div class="empty">' + empty + '</div>';
  byId('results').textContent = filtered && matches ? matches + (matches === 1 ? ' matching question' : ' matching questions') : '';
}
byId('topics').addEventListener('click', event => {
  const summary = event.target.closest('summary');
  if (summary && view === 'all' && byId('revisionFilter').value === 'all' && !byId('search').value.trim()) {
    const el = summary.parentElement;
    const set = el.dataset.topic ? topicOpen : sectionOpen;
    const id = el.dataset.topic || el.dataset.section;
    if (el.open) set.delete(id); else set.add(id);
  }
  const button = event.target.closest('[data-save]');
  if (button) {
    const id = button.dataset.save;
    updateState('saved', id, !state.saved.has(id));
    render();
    document.querySelector('[data-save="' + id + '"]')?.focus({preventScroll:true});
  }
});
byId('topics').addEventListener('input', event => {
  if (event.target.dataset.notes) updateState('notes', event.target.dataset.notes, event.target.value);
});
byId('topics').addEventListener('change', event => {
  const statusId = event.target.dataset.status;
  if (statusId) {
    updateState('status', statusId, event.target.value);
    render();
    document.querySelector('[data-status="' + statusId + '"]')?.focus({preventScroll:true});
    return;
  }
  const revisionId = event.target.dataset.revision;
  if (revisionId) {
    updateState('revision', revisionId, event.target.value);
    render();
    const select = document.querySelector('[data-revision="' + revisionId + '"]');
    (select || byId('revisionFilter')).focus({preventScroll:true});
    return;
  }
  const id = event.target.dataset.done;
  if (!id) return;
  updateState('done', id, event.target.checked);
  render();
  byId('p' + id)?.focus({preventScroll:true});
});
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
  view = button.dataset.view;
  document.querySelectorAll('[data-view]').forEach(el => {
    el.classList.toggle('active', el === button);
    el.setAttribute('aria-pressed', String(el === button));
  });
  byId('viewTitle').textContent = names[view];
  byId('crumb').textContent = view === 'all' ? 'Practice sheet' : names[view];
  byId('search').value = '';
  byId('revisionFilter').value = 'all';
  render();
}));
byId('revisionFilter').addEventListener('change', render);
byId('search').addEventListener('input', render);
window.addEventListener('storage', e => { if (!e.key || e.key === key) { state = readState(); render(); } });
async function start() {
  const response = await fetch('catalog.json');
  if (!response.ok) throw Error('Catalog unavailable');
  catalog = await response.json();
  for (const p of catalog) {
    p.id = encodeURIComponent(p.id);
    for (const previous of p.previousIds || []) legacyIds.set(encodeURIComponent(previous), p.id);
    if (!groups.has(p.topic)) groups.set(p.topic, new Map());
    const sections = groups.get(p.topic);
    if (!sections.has(p.section)) sections.set(p.section, []);
    sections.get(p.section).push(p);
  }
  state = readState();
  topicOpen.add('1');
  sectionOpen.add('1-1');
  byId('topicTotal').textContent = groups.size;
  byId('total').textContent = catalog.length;
  render();
}
start().catch(() => byId('topics').textContent = 'The practice sheet could not load. Refresh to try again.');

