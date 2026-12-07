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
    return {done: restore(state.done), saved: restore(state.saved), revision: state.revision || {}, completedAt: state.completedAt || {}};
  } catch { return {done: new Set(), saved: new Set(), revision: {}, completedAt: {}}; }
}
let state = readState();
let view = 'all';
let catalog = [];
let groups = new Map();
let lastAccordionView;
const names = {all:'Practice topics', saved:'Bookmarks', done:'Completed', roadmap:'Study roadmap', dashboard:'Practice dashboard'};
const escapeText = text => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function updateState(group, id, on) {
  state = readState();
  if (group === 'done') {
    if (on) state.completedAt[id] ??= new Date().toISOString();
    else delete state.completedAt[id];
  }
  if (group === 'revision') {
    if (on) state.revision[id] = on; else delete state.revision[id];
  } else if (on) state[group].add(id); else state[group].delete(id);
  try {
    localStorage.setItem(key, JSON.stringify({done:[...state.done], saved:[...state.saved], revision:state.revision, completedAt:state.completedAt}));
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
  const containerHint = p.container
    ? '<small class="container-hint"><code>' + escapeText(p.container) + '</code> ' + escapeText(p.exercise) + '</small>'
    : '';
  const primary = p.platform;
  const level = difficultyStars[p.difficulty];
  const stars = '\u2605'.repeat(level) + '\u2606'.repeat(4 - level);
  const difficulty = '<span class="difficulty" title="' + escapeText(p.difficulty) + '"><span class="stars" aria-hidden="true">' + stars + '</span> ' + escapeText(p.difficulty) + '</span>';
  const link = (url, text) => '<a class="practice" target="_blank" rel="noopener" href="' + escapeText(url) + '" aria-label="' + text + ' Â· ' + title + '"><img width="18" height="18" alt="" src="' + platformLogos[text] + '"></a>';
  return '<div class="row"><input type="checkbox" id="p' + p.id + '" data-done="' + p.id + '" ' + (state.done.has(p.id) ? 'checked' : '') + '><label for="p' + p.id + '">' + title + containerHint + '</label>' + difficulty + link(p.url,primary) + revision + '<button class="save" data-save="' + p.id + '" aria-label="Bookmark ' + title + '" aria-pressed="' + state.saved.has(p.id) + '">' + icon('bookmark') + '</button></div>';
}
const inTopic = (...names) => p => names.includes(p.topic);
const inSection = (topic, pattern) => p => p.topic === topic && pattern.test(p.section);
const phases = [
  [
    ['Arrays', inTopic('Arrays'), 'Trace indices on a small input. Check where an in-place write might overwrite a value you still need.'],
    ['Strings', inTopic('Strings (Basic and Medium)', 'Strings (Advanced Algo)'), 'Compare characters and their counts. Decide whether their order matters.'],
    ['Hashing', inTopic('Hashing'), 'Look for repeated membership or frequency checks. Write down the key and the value you need for each lookup.'],
    ['Two pointers', inSection('Sliding Window / 2 Pointer', /two pointers/i), 'On sorted input, test which pointer can move without skipping a valid pair.'],
    ['Prefix sums', inSection('Arrays', /prefix sum/i), 'For repeated range sums, store a running total. A range sum is the difference between two prefix totals.'],
    ['Kadane and subarrays', inSection('Arrays', /kadane/i), 'For a best contiguous sum, track the best answer ending here. Decide whether to extend the previous segment or start over.'],
    ['Sliding window', inSection('Sliding Window / 2 Pointer', /window/i), 'For a contiguous range, identify what enters and leaves. Decide whether its length is fixed or must change to restore a constraint.'],
    ['Searching and binary search', inTopic('Binary Search'), 'Find a sorted range or a monotone yes/no test. Trace both boundaries when the answer is at an endpoint.'],
    ['Stacks', inSection('Stack / Queues', /stack|parenthe|infix|^implementation$/i), 'Use the most recent unresolved item for nesting or next-greater questions. Trace the push and pop order.'],
    ['Queues and deques', inSection('Stack / Queues', /queue|deque/i), 'Use FIFO for arrival order. For a window maximum, track which candidates can be discarded from each end.'],
    ['Linked lists', inTopic('Linked-List'), 'Draw the links before changing them. On a circular list, trace the stopping condition for one node and two nodes.'],
    ['Trees', inTopic('Binary Trees','Binary Search Trees'), 'Choose level order for layers, or depth first when each subtree must return a result.']
  ],
  [
    ['Recursion', inTopic('Recursion'), 'Write the base case and one smaller subproblem. Trace the call stack before adding branches.'],
    ['Backtracking', inSection('Recursion', /backtracking|permutations|combinations|subsequence|subset/i), 'For each choice, describe how to make it, explore it and undo it. Check whether duplicate choices create the same result.'],
    ['Heaps', inTopic('Heaps'), 'When only the next extreme or the best k items matter, decide which item belongs at the root.'],
    ['Tries', inTopic('Tries'), 'For shared prefixes, trace one character per edge and mark where a complete word ends.'],
    ['Greedy', inTopic('Greedy Algorithms'), 'State the local choice. Try to exchange it with the first choice of an optimal solution.'],
    ['Intervals', inSection('Greedy Algorithms', /interval|schedul/i), 'Sort by start for merging or by finish for scheduling. Decide how touching endpoints are treated.'],
    ['Graphs', inTopic('Graphs'), 'Trace a traversal from one vertex. Check disconnected components, visited state and edge direction.'],
    ['Advanced graphs', inSection('Graphs', /shortest|spanning|topolog|union|advanced|hard|additional/i), 'Separate prerequisite ordering, shortest paths and connectivity. Each needs a different invariant.'],
    ['1D dynamic programming', inSection('Dynamic Programming', /1d dp|^lis$|increasing subsequence/i), 'Define one state per position or amount. Write its dependencies before choosing the fill order.'],
    ['2D dynamic programming', inSection('Dynamic Programming', /2d|grids|strings|knapsack|subsequence|stocks|mcm/i), 'Name both coordinates of the state, draw the base row or column, and trace the first transition.'],
    ['Bit manipulation', inTopic('Bit Manipulation'), 'Trace a small number in binary. Identify which bits must be tested, toggled or counted.']
  ]
];
const guidedDrills = [
  [
    "Opposite-end pointers",
    "Start at opposite ends. Explain why moving one endpoint cannot discard a better pair."
  ],
  [
    "Read and write pointers",
    "Let the read pointer inspect every item while the write pointer marks the next kept position."
  ],
  [
    "Partitioning",
    "Draw the boundaries between the groups. After a swap, decide which value still needs inspection."
  ],
  [
    "Fixed windows",
    "Track the change when one item enters and another leaves a window of length k."
  ],
  [
    "Variable windows",
    "Expand the right boundary, then restore the constraint before recording a valid window."
  ],
  [
    "Monotonic deque",
    "Keep candidate indices in order of usefulness and drop expired indices from the front."
  ],
  [
    "Prefix aggregates",
    "Store the sum before each index. For exact targets, count earlier prefix totals that complete the difference."
  ],
  [
    "Prefix XOR",
    "XOR cancels repeated values. Combine two prefixes to isolate a range."
  ],
  [
    "2D prefix sums",
    "Draw four prefix rectangles. Subtract the two outside strips and restore their overlap."
  ],
  [
    "Subarray state",
    "Define the best segment ending here. For products, a negative number can exchange the minimum and maximum."
  ],
  [
    "Search by index",
    "Track the possible index range and test both boundaries after each update."
  ],
  [
    "Search by answer",
    "Write a feasibility test for a candidate answer. Identify which direction stays feasible."
  ],
  [
    "Covering windows",
    "Track required counts. Once coverage holds, try removing the leftmost item."
  ],
  [
    "Anagrams and frequencies",
    "Compare character counts. For a moving window, update the two letters that changed."
  ],
  [
    "Palindrome structure",
    "Test mirrored characters or expand around a center. Consider even and odd lengths separately."
  ],
  [
    "String reversal and rotation",
    "Mark the boundaries of a word or block before moving its characters."
  ],
  [
    "Runs and encoding",
    "Choose a representation that preserves boundaries. Trace repeated and empty values."
  ],
  [
    "KMP and borders",
    "Reuse the longest matched prefix that is also a suffix when a mismatch occurs."
  ],
  [
    "Rolling hash",
    "Update the fingerprint as a window moves. Check how a collision affects correctness."
  ],
  [
    "Z algorithm",
    "For each position, measure its common prefix with the full string. Use a separator for pattern searches."
  ]
];
phases.push(guidedDrills.map(([name, cue]) => [name, p => p.drills?.includes(name), cue]));
let currentStep = phases[0][0];
let practiceSet = null;
function stepNoteKey() { return key + '.roadmap-note.' + currentStep[0]; }
function selectStep(step) {
  currentStep = step;
  practiceSet = null;
  byId('search').value = '';
  byId('revisionFilter').value = 'all';
  lastAccordionView = undefined;
  byId('stepName').textContent = step[0];
  byId('stepCue').textContent = step[2];
  try { byId('studyNote').value = localStorage.getItem(stepNoteKey()) || ''; }
  catch { byId('studyNote').value = ''; }
  document.querySelectorAll('[data-step]').forEach(b => b.setAttribute('aria-pressed',String(b.textContent === step[0])));
  render();
}
phases.forEach((steps, index) => {
  const phase = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = ['Phase 1 Â· Foundations', 'Phase 2 Â· Algorithms', 'Array and string pattern drills'][index];
  phase.append(heading);
  for (const step of steps) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.step = step[0];
    button.textContent = step[0];
    button.addEventListener('click', () => selectStep(step));
    phase.append(button);
  }
  byId('phaseLists').append(phase);
});
byId('studyNote').addEventListener('input', e => {
  try { localStorage.setItem(stepNoteKey(), e.target.value); }
  catch { document.querySelector('footer span').textContent = 'Browser storage unavailable'; }
});
byId('drawSet').addEventListener('click', () => {
  const pool = catalog.filter(p => currentStep[1](p) && !state.done.has(p.id) && !state.revision[p.id]);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  practiceSet = new Set(pool.slice(0,10).map(p => p.id));
  byId('search').value = '';
  byId('revisionFilter').value = 'all';
  lastAccordionView = undefined;
  render();
});
byId('allStep').addEventListener('click', () => selectStep(currentStep));

function tally(items) { return items.filter(p => state.done.has(p.id)).length + ' / ' + items.length; }
function drawDashboard() {
  const solved=catalog.filter(p=>state.done.has(p.id));
  const metric=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>';
  const colors={Basic:"#72d7bc",Easy:"#78aafa",Medium:"#ffc069",Hard:"#e68aa9"};
  const slices=[];
  let cumulative=0;
  const rows=Object.entries(difficultyStars).map(([level,stars])=>{
    const count=solved.filter(p=>p.difficulty===level).length;
    const available=catalog.filter(p=>p.difficulty===level).length;
    if(count){
      const start=cumulative;
      cumulative+=100*count/solved.length;
      slices.push(colors[level]+' '+start+'% '+cumulative+'%');
    }
    return '<div class="statrow"><strong><i class="legendDot" style="background:'+colors[level]+'"></i>'+level+' '+ '&#9733;'.repeat(stars)+'</strong><span>'+count+' / '+available+'</span></div>';
  }).join('');
  const days=Array.from({length:7},(_,index)=>{
    const date=new Date();
    date.setDate(date.getDate()-6+index);
    const count=solved.filter(p=>new Date(state.completedAt[p.id]).toDateString()===date.toDateString()).length;
    return {label:date.toLocaleDateString(undefined,{weekday:'short'}),count};
  });
  const peak=Math.max(1,...days.map(day=>day.count));
  const points=days.map((day,i)=>({...day,x:30+i*52,y:142-105*day.count/peak}));
  const labels=points.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#ff996b"/><text x="'+p.x+'" y="'+(p.y-10)+'">'+p.count+'</text><text x="'+p.x+'" y="170">'+p.label+'</text>').join('');
  const chart='<svg class="solveTrend" viewBox="0 0 372 184" role="img" aria-label="'+days.map(d=>d.label+' '+d.count+' solved').join(', ')+'"><path d="M30 37H342 M30 90H342 M30 142H342" stroke="#424348"/><polyline fill="none" stroke="#ff996b" stroke-width="3" points="'+points.map(p=>p.x+','+p.y).join(' ')+'"/>'+labels+'</svg>';
  const pie=slices.length ? '<div class="difficultyPie" role="img" aria-label="Solved question distribution by difficulty" style="background:conic-gradient('+slices.join(',')+')"></div>' : '<div class="emptyPie">No solves yet</div>';
  byId('analytics').innerHTML='<div class="dashMetrics">'+metric('Questions solved',solved.length+' / '+catalog.length)+metric('Bookmarked',state.saved.size)+metric('Overall completion',byId('pct').textContent)+'</div><div class="dashGrid"><section><h2>Daily solves</h2><p>Questions completed in the last 7 days</p>'+chart+'</section><section><h2>Solved by difficulty</h2>'+pie+rows+'</section></div>';
}
function render() {
  progress();
  const dashboardOpen = view === 'dashboard';
  byId('dashboard').hidden = !dashboardOpen;
  byId('practiceContent').hidden = dashboardOpen;
  if (dashboardOpen) {
    drawDashboard();
    return;
  }
  const term = byId('search').value.trim().toLowerCase();
  const revisionFilter = byId('revisionFilter').value;
  const studying = view === 'roadmap';
  if (studying) {
    const questions = catalog.filter(currentStep[1]);
    byId('allStep').hidden = practiceSet === null;
    byId('stepProgress').textContent = tally(questions) + ' completed' + (practiceSet ? ' Â· ' + practiceSet.size + ' questions drawn' : '');
    byId('viewTitle').textContent = practiceSet ? 'Practice set' : 'Pattern questions';
  }
  const hasQuery = !!term || revisionFilter !== 'all';
  const filtered = hasQuery || view !== 'all';
  const context = JSON.stringify([view, term, revisionFilter, studying && currentStep[0]]);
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
      const visible = rows.filter(p => (revisionFilter === 'all' || (state.revision[p.id] || '') === revisionFilter) && (studying ? currentStep[1](p) && (!practiceSet || practiceSet.has(p.id)) : view === 'all' || state[view].has(p.id)) && (topic + ' ' + section + ' ' + p.title + ' ' + (p.container || '')).toLowerCase().includes(term));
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
  const empty = studying && practiceSet?.size === 0 ? 'You have completed or marked every question in this pattern.' : revisionFilter !== 'all' ? 'No questions match this revision filter.' : term ? 'No questions match your search.' : view === 'saved' ? 'Bookmark a question to revisit it here.' : 'Check off a question to see it here.';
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
    el.classList.toggle('active', el.dataset.view === view);
    el.setAttribute('aria-pressed', String(el.dataset.view === view));
  });
  byId('viewTitle').textContent = names[view];
  byId('roadmap').hidden = view !== 'roadmap';
  byId('crumb').textContent = view === 'all' ? 'Practice sheet' : names[view];
  byId('search').value = '';
  byId('revisionFilter').value = 'all';
  if (view === 'roadmap') selectStep(currentStep); else render();
  if (view === 'dashboard') byId('profileTitle').focus();
}));
byId('revisionFilter').addEventListener('change', render);
byId('search').addEventListener('input', render);
window.addEventListener('storage', e => { if (!e.key || e.key === key) { state = readState(); render(); } });
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
  if (event.target.isContentEditable || event.target.closest('input, textarea, select, dialog')) return;
  const search = byId('search');
  if (!search.getClientRects().length) return;
  event.preventDefault();
  search.focus();
});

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

