# Group D Prep

Read [PROJECT.md](PROJECT.md) before starting: it has the purpose, decisions, structure, setup and next steps.

@PROJECT.md

## Working with the owner

- Before coding, explain what you will do, why, and the advantages.
- Use simple English and short answers. Write every app label in both languages with `L('simple English', 'Hindi')`; questions stay in Hindi.
- Keep token use low: let the scripts read PDFs, and do not read whole PDFs or the files in `data/` into the chat.
- Do not add a mock test.
- Commit and push only when asked. Never commit PDFs, and keep the repository private.
- Run `git pull` before starting, because the owner uses two laptops.

## Rules for changes

- Never edit the files in `data/` by hand. Change `tools/labels/` and run `node build.mjs` in `tools/`.
- The app has a year switch (2026 by default, 2025, Both). Test changes with all three.
- The rules below for tricks, diagrams and sketches are required for 2026. The 2025 questions get them step by step, Priority A topics first (Maths and Reasoning Priority A types are done); `build.mjs` does not ask for them.
- Every Maths and Reasoning question needs a pen-free trick using its own numbers. Look at the options first: last digit, digit sum, which number must divide the answer, odd or even. "Only this option fits" must be tested against all four options. If there is no real shortcut, give the fastest route; do not invent one.
- Every Seating and Arrangement question needs its final order in `tools/labels/diagrams.list`, using the same seat numbers as its trick. Check the order against every clue.
- Every other Reasoning question needs a pen sketch in `tools/labels/sketches.list` (kinds in `js/sketch.js`). It must end at the same answer as the trick.
- Every Reasoning question type needs its steps and a solved example in `js/learn.js`. If new papers add a type, or break a claim such as "all 42 questions", update the lesson.
- If a PDF answer is wrong, add it to `tools/labels/corrections.list` and tell the owner.
- After changing the app or adding papers, check it at phone width (390px), in both languages and offline.
- Keep PROJECT.md up to date when a decision, count or next step changes.
