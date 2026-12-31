# RRB Group D (Level 1) Exam Preparation

Notes, syllabus checklists and practice for the Railway RRB Group D exam.

For what this project is, why it was made, and how to continue it on another computer, see [PROJECT.md](PROJECT.md).

## Exam pattern (CBT)

| Subject | Questions | Folder |
|---|---|---|
| General Intelligence and Reasoning | 30 | [reasoning](reasoning/) |
| Mathematics | 25 | [maths](maths/) |
| General Science | 25 | [general-science](general-science/) |
| General Awareness and Current Affairs | 20 | [general-awareness](general-awareness/) |
| **Total** | **100** | |

- Time: 90 minutes
- Marks: 1 per correct answer, 1/3 deducted per wrong answer
- After the CBT: Physical Efficiency Test, document verification, medical examination

This is the pattern used in past recruitments. Always confirm it against the
current official RRB notification.

## How to use

1. Open a subject folder and pick a topic from its checklist.
2. Add notes as a new file in that folder, for example `maths/percentage.md`.
3. Change `- [ ]` to `- [x]` when a topic is finished.

## The app

A small offline-ready web app (PWA) with no build step. To run it on this computer:

```
npx http-server -p 8000 -c-1
```

Then open <http://localhost:8000>.

## Adding papers

Needs Node.js, `pdftotext` (included with Git for Windows) and Google Chrome.
Put the PDFs in `pdf/`, run `npm install` once inside `tools/`, then from `tools/`:

1. `node extract.mjs ../pdf/<paper>.pdf` reads the questions and marked answers.
2. `node crop.mjs <paper id>` saves pictures of formula and chart questions.
   Add question numbers at the end for tables, for example `node crop.mjs 2026-08-03-s1 44`.
3. Write `labels/<paper id>.txt`, one line per question. Maths and Reasoning lines use the
   codes in `labels/types.list`, so the same method always has the same name.
   List reworded repeats in `labels/same.list`.
   Give every new subject, chapter or type a Hindi title in `labels/hindi.list`.
   Write one pen-free hint for every Maths and Reasoning question in `labels/tricks.list`. Check the answer while
   writing it: if the tick in the PDF is wrong, add the question to `labels/corrections.list`.
   Write the final order of every seating question in `labels/diagrams.list`; the app draws it.
   Write a pen sketch for every other Reasoning question in `labels/sketches.list`.
4. `node build.mjs` updates the files in `data/`.

The books with many papers (2025, and four papers of 2026) have their own tools: `extract-book.mjs`, `crop-book.mjs` and `label-book.mjs`.
See [PROJECT.md](PROJECT.md).
