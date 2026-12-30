# Group D Prep: project context

Everything needed to continue this project on another computer or with another Claude account.
Written on 30 December 2026. For the latest changes, see `git log`.

## Why we made this

The owner is a student preparing for the RRB Group D exam, with about 100 previous-year papers as PDFs.
Reading 100 PDFs one by one does not show what matters most. This app answers:

- Which chapters and question types are asked most, so what should I study first?
- Which questions, facts and methods repeat?
- How do I solve a Maths question quickly, without pen and paper?

## What it is

An offline web app (PWA) that can be installed on a phone. Questions are in Hindi; a हिंदी/English switch at the top changes the titles, buttons and messages. Methods, facts and tricks are in English only.

| Screen | What it does |
|---|---|
| Home | How many questions are done, and a priority tree: subject → chapter → question type, each with its question count. Chapters and types also show Priority A, B or C |
| Subjects | Subject → chapter → question type → method or fact, most asked first. Each level has "Practise all" and "View list" |
| Repeated | The repeated questions themselves, with how often, in which papers, and similar questions. Can be sorted and filtered |
| Report | Pending, Done, Revisit and Mistakes counts by subject, chapter and type. Each count opens those questions. A mistake leaves its list when answered correctly |
| Learn Reasoning (from Home and each Reasoning chapter) | One lesson per chapter: the first thought, what to remember, the steps and a solved example for each question type, common mistakes, and how to know it is learnt. The text is in `js/learn.js`, in both languages |
| Search (🔍 on every screen) | Finds topics and questions by words in the topic, question, options or fact, in Hindi or English. Can be filtered by subject and difficulty |
| Papers (from Home) | The papers added, by exam date. Tapping one opens a window with its date, shift, question counts and PDF name, and a link to its questions in paper order. The PDFs do not give the exam time |

**Two totals:** counts on Home and in Subjects include every time a question was asked (4,400 in all). Progress and Report count a repeated question once (4,264).

Every question shows how many times it came and in which papers, the similar questions of its type, its difficulty, its answer, and the method or fact behind it.
Every Maths and Reasoning question also has a **⚡ Quick trick**: last digit, digit sum, ruling out options, and so on. Seating and Arrangement tricks also show a picture of the final order: a round table, a row, a stack, floors or weekdays. All other Reasoning tricks have a pen sketch: jumps between numbers, a family tree, a walking path, overlapping circles and so on.

### Where it stands

- 44 papers done, 3 to 25 August 2026. The file names in `tools/labels/` show which ones.
- 4,400 questions asked, 4,264 after joining repeats: Reasoning 1,315, Maths 1,096, General Science 1,073, General Awareness 780.
- 396 questions use a picture, because they contain a formula, chart or table.
- Every Maths and Reasoning question has a quick trick, and its answer was worked out.
- 11 August shift 1 is not included: that PDF is in Marathi. Get the Hindi version.

## Decisions, and the reasons

| Decision | Reason |
|---|---|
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
| PDFs are not in git, and the repository is private | The papers and pictures are Adda247's content |

**Priority A, B, C:** a chapter's score is the papers it appears in × the sum of (times asked × ease) for its questions.
Ease is 1 for easy, 0.7 for medium and 0.4 for hard. Chapters covering the first 50% of a subject's score are A, up to 80% are B, the rest are C.
Question types follow the same rule inside their chapter. Equal scores get the same priority.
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
| `data/questions.json` | All questions. Made by `build.mjs`, so never edit it by hand |
| `images/` | Question pictures, with the answer marks removed |
| `tools/extract.mjs` | Reads questions, options and the ticked answer from a PDF |
| `tools/crop.mjs` | Saves pictures of questions that cannot be stored as text |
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

   It should print `44 paper(s), 4264 questions, 396 with pictures`. The pictures are already in git, so `crop.mjs` is not needed for these 44 papers. Remove the Marathi paper (11 August shift 1) from `pdf/` first.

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

- Use an existing code, chapter or type name whenever one fits. New names split the counts.
- After `build.mjs`, open the app and check the new questions in both languages.
- Work out every Maths and Reasoning answer yourself while writing its trick. The ticks in the PDFs can be wrong.

## Known problems

- **Five PDF answers are wrong** and are corrected in the app with a note: 3 August shift 3 Q.38 (D, not C), 5 August shift 1 Q.58 (A, not B), 5 August shift 2 Q.47 (D, not A), 10 August shift 1 Q.76 (D, not B) and 12 August shift 2 Q.88 (A, not B).
- **Two questions cannot be solved**, because their text is damaged in the PDF: 11 August shift 2 Q.58 and 12 August shift 3 Q.31. Other misprints are noted in `corrections.list`, and the note shows with the answer.
- **Only Maths and Reasoning answers were worked out.** Science and General Awareness answers are the PDF's ticks, so a few could be wrong.
- **All 44 papers are from one exam cycle**, within one month. Year-by-year trends need older papers.
- Some Hindi words come out of the PDF split in two. The known ones are in `SPLIT_WORDS` in `extract.mjs`; add new ones there.
- Python and the GitHub command-line tool were not installed on the first computer, so nothing here depends on them.

## Next steps

1. Host the app so it opens on a phone. The suggestion is Cloudflare Pages: connect this repository, no build command, output directory `/`. The link would be open to anyone who has it.
2. Add more papers, with older years included, to see what changes from year to year.
3. Lessons like Learn Reasoning for other subjects, if the owner asks. The owner prefers learning content (how to think, what to remember) to planner features such as a daily plan, timed revision or fact cards; do not build those unless asked.
