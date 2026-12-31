# schach-analyse

Web-App, die Chess.com-Partien auswertet: Partien über den Benutzernamen laden, jeden Zug mit Stockfish prüfen (Brillant bis Blunder), Elo-Verlauf, Winrate, Accuracy, Taktiksammlung und Reports zu Eröffnung, Blunder, Taktik, Conversion und Uhr.

Alles läuft im Browser. Partien und Analysen werden nur dort gespeichert.

## Veröffentlichen

Settings → Pages → Branch `main`, Ordner `/ (root)` → Save.

## Dateien

- `index.html`, `app.js`: Oberfläche
- `core.js`: PGN lesen, Züge bewerten, Taktiken erkennen, Reports
- `engine.js`: Stockfish 10 als WebAssembly
- `demo.js`: Beispielpartien, Computer gegen Computer
- `build.js`: `node build.js` baut alles in eine einzelne Datei (`dist/schach-analyse.html`)

## Lizenzen

GPLv3 (siehe `LICENSE`). Enthält [Stockfish 10 / stockfish.js](https://github.com/niklasf/stockfish.js) (GPLv3), [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause), [Eröffnungsnamen von Lichess](https://github.com/lichess-org/chess-openings) (CC0) und Figuren von Colin M.L. Burnett (GPLv2+).

Kein Angebot von Chess.com. Zugnoten und Accuracy sind eigene Berechnungen.
