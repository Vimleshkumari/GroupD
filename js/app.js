import { sketch } from './sketch.js';
import { lessons, howToLearn, memoryList } from './learn.js';

const app = document.getElementById('app');
const STORE = 'groupd-progress';
const PAGE = 50; // questions added to a list at a time
const FEW = 20;  // below this many papers, warn that the counts are not reliable
let lang = 'hi';
try { lang = localStorage.getItem('groupd-lang') === 'en' ? 'en' : 'hi'; } catch { /* storage blocked: Hindi */ }
let years = '2026'; // which exams the whole app counts: '2026', '2025' or 'both'
try { years = ['2025', 'both'].includes(localStorage.getItem('groupd-years')) ? localStorage.getItem('groupd-years') : '2026'; } catch { /* storage blocked: 2026 */ }
let bank = { names: {}, papers: [], questions: [] }; // the questions of the chosen years
let paperById = new Map();
let progress = loadProgress(); // { questionId: { right, wrong, lastCorrect, mark: 'done' or 'revisit' } }
let session = null;            // practice: { list, index, chosen, score, back }
let listing = null;            // list view: { questions, sort, difficulty, limit }, plus { query, subject } in search and { paper } for one paper

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function saveProgress() {
  try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch { /* storage blocked: progress lasts until the app closes */ }
}

// ---------- language ----------
// Every label is written in both languages side by side. Questions stay in the paper's Hindi.
const L = (en, hi) => lang === 'hi' ? hi : en;
const WORDS = { question: 'प्रश्न', 'similar question': 'मिलते-जुलते प्रश्न', paper: 'पेपर', time: 'बार', type: 'प्रकार' };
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
// A type never gets a higher priority than its chapter, so A always means "must study".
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
  if (path.length === 2) {
    const chapter = priorityOf(path);
    for (const r of rows) if (r.priority < chapter) r.priority = chapter; // 'A' < 'B' < 'C'
  }
  return rows;
}

// The priority of a chapter [subject, chapter] or a type [subject, chapter, type], worked out once for the chosen year.
const priorities = new WeakMap();
function priorityOf(path) {
  if (!priorities.has(bank.questions)) priorities.set(bank.questions, new Map());
  const known = priorities.get(bank.questions), parent = path.slice(0, -1), key = JSON.stringify(parent);
  if (!known.has(key)) known.set(key, new Map(rankTopics(parent).map(r => [r.name, r.priority])));
  return known.get(key).get(path.at(-1));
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
const FOCUS = () => ({ // name on the badge, then what the colour means
  A: [L('Must study', 'ज़रूर पढ़ें'), L('asked the most, start here', 'सबसे ज़्यादा पूछा गया, यहीं से शुरू करें')],
  B: [L('Study next', 'इसके बाद'), L('after the red ones', 'लाल वाले पूरे होने पर')],
  C: [L('Study last', 'आख़िर में'), L('asked less, if time is left', 'कम पूछा गया, समय बचे तो')],
});
const badge = priority => `<span class="badge ${priority}">${priority} · ${FOCUS()[priority][0]}</span>`;
const focusKey = () => `<ul class="key">${Object.entries(FOCUS()).map(([priority, [, meaning]]) => `<li>${badge(priority)} <span>${meaning}</span></li>`).join('')}</ul>`;

const inPapers = n => L(`${n} of ${plural(bank.papers.length, 'paper')}`, `${bank.papers.length} में से ${n} पेपर`);
// "22 questions came in 8 of 8 papers · 1 repeated"
function cameIn(list) {
  const times = timesAsked(list), again = times - list.length;
  return L(`${plural(times, 'question')} came in ${inPapers(papersWith(list))}`, `${inPapers(papersWith(list))} में ${plural(times, 'question')} आए`)
    + (again ? L(` · ${again} repeated`, ` · दोहराए गए: ${again}`) : '');
}

function topicCard(href, name, list, max, priority) {
  return `<a class="card ${priority ? `focus ${priority}` : ''}" href="${esc(href)}">
    <span class="row"><b>${title(name)}</b>${priority ? badge(priority) : ''}</span>
    <span class="muted">${cameIn(list)}</span>
    ${bar(timesAsked(list) / max)}</a>`;
}

// Every paper has the same number of questions from a subject, so that is what its card says.
function subjectCard(name, list) {
  const average = timesAsked(list) / bank.papers.length, about = Math.abs(average - Math.round(average)) > 0.46;
  const each = (about ? L('about ', 'लगभग ') : '') + plural(Math.round(average), 'question');
  const perPaper = L(`${each} in every paper · ${list.length} to practise here`, `हर पेपर में ${each} · अभ्यास के लिए ${list.length}`);
  return `<a class="card" href="${esc(url('topics', [name]))}">
    <span class="row"><b>${title(name)}</b></span>
    <span class="muted">${perPaper}</span></a>`;
}

function crumbs(path, screen = 'topics', first = L('All subjects', 'सभी विषय')) {
  const parts = [[first, url(screen)], ...path.map((name, i) => [nameOf(name), url(screen, path.slice(0, i + 1))])];
  return `<p class="crumbs">${parts.map(([name, href]) => `<a href="${esc(href)}">${esc(name)}</a>`).join(' › ')}</p>`;
}

// ---------- screens ----------
function home() {
  const done = bank.questions.filter(STATUSES.done).length;
  return `<a class="card search-link" href="#search"><span aria-hidden="true">🔍</span> ${L('Search a question or topic', 'प्रश्न या विषय खोजें')}</a>
    <a class="card" href="#report"><span class="row"><b>${L('Your progress', 'आपकी प्रगति')}</b><span>${doneOf(done, bank.questions.length)}</span></span>
      ${bar(done / bank.questions.length)}</a>
    <a class="card" href="#papers"><span class="row"><b>${L('Papers added', 'जोड़े गए पेपर')}</b><span>${bank.papers.length} ›</span></span></a>
    <a class="card" href="#learn"><span class="row"><b>${L('Learn Reasoning', 'रीजनिंग सीखें')}</b><span>${L(`${lessons.length} lessons`, `${lessons.length} पाठ`)} ›</span></span>
      <span class="muted">${L('What to remember and how to think, chapter by chapter', 'क्या याद रखें और कैसे सोचें, हर अध्याय के लिए')}</span></a>
    <h2>${L('What to study first', 'पहले क्या पढ़ें')}</h2>
    <p class="muted">${L('Open a subject. Start with the red chapters, then the red types inside them.', 'विषय खोलें। लाल अध्यायों से शुरू करें, फिर उनके अंदर के लाल प्रकार पढ़ें।')}</p>
    ${focusKey()}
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
  if (!list.length) return `<h1>${L('Nothing here for the chosen year', 'चुने हुए वर्ष में यहाँ कुछ नहीं है')}</h1>${button(url('topics'), L('All subjects', 'सभी विषय'))}`;
  const actions = `<div class="actions">${button(url('quiz', ['topics', ...path]), L('Practise all', 'सभी का अभ्यास करें'))}${button(url('list', path), L('View list', 'सूची देखें'), 'plain')}</div>`;
  if (!path.length) return `<h1>${levelTitle(0)}</h1>${mostAskedGroups(list, LEVELS[0]).map(([name, items]) => subjectCard(name, items)).join('')}`;

  const ranked = (path.length === 2 || path.length === 3) && rankTopics(path.slice(0, -1)).find(r => r.name === path.at(-1));
  return `${crumbs(path.slice(0, -1))}<h1>${title(path.at(-1))}</h1>
    <p>${ranked ? badge(ranked.priority) : ''} ${cameIn(list)}</p>
    <p class="muted">${EASE_ORDER.map(d => `${levelOf(d)} ${list.filter(q => q.difficulty === d).length}`).join(' · ')}</p>
    ${actions}
    ${learnLink(path)}
    ${path.length === 2 ? cycles(list) : ''}
    ${path.length < LEVELS.length ? children(path, list) : ''}`;
}

function children(path, list) {
  const depth = path.length;
  const groups = mostAskedGroups(list, LEVELS[depth]);
  const max = Math.max(1, timesAsked(groups[0][1]));
  const priority = new Map(depth === 1 || depth === 2 ? rankTopics(path).map(r => [r.name, r.priority]) : []);
  return `<h2>${levelTitle(depth)}</h2>${priority.size ? focusKey() : ''}` + groups.map(([name, items]) =>
    // The last level has nothing below it, so it opens its questions directly.
    topicCard(url(depth === LEVELS.length - 1 ? 'list' : 'topics', [...path, name]), name, items, max, priority.get(name))).join('');
}

// Average per paper, so the year with more papers does not look more important.
function cycles(list) {
  const rows = [...groupBy(bank.papers, p => p.year)].map(([year, papers]) => {
    const ids = new Set(papers.map(p => p.id));
    return { year, average: sum(list, q => q.papers.filter(id => ids.has(id)).length) / papers.length };
  });
  const max = Math.max(...rows.map(r => r.average)) || 1;
  return `<h2>${L('Average questions per paper', 'हर पेपर में औसत प्रश्न')}</h2><div class="card">${rows.map(r =>
    `<div class="row"><span>${examName(r.year)}</span><b>${r.average.toFixed(1)}</b></div>${bar(r.average / max)}`).join('')}</div>`;
}

function list(...path) {
  return `${crumbs(path.slice(0, 3))}<h1>${path.length ? title(path.at(-1)) : L('All questions', 'सभी प्रश्न')}</h1>
    <div class="actions">${button(url('quiz', ['topics', ...path]), L('Practise all', 'सभी का अभ्यास करें'))}</div>${listView(inTopic(path), 'asked')}`;
}

const examName = year => L(`Group D ${year}`, `ग्रुप D ${year}`);

// ---------- search: topics and questions from the whole app ----------
// Makes different spellings of a word equal: small letters, no nukta, सम्बन्ध = संबंध, ² = 2, 1,200 = 1200.
const plain = s => ' ' + s.normalize('NFKC').toLowerCase().replace(/[\u093c\u200b-\u200d]/g, '').replace(/ँ/g, 'ं')
  .replace(/ङ्(?=[कखगघ])|ञ्(?=[चछजझ])|ण्(?=[टठडढ])|न्(?=[तथदध])|म्(?=[पफबभ])/g, 'ं')
  .replace(/(\d),(?=\d)/g, '$1').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const bothNames = name => `${name} ${bank.names[name] ?? ''}`;
// A search word must be the start of a word, so "age" does not find "percentage".
const hasAll = (text, words) => words.every(w => text.includes(' ' + w));

let searchIndex = null; // built at the first search
function buildIndex() {
  const topics = new Map();
  const questions = bank.questions.map(q => {
    const path = LEVELS.slice(0, 3).map(level => level(q));
    path.forEach((name, i) => {
      const at = path.slice(0, i + 1), key = JSON.stringify(at);
      if (!topics.has(key)) topics.set(key, { path: at, own: plain(bothNames(name)), all: plain(at.map(bothNames).join(' ')), times: 0 });
      topics.get(key).times += asked(q);
    });
    const question = plain([q.question, ...(q.otherWordings ?? [])].join(' ')), topic = plain(path.map(bothNames).join(' '));
    return { q, question, topic, all: `${question}${topic}${plain([...q.options, q.method ?? '', q.fact ?? ''].join(' '))}` };
  });
  return { questions, topics: [...topics.values()] };
}

const TOPICS_SHOWN = 8;
function find(query) {
  searchIndex ??= buildIndex();
  const phrase = plain(query), words = phrase.split(' ').filter(Boolean);
  if (phrase.trim().length < 2) return null;
  // Best first: the words together in the question, all of them in the question, in its topic, then in its options or fact.
  const place = x => x.question.includes(phrase) ? 0 : hasAll(x.question, words) ? 1 : hasAll(x.topic, words) ? 2 : 3;
  return {
    topics: searchIndex.topics.filter(t => hasAll(t.all, words) && words.some(w => hasAll(t.own, [w])))
      .sort((a, b) => a.path.length - b.path.length || b.times - a.times),
    questions: searchIndex.questions.filter(x => hasAll(x.all, words)).map(x => ({ q: x.q, place: place(x) }))
      .sort((a, b) => a.place - b.place || asked(b.q) - asked(a.q)).map(x => x.q),
  };
}

function searchScreen(query = '') {
  listing = { questions: [], query, sort: 'best', difficulty: 'all', subject: 'all', limit: PAGE, step: PAGE, render: searchItems };
  const subjects = [...new Set(bank.questions.map(q => q.subject))], sorts = [['best', L('Best match first', 'सबसे मिलते-जुलते पहले')], ...LIST_SORTS()];
  return `<h1>${L('Search', 'खोजें')}</h1>
    <input id="query" type="search" value="${esc(query)}" autocomplete="off" enterkeyhint="search" aria-label="${L('Search a question or topic', 'प्रश्न या विषय खोजें')}" placeholder="${L('Question, topic or fact', 'प्रश्न, विषय या तथ्य')}">
    ${filterHelp(sorts, [subjectHelp()], [difficultyHelp()])}
    <div class="filters">
      ${select('subject', L('Subject', 'विषय'), [['all', L('All', 'सभी')], ...subjects.map(s => [s, nameOf(s)])])}
      ${select('sort', L('Arrange', 'क्रम'), sorts)}
      ${difficultySelect()}
    </div><div id="list">${searchItems()}</div>`;
}

function searchItems() {
  const { query, subject } = listing, found = find(query);
  if (!found) return `<p class="muted">${L('Type at least 2 letters, in Hindi or English. Examples: percentage, प्रतिशत, blood, न्यूटन.', 'कम से कम 2 अक्षर लिखें, हिंदी या अंग्रेज़ी में। जैसे: प्रतिशत, percentage, रक्त, न्यूटन।')}</p>`;
  const wanted = name => subject === 'all' || subject === name;
  const topicsFound = found.topics.filter(t => wanted(t.path[0]));
  listing.questions = found.questions.filter(q => wanted(q.subject));
  if (!topicsFound.length && !listing.questions.length) return `<p role="status">${L('Nothing found. Try fewer words or another spelling.', 'कुछ नहीं मिला। कम शब्द या दूसरी वर्तनी लिखकर देखें।')}</p>`;
  return `${topicsFound.length ? `<h2>${L('Topics', 'विषय और अध्याय')}</h2><div class="card lines">${topicsFound.slice(0, TOPICS_SHOWN).map(t => `<a class="leaf" href="${esc(url('topics', t.path))}">
      <span class="row"><span>${title(t.path.at(-1))}${t.path.length > 1 ? `<br><span class="muted">${t.path.slice(0, -1).map(title).join(' › ')}</span>` : ''}</span><span class="muted count">${plural(t.times, 'question')}</span></span></a>`).join('')}</div>` : ''}
    <h2>${L('Questions', 'प्रश्न')}</h2>${listItems()}`;
}

let typing;
app.addEventListener('input', e => {
  if (e.target.id !== 'query') return;
  clearTimeout(typing);
  typing = setTimeout(() => {
    if (!e.target.isConnected) return;
    listing.query = e.target.value.trim();
    listing.limit = listing.step;
    // The words are kept in the address, so Back returns to the same results.
    history.replaceState(null, '', url('search', listing.query ? [listing.query] : []));
    document.getElementById('list').innerHTML = listing.render();
  }, 200);
});

// ---------- papers: which papers are in the app ----------
const paperQuestions = id => bank.questions.filter(q => q.papers.includes(id));
const numberIn = (q, id) => q.numbers[q.papers.indexOf(id)];
function paperDate(id, weekday) { // "3 August 2026, Monday"
  const [year, month, day] = id.split('-').map(Number);
  const date = new Date(year, month - 1, day), locale = L('en-IN', 'hi-IN');
  const text = `${day} ${L(date.toLocaleDateString(locale, { month: 'long' }), HINDI_MONTHS[month - 1])} ${year}`;
  return weekday ? `${text}, ${date.toLocaleDateString(locale, { weekday: 'long' })}` : text;
}
const shiftOf = id => L(`Shift ${id.split('-s')[1]}`, `शिफ्ट ${id.split('-s')[1]}`);

function papersScreen() {
  const days = [...groupBy(bank.papers, p => p.id.slice(0, 10))];
  return `<h1>${L('Papers added', 'जोड़े गए पेपर')} (${bank.papers.length})</h1>
    <p class="muted">${L(`From ${days.length} exam days. Tap a paper to see its details.`, `${days.length} परीक्षा दिनों के पेपर। जानकारी के लिए पेपर दबाएँ।`)}</p>
    ${days.map(([day, papers]) => `<h2>${paperDate(day, true)}</h2><div class="card lines">${papers.map(p =>
      `<button type="button" class="leaf" data-paper="${esc(p.id)}" aria-haspopup="dialog"><span class="row"><span>${shiftOf(p.id)}</span><span class="muted">${L('Details', 'जानकारी')} ›</span></span></button>`).join('')}</div>`).join('')}
    <dialog aria-labelledby="paper-title"></dialog>`;
}

function paperDetails(id) {
  const paper = paperById.get(id), questions = paperQuestions(id);
  const count = list => sum(list, q => q.papers.filter(p => p === id).length); // two papers ask one question twice
  const row = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  return `<div class="row"><h2 id="paper-title">${esc(paperName(id))}</h2><button type="button" class="close" data-close aria-label="${L('Close', 'बंद करें')}">✕</button></div>
    <dl>${row(L('Exam', 'परीक्षा'), `RRB ${examName(paper.year)}`)}
      ${row(L('Exam date', 'परीक्षा की तारीख'), paperDate(id, true))}
      ${row(L('Shift', 'शिफ्ट'), id.split('-s')[1] + (paper.time ? ` <span lang="en">(${esc(paper.time)})</span>` : ''))}
      ${row(L('Questions', 'प्रश्न'), count(questions))}
      ${[...groupBy(questions, LEVELS[0])].map(([name, list]) => row(`<span class="inner">${title(name)}</span>`, count(list))).join('')}
      ${row(L('Difficulty', 'कठिनाई'), EASE_ORDER.map(d => `${levelOf(d)} ${count(questions.filter(q => q.difficulty === d))}`).join(' · '))}
      ${row(L('Also asked in another paper', 'दूसरे पेपर में भी आए'), count(questions.filter(q => new Set(q.papers).size > 1)))}
      ${row(L('Your progress', 'आपकी प्रगति'), doneOf(questions.filter(STATUSES.done).length, questions.length))}
      ${row(L('PDF file', 'PDF फ़ाइल'), `<span class="file" lang="en">${esc(paper.file)}</span>`)}</dl>
    ${paper.year === '2025' ? `<p class="muted">${L('Current affairs questions of the 2025 papers are not in the app.', '2025 के पेपरों के समसामयिकी (करंट अफेयर्स) वाले प्रश्न ऐप में नहीं हैं।')}</p>` : ''}
    ${button(url('paper', [id]), L('See its questions', 'इसके प्रश्न देखें'))}`;
}

function paperScreen(id) {
  if (!paperById.has(id)) return papersScreen();
  return `<p class="crumbs"><a href="#papers">${L('All papers', 'सभी पेपर')}</a></p><h1>${esc(paperName(id))}</h1>
    ${listView(paperQuestions(id).sort((a, b) => numberIn(a, id) - numberIn(b, id)), 'paper', id)}`;
}

app.addEventListener('click', e => {
  const opener = e.target.closest('[data-paper]'), dialog = app.querySelector('dialog');
  if (opener) {
    dialog.innerHTML = paperDetails(opener.dataset.paper);
    dialog.showModal();
  } else if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); // a tap outside the window lands on the dialog itself
});

// ---------- learn: how to think in each Reasoning chapter ----------
const say = pair => esc(L(...pair));
const numbered = steps => `<ol class="steps">${steps.map(s => `<li>${say(s)}</li>`).join('')}</ol>`;
const lessonOf = chapter => lessons.find(l => l.chapter === chapter);
const inChapter = chapter => inTopic(['Reasoning', chapter]);
const perPaper = list => L(`about ${(timesAsked(list) / bank.papers.length).toFixed(1)} per paper`, `हर पेपर में लगभग ${(timesAsked(list) / bank.papers.length).toFixed(1)}`);
const learnLink = ([subject, chapter]) => subject !== 'Reasoning' || (chapter && !lessonOf(chapter)) ? ''
  : `<p><a class="part" href="${esc(url('learn', chapter ? [chapter] : []))}">📖 ${chapter ? L('How to think in this chapter', 'इस अध्याय में कैसे सोचें') : L('Learn Reasoning', 'रीजनिंग सीखें')} ›</a></p>`;

const CHARTS = {
  alphabet: () => `<div class="letters" lang="en">${Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)).map((c, i) =>
    `<span class="${'AEIOU'.includes(c) ? 'vowel' : ''}${i % 5 === 4 ? ' stop' : ''}"><b>${c}</b>${i + 1}</span>`).join('')}</div>
    <p class="muted">${L('Green = vowel. Thick border = the stops E, J, O, T, Y.', 'हरा = स्वर। मोटी रेखा = पड़ाव E, J, O, T, Y।')}</p>`,
  powers: () => [[2, 20, L('Squares', 'वर्ग')], [3, 10, L('Cubes', 'घन')]].map(([power, last, name]) => `<p><b>${name}</b></p><div class="letters powers">${
    Array.from({ length: last }, (_, i) => `<span>${i + 1}<sup>${power}</sup><b>${(i + 1) ** power}</b></span>`).join('')}</div>`).join(''),
  compass: () => {
    const names = [[130, 20, L('North', 'उत्तर')], [215, 110, L('East', 'पूर्व')], [130, 202, L('South', 'दक्षिण')], [45, 110, L('West', 'पश्चिम')]];
    const corners = [[196, 46, L('North-east', 'उत्तर-पूर्व')], [196, 176, L('South-east', 'दक्षिण-पूर्व')], [64, 176, L('South-west', 'दक्षिण-पश्चिम')], [64, 46, L('North-west', 'उत्तर-पश्चिम')]];
    return `<figure class="diagram pen"><svg viewBox="0 0 260 222" role="img" aria-label="${L('Compass: north up, east right, south down, west left', 'दिशाएँ: उत्तर ऊपर, पूर्व दाएँ, दक्षिण नीचे, पश्चिम बाएँ')}">
      <path d="M130 184V38M124 48L130 37L136 48M72 110H188M178 104L189 110L178 116M82 104L71 110L82 116M124 173L130 184L136 173"/>
      <path class="red" d="M150 78Q164 84 166 98M160 93L166 99L171 92"/>
      ${names.map(([x, y, t]) => `<text x="${x}" y="${y}">${t}</text>`).join('')}${corners.map(([x, y, t]) => `<text class="small red" x="${x}" y="${y}">${t}</text>`).join('')}</svg>
      <figcaption class="muted">${L('Red arrow = a right turn (clockwise)', 'लाल तीर = दाएँ मुड़ना (घड़ी की दिशा)')}</figcaption></figure>`;
  },
};
function rememberItem(item) {
  if (item.chart) return CHARTS[item.chart]();
  if (!item.table) return `<p>• ${say(item)}</p>`;
  const [heads, ...rows] = item.table;
  return `<table><thead><tr>${heads.map(h => `<th scope="col">${say(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${say(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function learn(chapter) {
  const lesson = lessonOf(chapter);
  if (lesson) return lessonScreen(lesson);
  const priority = new Map(rankTopics(['Reasoning']).map(r => [r.name, r.priority]));
  const types = sum(lessons, l => Object.keys(l.types).length);
  return `<h1>${L('Learn Reasoning', 'रीजनिंग सीखें')}</h1>
    <p>${L(`Reasoning has only ${lessons.length} chapters and ${types} question types. Learn the way to think for each type, and new questions will feel familiar.`, `रीजनिंग में केवल ${lessons.length} अध्याय और ${types} प्रकार के प्रश्न हैं। हर प्रकार में सोचने का तरीका सीख लें, तो नए प्रश्न भी जाने-पहचाने लगेंगे।`)}</p>
    <h2>${L('How to learn any chapter', 'कोई भी अध्याय कैसे सीखें')}</h2><div class="card">${numbered(howToLearn)}</div>
    <h2>${L(`Only ${memoryList.length} things to memorise`, `याद करने की केवल ${memoryList.length} चीज़ें`)}</h2>
    <div class="card lines">${memoryList.map(([en, hi, at]) => `<a class="leaf" href="${esc(url('learn', [at]))}"><span class="row"><span>${say([en, hi])}</span><span class="muted">›</span></span></a>`).join('')}</div>
    <h2>${L('Lessons, in the order to learn them', 'पाठ, सीखने के क्रम में')}</h2>
    <p class="muted">${L('The first four use the same alphabet skill, so learn them together.', 'पहले चार में वर्णमाला की वही समझ लगती है, इसलिए उन्हें साथ में सीखें।')}</p>
    ${lessons.map((l, i) => `<a class="card" href="${esc(url('learn', [l.chapter]))}"><span class="row"><b>${i + 1}. ${title(l.chapter)}</b>${priority.has(l.chapter) ? badge(priority.get(l.chapter)) : ''}</span>
      <span class="muted">${plural(Object.keys(l.types).length, 'type')} · ${perPaper(inChapter(l.chapter))}</span></a>`).join('')}`;
}

function lessonScreen(l) {
  const list = inChapter(l.chapter), at = lessons.indexOf(l), next = lessons[at + 1];
  // A chapter that did not come in the chosen year still shows its steps.
  const byType = list.length ? mostAskedGroups(list, LEVELS[2]) : Object.keys(l.types).map(type => [type, []]);
  return `<p class="crumbs"><a href="#learn">${L('All lessons', 'सभी पाठ')}</a></p><h1>${at + 1}. ${title(l.chapter)}</h1>
    <p class="muted">${plural(byType.length, 'type')} · ${perPaper(list)}</p>
    <div class="card think"><b>💭 ${L('Think first', 'पहले यह सोचें')}</b><p>${say(l.mind)}</p></div>
    <h2>${L('Remember this', 'यह याद रखें')}</h2><div class="card remember">${l.remember.map(rememberItem).join('')}</div>
    <h2>${L('Question types and the steps for each', 'प्रश्नों के प्रकार और हर एक के चरण')}</h2>
    ${byType.map(([type, items]) => `<div class="card"><p class="row"><b>${title(type)}</b><span class="muted count">${plural(timesAsked(items), 'question')}</span></p>
      ${numbered(l.types[type].steps)}
      <details data-example="${esc(l.types[type].example)}"><summary>${L('See a solved example', 'हल किया हुआ उदाहरण देखें')}</summary></details>
      ${items.length ? `<p><a class="part" href="${esc(url('list', ['Reasoning', l.chapter, type]))}">${L('Questions of this type', 'इस प्रकार के प्रश्न')} ›</a></p>` : ''}</div>`).join('')}
    <h2>${L('Common mistakes', 'आम गलतियाँ')}</h2><div class="card remember">${l.mistakes.map(m => `<p>✗ ${say(m)}</p>`).join('')}</div>
    <div class="card think"><b>✓ ${L('You have learnt it when', 'आपने इसे सीख लिया, जब')}</b><p>${say(l.ready)}</p></div>
    <div class="actions">${button(url('quiz', ['topics', 'Reasoning', l.chapter]), L('Practise this chapter', 'इस अध्याय का अभ्यास करें'))}${next ? button(url('learn', [next.chapter]), `${L('Next lesson', 'अगला पाठ')}: ${title(next.chapter)}`, 'plain') : ''}</div>`;
}

// ---------- must study: only the red chapters and types of one subject ----------
const mustStudy = path => inTopic(path).filter(q => priorityOf([q.subject, q.chapter, q.type]) === 'A');
let mustSubject = null; // the subject chosen last
function mustScreen(subject = mustSubject) {
  const subjects = mostAskedGroups(bank.questions, LEVELS[0]).map(([name]) => name);
  mustSubject = subject = subjects.includes(subject) ? subject : subjects[0];
  const list = mustStudy([subject]), progressLine = items => L(`asked ${plural(timesAsked(items), 'time')}`, `${plural(timesAsked(items), 'time')} पूछा गया`) + ' · ' + doneOf(items.filter(STATUSES.done).length, items.length);
  const done = list.filter(STATUSES.done).length;
  const link = (path, name, inside = name) => `<a class="leaf" href="${esc(url('mustlist', path))}"><span class="row"><span>${inside}</span><span aria-hidden="true">›</span></span></a>`;
  return `<h1>${L('Must study', 'ज़रूर पढ़ें')}</h1>
    <p class="muted">${L('Only the most asked chapters and question types of a subject.', 'विषय के केवल सबसे ज़्यादा पूछे गए अध्याय और प्रश्नों के प्रकार।')}</p>
    <div class="kinds two">${subjects.map(s => `<a href="${esc(url('must', [s]))}" ${s === subject ? 'aria-current="true"' : ''}>${title(s)}<br><b>${mustStudy([s]).length}</b></a>`).join('')}</div>
    <div class="card"><b>${doneOf(done, list.length)}</b>${bar(done / list.length)}</div>
    <div class="actions">${done < list.length ? button(url('quiz', ['must', subject]), L('Practise what is left', 'बचे हुए का अभ्यास करें')) : ''}${button(url('mustlist', [subject]), L('View all questions', 'सभी प्रश्न देखें'), 'plain')}</div>
    ${rankTopics([subject]).filter(c => c.priority === 'A').map((c, i) => {
      const types = rankTopics([subject, c.name], c.list).filter(t => t.priority === 'A');
      return `<div class="card lines focus A">${link([subject, c.name], c.name, `<b>${i + 1}. ${title(c.name)}</b><br><span class="muted">${progressLine(types.flatMap(t => t.list))}</span>`)}
        ${types.map(t => link([subject, c.name, t.name], t.name, `${title(t.name)}<br><span class="muted">${progressLine(t.list)}</span>`)).join('')}</div>`;
    }).join('')}`;
}

// The questions behind one line of that screen
function mustList(...path) {
  path = path.slice(0, 3);
  const list = mustStudy(path);
  if (!path.length || !list.length) return mustScreen(path[0]);
  mustSubject = path[0];
  return `${crumbs(path.slice(0, 1), 'must', L('Must study', 'ज़रूर पढ़ें'))}<h1>${title(path.at(-1))}</h1>
    <p>${badge('A')} ${cameIn(list)}</p>
    <div class="actions">${list.some(q => !STATUSES.done(q)) ? button(url('quiz', ['must', ...path]), L('Practise what is left', 'बचे हुए का अभ्यास करें')) : ''}</div>${listView(list, 'asked')}`;
}

// ---------- repeated: groups of questions that keep coming back ----------
const came = times => L(`This question came ${plural(times, 'time')}`, `यह प्रश्न ${plural(times, 'time')} आया`);
const GROUP_TITLES = {
  question: g => came(g.times),
  fact: g => L(`${g.times} questions on the same fact`, `एक ही तथ्य पर ${g.times} प्रश्न`),
  type: g => L(`${g.times} questions of the same type`, `एक ही प्रकार के ${g.times} प्रश्न`),
};
// The three kinds are never mixed in one list: name on the button, then what it means.
const KINDS = () => ({
  question: [L('Same question', 'वही प्रश्न'), L('The very same question, asked in more than one paper.', 'बिल्कुल वही प्रश्न, जो एक से ज़्यादा पेपर में आया।')],
  fact: [L('Same fact', 'वही तथ्य'), L('Science and GK: the questions are different, but one fact answers them all.', 'विज्ञान और सामान्य ज्ञान: प्रश्न अलग-अलग हैं, पर एक ही तथ्य से सबका उत्तर मिल जाता है।')],
  type: [L('Same type', 'वही प्रकार'), L('Maths and Reasoning: the same method with different numbers.', 'गणित और रीजनिंग: तरीका वही, बस संख्याएँ अलग।')],
});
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
  times: ['Most asked first', 'सबसे ज़्यादा पूछे गए पहले', (a, b) => b.times - a.times || b.papers - a.papers],
  last: ['Latest paper first', 'सबसे नए पेपर वाले पहले', (a, b) => b.last.localeCompare(a.last) || b.times - a.times],
  ease: ['Easiest first', 'सबसे आसान पहले', (a, b) => b.ease - a.ease || b.times - a.times],
};

let repeatKind = 'question'; // stays the same when the language or the year is changed
function repeatedScreen() {
  const all = repeatGroups(), groups = all.filter(g => g.kind === repeatKind);
  listing = { groups, sort: 'times', subject: 'all', limit: GROUP_PAGE, step: GROUP_PAGE, render: groupItems };
  const subjects = [...new Set(bank.questions.map(q => q.subject))].map(s => [s, groups.filter(g => g.path[0] === s).length]).filter(([, n]) => n);
  const sorts = Object.entries(GROUP_SORTS).map(([value, [en, hi]]) => [value, L(en, hi)]);
  return `<h1>${L('Repeated questions', 'दोहराए गए प्रश्न')}</h1>
    ${filterHelp(sorts, Object.values(KINDS()), [subjectHelp()])}
    <div class="kinds" role="group" aria-label="${L('What is repeated', 'क्या दोहराया गया')}">${Object.entries(KINDS()).map(([kind, [name]]) =>
      `<button type="button" data-kind="${kind}" aria-pressed="${kind === repeatKind}">${name}<br><b>${all.filter(g => g.kind === kind).length}</b></button>`).join('')}</div>
    <p>${KINDS()[repeatKind][1]}</p>
    <div class="filters">
      ${select('sort', L('Arrange', 'क्रम'), sorts)}
      ${select('subject', L('Subject', 'विषय'), [['all', L('All', 'सभी')], ...subjects.map(([s, n]) => [s, `${nameOf(s)} (${n})`])])}
    </div><div id="list">${groupItems()}</div>`;
}

app.addEventListener('click', e => {
  const kind = e.target.closest('[data-kind]')?.dataset.kind;
  if (!kind) return;
  repeatKind = kind;
  app.innerHTML = repeatedScreen();
  app.querySelector(`[data-kind="${kind}"]`).focus({ preventScroll: true });
});

function groupItems() {
  const { groups, sort, subject, limit } = listing;
  const found = groups.filter(g => subject === 'all' || g.path[0] === subject).sort(GROUP_SORTS[sort][2]);
  listing.shown = found;
  return `<p class="muted" role="status">${found.length ? L(`${found.length} found`, `${found.length} मिले`) : L('Nothing is repeated here yet.', 'यहाँ अभी कुछ नहीं दोहराया गया।')}</p>
    ${found.slice(0, limit).map(groupCard).join('')}
    ${found.length > limit ? `<button class="button" data-more>${L('Show more', 'और दिखाएँ')}</button>` : ''}`;
}

function groupCard(g, i) {
  const [q, ...others] = g.items;
  return `<article class="card">
    <p class="row"><b>${i + 1}. ${GROUP_TITLES[g.kind](g)}</b>${badge(priorityOf(g.path.slice(0, 3)))}</p>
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
  if (!list.length) return `<h1>${L('Nothing here for the chosen year', 'चुने हुए वर्ष में यहाँ कुछ नहीं है')}</h1>${button(url('report'), L('Report', 'रिपोर्ट'))}`;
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
    ${list.length ? `<div class="actions">${button(url('quiz', [status, ...path]), L('Practise all', 'सभी का अभ्यास करें'))}</div>${listView(list, 'asked')}` : `<p>${L('Nothing here now.', 'अभी यहाँ कुछ नहीं है।')}</p>`}`;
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

// The note above every set of filters. It explains only the choices that are on that page.
const SORT_HELP = () => ({
  best: L('Questions closest to the words you typed are on top.', 'आपके लिखे शब्दों से सबसे ज़्यादा मिलने वाले प्रश्न ऊपर।'),
  paper: L('Question 1, 2, 3… just as in the exam.', 'प्रश्न 1, 2, 3… जैसे परीक्षा में थे।'),
  asked: L('The question type that came most often in the exam is on top, with all its questions.', 'परीक्षा में जो प्रकार सबसे ज़्यादा बार आया, वह अपने सभी प्रश्नों के साथ ऊपर।'),
  chapter: L('All questions of one chapter stay together. The most asked chapter is on top.', 'एक अध्याय के सभी प्रश्न साथ रहते हैं। सबसे ज़्यादा पूछा गया अध्याय ऊपर।'),
  same: L('The very same questions that came again are on top.', 'जो प्रश्न बिल्कुल वैसे ही दोबारा आए, वे ऊपर।'),
  times: L('What came the most times is on top.', 'जो सबसे ज़्यादा बार आया, वह ऊपर।'),
  last: L('What came in the newest paper is on top.', 'जो सबसे नए पेपर में आया, वह ऊपर।'),
  ease: L('Easy ones are on top, hard ones at the end.', 'आसान ऊपर, कठिन सबसे नीचे।'),
});
const difficultyHelp = () => [L('Difficulty', 'कठिनाई'), L('Shows only easy, only medium or only hard questions.', 'केवल आसान, केवल मध्यम या केवल कठिन प्रश्न दिखाता है।')];
const subjectHelp = () => [L('Subject', 'विषय'), L('Shows only the subject you choose.', 'केवल चुना हुआ विषय दिखाता है।')];
let helpOpen = false; // stays open when the same page is drawn again
const filterHelp = (sorts, before, after) => {
  const line = ([name, meaning]) => `<li><b>${name}:</b> ${meaning}</li>`;
  return `<details class="help" ${helpOpen ? 'open' : ''}><summary><span aria-hidden="true">ⓘ</span> ${L('What do these filters mean?', 'इन फ़िल्टर का मतलब क्या है?')}</summary>
    <ul>${[...before, ...sorts.map(([value, name]) => [name, SORT_HELP()[value]]), ...after].map(line).join('')}</ul>${focusKey()}</details>`;
};
app.addEventListener('toggle', e => { if (e.target.matches('.help') && e.target.isConnected) helpOpen = e.target.open; }, true); // toggle does not bubble

// Hardly any question comes back word for word, so "most asked" counts the question types.
const LIST_SORTS = () => [['asked', L('Most asked type first', 'सबसे ज़्यादा पूछा गया प्रकार पहले')], ['chapter', L('Chapter by chapter', 'अध्याय के अनुसार')],
  ['same', L('Repeated questions first', 'दोहराए गए प्रश्न पहले')], ['ease', L('Easiest first', 'सबसे आसान पहले')]];
const difficultySelect = () => select('difficulty', L('Difficulty', 'कठिनाई'), [['all', L('All', 'सभी')], ...EASE_ORDER.map(d => [d, levelOf(d)])]);

function listView(questions, sort, paper) {
  listing = { questions, sort, paper, difficulty: 'all', limit: PAGE, step: PAGE, render: listItems };
  // A choice that would change nothing here is left out.
  const useful = { chapter: new Set(questions.map(q => q.chapter)).size > 1, same: questions.some(q => asked(q) > 1) };
  const sorts = [...(paper ? [['paper', L('Same order as the paper', 'पेपर के क्रम में')]] : []), ...LIST_SORTS().filter(([value]) => useful[value] ?? true)];
  return `${filterHelp(sorts, [], [difficultyHelp()])}
    <div class="filters">
      ${select('sort', L('Arrange', 'क्रम'), sorts, sort)}
      ${difficultySelect()}
    </div><div id="list">${listItems()}</div>`;
}

function listItems() {
  const { questions, sort, difficulty, limit, paper } = listing;
  let items = questions.filter(q => difficulty === 'all' || q.difficulty === difficulty);
  if (sort !== 'best' && sort !== 'paper') items.sort((a, b) => asked(b) - asked(a)); // these two come in their final order
  if (sort === 'ease') items.sort((a, b) => EASE_ORDER.indexOf(a.difficulty) - EASE_ORDER.indexOf(b.difficulty));
  const typeOf = q => `${q.chapter}: ${q.type}`;
  // Both group the questions by type. "chapter" keeps the types of a chapter together, the most asked chapter first.
  const byType = sort === 'asked' || sort === 'chapter';
  const groups = !byType ? [] : sort === 'asked' ? mostAskedGroups(items, typeOf)
    : mostAskedGroups(items, q => q.chapter).flatMap(([, list]) => mostAskedGroups(list, typeOf));
  if (byType) items = groups.flatMap(([, group]) => group);
  const sizes = new Map(groups.map(([name, group]) => [name, timesAsked(group)]));

  let heading = null, place = 0;
  const html = items.slice(0, limit).map((q, i) => {
    const isNew = byType && typeOf(q) !== heading;
    if (isNew) { heading = typeOf(q); place++; }
    return (isNew ? `<h2>${sort === 'asked' && groups.length > 1 ? `${place}. ` : ''}${title(q.chapter)}: ${title(q.type)} <span class="muted">${L(`asked ${plural(sizes.get(heading), 'time')}`, `${plural(sizes.get(heading), 'time')} पूछा गया`)}</span> ${badge(priorityOf([q.subject, q.chapter, q.type]))}</h2>` : '') + questionCard(q, paper ? numberIn(q, paper) : i + 1);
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
// Draws who sits where. The names come in order from tools/labels/diagrams.list.
const DAYS = () => L('Mon Tue Wed Thu Fri Sat Sun', 'सोम मंगल बुध गुरु शुक्र शनि रवि').split(' ');
function roundTable(order, outward) {
  const at = (i, r) => { const a = 2 * Math.PI * i / order.length; return [130 + r * Math.sin(a), 120 - r * Math.cos(a)].map(v => v.toFixed(1)); };
  const seats = order.map((name, i) => {
    const [x, y] = at(i, 88), [nx, ny] = at(i, 43), nose = outward ? 116 : 60, back = outward ? 107 : 69, turn = 360 * i / order.length;
    return `<path class="nose" d="M124 ${120 - back}h12L130 ${120 - nose}z" transform="rotate(${turn} 130 120)"/><circle class="seat" cx="${x}" cy="${y}" r="21"/>`
      + `<text x="${x}" y="${y}" class="${name.length > 3 ? 'long' : 'name'}">${esc(name)}</text><text x="${nx}" y="${ny}" class="place">${i + 1}</text>`;
  }).join('');
  return `<svg viewBox="0 0 260 240" aria-hidden="true"><circle class="table" cx="130" cy="120" r="56"/>${seats}</svg>`;
}
function diagramBox({ diagram }) {
  if (!diagram) return '';
  const { kind, order } = diagram, round = kind.startsWith('round');
  const places = order.map((name, i) => ({ name, place: kind === 'days' ? DAYS()[i] : i + 1 }));
  if (kind === 'floors') places.reverse(); // the top floor is drawn first
  const note = {
    round: L('Facing the centre: left = clockwise ↻, right = anticlockwise ↺', 'केंद्र की ओर मुख: बाएँ = दक्षिणावर्त ↻, दाएँ = वामावर्त ↺'),
    'round-out': L('Facing outward: right = clockwise ↻, left = anticlockwise ↺', 'बाहर की ओर मुख: दाएँ = दक्षिणावर्त ↻, बाएँ = वामावर्त ↺'),
    row: L('← Left end · Right end →', '← बायाँ छोर · दायाँ छोर →'),
    stack: L('1 = top box', '1 = सबसे ऊपर का बॉक्स'),
    floors: L('1 = lowest floor', '1 = सबसे निचला तल'),
    days: L('Monday to Sunday', 'सोमवार से रविवार'),
  }[kind];
  const long = order.some(name => name.length > 3);
  const down = kind === 'stack' || kind === 'floors' || (kind === 'days' && long);
  return `<figure class="diagram">${round ? roundTable(order, kind === 'round-out')
    : `<ol class="${down ? 'down' : long ? 'across upright' : 'across'}">${places.map(p => `<li><b lang="en">${esc(p.name)}</b><small>${p.place}</small></li>`).join('')}</ol>`}<figcaption class="muted">${note}</figcaption></figure>`;
}
const sketchBox = ({ sketch: s }) => s ? `<figure class="diagram pen">${sketch(s)}${s.kind === 'tree' ? `<figcaption class="muted">${L('□ man · ○ woman · = married · - - brother or sister', '□ पुरुष · ○ महिला · = पति-पत्नी · - - भाई-बहन')}</figcaption>`
  : s.kind === 'path' ? `<figcaption class="muted">${L('Rough drawing, not to scale', 'कच्चा चित्र, नाप के अनुसार नहीं')}</figcaption>` : ''}</figure>` : '';
const trickBox = q => q.trick ? `<details class="trick"><summary>⚡ ${L('Quick trick', 'झटपट ट्रिक')}</summary><p>${english(q.trick)}</p>${diagramBox(q)}${sketchBox(q)}</details>` : '';
const keyNote = q => q.keyNote ? `<p class="notice">${english(q.keyNote)}</p>` : '';
const cameLine = q => `<p class="muted"><b>${came(asked(q))}</b> · ${levelOf(q.difficulty)}<br>${esc(askedIn(q))}</p>`;
const similarBox = q => {
  const others = similarTo(q);
  return others.length ? `<details data-similar="${esc(q.id)}"><summary>${L(`${timesAsked(others)} more ${timesAsked(others) === 1 ? 'question' : 'questions'} of this type`, `इस प्रकार के ${timesAsked(others)} और प्रश्न`)}: ${title(q.type)}</summary></details>`
    : `<p class="muted">${L('No other question of this type yet', 'अभी इस प्रकार का कोई और प्रश्न नहीं')}: ${title(q.type)}</p>`;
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
  const status = Object.hasOwn(STATUSES, source) && source, must = source === 'must'; // must: the ones not done yet
  session = {
    list: (must ? mustStudy(path).filter(q => !STATUSES.done(q)) : inTopic(path)).filter(status ? STATUSES[status] : () => true).sort((a, b) => asked(b) - asked(a)),
    index: 0, chosen: null, score: 0,
    back: must ? url(path.length > 1 ? 'mustlist' : 'must', path) : status ? url('status', [status, ...path]) : url('topics', path),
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
const screens = { home, topics, list, quiz, must: mustScreen, mustlist: mustList, repeated: repeatedScreen, report, status: statusScreen, search: searchScreen, papers: papersScreen, paper: paperScreen, learn };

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
  const tab = screen === 'mustlist' || (screen === 'quiz' && args[0] === 'must') ? 'must' : screen === 'list' || screen === 'learn' || (screen === 'quiz' && args[0] === 'topics') ? 'topics' : ['quiz', 'status'].includes(screen) ? 'report' : screen;
  document.querySelectorAll('nav a').forEach(a =>
    a.hash === `#${tab}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
  if (screen === 'search' && !args[0]) document.getElementById('query').focus();
}

// The switch shows the language you can change to.
const langButton = document.getElementById('lang');
function showLanguage() {
  document.documentElement.lang = lang;
  langButton.textContent = L('हिंदी', 'English');
  langButton.lang = L('hi', 'en');
  document.getElementById('find').ariaLabel = L('Search', 'खोजें');
  const picker = document.getElementById('years');
  picker.ariaLabel = L('Papers of which year', 'किस वर्ष के पेपर');
  picker.options[2].text = L('Both', 'दोनों');
  const tabs = [L('Home', 'होम'), L('Subjects', 'विषय'), L('Must study', 'ज़रूर पढ़ें'), L('Repeated', 'दोहराए गए'), L('Report', 'रिपोर्ट')];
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
  if (e.target.dataset.example && e.target.open && !e.target.querySelector('.example')) {
    const q = [banks[2026], banks[2025]].map(b => b?.questions.find(x => x.id === e.target.dataset.example)).find(Boolean);
    e.target.insertAdjacentHTML('beforeend', `<div class="example"><div class="question"><b>${body(q)}</b></div>${optionList(q)}${answerBox(q)}</div>`);
    e.target.querySelector('.trick').open = true;
    return;
  }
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

// ---------- years: every screen uses only the questions of the chosen years ----------
const banks = {}; // the files loaded so far. 2026 is always loaded, because the solved examples come from it
const FILES = { 2026: 'data/questions.json', 2025: 'data/questions-2025.json' };
async function loadBank(year) {
  if (banks[year]) return;
  const res = await fetch(FILES[year]);
  if (!res.ok) throw new Error(res.status);
  banks[year] = await res.json();
  saveImages(banks[year]).catch(console.error);
}

// A question asked in both years becomes one question with the papers of both.
function joinBanks(a, b) {
  const byId = new Map(a.questions.map(q => [q.id, q]));
  for (const q of b.questions) {
    const same = byId.get(q.id);
    byId.set(q.id, same ? { ...same, papers: [...same.papers, ...q.papers], numbers: [...same.numbers, ...q.numbers] } : q);
  }
  return { names: { ...a.names, ...b.names }, papers: [...b.papers, ...a.papers], questions: [...byId.values()] };
}

async function useYears(chosen) {
  await Promise.all([loadBank(2026), chosen !== '2026' && loadBank(2025)]);
  bank = chosen === 'both' ? banks.both ??= joinBanks(banks[2026], banks[2025]) : banks[chosen];
  years = chosen;
  paperById = new Map(bank.papers.map(p => [p.id, p]));
  searchIndex = null;
}

const yearSelect = document.getElementById('years');
yearSelect.addEventListener('change', async () => {
  const chosen = yearSelect.value;
  yearSelect.disabled = true;
  app.ariaBusy = 'true';
  try {
    await useYears(chosen);
    try { localStorage.setItem('groupd-years', years); } catch { /* storage blocked: resets when the app closes */ }
    route();
  } catch (err) {
    console.error(err);
    yearSelect.value = years; // the old questions stay on the screen
    alert(L('Could not load these papers. Check your connection and try again.', 'ये पेपर नहीं खुले। इंटरनेट जाँचें और दोबारा कोशिश करें।'));
  }
  app.ariaBusy = 'false';
  yearSelect.disabled = false;
  yearSelect.focus({ preventScroll: true });
});

// Fetch pictures not saved yet, so every question also works offline.
async function saveImages({ questions }) {
  if (!('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.ready;
  const cache = await caches.open('groupd-images');
  for (const { image } of questions) if (image && !(await cache.match(image))) await cache.add(image);
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);

try {
  // If the 2025 papers cannot be loaded, the app still opens with 2026.
  await useYears(years).catch(err => { if (years === '2026') throw err; console.error(err); return useYears('2026'); });
  yearSelect.value = years;
  addEventListener('hashchange', () => { helpOpen = false; route(); });
  route();
} catch (err) {
  console.error(err);
  app.innerHTML = `<h1>${L('Could not load the questions', 'प्रश्न नहीं खुले')}</h1><p>${L('Check your connection and reopen the app.', 'इंटरनेट जाँचें और ऐप दोबारा खोलें।')}</p>`;
}
