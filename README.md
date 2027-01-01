# schach-analyse

Web-App, die Chess.com-Partien auswertet:

- **Eigene Züge:** in der Analyse Figuren antippen und für beide Seiten andere Züge spielen, der beste Zug wird immer angezeigt
- **Zugnoten:** gemeinsame Regeln für Partie und eigene Züge (`classify` in `core.js`), Eröffnungsbuch nach Stellungen (`book.js`), knappe Urteile werden ein zweites Mal genauer berechnet
- **Coach:** geschätzte Elo, Rating-Verlauf, Winrate, Aktivitätskalender, Taktiksammlung, Reports zu Blundern, Taktik, Eröffnung, Conversion und Uhr
- **Partie:** Report, Zug-für-Zug-Analyse mit Erklärungen, Insights im Vergleich mit den Gegnern
- **Training:** Aufgaben aus eigenen Fehlern, dazu ein Spiel zum Lernen der Felder
- **Elo-Ziel:** Weg zum nächsten Hunderter mit Schwächenanalyse, Tagesaufgaben und Fortschritt
- **Eröffnungstrainer:** 55 Lektionen mit Idee, Spielstil, Zugerklärungen und Mittelspielplänen, Üben mit Wiederholung, dazu 3.865 benannte Varianten

Alles läuft im Browser. Partien und Analysen werden nur dort gespeichert.

## Veröffentlichen

Settings → Pages → Branch `main`, Ordner `/ (root)` → Save.

## Dateien

- `index.html`, `app.js`: Oberfläche
- `core.js`: PGN lesen, Züge bewerten, Taktiken erkennen, Reports
- `lessons.js`: Texte der Eröffnungslektionen
- `open.js`: Logik des Eröffnungstrainers
- `goal.js`: Elo-Ziel, Ursachen verlorener Punkte und Schwerpunkte
- `why.js`: erklärt Ideen, Fehler und Pläne aus der Stellung, jede Aussage wird auf dem Brett geprüft
- `viz.js`: Figurensymbole, farbige Felder und Pfeile zu den Erklärungen
- `art.js`: Icons, Siegel, Eule und Brett
- `engine.js`: Stockfish 10 als WebAssembly
- `demo.js`: Beispielpartien, Computer gegen Computer
- `build.js`: `node build.js` baut alles in eine einzelne Datei (`dist/schach-analyse.html`)

## Lizenzen

GPLv3 (siehe `LICENSE`). Enthält [Stockfish 10 / stockfish.js](https://github.com/niklasf/stockfish.js) (GPLv3), [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause), [Eröffnungsnamen von Lichess](https://github.com/lichess-org/chess-openings) (CC0) , Figuren von Colin M.L. Burnett (GPLv2+) sowie die Schriften Onest, Syne und JetBrains Mono (OFL 1.1).

Kein Angebot von Chess.com. Zugnoten und Accuracy sind eigene Berechnungen.
