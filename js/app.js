const app = document.getElementById('app');
const STORE = 'groupd-progress';
const PAGE = 50; // questions added to a list at a time
const FEW = 20;  // below this many papers, warn that the counts are not reliable
let bank = { papers: [], questions: [] };
let paperById = new Map();
let progress = loadProgress(); // { questionId: { right, wrong, lastCorrect } }
let session = null;            // practice: { list, index, chosen, score, back }
let listing = null;            // list view: { questions, sort, difficulty, limit }

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function saveProgress() {
  try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch { /* storage blocked: progress lasts until the app closes */ }
}

// ---------- counting ----------
// A topic path is [subject, chapter, type, method or fact]; a shorter path means a wider topic.
const LEVELS = [q => q.subject, q => q.chapter, q => q.type, q => q.method || q.fact || 'Other'];
const LEVEL_NAMES = ['Subjects', 'Chapters', 'Question types', 'Methods and facts'];
const EASE = { easy: 1, medium: 0.7, hard: 0.4 };
const EASE_ORDER = ['easy', 'medium', 'hard'];

const sum = (list, fn) => list.reduce((total, x) => total + fn(x), 0);
const asked = q => q.papers.length;
const timesAsked = list => sum(list, asked);
const papersWith = list => new Set(list.flatMap(q => q.papers)).size;
const inTopic = path => bank.questions.filter(q => path.every((name, i) => LEVELS[i](q) === name));
const mistakes = () => bank.questions.filter(q => progress[q.id]?.lastCorrect === false);
const repeated = () => bank.questions.filter(q => asked(q) > 1);

function groupBy(list, keyOf) {
  const groups = new Map();
  for (const x of list) {
    const key = keyOf(x);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(x);
  }
  return groups;
}

const mostAskedGroups = (list, keyOf) =>
  [...groupBy(list, keyOf)].sort((a, b) => timesAsked(b[1]) - timesAsked(a[1]));

// Score = times asked (easy ones count more) x papers the chapter appears in.
// Within a subject, A covers the first 50% of the score, B up to 80%, C the rest.
function rankChapters(subject) {
  const rows = [...groupBy(inTopic([subject]), q => q.chapter)].map(([chapter, list]) => ({
    subject, chapter, list,
    score: papersWith(list) * sum(list, q => asked(q) * (EASE[q.difficulty] ?? EASE.medium)),
  })).sort((a, b) => b.score - a.score);
  const total = sum(rows, r => r.score);
  let before = 0;
  for (const r of rows) {
    r.priority = before < total * 0.5 ? 'A' : before < total * 0.8 ? 'B' : 'C';
    before += r.score;
  }
  return rows;
}

// ---------- HTML helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const text = q => q.optionsInImage ? '' : `<span lang="hi">${esc(q.question)}</span>`;
const picture = q => q.image ? `<img class="picture" src="${esc(q.image)}" alt="Question picture" loading="lazy">` : '';
const body = q => q.image ? picture(q) : text(q); // the picture already contains the question text
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const url = (screen, path = []) => '#' + [screen, ...path.map(encodeURIComponent)].join('/');
const button = (href, text, extra = '') => `<a class="button ${extra}" href="${esc(href)}">${text}</a>`;
const bar = share => `<span class="bar" aria-hidden="true"><span style="width:${Math.round(share * 100)}%"></span></span>`;
const badge = priority => `<span class="badge">Priority ${priority}</span>`;

function topicCard(href, title, list, max, priority) {
  return `<a class="card" href="${esc(href)}">
    <span class="row"><b>${esc(title)}</b>${priority ? badge(priority) : ''}</span>
    <span class="muted">Asked ${plural(timesAsked(list), 'time')} · in ${papersWith(list)} of ${plural(bank.papers.length, 'paper')} · ${plural(list.length, 'question')}</span>
    ${bar(timesAsked(list) / max)}</a>`;
}

function crumbs(path) {
  const parts = [['All subjects', url('topics')], ...path.map((name, i) => [name, url('topics', path.slice(0, i + 1))])];
  return `<p class="crumbs">${parts.map(([name, href]) => `<a href="${esc(href)}">${esc(name)}</a>`).join(' › ')}</p>`;
}

// ---------- screens ----------
function home() {
  const done = bank.questions.filter(q => progress[q.id]);
  const right = sum(done, q => progress[q.id].right);
  const tries = right + sum(done, q => progress[q.id].wrong);
  const top = [...groupBy(bank.questions, q => q.subject).keys()].flatMap(rankChapters)
    .filter(r => r.priority === 'A' && r.chapter !== 'Current Affairs') // old news is rarely asked again
    .sort((a, b) => b.score - a.score).slice(0, 5);
  const max = Math.max(1, ...top.map(r => timesAsked(r.list)));
  return `<h1>Your progress</h1>
    <div class="card row"><span>Questions tried</span><b>${done.length} of ${bank.questions.length}</b></div>
    <div class="card row"><span>Accuracy</span><b>${tries ? Math.round(right / tries * 100) + '%' : 'Not started'}</b></div>
    <h2>Study these first</h2>
    ${top.map(r => topicCard(url('topics', [r.subject, r.chapter]), r.chapter, r.list, max, 'A')).join('')}`;
}

function topics(...path) {
  path = path.slice(0, LEVELS.length);
  const list = inTopic(path);
  if (!list.length) return `<h1>Topic not found</h1>${button(url('topics'), 'All subjects')}`;
  const actions = `<div class="actions">${button(url('quiz', ['topics', ...path]), 'Practise all')}${button(url('list', path), 'View list', 'plain')}</div>`;
  if (!path.length) return `<h1>Topics</h1>${children(path, list)}`;

  const chapter = path.length > 1 && rankChapters(path[0]).find(r => r.chapter === path[1]);
  return `${crumbs(path.slice(0, -1))}<h1>${esc(path.at(-1))}</h1>
    <p>${path.length === 2 ? badge(chapter.priority) : ''} Asked ${plural(timesAsked(list), 'time')} · in ${papersWith(list)} of ${plural(bank.papers.length, 'paper')}</p>
    <p class="muted">${EASE_ORDER.map(d => `${d[0].toUpperCase() + d.slice(1)} ${list.filter(q => q.difficulty === d).length}`).join(' · ')}</p>
    ${actions}
    ${path.length === 2 ? cycles(list) : ''}
    ${path.length < LEVELS.length ? children(path, list) : ''}`;
}

function children(path, list) {
  const depth = path.length;
  const groups = mostAskedGroups(list, LEVELS[depth]);
  const max = Math.max(1, timesAsked(groups[0][1]));
  const priority = depth === 1 ? new Map(rankChapters(path[0]).map(r => [r.chapter, r.priority])) : new Map();
  return `<h2>${LEVEL_NAMES[depth]}, most asked first</h2>` + groups.map(([name, items]) =>
    // The last level has nothing below it, so it opens its questions directly.
    topicCard(url(depth === LEVELS.length - 1 ? 'list' : 'topics', [...path, name]), name, items, max, priority.get(name))).join('');
}

// Average per paper, so a cycle with more shifts does not look more important.
function cycles(list) {
  const rows = [...groupBy(bank.papers, p => p.cycle)].map(([cycle, papers]) => {
    const ids = new Set(papers.map(p => p.id));
    return { cycle, average: sum(list, q => q.papers.filter(id => ids.has(id)).length) / papers.length };
  });
  const max = Math.max(...rows.map(r => r.average)) || 1;
  return `<h2>Average questions per paper</h2><div class="card">${rows.map(r =>
    `<div class="row"><span>${esc(r.cycle)}</span><b>${r.average.toFixed(1)}</b></div>${bar(r.average / max)}`).join('')}</div>`;
}

function list(...path) {
  const title = path.length ? path.at(-1) : 'All questions';
  return `${crumbs(path.slice(0, 3))}<h1>${esc(title)}</h1>
    <div class="actions">${button(url('quiz', ['topics', ...path]), 'Practise all')}</div>${listView(inTopic(path), 'type')}`;
}

// ---------- repeated: groups of questions that keep coming back ----------
const KINDS = { question: 'Same question', fact: 'Same fact', type: 'Same type, different question' };
const GROUP_PAGE = 20;

function repeatGroups() {
  const groups = repeated().map(q => ({ kind: 'question', items: [q], path: LEVELS.map(level => level(q)) }));
  const collect = (kind, questions, depth) => {
    const pathOf = q => LEVELS.slice(0, depth).map(level => level(q));
    for (const items of groupBy(questions, q => JSON.stringify(pathOf(q))).values())
      if (items.length > 1) groups.push({ kind, items, path: pathOf(items[0]) });
  };
  collect('fact', bank.questions.filter(q => q.fact), 4);
  collect('type', bank.questions.filter(q => q.method), 3);
  for (const g of groups) {
    g.items.sort((a, b) => asked(b) - asked(a) || lastAsked(b).localeCompare(lastAsked(a)));
    g.times = timesAsked(g.items);
    g.papers = papersWith(g.items);
    g.last = g.items.map(lastAsked).sort().at(-1);
    g.ease = sum(g.items, q => EASE[q.difficulty] ?? EASE.medium) / g.items.length;
  }
  return groups;
}
const lastAsked = q => [...q.papers].sort().at(-1); // paper ids start with the date

const GROUP_SORTS = {
  times: ['Most repeated first', (a, b) => b.times - a.times || b.papers - a.papers],
  papers: ['In most papers first', (a, b) => b.papers - a.papers || b.times - a.times],
  last: ['Latest first', (a, b) => b.last.localeCompare(a.last) || b.times - a.times],
  ease: ['Easiest first', (a, b) => b.ease - a.ease || b.times - a.times],
};

function repeatedScreen() {
  listing = { groups: repeatGroups(), sort: 'times', kind: 'all', subject: 'all', limit: GROUP_PAGE, step: GROUP_PAGE, render: groupItems };
  const count = kind => listing.groups.filter(g => g.kind === kind).length;
  const subjects = [...new Set(bank.questions.map(q => q.subject))];
  return `<h1>Repeated questions</h1>
    <div class="filters">
      ${select('sort', 'Sort', Object.entries(GROUP_SORTS).map(([value, [text]]) => [value, text]))}
      ${select('kind', 'Kind of repeat', [['all', 'All'], ...Object.entries(KINDS).map(([value, text]) => [value, `${text} (${count(value)})`])])}
      ${select('subject', 'Subject', [['all', 'All'], ...subjects.map(s => [s, s])])}
    </div><div id="list">${groupItems()}</div>`;
}

function groupItems() {
  const { groups, sort, kind, subject, limit } = listing;
  const found = groups.filter(g => (kind === 'all' || g.kind === kind) && (subject === 'all' || g.path[0] === subject)).sort(GROUP_SORTS[sort][1]);
  listing.shown = found;
  return `<p class="muted" role="status">${plural(found.length, 'repeat')} found</p>
    ${found.slice(0, limit).map(groupCard).join('')}
    ${found.length > limit ? '<button class="button" data-more>Show more</button>' : ''}`;
}

function groupCard(g, i) {
  const [q, ...others] = g.items;
  return `<article class="card">
    <p class="row"><b>Repeated ${plural(g.times, 'time')}</b><span class="badge">${KINDS[g.kind]}</span></p>
    <p class="muted">In ${g.papers} of ${plural(bank.papers.length, 'paper')} · ${esc(g.path[1])}: ${esc(g.path[2])} · ${esc(q.difficulty)}</p>
    <div class="question"><b>${body(q)}</b></div>${optionList(q)}
    ${answerBox(q)}
    ${q.otherWordings ? `<details><summary>Other wordings (${q.otherWordings.length})</summary><ul lang="hi">${q.otherWordings.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}
    ${others.length ? `<details data-group="${i}"><summary>${plural(others.length, 'similar question')}</summary></details>
      <p><a href="${esc(url('quiz', ['topics', ...g.path]))}">Practise this group</a></p>` : ''}
  </article>`;
}

function mistakesScreen() {
  const wrong = mistakes();
  if (!wrong.length) return `<h1>Mistakes</h1><p>No mistakes to revise. Questions you get wrong in practice appear here.</p>${button(url('topics'), 'Choose a topic')}`;
  return `<h1>Mistakes</h1><p>A question leaves this list when you answer it correctly.</p>
    ${button(url('quiz', ['mistakes']), 'Practise all')}${listView(wrong, 'type')}`;
}

// ---------- list view ----------
const select = (name, label, choices, current) => `<label>${label} <select data-filter="${name}">${choices.map(([value, text]) =>
  `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;

function listView(questions, sort) {
  listing = { questions, sort, difficulty: 'all', limit: PAGE, step: PAGE, render: listItems };
  return `<div class="filters">
      ${select('sort', 'Arrange', [['type', 'By question type'], ['asked', 'Most asked first'], ['ease', 'Easiest first']], sort)}
      ${select('difficulty', 'Difficulty', [['all', 'All'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']])}
    </div><div id="list">${listItems()}</div>`;
}

function listItems() {
  const { questions, sort, difficulty, limit } = listing;
  let items = questions.filter(q => difficulty === 'all' || q.difficulty === difficulty)
    .sort((a, b) => asked(b) - asked(a));
  if (sort === 'ease') items.sort((a, b) => EASE_ORDER.indexOf(a.difficulty) - EASE_ORDER.indexOf(b.difficulty));
  const typeOf = q => `${q.chapter}: ${q.type}`;
  const groups = sort === 'type' ? mostAskedGroups(items, typeOf) : [];
  if (sort === 'type') items = groups.flatMap(([, group]) => group);
  const sizes = new Map(groups.map(([name, group]) => [name, group.length]));

  let heading = null;
  const html = items.slice(0, limit).map((q, i) => {
    const isNew = sort === 'type' && typeOf(q) !== heading;
    if (isNew) heading = typeOf(q);
    return (isNew ? `<h2>${esc(heading)} <span class="muted">(${sizes.get(heading)})</span></h2>` : '') + questionCard(q, i + 1);
  }).join('');
  return `<p class="muted" role="status">${plural(items.length, 'question')}</p>${html}
    ${items.length > limit ? '<button class="button" data-more>Show more</button>' : ''}`;
}

function questionCard(q, number) {
  return `<article class="card">
    <div class="question"><b>${number}. ${body(q)}</b></div>
    ${optionList(q)}
    <p class="muted">Asked ${plural(asked(q), 'time')} · ${esc(q.difficulty)}</p>
    ${answerBox(q)}</article>`;
}

const optionList = q => q.optionsInImage ? '' : `<ol class="options" type="A" lang="hi">${q.options.map(o => `<li>${esc(o)}</li>`).join('')}</ol>`;
const trickBox = q => q.trick ? `<details class="trick"><summary>⚡ Quick trick</summary><p>${esc(q.trick)}</p></details>` : '';
const keyNote = q => q.keyNote ? `<p class="notice">${esc(q.keyNote)}</p>` : '';
const answerBox = q => `<p class="muted">Asked in: ${esc(askedIn(q))}</p>
    ${trickBox(q)}
    <details><summary>Show answer</summary>
      <p><b>${String.fromCharCode(65 + q.answer)}${q.optionsInImage ? '' : `. ${esc(q.options[q.answer])}`}</b>${q.verified ? '' : ' (not verified yet)'}</p>${keyNote(q)}${q.method || q.fact ? `<p>${esc(q.method || q.fact)}</p>` : ''}
    </details>`;

const askedIn = q => q.papers.map((id, i) => `${paperById.get(id)?.name ?? id} (Q.${q.numbers[i]})`).join('; ');
const notes = q => `${keyNote(q)}${q.method || q.fact ? `<p>${esc(q.method || q.fact)}</p>` : ''}
  <p class="muted">Asked in: ${esc(askedIn(q))}</p>`;

// ---------- practice, one question at a time ----------
function quiz(source, ...path) {
  const fromMistakes = source === 'mistakes';
  session = {
    list: fromMistakes ? mistakes() : inTopic(path).sort((a, b) => asked(b) - asked(a)),
    index: 0, chosen: null, score: 0,
    back: fromMistakes ? url('mistakes') : url('topics', path),
  };
  return questionView();
}

function questionView() {
  const { list, index, chosen, score, back } = session;
  if (!list.length) return `<h1>No questions here</h1>${button(back, 'Go back')}`;
  if (index >= list.length) return `<h1>Finished</h1><p>You got ${score} of ${list.length} right.</p>${button(back, 'Go back')}`;
  const q = list[index];
  const answered = chosen !== null;
  const mark = i => !answered ? '' : i === q.answer ? ' right' : i === chosen ? ' wrong' : '';
  const word = i => !answered ? '' : i === q.answer ? ' (correct answer)' : i === chosen ? ' (your answer)' : '';
  return `<p class="crumbs"><a href="${esc(back)}">Stop practice</a></p>
    <p class="muted">Question ${index + 1} of ${list.length} · ${esc(q.chapter)} · ${esc(q.type)} · Asked ${plural(asked(q), 'time')}</p>
    <h1 class="ask">${body(q)}</h1>
    ${q.options.map((o, i) => `<button class="card option${mark(i)}" data-option="${i}" ${answered ? 'disabled' : ''}>${esc(o)}${word(i)}</button>`).join('')}
    ${answered ? `<div role="status"><p><b>${chosen === q.answer ? 'Correct' : 'Wrong'}</b>${q.verified ? '' : ' (answer not verified yet)'}</p>${notes(q)}</div>` : ''}
    ${trickBox(q)}
    ${answered ? '<button class="button" data-next>Next</button>' : ''}`;
}

// ---------- routing and events ----------
const screens = { home, topics, list, quiz, repeated: repeatedScreen, mistakes: mistakesScreen };

function show(html) {
  app.innerHTML = (bank.papers.length < FEW ? `<div class="notice">Only ${plural(bank.papers.length, 'paper')} loaded so far, so counts and priorities are not reliable yet.</div>` : '') + html;
}

function route() {
  const [name, ...rest] = location.hash.slice(1).split('/');
  const screen = Object.hasOwn(screens, name) ? name : 'home';
  let args = [];
  try { args = rest.map(decodeURIComponent); } catch { /* broken link: show the top of the screen */ }
  session = listing = null;
  show(screens[screen](...args));
  const tab = screen === 'quiz' ? args[0] : screen === 'list' ? 'topics' : screen;
  document.querySelectorAll('nav a').forEach(a =>
    a.hash === `#${tab}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}

app.addEventListener('change', e => {
  const key = e.target.dataset.filter;
  if (!key || !listing) return;
  listing[key] = e.target.value;
  listing.limit = listing.step;
  document.getElementById('list').innerHTML = listing.render();
});

// Similar questions are added only when their group is opened, to keep the page light.
app.addEventListener('toggle', e => {
  const { group } = e.target.dataset;
  if (group === undefined || !e.target.open || e.target.querySelector('article')) return;
  e.target.insertAdjacentHTML('beforeend', listing.shown[group].items.slice(1).map((q, i) => questionCard(q, i + 1)).join(''));
}, true);

app.addEventListener('click', e => {
  if (listing && e.target.closest('[data-more]')) {
    const shown = listing.limit;
    listing.limit += listing.step;
    const box = document.getElementById('list');
    box.innerHTML = listing.render();
    box.querySelectorAll('article')[shown]?.querySelector('summary')?.focus({ preventScroll: true });
    return;
  }
  if (!session) return;
  const option = e.target.closest('[data-option]');
  if (option && session.chosen === null) {
    const q = session.list[session.index];
    session.chosen = Number(option.dataset.option);
    const correct = session.chosen === q.answer;
    const p = progress[q.id] || { right: 0, wrong: 0 };
    p[correct ? 'right' : 'wrong']++;
    p.lastCorrect = correct;
    progress[q.id] = p;
    if (correct) session.score++;
    saveProgress();
    show(questionView());
    app.querySelector('[data-next]').focus();
  } else if (e.target.closest('[data-next]')) {
    session.index++;
    session.chosen = null;
    show(questionView());
    scrollTo(0, 0);
  }
});

try {
  const res = await fetch('data/questions.json');
  if (!res.ok) throw new Error(res.status);
  bank = await res.json();
  paperById = new Map(bank.papers.map(p => [p.id, p]));
  addEventListener('hashchange', route);
  route();
} catch (err) {
  console.error(err);
  app.innerHTML = '<h1>Could not load the questions</h1><p>Check your connection and reopen the app.</p>';
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
  navigator.serviceWorker.ready.then(saveImages).catch(console.error);
}

// Fetch pictures not saved yet, so every question also works offline.
async function saveImages() {
  const cache = await caches.open('groupd-images');
  for (const { image } of bank.questions) {
    if (image && !(await cache.match(image))) await cache.add(image);
  }
}
