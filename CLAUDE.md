# Group D Prep

Read [PROJECT.md](PROJECT.md) before starting: it has the purpose, decisions, structure, setup and next steps.

@PROJECT.md

## Working with the owner

- Before coding, explain what will change, why, and the advantages.
- Use simple English and short answers.
- Keep token use low: scripts read the PDFs, Claude writes only the labels.
- Commit and push only when asked. Run `git pull` first, because the owner uses two laptops.

## Rules

- No mock test.
- Questions stay in Hindi. Write every app label in both languages with `L('English', 'Hindi')`.
- Every Maths question needs a pen-free quick trick that uses its own numbers.
- Never commit PDFs, and keep the repository private.
- Never edit `data/questions.json` by hand. Change the labels, then run `node build.mjs` in `tools/`.
- After adding papers, update the counts in PROJECT.md.
