# Contributing

New example wheels and symbols are the most welcome contributions. So are photos of printed ones.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/layout.js` decides where the windows and answers go. `src/core/paint.js` turns that into the two printed discs.
- `src/core/check.js` reads the printed discs back and turns them to every position. It never asks the layout where things should be. Please keep it that way.
- `src/core/font.js` and `src/core/symbols.js` hold the letters and drawings, as single pen strokes. `src/core/recipe.js` reads what an AI wrote and explains mistakes.
- `src/core/prompt.js` is what every AI reads. If you add something to the format, explain it there.
- `src/web` is the page. `npm run build` joins everything into `spinsheet.html` and refreshes `skills/spinsheet/SKILL.md`. Commit both.
- `npm test` runs all the checks.

If a printed wheel shows the wrong answer, please open an issue with the recipe.
