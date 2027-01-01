# Gufomatto

Chess opening training by Integrale. *Gufo matto* is Italian for "crazy owl", and *scacco matto* is checkmate.

Choose a chess opening, learn its idea, drill it against varied replies, then play on against Stockfish.

- **52 guided openings** with the idea, a plan for each side and 263 main lines.
- **3,865 named variations** in 9,524 positions. Any of them can be drilled.
- **Study** shows the book tree with an engine evaluation for each move.
- **Drill** hides it. The opponent picks among known replies and prefers the positions you have not learned yet. It can stick to main lines or also play mistakes for you to punish.
- **Play** follows the book, then continues against Stockfish from 1320 Elo to full strength.
- **Review** brings positions back after 1, 3, 7, 16, 35 and 90 days.

Memory is stored per position, not per line, so transpositions share it. Everything runs in the browser, works offline after the first visit, and keeps progress in local storage.

## Run it

There is no build step. Serve the folder with any static server:

```
python3 -m http.server
```

`tools/` holds the scripts that built `data/book.json`, and `tools/courses.txt` is the guide text and main lines.

## Limits

The opening text and main lines were written with Claude, checked for legality and scored by Stockfish. The names come from a public list that has no game statistics, so the frequency of a reply reflects how many named lines pass through it, not how often people play it.

## Credits and licence

- Variation names: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0
- Engine: [Stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3.0
- Rules: [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause
- Pieces: Colin M.L. Burnett and Rfc1394, via [cm-chessboard](https://github.com/shaack/cm-chessboard), CC BY-SA 3.0
- Typeface: Geologica, SIL Open Font License 1.1

The site is released under GPL-3.0, see `LICENSE`.
