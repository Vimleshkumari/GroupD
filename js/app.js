const app = document.getElementById('app');
const STORE = 'groupd-progress';
const PAGE = 50; // questions added to a list at a time
const FEW = 20;  // below this many papers, warn that the counts are not reliable
let lang = 'hi';
try { lang = localStorage.getItem('groupd-lang') === 'en' ? 'en' : 'hi'; } catch { /* storage blocked: Hindi */ }
let bank = { names: {}, papers: [], questions: [] };
let paperById = new Map();
let progress = loadProgress(); // { questionId: { right, wrong, lastCorrect, mark: 'done' or 'revisit' } }
let session = null;            // practice: { list, index, chosen, score, back }
let listing = null;            // list view: { questions, sort, difficulty, limit }

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function saveProgress() {
  try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch { /* storage blocked: progress lasts until the app closes */ }
}

// ---------- language ----------
// Every label is written in both languages side by side. Questions stay in the paper's Hindi.
const L = (en, hi) => lang === 'hi' ? hi : en;
const WORDS = { question: 'प्रश्न', 'similar question': 'मिलते-जुलते प्रश्न', paper: 'पेपर', time: 'बार' };
const plural = (n, word) => L(`${n} ${word}${n === 1 ? '' : 's'}`, `${n} ${WORDS[word]}`);
const HINDI_LEVELS = { easy: 'आसान', medium: 'मध्यम', hard: 'कठिन' };
const levelOf = d => L(d[0].toUpperCase() + d.slice(1), HINDI_LEVELS[d]);
const HINDI_MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
function paperName(id) { // id: 2026-08-03-s1
  const [year, month, day, shift] = id.split('-');
  return L(paperById.get(id)?.name ?? id, `${+day} ${HINDI_MONTHS[month - 1]} ${year}, शिफ्ट ${shift.slice(1)}`);
}

// ---------- counting ----------
// A topic path is [subject, chapter, type, method or fact]; a shorter path means a wider topic.
const LEVELS = [q => q.subject, q => q.chapter, q => q.type, q => q.method || q.fact || 'Other'];
const levelTitle = depth => [L('Subjects', 'विषय'), L('Chapters, most asked first', 'अध्याय, सबसे ज़्यादा पूछे गए पहले'),
  L('Question types, most asked first', 'प्रश्नों के प्रकार, सबसे ज़्यादा पूछे गए पहले'), L('Methods and facts, most asked first', 'विधियाँ और तथ्य, सबसे ज़्यादा पूछे गए पहले')][depth];
const EASE = { easy: 1, medium: 0.7, hard: 0.4 };
const EASE_ORDER = ['easy', 'medium', 'hard'];

const sum = (list, fn) => list.reduce((total, x) => total + fn(x), 0);
const asked = q => q.papers.length;
const timesAsked = list => sum(list, asked);
const papersWith = list => new Set(list.flatMap(q => q.papers)).size;
const similarTo = q => bank.questions.filter(x => x !== q && x.type === q.type && x.chapter === q.chapter && x.subject === q.subject);
const inTopic = path => bank.questions.filter(q => path.every((name, i) => LEVELS[i](q) === name));
// Every question is pending, done or revisit. Mistakes are counted separately, from practice.
const STATUSES = {
  pending: q => !progress[q.id]?.mark,
  done: q => progress[q.id]?.mark === 'done',
  revisit: q => progress[q.id]?.mark === 'revisit',
  mistakes: q => progress[q.id]?.lastCorrect === false,
};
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

// Score = times asked (easy ones count more) x papers it appears in.
// Chapters are compared within their subject, types within their chapter:
// A covers the first 50% of the score, B up to 80%, C the rest. Equal scores get the same priority.
function rankTopics(path, questions = inTopic(path)) {
  const rows = [...groupBy(questions, LEVELS[path.length])].map(([name, list]) => ({
    name, list,
    score: Math.round(papersWith(list) * sum(list, q => asked(q) * (EASE[q.difficulty] ?? EASE.medium)) * 10),
  })).sort((a, b) => b.score - a.score);
  const total = sum(rows, r => r.score);
  let before = 0;
  rows.forEach((r, i) => {
    r.priority = r.score === rows[i - 1]?.score ? rows[i - 1].priority : before < total * 0.5 ? 'A' : before < total * 0.8 ? 'B' : 'C';
    before += r.score;
  });
  return rows;
}

// ---------- HTML helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nameOf = name => lang === 'hi' && bank.names[name] || name;
const english = text => `<span lang="en">${esc(text)}</span>`; // methods, facts and tricks are only in English
const title = name => nameOf(name) === name ? english(name) : esc(nameOf(name));
const text = q => q.optionsInImage ? '' : `<span lang="hi">${esc(q.question)}</span>`;
const picture = q => q.image ? `<img class="picture" src="${esc(q.image)}" alt="${L('Question picture', 'प्रश्न का चित्र')}" loading="lazy">` : '';
const body = q => q.image ? picture(q) : text(q); // the picture already contains the question text
const url = (screen, path = []) => '#' + [screen, ...path.map(encodeURIComponent)].join('/');
const button = (href, text, extra = '') => `<a class="button ${extra}" href="${esc(href)}">${text}</a>`;
const bar = share => `<span class="bar" aria-hidden="true"><span style="width:${Math.round(share * 100)}%"></span></span>`;
const badge = priority => `<span class="badge ${priority}">${L('Priority', 'प्राथमिकता')} ${priority}</span>`;

const inPapers = n => L(`${n} of ${plural(bank.papers.length, 'paper')}`, `${bank.papers.length} में से ${n} पेपर`);
// "22 questions came in 8 of 8 papers · 1 repeated"
function cameIn(list) {
  const times = timesAsked(list), again = times - list.length;
  return L(`${plural(times, 'question')} came in ${inPapers(papersWith(list))}`, `${inPapers(papersWith(list))} में ${plural(times, 'question')} आए`)
    + (again ? L(` · ${again} repeated`, ` · दोहराए गए: ${again}`) : '');
}

function topicCard(href, name, list, max, priority) {
  return `<a class="card" href="${esc(href)}">
    <span class="row"><b>${title(name)}</b>${priority ? badge(priority) : ''}</span>
    <span class="muted">${cameIn(list)}</span>
    ${bar(timesAsked(list) / max)}</a>`;
}

// Every paper has the same number of questions from a subject, so that is what its card says.
function subjectCard(name, list) {
  const each = plural(Math.round(timesAsked(list) / papersWith(list)), 'question');
  const perPaper = L(`${each} in every paper · ${list.length} to practise here`, `हर पेपर में ${each} · अभ्यास के लिए ${list.length}`);
  return `<a class="card" href="${esc(url('topics', [name]))}">
    <span class="row"><b>${title(name)}</b></span>
    <span class="muted">${perPaper}</span></a>`;
}

function crumbs(path, screen = 'topics') {
  const parts = [[L('All subjects', 'सभी विषय'), url(screen)], ...path.map((name, i) => [nameOf(name), url(screen, path.slice(0, i + 1))])];
  return `<p class="crumbs">${parts.map(([name, href]) => `<a href="${esc(href)}">${esc(name)}</a>`).join(' › ')}</p>`;
}

// ---------- screens ----------
function home() {
  const done = bank.questions.filter(STATUSES.done).length;
  return `<a class="card" href="#report"><span class="row"><b>${L('Your progress', 'आपकी प्रगति')}</b><span>${doneOf(done, bank.questions.length)}</span></span>
      ${bar(done / bank.questions.length)}</a>
    <h2>${L('What to study first', 'पहले क्या पढ़ें')}</h2>
    <p class="muted">${L('Open a subject, start with a Priority A chapter, then its Priority A types.', 'विषय खोलें, प्राथमिकता A वाले अध्याय से शुरू करें, फिर उसके प्राथमिकता A वाले प्रकार पढ़ें।')}</p>
    ${mostAskedGroups(bank.questions, LEVELS[0]).map(([subject, questions]) => branch([subject], subjectRow(subject, questions), rankTopics([subject], questions).map(chapter =>
      branch([subject, chapter.name], topicRow(chapter), rankTopics([subject, chapter.name], chapter.list).map(type =>
        `<a class="leaf" href="${esc(url('topics', [subject, chapter.name, type.name]))}">${topicRow(type)}</a>`).join(''))).join(''))).join('')}`;
}

// One part of the priority tree. The parts left open stay open when you come back to Home.
const openBranches = new Set();
const topicRow = r => `<span class="row"><span>${title(r.name)} <span class="muted">(${timesAsked(r.list)})</span></span>${badge(r.priority)}</span>`;
// The total is the sum of the chapter counts below it.
function subjectRow(name, list) {
  const chapters = groupBy(list, LEVELS[1]).size;
  return `<span><b>${title(name)}</b><br><span class="muted">${plural(timesAsked(list), 'question')} · ${L(chapters === 1 ? '1 topic' : `${chapters} topics`, `${chapters} अध्याय`)}</span></span>`;
}
function branch(path, heading, inside) {
  const key = JSON.stringify(path);
  return `<details class="${path.length === 1 ? 'card ' : ''}branch" data-branch="${esc(key)}" ${openBranches.has(key) ? 'open' : ''}>
    <summary>${heading}</summary><div class="twigs">${inside}
      <a class="leaf" href="${esc(url('topics', path))}">${path.length === 1 ? L('Open this subject', 'यह विषय खोलें') : L('Open this chapter', 'यह अध्याय खोलें')} ›</a></div></details>`;
}

function topics(...path) {
  path = path.slice(0, LEVELS.length);
  const list = inTopic(path);
  if (!list.length) return `<h1>${L('Topic not found', 'विषय नहीं मिला')}</h1>${button(url('topics'), L('All subjects', 'सभी विषय'))}`;
  const actions = `<div class="actions">${button(url('quiz', ['topics', ...path]), L('Practise all', 'सभी का अभ्यास करें'))}${button(url('list', path), L('View list', 'सूची देखें'), 'plain')}</div>`;
  if (!path.length) return `<h1>${levelTitle(0)}</h1>${mostAskedGroups(list, LEVELS[0]).map(([name, items]) => subjectCard(name, items)).join('')}`;

  const ranked = (path.length === 2 || path.length === 3) && rankTopics(path.slice(0, -1)).find(r => r.name === path.at(-1));
  return `${crumbs(path.slice(0, -1))}<h1>${title(path.at(-1))}</h1>
    <p>${ranked ? badge(ranked.priority) : ''} ${cameIn(list)}</p>
    <p class="muted">${EASE_ORDER.map(d => `${levelOf(d)} ${list.filter(q => q.difficulty === d).length}`).join(' · ')}</p>
    ${actions}
    ${path.length === 2 ? cycles(list) : ''}
    ${path.length < LEVELS.length ? children(path, list) : ''}`;
}

function children(path, list) {
  const depth = path.length;
  const groups = mostAskedGroups(list, LEVELS[depth]);
  const max = Math.max(1, timesAsked(groups[0][1]));
  const priority = new Map(depth === 1 || depth === 2 ? rankTopics(path).map(r => [r.name, r.priority]) : []);
  return `<h2>${levelTitle(depth)}</h2>` + groups.map(([name, items]) =>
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
  return `<h2>${L('Average questions per paper', 'हर पेपर में औसत प्रश्न')}</h2><div class="card">${rows.map(r =>
    `<div class="row"><span>${esc(r.cycle)}</span><b>${r.average.toFixed(1)}</b></div>${bar(r.average / max)}`).join('')}</div>`;
}

function list(...path) {
  return `${crumbs(path.slice(0, 3))}<h1>${path.length ? title(path.at(-1)) : L('All questions', 'सभी प्रश्न')}</h1>
    <div class="actions">${button(url('quiz', ['topics', ...path]), L('Practise all', 'सभी का अभ्यास करें'))}</div>${listView(inTopic(path), 'type')}`;
}

// ---------- repeated: groups of questions that keep coming back ----------
const came = times => L(`This question came ${plural(times, 'time')}`, `यह प्रश्न ${plural(times, 'time')} आया`);
const GROUP_TITLES = {
  question: g => came(g.times),
  fact: g => L(`${g.times} questions on the same fact`, `एक ही तथ्य पर ${g.times} प्रश्न`),
  type: g => L(`${g.times} questions of the same type`, `एक ही प्रकार के ${g.times} प्रश्न`),
};
const kinds = () => ({ question: L('Same question', 'वही प्रश्न'), fact: L('Same fact', 'वही तथ्य'), type: L('Same type, different question', 'वही प्रकार, अलग प्रश्न') });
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

const GROUP_SORTS = { // [English, Hindi, order]
  times: ['Most repeated first', 'सबसे ज़्यादा दोहराए गए पहले', (a, b) => b.times - a.times || b.papers - a.papers],
  papers: ['In most papers first', 'सबसे ज़्यादा पेपर वाले पहले', (a, b) => b.papers - a.papers || b.times - a.times],
  last: ['Latest first', 'सबसे नए पहले', (a, b) => b.last.localeCompare(a.last) || b.times - a.times],
  ease: ['Easiest first', 'सबसे आसान पहले', (a, b) => b.ease - a.ease || b.times - a.times],
};

function repeatedScreen() {
  listing = { groups: repeatGroups(), sort: 'times', kind: 'all', subject: 'all', limit: GROUP_PAGE, step: GROUP_PAGE, render: groupItems };
  const count = kind => listing.groups.filter(g => g.kind === kind).length;
  const subjects = [...new Set(bank.questions.map(q => q.subject))];
  return `<h1>${L('Repeated questions', 'दोहराए गए प्रश्न')}</h1>
    <div class="filters">
      ${select('sort', L('Sort', 'क्रम'), Object.entries(GROUP_SORTS).map(([value, [en, hi]]) => [value, L(en, hi)]))}
      ${select('kind', L('Kind of repeat', 'दोहराव का प्रकार'), [['all', L('All', 'सभी')], ...Object.entries(kinds()).map(([value, text]) => [value, `${text} (${count(value)})`])])}
      ${select('subject', L('Subject', 'विषय'), [['all', L('All', 'सभी')], ...subjects.map(s => [s, nameOf(s)])])}
    </div><div id="list">${groupItems()}</div>`;
}

function groupItems() {
  const { groups, sort, kind, subject, limit } = listing;
  const found = groups.filter(g => (kind === 'all' || g.kind === kind) && (subject === 'all' || g.path[0] === subject)).sort(GROUP_SORTS[sort][2]);
  listing.shown = found;
  return `<p class="muted" role="status">${L(`${found.length} found`, `${found.length} मिले`)}</p>
    ${found.slice(0, limit).map(groupCard).join('')}
    ${found.length > limit ? `<button class="button" data-more>${L('Show more', 'और दिखाएँ')}</button>` : ''}`;
}

function groupCard(g, i) {
  const [q, ...others] = g.items;
  return `<article class="card">
    <p><b>${GROUP_TITLES[g.kind](g)}</b></p>
    <p class="muted">${L(`In ${inPapers(g.papers)}`, `${inPapers(g.papers)} में`)} · ${title(g.path[1])}: ${title(g.path[2])}</p>
    <div class="question"><b>${body(q)}</b></div>${optionList(q)}
    ${answerBox(q)}
    ${q.otherWordings ? `<details><summary>${L('Other wordings', 'दूसरे शब्दों में')} (${q.otherWordings.length})</summary><ul lang="hi">${q.otherWordings.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}
    ${others.length ? `<details data-group="${i}"><summary>${plural(others.length, 'similar question')}</summary></details>
      <p><a href="${esc(url('quiz', ['topics', ...g.path]))}">${L('Practise this group', 'इस समूह का अभ्यास करें')}</a></p>` : similarBox(q)}
  </article>`;
}

// ---------- report: what is pending, done, to revisit or answered wrongly ----------
const statusName = status => ({ pending: L('Pending', 'बाकी'), done: L('Done', 'पूरे हुए'), revisit: L('Revisit', 'दोबारा देखें'), mistakes: L('Mistakes', 'गलतियाँ') })[status];
const doneOf = (done, all) => L(`${done} of ${all} done`, `${all} में से ${done} पूरे`);

function statusLinks(path, list) {
  const count = status => list.filter(STATUSES[status]).length;
  const share = status => count(status) / list.length * 100;
  return `<span class="bar split" aria-hidden="true"><span class="done" style="width:${share('done')}%"></span><span class="revisit" style="width:${share('revisit')}%"></span></span>
    <div class="statuses">${Object.keys(STATUSES).map(status => `<a class="status ${status}" href="${esc(url('status', [status, ...path]))}"><b>${count(status)}</b> ${statusName(status)}</a>`).join('')}</div>`;
}

function report(...path) {
  path = path.slice(0, 2);
  const list = inTopic(path);
  if (!list.length) return `<h1>${L('Topic not found', 'विषय नहीं मिला')}</h1>${button(url('report'), L('Report', 'रिपोर्ट'))}`;
  const right = sum(list, q => progress[q.id]?.right ?? 0), tries = right + sum(list, q => progress[q.id]?.wrong ?? 0);
  // Subjects keep their usual order; chapters and types come in order of priority.
  const parts = path.length ? rankTopics(path, list) : mostAskedGroups(list, LEVELS[0]).map(([name, items]) => ({ name, list: items }));
  return `${path.length ? crumbs(path.slice(0, -1), 'report') : ''}<h1>${L('Report', 'रिपोर्ट')}${path.length ? `: ${title(path.at(-1))}` : ''}</h1>
    <div class="card"><p class="row"><b>${doneOf(list.filter(STATUSES.done).length, list.length)}</b>
      <span class="muted">${L('Practice accuracy', 'अभ्यास में सटीकता')}: ${tries ? Math.round(right / tries * 100) + '%' : L('Not started', 'शुरू नहीं किया')}</span></p>${statusLinks(path, list)}</div>
    <h2>${[L('By subject', 'विषय के अनुसार'), L('By chapter, highest priority first', 'अध्याय के अनुसार, ज़्यादा प्राथमिकता वाले पहले'), L('By question type, highest priority first', 'प्रश्न के प्रकार के अनुसार, ज़्यादा प्राथमिकता वाले पहले')][path.length]}</h2>
    ${parts.map(p => { const at = [...path, p.name]; return `<div class="card">
      <a class="row part" href="${esc(url(path.length < 2 ? 'report' : 'topics', at))}"><b>${title(p.name)} ›</b>${p.priority ? badge(p.priority) : ''}</a>
      <p class="muted">${doneOf(p.list.filter(STATUSES.done).length, p.list.length)}</p>${statusLinks(at, p.list)}</div>`; }).join('')}`;
}

function statusScreen(status, ...path) {
  if (!Object.hasOwn(STATUSES, status)) return report();
  const list = inTopic(path).filter(STATUSES[status]);
  const help = {
    pending: L('Questions you have not marked yet.', 'जिन प्रश्नों पर आपने अभी निशान नहीं लगाया।'),
    done: L('Questions you marked as done.', 'जिन्हें आपने पूरा हुआ चुना।'),
    revisit: L('Questions you want to see again.', 'जिन्हें आप दोबारा देखना चाहते हैं।'),
    mistakes: L('Questions you last answered wrongly in practice. One leaves this list when you answer it correctly.', 'जिनका पिछला उत्तर अभ्यास में गलत था। सही उत्तर देने पर प्रश्न इस सूची से हट जाता है।'),
  }[status];
  return `${crumbs(path.slice(0, 2), 'report')}<h1>${statusName(status)}${path.length ? `: ${title(path.at(-1))}` : ''}</h1><p class="muted">${help}</p>
    ${list.length ? `<div class="actions">${button(url('quiz', [status, ...path]), L('Practise all', 'सभी का अभ्यास करें'))}</div>${listView(list, 'type')}` : `<p>${L('Nothing here now.', 'अभी यहाँ कुछ नहीं है।')}</p>`}`;
}

// The two marks on a question. Pressing the chosen one again makes the question pending.
const markButtons = q => `<div class="marks" data-marks="${esc(q.id)}">${[['done', '✓', L('Done', 'पूरा हुआ')], ['revisit', '↻', L('Revisit', 'दोबारा देखें')]].map(([mark, sign, text]) =>
  `<button type="button" class="${mark}" data-mark="${mark}" aria-pressed="${progress[q.id]?.mark === mark}">${sign} ${text}</button>`).join('')}</div>`;

function setMark(id, mark) {
  const p = progress[id] ??= { right: 0, wrong: 0 };
  if (p.mark === mark) delete p.mark; else p.mark = mark;
  saveProgress();
  // The same question can be on the page twice, for example as a similar question.
  app.querySelectorAll(`[data-marks="${id}"] [data-mark]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.mark === p.mark));
}

// ---------- list view ----------
const select = (name, label, choices, current) => `<label>${label} <select data-filter="${name}">${choices.map(([value, text]) =>
  `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;

function listView(questions, sort) {
  listing = { questions, sort, difficulty: 'all', limit: PAGE, step: PAGE, render: listItems };
  return `<div class="filters">
      ${select('sort', L('Arrange', 'क्रम'), [['type', L('By question type', 'प्रश्न के प्रकार से')], ['asked', L('Most asked first', 'सबसे ज़्यादा पूछे गए पहले')], ['ease', L('Easiest first', 'सबसे आसान पहले')]], sort)}
      ${select('difficulty', L('Difficulty', 'कठिनाई'), [['all', L('All', 'सभी')], ...EASE_ORDER.map(d => [d, levelOf(d)])])}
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
    return (isNew ? `<h2>${title(q.chapter)}: ${title(q.type)} <span class="muted">(${sizes.get(heading)})</span></h2>` : '') + questionCard(q, i + 1);
  }).join('');
  return `<p class="muted" role="status">${plural(items.length, 'question')}</p>${html}
    ${items.length > limit ? `<button class="button" data-more>${L('Show more', 'और दिखाएँ')}</button>` : ''}`;
}

// inside: the card is already in a list of similar questions, so it does not open another one
function questionCard(q, number, inside = false) {
  return `<article class="card">
    <div class="question"><b>${number}. ${body(q)}</b></div>
    ${optionList(q)}
    ${answerBox(q)}
    ${inside ? '' : similarBox(q)}</article>`;
}

const optionList = q => q.optionsInImage ? '' : `<ol class="options" type="A" lang="hi">${q.options.map(o => `<li>${esc(o)}</li>`).join('')}</ol>`;
const trickBox = q => q.trick ? `<details class="trick"><summary>⚡ ${L('Quick trick', 'झटपट ट्रिक')}</summary><p>${english(q.trick)}</p></details>` : '';
const keyNote = q => q.keyNote ? `<p class="notice">${english(q.keyNote)}</p>` : '';
const cameLine = q => `<p class="muted"><b>${came(asked(q))}</b> · ${levelOf(q.difficulty)}<br>${esc(askedIn(q))}</p>`;
const similarBox = q => {
  const others = similarTo(q);
  return others.length ? `<details data-similar="${esc(q.id)}"><summary>${plural(timesAsked(others), 'similar question')}${L(' came', ' आए')}: ${title(q.type)}</summary></details>`
    : `<p class="muted">${L('No similar question yet', 'अभी कोई मिलता-जुलता प्रश्न नहीं')}: ${title(q.type)}</p>`;
};
const answerBox = q => `${cameLine(q)}
    ${markButtons(q)}
    ${trickBox(q)}
    <details><summary>${L('Show answer', 'उत्तर देखें')}</summary>
      <p><b>${String.fromCharCode(65 + q.answer)}${q.optionsInImage ? '' : `. <span lang="hi">${esc(q.options[q.answer])}</span>`}</b>${q.verified ? '' : L(' (not verified yet)', ' (अभी जाँचा नहीं गया)')}</p>${keyNote(q)}${q.method || q.fact ? `<p>${english(q.method || q.fact)}</p>` : ''}
    </details>`;

const askedIn = q => q.papers.map((id, i) => `${paperName(id)} (${L('Q.', 'प्र.')}${q.numbers[i]})`).join('; ');
const notes = q => `${keyNote(q)}${q.method || q.fact ? `<p>${english(q.method || q.fact)}</p>` : ''}
  ${cameLine(q)}`;

// ---------- practice, one question at a time ----------
function quiz(source, ...path) {
  const status = Object.hasOwn(STATUSES, source) && source;
  session = {
    list: inTopic(path).filter(status ? STATUSES[status] : () => true).sort((a, b) => asked(b) - asked(a)),
    index: 0, chosen: null, score: 0,
    back: status ? url('status', [status, ...path]) : url('topics', path),
  };
  return questionView();
}

function questionView() {
  const { list, index, chosen, score, back } = session;
  if (!list.length) return `<h1>${L('No questions here', 'यहाँ कोई प्रश्न नहीं है')}</h1>${button(back, L('Go back', 'वापस जाएँ'))}`;
  if (index >= list.length) return `<h1>${L('Finished', 'अभ्यास पूरा हुआ')}</h1><p>${L(`You got ${score} of ${list.length} right.`, `${list.length} में से ${score} सही।`)}</p>${button(back, L('Go back', 'वापस जाएँ'))}`;
  const q = list[index];
  const answered = chosen !== null;
  const mark = i => !answered ? '' : i === q.answer ? ' right' : i === chosen ? ' wrong' : '';
  const word = i => !answered ? '' : i === q.answer ? L(' (correct answer)', ' (सही उत्तर)') : i === chosen ? L(' (your answer)', ' (आपका उत्तर)') : '';
  return `<p class="crumbs"><a href="${esc(back)}">${L('Stop practice', 'अभ्यास बंद करें')}</a></p>
    <p class="muted">${L(`Question ${index + 1} of ${list.length}`, `${list.length} में से प्रश्न ${index + 1}`)} · ${title(q.chapter)} · ${title(q.type)}</p>
    ${answered ? '' : cameLine(q)}
    <h1 class="ask">${body(q)}</h1>
    ${q.options.map((o, i) => `<button class="card option${mark(i)}" data-option="${i}" ${answered ? 'disabled' : ''}><span lang="hi">${esc(o)}</span>${word(i)}</button>`).join('')}
    ${answered ? `<div role="status"><p><b>${chosen === q.answer ? L('Correct', 'सही') : L('Wrong', 'गलत')}</b>${q.verified ? '' : L(' (answer not verified yet)', ' (उत्तर अभी जाँचा नहीं गया)')}</p>${notes(q)}</div>` : ''}
    ${markButtons(q)}
    ${trickBox(q)}
    ${answered ? similarBox(q) + '<button class="button" data-next>' + L('Next', 'अगला') + '</button>' : ''}`;
}

// ---------- routing and events ----------
const screens = { home, topics, list, quiz, repeated: repeatedScreen, report, status: statusScreen };

function show(html) {
  app.innerHTML = (bank.papers.length < FEW ? `<div class="notice">${L(`Only ${plural(bank.papers.length, 'paper')} loaded so far, so counts and priorities are not reliable yet.`, `अभी केवल ${plural(bank.papers.length, 'paper')} जोड़े गए हैं, इसलिए गिनती और प्राथमिकता पर अभी पूरा भरोसा न करें।`)}</div>` : '') + html;
}

function route() {
  const [name, ...rest] = location.hash.slice(1).split('/');
  const screen = Object.hasOwn(screens, name) ? name : 'home';
  let args = [];
  try { args = rest.map(decodeURIComponent); } catch { /* broken link: show the top of the screen */ }
  session = listing = null;
  show(screens[screen](...args));
  const tab = screen === 'list' || (screen === 'quiz' && args[0] === 'topics') ? 'topics' : ['quiz', 'status'].includes(screen) ? 'report' : screen;
  document.querySelectorAll('nav a').forEach(a =>
    a.hash === `#${tab}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}

// The switch shows the language you can change to.
const langButton = document.getElementById('lang');
function showLanguage() {
  document.documentElement.lang = lang;
  langButton.textContent = L('हिंदी', 'English');
  langButton.lang = L('hi', 'en');
  const tabs = [L('Home', 'होम'), L('Subjects', 'विषय'), L('Repeated', 'दोहराए गए'), L('Report', 'रिपोर्ट')];
  document.querySelectorAll('nav a').forEach((a, i) => { a.textContent = tabs[i]; });
}

langButton.addEventListener('click', () => {
  lang = L('hi', 'en');
  try { localStorage.setItem('groupd-lang', lang); } catch { /* storage blocked: resets when the app closes */ }
  showLanguage();
  const at = scrollY;
  if (session) show(questionView()); // keeps the question and score
  else if (bank.questions.length) {
    const filters = [...app.querySelectorAll('[data-filter]')].map(s => [s.dataset.filter, s.value]), limit = listing?.limit;
    route();
    if (listing) {
      for (const [name, value] of filters) app.querySelector(`[data-filter="${name}"]`).value = listing[name] = value;
      listing.limit = limit;
      document.getElementById('list').innerHTML = listing.render();
    }
  }
  scrollTo(0, at);
});
showLanguage();

app.addEventListener('change', e => {
  const key = e.target.dataset.filter;
  if (!key || !listing) return;
  listing[key] = e.target.value;
  listing.limit = listing.step;
  document.getElementById('list').innerHTML = listing.render();
});

// Similar questions are added only when their box is opened, to keep the page light.
app.addEventListener('toggle', e => {
  const { group, similar, branch: key } = e.target.dataset;
  if (key) return e.target.open ? openBranches.add(key) : openBranches.delete(key);
  if (!e.target.open || (!group && !similar) || e.target.querySelector('article')) return;
  const others = group ? listing.shown[group].items.slice(1)
    : similarTo(bank.questions.find(q => q.id === similar)).sort((a, b) => asked(b) - asked(a));
  e.target.insertAdjacentHTML('beforeend', others.map((q, i) => questionCard(q, i + 1, true)).join(''));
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
  const mark = e.target.closest('[data-mark]');
  if (mark) return setMark(mark.parentElement.dataset.marks, mark.dataset.mark);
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
  app.innerHTML = `<h1>${L('Could not load the questions', 'प्रश्न नहीं खुले')}</h1><p>${L('Check your connection and reopen the app.', 'इंटरनेट जाँचें और ऐप दोबारा खोलें।')}</p>`;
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
