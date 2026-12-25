---
name: spinsheet
description: Design a printable paper wheel (wheel chart, volvelle) that people turn to get an answer, such as a chore picker, a spice guide, an excuse maker or a secret code wheel. Use when someone asks for a paper wheel, a wheel chart, a lookup wheel, a decision wheel to print, a decoder wheel, or a table that should become something to turn by hand.
license: MIT
---

# spinsheet

You write a small table in a JSON recipe. The spinsheet program decides where the windows go, turns every answer the right way up, checks every position of the printed wheel, and makes a page to turn on screen and print. Don't try to work out the angles yourself.

## Steps

1. Write the recipe to a file such as `wheel.json`, following the guide below.
2. Run `node <spinsheet folder>/bin/spinsheet.mjs make wheel.json --picture`. The spinsheet folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again. Shorter answers help most.
4. With `--picture` it also saves a PNG of the finished wheel and the hidden disc. Look at it if you can.
5. Give the user the HTML page. Tell them to print both sheets at 100% on thick paper, cut out the discs and the striped windows, and pin them through the middle.
6. Tell the user that spinsheet checks the wheel and not the facts, and that they should read the table once before they rely on it.

## Recipe guide

spinsheet makes a paper wheel from a table. Two paper discs sit on one pin. The rim of the lower disc shows all the choices. Turn a choice to the arrow, and the windows in the cover show the answers for it. You write the table. spinsheet decides where the windows go, turns every answer the right way up, and checks every position.

THE RECIPE is one JSON object:
- "name": the title on the cover, up to 40 characters. Short titles look best. "line": one short sentence, up to 90 characters.
- "choose": a few words below the arrow that lead to the choice, such as "I'm late for" or "The job is". Up to 24 characters.
- "windows": a list of 1 to 5 short labels, one for each window. Up to 24 characters each, better under 12.
- "rows": 4 to 24 rows like { "choice": "Monday", "answers": ["Dishes", "Leo"] }. Give one answer for each window, in the same order. Every choice must be different.
- An answer is a text, a number, or an object: { "symbol": "sun" }, { "symbol": "sun", "text": "sunny" }, { "color": "#3b82f6" } or { "color": "#3b82f6", "text": "blue" }.
- "colors": { "cover": the cover disc, "rim": the choices, "tint": the symbols }, each like "#e8412b". Choose a strong cover color and a light rim.
- "pattern" on the cover: plain, rays, rings, dots, petals, halves.
- "art": one or two symbols that get drawn on the cover.

SYMBOLS: sun, moon, star, heart, cloud, rain, snow, drop, flame, leaf, flower, tree, cactus, mountain, wave, cup, bowl, pot, pizza, bread, apple, carrot, fish, icecream, cake, dog, cat, bird, goose, bee, snail, ghost, robot, ufo, dragon, house, bed, bath, broom, bin, dishes, shirt, sock, book, pencil, brush, music, ball, car, bus, bike, rocket, clock, phone, key, bulb, gift, balloon, crown, dice, smile, sad, sleep, knot, check, cross.

WHAT FITS. The wheel is 18.6 cm wide and the letters can't be smaller than 2 mm, so less is more:
- Best: 6 to 10 choices, 2 or 3 windows, choices up to 12 letters, answers up to 14 letters.
- With 12 choices: 2 or 3 windows and answers up to 12 letters.
- With 16 to 24 choices: 1 window with up to 12 letters, or 2 windows with symbols or numbers.
- Long answers break into lines, so use words with spaces and no very long words.
- Only Latin letters (accents are fine), numbers and simple punctuation. No emoji: use "symbol".

A MATCHING WHEEL has two rings of words that slide past each other, for secret codes, time zones or anything that shifts step by step. Use this form, without windows and rows:
{ "kind": "match", "name": "Top secret", "line": "Turn A to your key letter.", "outer": { "label": "real", "items": ["A", "B", "C"] }, "inner": { "label": "secret", "items": ["A", "B", "C"] }, "colors": {}, "pattern": "rays", "art": ["key"] }
Both rings need the same number of entries, 4 to 30, clockwise. An inner entry may be "" to leave a gap. It only works if one step always means the same on both rings.

MAKE IT GOOD
- Read a full turn aloud: "choose" + choice, then each window label + its answer. It should sound like a sentence or a clear table.
- Be specific and surprising. Make every answer different. Use the names and jokes the user gave you.
- spinsheet checks the wheel, not the facts. Only write facts you are sure of. Don't make wheels for medicine, doses, first aid, whether food is safe, or anything else where a wrong answer could hurt someone.

## Example

```json
{
  "name": "Rainy day wheel",
  "line": "Ask the wheel, not your sister.",
  "choose": "There are",
  "windows": ["Play", "The loser"],
  "pattern": "rays",
  "art": ["rain"],
  "colors": { "cover": "#2f6b9a", "rim": "#bfe3f2", "tint": "#ffcf56" },
  "rows": [
    { "choice": "one of us", "answers": [{ "symbol": "book", "text": "a story" }, "reads it twice"] },
    { "choice": "two of us", "answers": [{ "symbol": "dice", "text": "dice" }, "makes tea"] },
    { "choice": "three of us", "answers": [{ "symbol": "sock", "text": "sock golf" }, "finds the socks"] },
    { "choice": "four of us", "answers": [{ "symbol": "music", "text": "statues" }, "stays a statue"] },
    { "choice": "five or more", "answers": [{ "symbol": "ghost", "text": "hide and seek" }, "counts again"] },
    { "choice": "only the cat", "answers": [{ "symbol": "cat", "text": "nothing" }, "is never the cat"] }
  ]
}
```
