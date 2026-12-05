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
    return {done: restore(state.done), saved: restore(state.saved), revision: state.revision || {}};
  } catch { return {done: new Set(), saved: new Set(), revision: {}}; }
}
let state = readState();
let view = 'all';
let catalog = [];
let groups = new Map();
let lastAccordionView;
const names = {all:'Practice topics', saved:'Bookmarks', done:'Completed'};
const escapeText = text => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function updateState(group, id, on) {
  state = readState();
  if (group === 'revision') {
    if (on) state.revision[id] = on; else delete state.revision[id];
  } else if (on) state[group].add(id); else state[group].delete(id);
  try {
    localStorage.setItem(key, JSON.stringify({done:[...state.done], saved:[...state.saved], revision:state.revision}));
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

const revisionLabels = {revisit: 'Revisit', visited: 'Can Revisit', revised: 'No Revisit Required'};

function row(p) {
  const title = escapeText(p.title);
  const current = state.revision[p.id] || '';
  const placeholder = current ? '' : '<option value="" selected disabled hidden>Select</option>';
  const options = placeholder + Object.entries(revisionLabels).map(([value, label]) =>
    '<option value="' + value + '"' + (value === current ? ' selected' : '') + '>' + label + '</option>'
  ).join('');
  const revision = '<select class="revision" data-tone="' + current + '" data-revision="' + p.id + '" aria-label="Revision status for ' + title + '">' + options + '</select>';
  const primary = p.platform;
  const level = difficultyStars[p.difficulty];
  const stars = '★'.repeat(level) + '☆'.repeat(4 - level);
  const difficulty = '<span class="difficulty" title="' + escapeText(p.difficulty) + '"><span class="stars" aria-hidden="true">' + stars + '</span> ' + escapeText(p.difficulty) + '</span>';
  const link = (url, text) => '<a class="practice" target="_blank" rel="noopener" href="' + escapeText(url) + '" aria-label="' + text + ' · ' + title + '"><img width="18" height="18" alt="" src="' + platformLogos[text] + '"></a>';
  return '<div class="row"><input type="checkbox" id="p' + p.id + '" data-done="' + p.id + '" ' + (state.done.has(p.id) ? 'checked' : '') + '><label for="p' + p.id + '">' + title + '</label>' + difficulty + link(p.url,primary) + revision + '<button class="save" data-save="' + p.id + '" aria-label="Bookmark ' + title + '" aria-pressed="' + state.saved.has(p.id) + '">' + icon('bookmark') + '</button></div>';
}
function tally(items) { return items.filter(p => state.done.has(p.id)).length + ' / ' + items.length; }
function render() {
  progress();
  const term = byId('search').value.trim().toLowerCase();
  const revisionFilter = byId('revisionFilter').value;
  const hasQuery = !!term || revisionFilter !== 'all';
  const filtered = hasQuery || view !== 'all';
  const context = JSON.stringify([view, term, revisionFilter]);
  const sameView = context === lastAccordionView;
  const openTopic = document.querySelector('.topic[open]')?.dataset.topic;
  const openSections = new Set(Array.from(document.querySelectorAll('.section[open]'), el => el.dataset.section));
  lastAccordionView = context;
  let html = '', matches = 0, index = 0;
  for (const [topic, sections] of groups) {
    index++;
    let body = '', items = [], sectionIndex = 0;
    for (const [section, rows] of sections) {
      const sid = index + '-' + (++sectionIndex);
      const visible = rows.filter(p => (revisionFilter === 'all' || (state.revision[p.id] || '') === revisionFilter) && (view === 'all' || state[view].has(p.id)) && (topic + ' ' + section + ' ' + p.title).toLowerCase().includes(term));
      if (!visible.length) continue;
      items.push(...visible);
      const expandSection = sameView ? openSections.has(sid) : hasQuery && !body;
      body += '<details class="section" name="sections-' + index + '" data-section="' + sid + '" ' + (expandSection ? 'open' : '') + '><summary>' + escapeText(section) + '<span class="count">' + tally(rows) + '</span></summary>' + visible.map(row).join('') + '</details>';
    }
    if (!items.length) continue;
    matches += items.length;
    const expandTopic = sameView ? openTopic === String(index) : hasQuery && !html;
    html += '<details class="topic" name="practice-topics" data-topic="' + index + '" ' + (expandTopic ? 'open' : '') + '><summary><span class="num">' + String(index).padStart(2,'0') + '</span>' + escapeText(topic) + '<span class="count">' + tally([...sections.values()].flat()) + '</span></summary>' + body + '</details>';
  }
  const empty = revisionFilter !== 'all' ? 'No questions match this revision filter.' : term ? 'No questions match your search.' : view === 'saved' ? 'Bookmark a question to revisit it here.' : 'Check off a question to see it here.';
  byId('topics').innerHTML = html || '<div class="empty">' + empty + '</div>';
  byId('results').textContent = filtered && matches ? matches + (matches === 1 ? ' matching question' : ' matching questions') : '';
}
byId('topics').addEventListener('click', event => {
  const button = event.target.closest('[data-save]');
  if (button) {
    const id = button.dataset.save;
    updateState('saved', id, !state.saved.has(id));
    render();
    document.querySelector('[data-save="' + id + '"]')?.focus({preventScroll:true});
  }
});
byId('topics').addEventListener('change', event => {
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
  lastAccordionView = undefined;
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
  byId('topicTotal').textContent = groups.size;
  byId('total').textContent = catalog.length;
  render();
}
start().catch(() => byId('topics').textContent = 'The practice sheet could not load. Refresh to try again.');

