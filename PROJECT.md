# Group D Prep: project context

Everything needed to continue this project on another computer or with another Claude account.
Last updated on 31 December 2026. For the latest changes, see `git log`.

## Why we made this

The owner is a student preparing for the RRB Group D exam, with about 145 previous papers as PDFs.
Reading that many PDFs one by one does not show what matters most. This app answers:

- Which chapters and question types are asked most, so what should I study first?
- Which questions, facts and methods repeat?
- How do I solve a Maths question quickly, without pen and paper?

## What it is

An offline web app (PWA) that can be installed on a phone. Questions are in Hindi; a हिंदी/English switch at the top changes the titles, buttons and messages. Methods, facts and tricks are in English only.

**Year switch at the top:** 2026 (the default), 2025 or Both. Every screen, count and priority follows it. Done and Revisit marks stay when it is changed. The 2025 questions are loaded only when chosen, so the app still opens fast.

| Screen | What it does |
|---|---|
| Home | How many questions are done, and a priority tree: subject → chapter → question type, each with its question count. Chapters and types also show Must study (A, red), Study next (B, yellow) or Study last (C, grey) |
| Subjects | Subject → chapter → question type → method or fact, most asked first. Each level has "Practise all" and "View list". The list starts with the most asked question type |
| Must study | Choose a subject and see only its red chapters and red types, with how many are done. Opens or practises just those questions |
| Repeated | The repeated questions themselves, in three groups that are never mixed: same question, same fact, same type. Each shows how often and in which papers. Sort by most asked, latest paper or easiest; filter by subject |
| ⓘ note | Above the filters on every page: one tap explains what each choice on that page does (`filterHelp` in `js/app.js`) |
| Report | Pending, Done, Revisit and Mistakes counts by subject, chapter and type. Each count opens those questions. A mistake leaves its list when answered correctly |
| Learn Reasoning (from Home and each Reasoning chapter) | One lesson per chapter: the first thought, what to remember, the steps and a solved example for each question type, common mistakes, and how to know it is learnt. The text is in `js/learn.js`, in both languages |
| Search (🔍 on every screen) | Finds topics and questions by words in the topic, question, options or fact, in Hindi or English. Can be filtered by subject and difficulty |
| Papers (from Home) | The papers added, by exam date. Tapping one opens a window with its date, shift, question counts and PDF name, and a link to its questions in paper order. The PDFs do not give the exam time |

**Two totals:** counts on Home and in Subjects include every time a question was asked (4,800 for 2026). Progress and Report count a repeated question once (4,664 for 2026).

Every question shows how many times it came and in which papers, the similar questions of its type, its difficulty, its answer, and the method or fact behind it.
Every 2026 Maths and Reasoning question, and 701 Maths and 1,138 Reasoning questions of 2025, also has a **⚡ Quick trick**: last digit, digit sum, ruling out options, and so on. Seating and Arrangement tricks also show a picture of the final order: a round table, a row, a stack, floors or weekdays. All other Reasoning tricks have a pen sketch: jumps between numbers, a family tree, a walking path, overlapping circles and so on.

### Where it stands

**2026: complete**

- All 48 papers are done, 3 to 25 August 2026. 44 come from single PDFs. The other four (5 August shift 3, 6 August shift 1, 11 August shift 1, 25 August shift 3) come from the book `RRB-Group-D-2026.pdf`, which has all 48 papers with the official answers.
- 4,800 questions asked, 4,664 after joining repeats: Reasoning 1,435, Maths 1,196, General Science 1,173, General Awareness 860.
- 423 questions use a picture, because they contain a formula, chart or table.
- Every Maths and Reasoning question has a quick trick, and its answer was worked out.
- The book groups its questions by topic, so in those four papers the question number is not the real exam number.

**2025: first pass done, tricks started**

- One PDF book with the 101 shifts of the exam held from 27 November 2025 to February 2026. All of them are called "2025" in the app; each paper shows its real date.
- 8,055 questions: Reasoning 3,012, Maths 2,480, General Science 2,523, General Awareness 40. Each has its topic, type, difficulty and method or fact.
- Science and General Awareness were read and labelled one by one. Maths and Reasoning types come from rules (`classify-maths.mjs`, `classify-reasoning.mjs`) plus about 200 set by hand, so some are wrong. On the 2026 papers the Maths rules matched 3 of 4 hand labels. The difficulty is the usual one of that type in 2026.
- Left out: 1,980 current affairs questions (the owner's choice, because they are old) and 46 questions damaged in the PDF.
- Maths quick tricks are done for the Priority A types of the Priority A chapters (647 questions), plus Income, expense and savings (54): Mark-up and discount, Percentage of a total, Dividing in a ratio, Numbers in a ratio, Pipes and cisterns, People working together, Average. Their answers were worked out and 11 wrong types were corrected.
- Not done yet: tricks and worked-out answers for the other 2025 Maths questions, and tricks and pictures for the other 2025 Reasoning types.
- Reasoning tricks and pictures are done for the Priority A types of the Priority A chapters (1,138 questions): Count in a letter or symbol series, Number series, Letter-group analogy, Row arrangement, Circular table. Their answers were worked out and all match the PDF.

## Decisions, and the reasons

| Decision | Reason |
|---|---|
| The 101 shifts stay together as "2025", although some were held in 2026 | They are one exam, so the comparison with the August 2026 exam stays clear |
| 2025 gets basic labels first, tricks and pictures later for Priority A | 8,000 questions are too many to finish in one go, and counts are useful at once |
| A PWA, not one big PDF | It can sort, count, filter and practise, and it works offline on a phone |
| Plain HTML, CSS and JavaScript, no framework or build step | Small, fast and easy to host for free |
| No mock test | The owner does not want one. The focus is good grouping, counts and presentation |
| Scripts read the PDFs, not Claude | Claude only writes the labels, which saves a lot of tokens |
| Labels use short codes from `types.list` | The same method always has the same name, so counts are correct. It also saves tokens |
| The Repeated tab shows full questions | Asked for by the owner, instead of only topic names |
| Labels stay in English, Hindi titles come from `hindi.list` | Links and counts do not change when a title is reworded |
| Only the owner marks a question Done or Revisit; practice never changes the mark. No mark means Pending | A lucky guess should not count as done |
| Both languages of a label are written together, `L('English', 'Hindi')` in `app.js` | A label cannot be missing in one language |
| Quick trick is separate from "Show answer" | You can take a hint and still try the question |
| Maths tricks start from the options: last digit, digit sum, which number must divide the answer, odd or even, ruling out | The owner finds that most Group D Maths needs no pen and paper |
| PDFs are not in git, and the repository is private | The papers and pictures are Adda247's content |

**Priority A, B, C:** a chapter's score is the papers it appears in × the sum of (times asked × ease) for its questions.
Ease is 1 for easy, 0.7 for medium and 0.4 for hard. Chapters covering the first 50% of a subject's score are A, up to 80% are B, the rest are C.
Question types follow the same rule inside their chapter, but never rank above their chapter. Equal scores get the same priority.
**Colours:** red = A, Must study; yellow = B, Study next; grey = C, Study last. So a red type is always a top type of a top chapter. The words are shown too, and the key is on Home, on the subject pages and in the ⓘ note.
With fewer than 20 papers the app warns that counts and priorities are not reliable yet.

## How it works

```
pdf/*.pdf → extract.mjs → tools/work/<paper id>.json ─┐
                              └→ crop.mjs → images/   ├→ build.mjs → data/questions.json → the app
            labels written by Claude → tools/labels/ ─┘
```

A paper id looks like `2026-08-03-s1` (date and shift). A question id adds the number: `2026-08-03-s1-q26`.

| Path | Purpose |
|---|---|
| `index.html`, `css/style.css`, `js/app.js` | The whole app |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline use and installing |
| `data/questions.json`, `data/questions-2025.json` | The 2026 and the 2025 questions. Made by `build.mjs`, so never edit them by hand |
| `images/` | Question pictures, with the answer marks removed |
| `tools/extract.mjs` | Reads questions, options and the ticked answer from a PDF |
| `tools/crop.mjs` | Saves pictures of questions that cannot be stored as text |
| `tools/extract-book.mjs`, `tools/crop-book.mjs`, `tools/book-layout.mjs` | The same two jobs for the books with many papers (all of 2025, and four papers of 2026), which have a different layout |
| `tools/label-book.mjs` | Writes the Maths and Reasoning labels of the 2025 papers; keeps the lines of other subjects |
| `tools/labels/book-types.list` | Types set by hand for 2025, where the rules are wrong. Add corrections here |
| `tools/labels/damaged.list` | 2025 questions left out because the PDF is damaged |
| `tools/build.mjs` | Checks the labels, joins repeats and writes the data. Stops if anything is missing |
| `tools/labels/<paper id>.txt` | One label per question |
| `tools/labels/types.list` | Codes for Maths and Reasoning: chapter, type and method |
| `tools/labels/same.list` | The same question asked in different words |
| `tools/labels/hindi.list` | Hindi title of every subject, chapter and type |
| `tools/labels/tricks.list` | Quick tricks for Maths and Reasoning |
| `tools/labels/diagrams.list` | The final order for each seating picture; the app draws it (`diagramBox` in `js/app.js`) |
| `tools/labels/sketches.list` | The data of each pen sketch for the other Reasoning questions |
| `js/learn.js` | The Reasoning lessons, in the order to learn them. `build.mjs` checks that every question type has steps and an example |
| `js/sketch.js` | Draws the pen sketches; a comment above each kind explains its data |
| `fonts/` | Kalam, a free handwriting font for Hindi and English, with its licence |
| `tools/labels/corrections.list` | Answers that are wrong in the PDF |
| `maths/`, `reasoning/`, `general-science/`, `general-awareness/` | Syllabus checklists |

Progress is saved in the browser of each device (`groupd-progress` in localStorage). It is not in git and does not sync.

## Set up on another computer

1. Install Git and Node.js 22. Google Chrome is needed only for `crop.mjs`.
2. The repository is private, so sign in to GitHub as its owner, or as an account the owner has added under Settings → Collaborators.
3. Get the code and start the app:

   ```
   git clone https://github.com/Vimleshkumari/GroupD.git
   cd GroupD
   npx http-server -p 8000 -c-1
   ```

4. Open <http://localhost:8000>.

That is enough to use the app or change how it looks. **To add papers or run `build.mjs`**, two more things are needed, because they are not in git:

1. Copy the `pdf` folder from the old computer, for example by USB.
2. In Git Bash, make the working files again:

   ```
   cd tools
   npm install
   for f in ../pdf/*.pdf; do node extract.mjs "$f"; done
   node build.mjs
   ```

   For the two books, run `node book-layout.mjs <book>` and then `node extract-book.mjs <book>` before `build.mjs`. For `RRB-Group-D-2026.pdf` take only the four missing papers, by their set numbers: `node extract-book.mjs ../pdf/RRB-Group-D-2026.pdf 9,10,19,48`.
   Run `extract.mjs` first and the books after it, because the single 11 August shift 1 PDF is in Marathi and the book replaces it.
   It should print 8,055 questions for 2025 and 4,664 for 2026. The pictures are already in git, so `crop.mjs` is not needed for these papers.

Run `git pull` before starting work and `git push` after it, so the two computers do not get different versions.

## Adding a new paper

The commands are in [README.md](README.md#adding-papers). What to know as well:

- The PDF name must contain the date and shift, like `03-08-2026-S1`. The tools are made for Adda247's Hindi papers, where a tick icon marks the answer. Other layouts will need changes in `extract.mjs`.
- `extract.mjs` prints or flags questions that need a picture. Tables must be named by hand when running `crop.mjs`.
- Look at every new picture. It must be complete and must not show the answer, also not by colour: in two pictures only the right option was coloured, so they were saved in grey.
- Some questions have no text at all, only a picture. Read the picture before labelling them, or they get a wrong label or are joined as repeats of each other.
- A label line starts with the question number, then has one of these forms:

  ```
  31|T1|medium                                                 code from types.list (Maths, Reasoning)
  30|Mensuration|Area of a sector|medium|Sector area = θ/360 × πr²   chapter, type, difficulty, method or fact
  81|Economy and banking|hard|The fact, in one sentence        current affairs topic, difficulty, fact
  ```

- If a new paper is older than papers already in the app, add it to `ADDED_LATER` in `build.mjs`. Otherwise ids of old questions can change, and their tricks and Done marks are lost.
- Use an existing code, chapter or type name whenever one fits. New names split the counts.
- After `build.mjs`, open the app and check the new questions in both languages.
- Work out every Maths and Reasoning answer yourself while writing its trick. The ticks in the PDFs can be wrong.

## Known problems

- **Seven PDF answers are wrong** and are corrected in the app with a note. In 2025: 27 November shift 1 Q.84 (A, not D) and 6 February shift 1 Q.16 (A, not D). In 2026: 3 August shift 3 Q.38 (D, not C), 5 August shift 1 Q.58 (A, not B), 5 August shift 2 Q.47 (D, not A), 10 August shift 1 Q.76 (D, not B) and 12 August shift 2 Q.88 (A, not B).
- **Two questions cannot be solved**, because their text is damaged in the PDF: 11 August shift 2 Q.58 and 12 August shift 3 Q.31. Other misprints are noted in `corrections.list`, and the note shows with the answer.
- **Only the 2026 Maths and Reasoning answers and 1,839 answers of 2025 (701 Maths, 1,138 Reasoning) were worked out.** All other answers are the PDF's ticks, so a few could be wrong.
- **There are only two exams**, 2025 and August 2026. Longer trends need older papers.
- Some Hindi words come out of the PDF split in two. The known ones are in `SPLIT_WORDS` in `spaces.mjs`; add new ones there.
- Python and the GitHub command-line tool were not installed on the first computer, so nothing here depends on them.

## Next steps

1. Host the app so it opens on a phone. The suggestion is Cloudflare Pages: connect this repository, no build command, output directory `/`. The link would be open to anyone who has it.
2. The owner was offered tricks for the 2025 types Matching number sets (101) and Profit or loss % (77). Also possible: compare the Science and General Awareness answers of the other 44 papers with the official answers in the 2026 book.
3. Priority A tricks of 2025 are done for Maths and Reasoning. Priority B is next if the owner asks; check answers and types while doing it.
4. Lessons like Learn Reasoning for other subjects, if the owner asks. The owner prefers learning content (how to think, what to remember) to planner features such as a daily plan, timed revision or fact cards; do not build those unless asked.
