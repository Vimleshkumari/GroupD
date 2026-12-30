# Group D Prep

Read [PROJECT.md](PROJECT.md) before starting: it has the purpose, decisions, structure, setup and next steps.

@PROJECT.md

## Working with the owner

- Before coding, explain what you will do, why, and the advantages.
- Use simple English and short answers. Write every app label in both languages with `L('simple English', 'Hindi')`; questions stay in Hindi.
- Keep token use low: let the scripts read PDFs, and do not read whole PDFs or `data/questions.json` into the chat.
- Do not add a mock test.
- Commit and push only when asked. Never commit PDFs, and keep the repository private.
- Run `git pull` before starting, because the owner uses two laptops.

## Rules for changes

- Never edit `data/questions.json` by hand. Change `tools/labels/` and run `node build.mjs` in `tools/`.
- Every Maths question needs a pen-free trick using its own numbers. If there is no real shortcut, give the fastest route; do not invent one.
- If a PDF answer is wrong, add it to `tools/labels/corrections.list` and tell the owner.
- After changing the app or adding papers, check it at phone width (390px), in both languages and offline.
- Keep PROJECT.md up to date when a decision, count or next step changes.
