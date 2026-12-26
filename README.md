# spinsheet

**Make a paper wheel from your own words, or ask any AI for one. Turn it to get an answer.**

**[Open spinsheet](https://ravistakumar.github.io/spinsheet/)** on your phone or computer. Nothing to install, no account.

[![Someone types an idea into spinsheet, copies it for their AI, and the AI writes a small recipe. They paste the recipe back, and a paper wheel called What’s for dinner turns and shows an answer, and its cover opens. Then the printed sheets slide in.](docs/film.gif)](docs/film.mp4)

<sub>27 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chat is a mock-up, and its answer is [one of the examples](examples/dinner.json).</sub>

It is two paper discs on a pin. Turn the lower one until your choice is at the arrow, and the right answers appear in the windows. Your AI writes the answers. spinsheet decides where every word and window goes, and checks every position of the wheel before you print it.

Whose turn it is to do the dishes. What to cook when all you have is one carrot. A secret code. An excuse for being late to the dentist.

## Make one

1. [Open spinsheet](https://ravistakumar.github.io/spinsheet/).
2. Press **Make your own**, type a question and 4 to 10 answers, and give the wheel a spin. No AI needed.
3. Or say what the wheel should answer and press **ChatGPT**, **Claude** or **Gemini**. That copies your request and opens the chat. Paste it there and send it. The answer looks like code. That is right: copy all of it, come back and press **Paste the answer**. Give the wheel a spin.
4. Print the two sheets, cut out the discs and the striped windows, and pin them together.

The whole app is one file, so you can also keep it: open [`spinsheet.html`](spinsheet.html) here on GitHub, press the download button, and open the saved file. It works offline.

spinsheet itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into. Your wish and your last 12 wheels are kept in your own browser, and one button forgets them.

![A paper wheel called Sorry I'm late. It spins, stops at Dinner, and an excuse appears in its two windows. Then the cover opens and shows the disc with all the excuses](docs/demo.gif)

## How it works

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[spinsheet<br/>checks every position of the wheel]
    C -->|good| D[Print, cut and pin it]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Putting it together

The wheel is checked by software. Nobody has cut and pinned a printed one yet, as far as we know.

- Print at 100%, not "fit to page". A line on each sheet should be 5 cm long. A4 and Letter both work.
- Use thick paper, or glue the sheets onto an empty cereal box.
- No split pin? Two buttons and a thread, or a bit of toothpick with glue on both ends, should do. Drawings on the second sheet show how.
- **Save ink** prints black lines on white, so that you can color it in.

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "spinsheet": { "command": "node", "args": ["/path/to/spinsheet/bin/spinsheet.mjs", "mcp"] }
  }
}
```

Then say "make a paper wheel that decides who does which chore". The AI gets a picture of the finished wheel, so it can look at its own work and improve it. The page lands in a `spinsheet` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/spinsheet/SKILL.md`](skills/spinsheet/SKILL.md).

**Scripts:**

```bash
node bin/spinsheet.mjs make examples/chores.json --picture
```

It writes the page and a picture, and exits with 0 when the wheel works and 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

The AI only writes a small table. This is a complete wheel:

```json
{
  "name": "Rain or shine",
  "choose": "Outside it is",
  "windows": ["Wear", "Take"],
  "art": ["rain", "sun"],
  "rows": [
    { "choice": "Raining", "answers": ["boots", { "symbol": "ball", "text": "a ball" }] },
    { "choice": "Sunny", "answers": ["a hat", { "symbol": "icecream" }] },
    { "choice": "Snowing", "answers": ["all of it", "a sledge"] },
    { "choice": "Windy", "answers": ["a hood", { "symbol": "balloon", "text": "no balloon" }] }
  ]
}
```

There is room for 4 to 24 choices and up to 5 windows, but not for all of that at once. An answer can be words, a number, a color or one of the drawings that come with spinsheet. Wheels with two rings, such as a secret code or a time zone wheel, work too. The full format is in the [guide the AI reads](skills/spinsheet/SKILL.md), and there are eight wheels to start from in [`examples`](examples).

</details>

## Good to know

- **What does it check?** It takes the two printed discs, turns them to every position and reads what is in the windows. The right answer has to be there, whole and upright, with nothing of its neighbors. That must still be true when you turn it 2 degrees too far, pin it half a millimetre off the middle and cut 1 mm beside the line. Those three numbers are our estimate of normal handwork, not a measurement.
- **What doesn't it check?** The facts. If your AI thinks paprika tastes of mint, the wheel will say so, neatly and in the right window. Read the table once before you rely on it, and don't use a wheel for medicine or anything else where a mistake can hurt someone.
- **What if it doesn't fit?** The page tells you how many letters or choices do fit, and writes a fix request for your AI.
- **Has this been done before?** For centuries. The old name is volvelle. Slide charts and pregnancy wheels are the same idea.

## Licence

[MIT](LICENSE). The wheels you make are yours.
