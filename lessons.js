/* Eröffnungslektionen, selbst geschrieben. Format je Block:
   # id | Name | Farbe | Familien (Anfang des englischen Namens, mit ; getrennt) | Stil | Schärfe 1-5 | Theorie 1-5
   I Idee · S Spielstil · W/B Plan für Weiß/Schwarz @ Pfeile in der Endstellung der ersten Variante · X typischer Fehler
   L Variantenname | Züge (englische Notation) mit {Erklärung} */
var LESSONS=String.raw`
# ital | Italienisch | w | Italian Game | Ruhig | 3 | 3
I Der Läufer auf c4 zielt auf f7, den schwächsten Punkt im schwarzen Lager. Weiß entwickelt sich schnell, rochiert früh und bereitet mit c3 den Vorstoß d4 vor.
S Erst manövrieren, dann zuschlagen. Die Stellungen sind leicht zu verstehen, bieten aber genug Spannung für einen Königsangriff. Gut für alle, die solide Entwicklung mögen.
W Der Springer wandert von b1 über d2 und f1 nach g3. Dort schaut er nach f5 und hilft beim Königsangriff. @ b1d2 d2f1 f1g3
W Verhindere mit h3 zuerst Lg4 und spiele dann d4. Der Vorstoß öffnet das Zentrum, wenn deine Figuren besser stehen. @ h2h3 d3d4
B Schwarz wartet auf den richtigen Moment für d5 und löst damit seine Zentrumsprobleme. @ d6d5
B Der Läufer geht nach e6 und bietet den Tausch des starken Läufers auf c4 an. @ c8e6
X Zu früh Sg5 spielen, wenn Schwarz schon rochiert hat. Ein Springer und ein Läufer allein gewinnen auf f7 meist nichts: Turm und Bauer sind dort weniger wert als zwei aktive Leichtfiguren.
L Ruhiges Italienisch | e4 {Besetzt das Zentrum und öffnet Dame und Läufer den Weg.} e5 {Schwarz hält im Zentrum dagegen.} Nf3 {Greift e5 an und entwickelt eine Figur. So gewinnst du Tempo.} Nc6 {Deckt e5 und entwickelt.} Bc4 {Der Läufer zielt auf f7. Diesen Punkt deckt nur der König.} Bc5 {Schwarz macht es dir nach und schaut auf f2.} c3 {Bereitet d4 vor. Ein kleiner Zug mit großer Idee.} Nf6 {Entwickelt mit Angriff auf e4.} d3 {Deckt e4 und hält die Spannung. d4 kommt später mit mehr Wucht.} d6 {Deckt e5 und öffnet den Läufer c8.} O-O {Der König ist sicher, der Turm kommt ins Spiel.} O-O {Beide Seiten haben sich gesund entwickelt.} Re1 {Stützt e4 und macht f1 für den Springer frei.} a6 {Schafft dem Läufer ein Rückzugsfeld auf a7.} a4 {Nimmt Schwarz Raum am Damenflügel und verhindert b5.} Ba7 {Der Läufer bleibt auf der Diagonale nach f2, ohne angreifbar zu sein.}
L Evans-Gambit | e4 e5 Nf3 Nc6 Bc4 Bc5 b4 {Weiß opfert einen Bauern, um den Läufer wegzulocken und Tempo für c3 und d4 zu gewinnen.} Bxb4 {Schwarz nimmt an.} c3 {Greift den Läufer an und bereitet d4 vor.} Ba5 {Hält den Bauern c3 unter Druck.} d4 {Jetzt steht das ideale Zentrum. Weiß hat dafür einen Bauern gegeben.} exd4 O-O {Entwicklung vor Material: Der Turm kommt schnell nach e1.}
L Zweispringerspiel mit Sg5 | e4 e5 Nf3 Nc6 Bc4 Nf6 {Schwarz greift e4 an, lässt aber f7 ohne Zusatzdeckung.} Ng5 {Doppelangriff auf f7. Schwarz muss genau reagieren.} d5 {Die beste Antwort: Der Bauer unterbricht die Diagonale.} exd5 Na5 {Greift den Läufer an. Auf d5 zurückzunehmen wäre riskant, wegen Sxf7.} Bb5+ {Schach mit Tempo.} c6 dxc6 bxc6 Be2 {Weiß hat einen Bauern mehr, Schwarz dafür Entwicklung.} h6 Nf3 e4 {Schwarz jagt den Springer und übernimmt die Initiative.}
# span | Spanisch | w | Ruy Lopez | Positionell | 3 | 5
I Der Läufer auf b5 setzt den Springer c6 unter Druck, der e5 deckt. Weiß gewinnt e5 nicht sofort, übt aber lange Druck auf das schwarze Zentrum aus.
S Der Klassiker für geduldige Spieler. Der Druck wächst langsam, die Pläne sind lang und strategisch. Du brauchst etwas mehr Theorie als im Italienischen.
W Nach d4 wandert der Springer über d2 und f1 nach g3. Von dort unterstützt er den Angriff am Königsflügel. @ d2d4 b1d2 d2f1
W Baue mit d4 das volle Zentrum auf. h3 hat vorher die lästige Fesselung durch Lg4 verhindert. @ d2d4
B Der Springer geht nach a5, vertreibt den Läufer b3 und macht den Weg für c5 frei. @ c6a5 c7c5
B Der Läufer kommt nach b7 und drückt auf e4. @ c8b7
X In der Hauptvariante den Läufer zu früh auf c6 tauschen. Ohne Plan gibst du damit das Läuferpaar her und nimmst selbst den Druck heraus.
L Geschlossenes Spanisch | e4 e5 Nf3 Nc6 Bb5 {Setzt den Verteidiger von e5 unter Druck.} a6 {Fragt den Läufer, was er will.} Ba4 {Der Läufer hält den Druck aufrecht.} Nf6 {Entwickelt und greift e4 an.} O-O {Weiß lässt e4 stehen, denn Sxe4 öffnet die e-Linie für den Turm.} Be7 {Schließt die e-Linie und bereitet die Rochade vor.} Re1 {Deckt e4. Jetzt droht Weiß wirklich, auf c6 zu tauschen und e5 zu nehmen.} b5 {Schwarz beendet den Druck auf c6.} Bb3 {Der Läufer steht jetzt auf der Diagonale nach f7.} d6 {Festigt e5.} c3 {Bereitet d4 vor und gibt dem Läufer das Feld c2.} O-O h3 {Verhindert Lg4, damit d4 mit voller Kraft kommt.}
L Berliner Mauer | e4 e5 Nf3 Nc6 Bb5 Nf6 {Schwarz greift sofort e4 an.} O-O Nxe4 {Nimmt den Bauern, muss ihn aber bald zurückgeben.} d4 {Öffnet das Zentrum gegen den König auf e8.} Nd6 {Greift den Läufer an.} Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8 {Die Damen sind weg. Weiß hat die bessere Bauernstruktur, Schwarz das Läuferpaar und eine sehr feste Stellung.}
L Abtauschvariante | e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 {Weiß gibt den Läufer für eine bessere Bauernstruktur.} dxc6 {Öffnet dem Läufer c8 den Weg.} O-O f6 {Deckt e5 sicher.} d4 {Weiß tauscht im Zentrum und behält am Königsflügel eine gesunde Mehrheit.} exd4 Nxd4 c5 Nb3 Qxd1 Rxd1 {Im Endspiel zählt die weiße Mehrheit: vier gegen drei Bauern am Königsflügel.}
# schott | Schottisch | w | Scotch Game | Offen | 4 | 3
I Weiß öffnet mit d4 sofort das Zentrum. Statt langer Vorbereitung gibt es schnelle Entwicklung, offene Linien und klare Ziele.
S Direkt und aktiv. Du bekommst schnell Figurenspiel und musst weniger lange Theorie kennen als im Spanischen.
W Bringe den Läufer nach b2 und stütze den Bauern e5. Er nimmt Schwarz den Raum am Königsflügel. @ c1b2
W Entwickle den Läufer nach g2. Er greift den Springer d5 an und schützt den König. @ g2g3 f1g2
B Schwarz greift mit d6 den Vorposten e5 an. @ d7d6
B Der Springer weicht nach b6 aus. Danach zielen Läufer und Springer auf c4. @ d5b6
X Den Bauern e5 gewinnen oder halten wollen und dabei die Entwicklung vergessen. In offenen Stellungen zählt jedes Tempo.
L Mieses-Variante | e4 e5 Nf3 Nc6 d4 {Öffnet sofort das Zentrum.} exd4 {Schwarz muss tauschen, sonst verliert er Raum oder e5.} Nxd4 {Der Springer steht stark im Zentrum.} Nf6 {Greift e4 an.} Nxc6 bxc6 {Schwarz stärkt sein Zentrum.} e5 {Vertreibt den Springer und gewinnt Raum.} Qe7 {Fesselt den Bauern e5 indirekt und greift ihn an.} Qe2 {Deckt e5.} Nd5 c4 {Greift den Springer an.} Ba6 {Fesselt den Bauern c4 an die Dame.} b3 {Deckt c4 und macht b2 für den Läufer frei.}
L Klassisch mit Lc5 | e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 {Greift den Springer d4 an.} Be3 {Deckt ihn und droht Abzüge.} Qf6 {Erhöht den Druck auf d4.} c3 {Stützt den Springer dauerhaft.} Nge7 {Entwickelt, ohne der Dame im Weg zu stehen.} Bc4 {Weiß zielt auf f7 und ist bereit zur Rochade.}
L Schottisches Gambit | e4 e5 Nf3 Nc6 d4 exd4 Bc4 {Weiß nimmt nicht zurück, sondern entwickelt mit Blick auf f7.} Nf6 e5 {Greift den Springer an.} d5 {Der wichtige Gegenstoß.} Bb5 Ne4 Nxd4 {Weiß hat den Bauern zurück und aktive Figuren.}
# vier | Vierspringerspiel | w | Four Knights Game; Three Knights Opening | Solide | 2 | 2
I Beide Seiten bringen zuerst alle Springer ins Spiel. Niemand greift überstürzt an, das Zentrum bleibt im Gleichgewicht.
S Klar, gesund und leicht zu lernen. Ideal als erste Eröffnung, weil sie genau die Grundregeln belohnt: Entwickeln, Zentrum, Rochade.
W Der Springer springt nach d5 und verstärkt die Fesselung auf f6. @ c3d5
W Baue mit d4 das Zentrum aus, sobald der Läufer b4 getauscht ist oder weicht. @ d3d4
B Schwarz tauscht auf c3 und spielt danach Se7 oder De7, um die Fesselung abzuschütteln. @ b4c3
B Frage den Läufer g5 mit h6, bevor Sd5 kommt. @ h7h6
X Als Schwarz die Symmetrie zu lange nachmachen. Irgendwann schlägt Weiß zuerst zu und die Kopie funktioniert nicht mehr.
L Spanisches Vierspringerspiel | e4 e5 Nf3 Nc6 Nc3 {Deckt e4 und entwickelt.} Nf6 {Alle vier Springer stehen auf ihren besten Feldern.} Bb5 {Setzt den Springer c6 unter Druck.} Bb4 {Schwarz antwortet genauso.} O-O O-O d3 {Deckt e4 und öffnet den Läufer c1.} d6 Bg5 {Die Fesselung auf f6 ist unangenehm, weil Sd5 droht.}
L Schottisches Vierspringerspiel | e4 e5 Nf3 Nc6 Nc3 Nf6 d4 {Öffnet das Zentrum mit entwickelten Figuren.} exd4 Nxd4 Bb4 {Fesselt den Springer und greift e4 an.} Nxc6 bxc6 Bd3 {Deckt e4.} d5 {Schwarz befreit sich im Zentrum.} exd5 cxd5 O-O O-O Bg5 {Beide stehen aktiv. Weiß drückt auf d5 und f6.}
# wien | Wiener Partie | w | Vienna Game; Vienna Gambit | Scharf | 4 | 2
I Sc3 deckt e4 und hält den f-Bauern beweglich. Danach kommt oft f4: ein Königsgambit, bei dem e4 schon gedeckt ist.
S Angriffslustig, aber mit weniger Risiko als das Königsgambit. Gut für Spieler, die Gegner früh aus der bekannten Theorie holen wollen.
W Nutze die offene f-Linie. Nach der Rochade steht dein Turm dort sofort aktiv. @ e1g1
W Bringe den Läufer nach g5 und erhöhe den Druck auf die Königsstellung. @ c1g5
B Schwarz entwickelt den Läufer nach g4 und fesselt den Springer f3. @ c8g4
B Der Gegenschlag c5 greift d4 an. @ c7c5
X Als Schwarz nach f4 einfach auf f4 nehmen. Danach vertreibt e5 den Springer und Schwarz steht unbequem.
L Wiener Gambit | e4 e5 Nc3 {Deckt e4 und lässt den Weg für f4 frei.} Nf6 f4 {Greift e5 an und will die f-Linie öffnen.} d5 {Die richtige Antwort: Schwarz schlägt im Zentrum zurück.} fxe5 Nxe4 {Der Springer steht stark auf e4.} Nf3 {Entwickelt und verhindert Dh4+.} Be7 d4 {Baut das Zentrum auf und stützt e5.} O-O Bd3 {Greift den starken Springer an.} f5 {Stützt den Springer.} exf6 {Weiß schlägt en passant und öffnet Linien.} Nxf6 {Ausgeglichen, mit viel Figurenspiel für beide.}
L Falle nach exf4 | e4 e5 Nc3 Nf6 f4 exf4 {Sieht natürlich aus, ist aber ein Fehler.} e5 {Der Springer hat kein gutes Feld.} Qe7 {Fesselt den Bauern kurz.} Qe2 {Löst das Problem.} Ng8 {Der Springer muss nach Hause.} Nf3 {Weiß hat Raum und Entwicklung und holt sich f4 bald zurück.}
L Ruhig mit Lc4 | e4 e5 Nc3 Nf6 Bc4 {Zielt auf f7 und bleibt flexibel.} Nc6 d3 {Deckt e4 und c4.} Bb4 {Fesselt den Springer.} Bg5 {Fesselt ebenfalls.} h6 Bxf6 Bxc3+ bxc3 Qxf6 {Weiß hat die halboffene b-Linie, Schwarz das Läuferpaar abgegeben.}
# kg | Königsgambit | w | King's Gambit | Gambit | 5 | 4
I Weiß opfert den f-Bauern, um den schwarzen e-Bauern abzulenken. Danach gehört das Zentrum Weiß und die f-Linie zeigt auf f7.
S Romantisches Angriffsschach. Beide Könige stehen oft unsicher und jeder Zug zählt. Du brauchst Mut und Spaß am Rechnen.
W Hole dir den Bauern f4 mit dem Läufer zurück. @ c1f4
W Rochiere und stelle den Turm auf die f-Linie gegen f7. @ e1g1
B Die Dame geht nach e7 und greift den Springer e5 ein weiteres Mal an. @ d8e7
B Rochiere rechtzeitig. Danach greift der Turm auf e8 den Springer e5 an. @ e8g8
X Den Königsflügel öffnen und dann langsame Züge spielen. Ohne Tempo ist der geopferte Bauer einfach weg.
L Kieseritzky-Gambit | e4 e5 f4 {Bietet den Bauern an, um e5 abzulenken.} exf4 {Schwarz nimmt an.} Nf3 {Verhindert Dh4+ und entwickelt.} g5 {Deckt f4.} h4 {Greift die Bauernkette sofort an.} g4 Ne5 {Der Springer steht zentral und greift g4 an.} Nf6 {Entwickelt und greift e4 an.} Bc4 {Zielt auf f7.} d5 {Schwarz sperrt die Diagonale.} exd5 Bd6 {Greift den Springer e5 an.} d4 {Stützt den Springer und öffnet den Läufer c1.}
L Moderne Verteidigung | e4 e5 f4 exf4 Nf3 d5 {Schwarz gibt den Bauern für schnelle Entwicklung zurück.} exd5 Nf6 Bc4 {Hält d5 noch fest.} Nxd5 O-O {Weiß hat Entwicklung und die f-Linie.} Be7 Bxd5 Qxd5 Nc3 {Entwickelt mit Angriff auf die Dame.}
L Abgelehnt mit Lc5 | e4 e5 f4 Bc5 {Schwarz lehnt ab und verhindert die kurze Rochade.} Nf3 {Vorsicht: fxe5 scheitert an Dh4+.} d6 Nc3 Nf6 Bc4 Nc6 d3 {Ein gesunder Aufbau. Weiß will den Läufer c5 mit Sa4 abtauschen und dann rochieren.}
# lauf | Läuferspiel | w | Bishop's Opening | Ruhig | 3 | 2
I Der Läufer geht sofort nach c4. Weiß umgeht damit die Russische Verteidigung und behält sich f4 oder ein ruhiges Italienisch vor.
S Flexibel und unkompliziert. Du bestimmst selbst, ob es ruhig oder scharf wird.
W Rochiere und stelle den Turm nach e1. Dein Springer auf e4 steht dann felsenfest. @ e1g1
W Die Dame kommt nach h5 oder f3 und verbindet sich mit dem Läufer b3 gegen f7. @ d1h5
B Der Läufer d6 weicht dem Abtausch aus und behält h2 im Blick. @ d6c7
B Der Läufer kommt nach f5 und tauscht oder vertreibt den Springer e4. @ c8f5
X Als Weiß zu früh Dh5 spielen und nur auf das Schäfermatt hoffen. Ein guter Gegner deckt mit Tempo und du verlierst Zeit.
L Hauptvariante mit c6 | e4 e5 Bc4 {Der Läufer schaut sofort auf f7.} Nf6 {Greift e4 an.} d3 {Deckt e4 ruhig.} c6 {Schwarz will d5 spielen.} Nf3 {Greift e5 an.} d5 {Vertreibt den Läufer und nimmt das Zentrum.} Bb3 {Der Läufer bleibt auf seiner Diagonale.} Bd6 {Deckt e5.} Nc3 {Greift d5 an.} dxe4 Ng5 {Droht auf f7 und holt e4 zurück.} O-O Ncxe4 Nxe4 Nxe4 {Weiß steht aktiv im Zentrum.}
L Übergang ins Italienische | e4 e5 Bc4 Nf6 d3 Nc6 Nf3 Bc5 O-O {Jetzt steht Italienisch auf dem Brett, nur ohne den Umweg über andere Verteidigungen.} d6 c3 O-O
# mitt | Mittelgambit und Dänisches Gambit | w | Center Game; Danish Gambit | Gambit | 5 | 2
I Weiß öffnet mit d4 im zweiten Zug das Zentrum. Im Mittelgambit kommt die Dame früh ins Spiel, im Dänischen Gambit opfert Weiß Bauern für zwei starke Läufer.
S Sehr offen und taktisch. Gegen unvorbereitete Gegner gefährlich, gegen genaue Verteidigung aber nur ausgeglichen.
W Stütze e4 mit f3 und stürme dann mit g4. Dein König steht auf c1 sicher genug. @ f2f3 g2g4
W Der Läufer kommt nach c4 und schaut auf f7. @ f1c4
B Schwarz öffnet mit d5 die Stellung, denn die weiße Dame steht dem Turm e8 gegenüber. @ d7d5
B Mit d6 öffnet Schwarz dem Läufer c8 den Weg. @ d7d6
X Die Dame zu lange im Zentrum lassen. Jeder schwarze Entwicklungszug mit Angriff auf sie kostet dich Zeit.
L Mittelgambit | e4 e5 d4 {Öffnet sofort das Zentrum.} exd4 Qxd4 {Die Dame steht aktiv, aber angreifbar.} Nc6 {Entwickelt mit Tempo.} Qe3 {Hier steht sie sicher und verhindert schnelles d5.} Nf6 Nc3 Bb4 {Setzt den Verteidiger von e4 unter Druck.} Bd2 {Hebt die Fesselung auf und bereitet die lange Rochade vor.} O-O O-O-O {König in Sicherheit, Turm auf der d-Linie.} Re8 {Schwarz zielt auf e4.}
L Dänisches Gambit | e4 e5 d4 exd4 c3 {Bietet einen zweiten Bauern an.} dxc3 Bc4 {Entwicklung statt Zurücknehmen.} cxb2 Bxb2 {Beide Läufer zielen auf den Königsflügel. Weiß hat zwei Bauern weniger.} d5 {Die beste Antwort: Schwarz gibt Material zurück.} Bxd5 Nf6 Bxf7+ {Lenkt den König ab.} Kxf7 Qxd8 Bb4+ {Holt die Dame zurück.} Qd2 Bxd2+ Nxd2 {Ein ausgeglichenes Endspiel.}
# ponz | Ponziani | w | Ponziani Opening | Offen | 3 | 2
I Weiß bereitet mit c3 sofort das volle Bauernzentrum d4 vor, noch bevor der Läufer entwickelt ist.
S Selten und voller kleiner Fallen. Gut als Überraschung, gegen richtige Antworten aber nicht mehr als ausgeglichen.
W Entwickle dich schnell. Der Läufer kommt mit Angriff auf den Springer e5 nach f4. @ c1f4
B Schwarz entwickelt den Läufer und rochiert schnell. @ f8d6
X Nach c3 fehlt dem Springer b1 das Feld c3. Wer jetzt noch weitere Bauernzüge macht, fällt in der Entwicklung zurück.
L Hauptvariante | e4 e5 Nf3 Nc6 c3 {Bereitet d4 vor, nimmt dem Springer aber das Feld c3.} Nf6 {Greift e4 an, das Weiß gerade nicht mit Sc3 decken kann.} d4 {Das Zentrum steht.} Nxe4 d5 {Vertreibt den Springer c6.} Ne7 Nxe5 Ng6 {Fordert den Springer e5 heraus.} Qd4 {Greift e4 an und deckt e5.} Qf6 Qxe4 Qxe5 Qxe5+ Nxe5 {Die Damen sind vom Brett, das Spiel ist ausgeglichen.}
# dg | Damengambit mit Weiß | w | Queen's Gambit Declined: Exchange; Queen's Gambit Declined: Modern; Queen's Gambit | Positionell | 2 | 4
I Weiß greift mit c4 den Bauern d5 an. Es ist kein echtes Opfer, denn Weiß bekommt den Bauern fast immer zurück. Das Ziel ist mehr Einfluss im Zentrum.
S Strategisch und druckvoll. Du spielst auf kleine, dauerhafte Vorteile statt auf schnelle Tricks.
W Der Minderheitsangriff: Nach der Rochade laufen b- und a-Bauer vor und schaffen eine Schwäche auf c6. @ e1g1 a1b1 b2b4
W Oder du spielst im Zentrum: f3 bereitet e4 vor. @ f2f3 e3e4
B Stütze d5 mit c6. Danach stehen deine Figuren frei. @ c7c6
B Der Springer geht nach f8 und schützt h7. Danach kann Schwarz am Königsflügel spielen. @ d7f8
X Den Läufer f1 und den Königsflügel vergessen, weil der Damenflügel so verlockend ist. Rochiere, bevor du mit b4 beginnst.
L Abtauschvariante | d4 {Besetzt das Zentrum, gedeckt durch die Dame.} d5 {Schwarz hält dagegen und verhindert e4.} c4 {Greift d5 von der Seite an.} e6 {Deckt d5, sperrt aber den Läufer c8 ein.} Nc3 {Erhöht den Druck auf d5.} Nf6 {Deckt d5 ein weiteres Mal.} cxd5 {Klärt das Zentrum und legt die Struktur fest.} exd5 Bg5 {Fesselt den Verteidiger von d5.} Be7 {Hebt die Fesselung auf.} e3 {Stützt d4 und öffnet den Läufer f1.} O-O Bd3 {Zielt auf h7.} Nbd7 Qc2 {Batterie gegen h7, zugleich Kontrolle über e4.} Re8 Nge2 {Lässt den Weg für f3 und e4 frei.}
# london | Londoner System | w | London System; Queen's Pawn Game: London; Queen's Pawn Game: Accelerated London; Indian Defense: London | System | 2 | 1
I Weiß baut sich fast immer gleich auf: Bauern auf d4, e3 und c3, der Läufer kommt vor e3 nach f4. So ist er nicht eingesperrt.
S Solide, planvoll und mit wenig Theorie. Ideal, wenn du wenig Zeit zum Lernen hast und trotzdem einen klaren Plan willst.
W Der Springer springt nach e5 und wird mit f4 gestützt. Danach folgt Angriff am Königsflügel. @ f3e5 f2f4
W Mit e4 öffnest du das Zentrum, wenn deine Figuren fertig entwickelt sind. @ e3e4
B Schwarz entwickelt den Läufer mit b6 und Lb7 auf die lange Diagonale. @ b7b6 c8b7
B Schwarz tauscht den starken Läufer auf g3. @ d6g3
X Die Züge blind herunterspielen. Achte immer auf Db6 mit Angriff auf b2 und auf Sh5 gegen deinen Läufer.
L Gegen d5 und c5 | d4 d5 Bf4 {Der Läufer kommt heraus, bevor e3 ihn einsperrt.} Nf6 e3 {Stützt d4 und öffnet den Läufer f1.} c5 {Schwarz greift das Zentrum an.} c3 {Stützt d4. Die Bauernpyramide steht.} Nc6 Nd2 {Geht nach d2, damit der c-Bauer nicht verstellt wird.} e6 Ngf3 {Kontrolliert e5, dein wichtigstes Feld.} Bd6 {Bietet den Läufertausch an.} Bg3 {Lässt den Tausch auf g3 zu und öffnet dann die h-Linie.} O-O Bd3 {Zielt auf h7. Der Aufbau ist fertig.}
L Gegen Königsindisch | d4 Nf6 Bf4 g6 {Schwarz stellt den Läufer nach g7.} e3 Bg7 Nf3 O-O Be2 {Bescheiden, aber praktisch: Gegen g6 bringt Ld3 wenig.} d6 h3 {Schafft dem Läufer ein Rückzugsfeld auf h2.}
# kat | Katalanisch | w | Catalan Opening | Positionell | 3 | 4
I Weiß verbindet das Damengambit mit einem Läufer auf g2. Dieser Läufer drückt durch das ganze Brett bis nach b7.
S Elegant und positionell. Du übst langen Druck am Damenflügel aus und gewinnst oft das Endspiel.
W Bekämpfe den Vorstoß c5. Ein Turm auf c1 bindet den schwarzen Bauern c7. @ f1c1
W Greife mit a4 die Bauern am Damenflügel an. @ a2a4
B Schwarz muss c5 durchsetzen, um sich zu befreien. @ c7c5
B Der Läufer geht nach e4 und stört die Dame auf c2. @ b7e4
X Den Bauern auf c4 zu hastig zurückholen. Oft ist Entwicklung wichtiger, weil Schwarz ihn ohnehin kaum halten kann.
L Offenes Katalanisch | d4 Nf6 c4 e6 g3 {Der Läufer kommt auf die lange Diagonale.} d5 Bg2 {Drückt auf d5 und dahinter auf b7.} Be7 Nf3 O-O O-O dxc4 {Schwarz nimmt den Bauern und öffnet dabei deinem Läufer die Diagonale.} Qc2 {Holt den Bauern in Ruhe zurück.} a6 {Bereitet b5 vor.} Qxc4 b5 Qc2 Bb7 {Schwarz stellt sich dem Läufer g2 entgegen.} Bd2 {Plant La5 mit Druck auf c7.}
L Geschlossenes Katalanisch | d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O c6 {Schwarz baut eine feste Mauer.} Qc2 Nbd7 Nbd2 {Bereitet e4 vor.} b6 e4 {Weiß öffnet das Zentrum, solange Schwarz noch unfertig ist.}
# colle | Colle-System | w | Colle System; Queen's Pawn Game: Colle; Queen's Pawn Game: Zukertort; Yusupov-Rubinstein; Rubinstein Opening | System | 2 | 1
I Weiß baut sich mit d4, e3, Ld3 und c3 auf. Dann kommt der Vorstoß e4 und öffnet alle Figuren auf einmal.
S Einfach zu merken und unterschätzt gefährlich. Gut für Einsteiger, die einen festen Plan suchen.
W Spiele e5 und vertreibe den Springer f6. Danach fehlt h7 der Verteidiger. @ e4e5
W Die Dame geht nach e2 und deckt e4, der Turm kommt nach e1. @ d1e2 f1e1
B Schwarz bringt den Läufer nach b6 in Sicherheit und stellt sich dann mit e5 dagegen. @ c5b6 e6e5
B Der Läufer kommt über b7 ins Spiel. @ b7b6 c8b7
X Den Vorstoß e4 zu lange hinauszögern. Ohne ihn bleibt dein Läufer c1 hinter e3 begraben.
L Colle mit c3 | d4 d5 Nf3 Nf6 e3 {Bescheiden, aber mit Plan.} e6 Bd3 {Zielt auf h7.} c5 c3 {Stützt d4.} Nc6 Nbd2 {Unterstützt e4.} Bd6 O-O O-O dxc5 {Tauscht erst, damit e4 stärker wird.} Bxc5 e4 {Der Schlüsselzug: Alles öffnet sich.}
L Colle-Zukertort mit b3 | d4 d5 Nf3 Nf6 e3 e6 Bd3 c5 b3 {Der Läufer geht nach b2 statt eingesperrt zu bleiben.} Nc6 O-O Bd6 Bb2 {Zwei Läufer zielen auf den Königsflügel.} O-O Ne5 {Der Springer besetzt den Vorposten und wird mit f4 gestützt.}
# tromp | Trompowsky | w | Trompowsky Attack | Scharf | 3 | 2
I Der Läufer greift schon im zweiten Zug den Springer f6 an. Weiß will ihn tauschen und Schwarz Doppelbauern geben oder ihn vertreiben.
S Unabhängig und kreativ. Du umgehst fast alle indischen Verteidigungen auf einmal.
W Decke b2 mit der Dame und baue danach mit e4 ein breites Zentrum auf. @ d1d2 e2e4
W Stütze d5 später mit c4 und entwickle den Springer nach c3. @ d1d2 c3c4 b1c3
B Schwarz greift das weiße Zentrum mit e6 an. @ e7e6
B Der Läufer kommt nach g7 und schaut auf die lange Diagonale. @ g7g6 f8g7
X Den Läufer kampflos auf f6 tauschen, ohne dass Schwarz dafür einen Nachteil bekommt.
L Hauptvariante mit Se4 | d4 Nf6 Bg5 {Greift sofort den Springer an.} Ne4 {Schwarz fragt den Läufer.} Bf4 {Weicht aus und behält den Läufer.} c5 {Greift d4 an.} f3 {Vertreibt den Springer.} Qa5+ {Zwischenschach.} c3 Nf6 d5 {Gewinnt Raum im Zentrum.} Qb6 {Greift b2 an.}
L Mit e6 und e4 | d4 Nf6 Bg5 e6 e4 {Weiß nimmt sich das Zentrum.} h6 Bxf6 Qxf6 {Schwarz hat das Läuferpaar, Weiß Raum und Entwicklung.} Nf3 d6 Nc3 {Weiß entwickelt bequem und spielt oft Dd2 mit langer Rochade.}
# torre | Torre-Angriff | w | Torre Attack; Indian Defense: Torre; Queen's Pawn Game: Torre | System | 2 | 1
I Weiß stellt den Läufer nach g5, bevor e3 ihn einsperrt. Der Aufbau ähnelt dem Londoner, drückt aber direkter auf f6.
S Ein ruhiges System mit Angriffschancen. Leicht zu lernen und gegen e6 besonders passend.
W Der Springer geht nach e5, danach stützt ihn f4. @ f3e5 f2f4
W Tausche auf c5 und öffne dann mit e4 das Zentrum. @ d4c5 e3e4
B Schwarz greift am Damenflügel mit b6 und Lb7 oder La6 an. @ b7b6 c8a6
B Die Dame geht nach b6 und fragt nach b2. @ d8b6
X Den Bauern b2 übersehen. Sobald dein Läufer c1 verlassen hat, ist er ungedeckt.
L Klassischer Aufbau | d4 Nf6 Nf3 e6 Bg5 {Fesselt den Springer f6.} c5 {Schwarz greift das Zentrum an.} e3 {Stützt d4.} Be7 Nbd2 {Bereitet e4 vor und lässt den c-Bauern frei.} d5 c3 {Die Pyramide steht.} Nc6 Bd3 {Zielt auf h7.} O-O O-O {Beide sind fertig. Jetzt beginnt der Plan mit Se5.}
# jobava | Jobava-London und Veresov | w | Rapport-Jobava; Richter-Veresov; Queen's Pawn Game: Chigorin; Queen's Pawn Game: Veresov | Scharf | 4 | 2
I Weiß entwickelt den Springer nach c3 vor den c-Bauern. Das wirkt unlogisch, bringt aber schnelle Figuren und Drohungen wie Sb5.
S Angriffslustig und modern. Deine Gegner kennen diese Stellungen oft kaum.
W Rochiere kurz, stelle den Turm nach e1 und nutze das Feld e5. @ f3e5
W Der Springer geht nach a4 und besetzt das Feld c5. @ c3a4 a4c5
B Schwarz fesselt mit Lg4 den Springer f3. @ c8g4
B Schwarz baut sich mit e6 und Ld6 fest auf. @ e7e6
X Den Springer nach b5 schicken, wenn c7 gut gedeckt ist. Dann läuft er nach a6 in die Irre.
L Jobava mit c5 | d4 d5 Nc3 {Verstellt den c-Bauern, bringt aber schnell Figuren.} Nf6 Bf4 {Schaut auf c7. Sb5 liegt in der Luft.} c5 {Schwarz schlägt im Zentrum zu.} e3 cxd4 exd4 {Weiß hat die halboffene e-Linie.} a6 {Verhindert Sb5.} Nf3 Nc6 Be2 {Ruhig entwickeln und kurz rochieren.}
L Veresov mit Lg5 | d4 d5 Nc3 Nf6 Bg5 {Drückt auf den Verteidiger von e4 und d5.} Nbd7 f3 {Weiß will e4 erzwingen.} c6 e4 {Das Zentrum steht, der Kampf beginnt.} dxe4 fxe4 e5 {Schwarz schlägt sofort zurück.}
# bdg | Blackmar-Diemer-Gambit | w | Blackmar-Diemer Gambit | Gambit | 5 | 2
I Weiß opfert einen Bauern für offene Linien und schnelle Entwicklung. Fast alle Figuren zeigen danach auf den schwarzen König.
S Reiner Angriff. Im Schnellschach macht das viel Spaß, bei genauer Verteidigung ist Schwarz aber objektiv im Vorteil.
W Die Dame geht nach h4 und der Läufer nach h6. Danach droht Sg5. @ e1h4 c1h6
W Hab keine Angst um d4: Nimmt die Dame dort mit Schach, kommt dein Läufer mit Tempo nach e3. @ c1e3
B Schwarz tauscht Figuren, denn jedes Endspiel mit Mehrbauer ist gut. @ c8g4
B Greife d4 an und zwinge Weiß zur Verteidigung. @ b8c6
X Als Weiß Figuren tauschen. Mit jedem Tausch schwindet der Angriff, der fehlende Bauer bleibt.
L Bogoljubow-Verteidigung | d4 d5 e4 {Bietet den Bauern an.} dxe4 Nc3 {Entwickelt und greift e4 an.} Nf6 f3 {Das eigentliche Gambit: Weiß will Linien statt Material.} exf3 Nxf3 {Weiß hat Entwicklung und die f-Linie.} g6 {Schwarz baut eine feste Königsstellung.} Bc4 {Zielt auf f7.} Bg7 O-O O-O Qe1 {Die Dame geht nach h4 zum Angriff. Weiß lässt sogar d4 hängen, denn nach Dxd4+ kommt Le3 mit Tempo.}
# eng | Englisch | w | English Opening; English Orangutan | Positionell | 2 | 3
I Weiß kontrolliert d5 von der Seite, statt das Zentrum sofort zu besetzen. Oft entsteht ein Sizilianisch mit vertauschten Farben und einem Tempo mehr.
S Flexibel und strategisch. Du bekommst Druck auf den hellen Feldern und am Damenflügel.
W Rücke am Damenflügel mit a3 und b4 vor. Der Läufer g2 unterstützt das. @ a2a3 b2b4
W Der Springer geht nach e4 oder a4 und schielt auf c5. @ c3e4
B Schwarz stellt den Läufer nach e6 und kontrolliert d5. @ c8e6
B Schwarz rückt mit f5 am Königsflügel vor. @ f7f5
X Ohne Plan nur Figuren entwickeln. Englisch lebt vom Spiel am Damenflügel, sonst übernimmt Schwarz das Zentrum.
L Umgekehrter Drache | c4 {Kontrolliert d5 mit einem Flügelbauern.} e5 {Schwarz nimmt sich das Zentrum.} Nc3 Nf6 Nf3 {Greift e5 an.} Nc6 g3 {Der Läufer kommt nach g2 und schaut auf d5.} d5 {Schwarz öffnet das Spiel.} cxd5 Nxd5 Bg2 {Drückt auf den Springer.} Nb6 {Weicht der Gefahr auf der Diagonale aus.} O-O Be7 d3 O-O {Weiß spielt am Damenflügel, Schwarz im Zentrum.}
L Symmetrisch | c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O d4 {Weiß bricht die Symmetrie und öffnet das Zentrum.} cxd4 Nxd4 {Der Springer steht stark und Weiß hat mehr Raum.}
# reti | Réti-Eröffnung | w | Réti Opening; Zukertort Opening | Positionell | 2 | 2
I Weiß lässt Schwarz das Zentrum und greift es dann mit c4 und zwei Läufern von den Flügeln an.
S Modern und flexibel. Du behältst alle Möglichkeiten offen und kannst in Katalanisch oder Englisch übergehen.
W Spiele auf d5: Der Bauer c4 und der Läufer g2 drücken gemeinsam. @ c4d5
W Die Dame geht nach e2, die Türme nach d1 und c1. Danach folgt d4 oder d3 und e4. @ d1e2 d2d4
B Schwarz gewinnt mit d4 Raum. @ d5d4
B Der Läufer geht mit b6 nach b7 und tauscht den starken Läufer g2. @ b7b6 c8b7
X Das Zentrum zu lange ignorieren. Irgendwann musst du es mit d4 oder e4 angreifen.
L Doppeltes Fianchetto | Nf3 {Verhindert e5 und legt sich noch nicht fest.} d5 c4 {Greift das Zentrum von der Seite an.} e6 g3 Nf6 Bg2 Be7 O-O O-O b3 {Der zweite Läufer kommt auf die lange Diagonale.} c5 Bb2 {Zwei Läufer durchschneiden das Brett.} Nc6 e3 {Hält d4 unter Kontrolle.}
# kia | Königsindischer Angriff | w | King's Indian Attack | System | 3 | 1
I Weiß baut sich mit Sf3, g3, Lg2, d3 und e4 auf, egal was Schwarz spielt. Dann schließt e5 das Zentrum und der Angriff rollt am Königsflügel.
S Ein System mit klarem Angriffsplan. Viele große Spieler haben damit schöne Mattangriffe gewonnen.
W Rücke mit h4 vor und nimm Schwarz den Raum vor dem König. @ h2h4
W Der Springer geht nach e3 oder über h2 nach g4. Danach zielt alles auf f6 und h6. @ f1e3 e3g4
B Schwarz ist am Damenflügel schneller: a5, b4 und a4 öffnen Linien. @ b5b4 a7a5
B Die Dame geht nach c7 und greift e5 an. @ d8c7
X Den Angriff beginnen, bevor e5 gespielt ist. Ohne geschlossenes Zentrum schlägt Schwarz dort zurück.
L Gegen den französischen Aufbau | Nf3 d5 g3 {Bereitet den Läufer auf g2 vor.} Nf6 Bg2 e6 O-O Be7 d3 {Stützt e4.} O-O Nbd2 {Unterstützt e4.} c5 e4 {Der erste Teil des Plans ist fertig.} Nc6 Re1 {Stützt den kommenden Vorstoß e5.} b5 {Schwarz startet am Damenflügel.} e5 {Schließt das Zentrum und vertreibt den Verteidiger f6.} Nd7 Nf1 {Der Springer macht sich auf den Weg zum Königsflügel.}
# bird | Bird-Eröffnung | w | Bird Opening | Scharf | 4 | 2
I Weiß kontrolliert mit f4 das Feld e5. Es ist Holländisch mit vertauschten Farben und einem Tempo mehr.
S Ungewöhnlich und angriffslustig. Dein König steht etwas offener, dafür hast du klare Pläne am Königsflügel.
W Die Dame geht nach h4 und unterstützt den Angriff. @ e1h4
W Bereite e4 mit Sbd2 vor und öffne dann die Stellung. @ b1d2 e3e4
B Schwarz bereitet mit Te8 den Vorstoß e5 vor. @ f8e8 e7e5
B Der Läufer kommt über b6 nach b7. @ b7b6 c8b7
X Den König vernachlässigen. Nach f4 ist die Diagonale h4 bis e1 offen.
L Gegen g6 | f4 {Kontrolliert e5.} d5 Nf3 g6 e3 Bg7 Be2 {Bereitet die schnelle Rochade vor.} Nf6 O-O O-O d3 {Bereitet e4 vor.} c5 Qe1 {Die Dame zielt auf h4 und stützt e4.} Nc6
L Froms Gambit | f4 e5 {Schwarz opfert einen Bauern für Angriff.} fxe5 d6 exd6 Bxd6 {Droht Matt mit Dh4+.} Nf3 {Deckt h4. Pflicht!} g5 {Will den Verteidiger vertreiben.} g3 {Schafft dem Springer Platz auf h4 und deckt den König.} g4 Nh4 {Weiß hat einen Bauern mehr, muss aber genau spielen.}
# larsen | Larsen-Eröffnung | w | Nimzo-Larsen Attack | Flexibel | 3 | 1
I Der Läufer kommt nach b2 und drückt von Anfang an auf e5. Weiß lockt Schwarz ins Zentrum und greift es dann an.
S Kreativ und selten. Du bekommst eigene Stellungen, in denen Verständnis mehr zählt als Auswendiglernen.
W Rochiere und stelle den Turm auf die f-Linie. Dann wächst der Druck auf e5. @ e1g1
W Tausche den Läufer b5 gegen den Springer c6, der e5 deckt. @ b5c6
B Schwarz deckt e5 mit f6 und behält ein starkes Zentrum. @ f7f6
B Der Läufer fesselt auf g4 den Springer f3. @ c8g4
X Schwarz das Zentrum kampflos überlassen. Der Läufer b2 braucht Unterstützung durch f4 oder c4.
L Hauptvariante mit e5 | b3 {Der Läufer kommt nach b2.} e5 {Schwarz nimmt sich das Zentrum.} Bb2 {Greift e5 sofort an.} Nc6 e3 {Öffnet den Läufer f1.} d5 Bb5 {Fesselt den Verteidiger von e5.} Bd6 f4 {Greift e5 noch einmal an.} Qh4+ {Lästiges Schach.} g3 Qe7 Nf3 {Entwickelt und drückt weiter auf e5.}
# sok | Sokolsky (Orang-Utan) | w | Polish Opening | Flexibel | 3 | 1
I Weiß nimmt mit b4 früh Raum am Damenflügel und stellt den Läufer nach b2. Den Flügelbauern tauscht er gern gegen den Zentrumsbauern e5.
S Exzentrisch, aber spielbar. Deine Gegner müssen vom ersten Zug an selbst denken.
W Entwickle den Läufer nach e2 und rochiere, dann ist auch der Bauer d2 nicht mehr gefesselt. @ f1e2 e1g1
W Frage den Läufer mit a3 und baue danach mit d4 dein Zentrum auf. @ a2a3
B Schwarz entwickelt schnell und stellt den Turm nach e8. @ f8e8
B Der Läufer kommt nach f5 oder g4. @ c8g4
X Den Königsflügel vergessen. Schwarz ist in der Entwicklung oft vorn, also rochiere bald.
L Abtausch auf e5 | b4 {Gewinnt Raum am Damenflügel.} e5 Bb2 {Greift e5 an, statt b4 zu decken.} Bxb4 Bxe5 {Ein Flügelbauer gegen einen Zentrumsbauern, ein guter Handel.} Nf6 c4 {Kontrolliert d5.} O-O Nf3 Nc6 Bb2 {Der Läufer behält die lange Diagonale.} d5 cxd5 Nxd5 e3 {Weiß hat die Mehrheit im Zentrum.}
# geet | Van-Geet-Eröffnung | w | Van Geet Opening; Dunst Opening | Flexibel | 3 | 1
I Weiß entwickelt zuerst den Springer nach c3 und wartet, wie Schwarz sich aufstellt.
S Selten und flexibel. Du kannst oft in Wiener Partie oder andere bekannte Eröffnungen übergehen.
W Suche später das Feld f5 für den Springer, wenn e4 sicher gedeckt ist. @ d2d3 g3f5
W Decke e4 mit d3 und rochiere. @ d2d3 e1g1
B Schwarz entwickelt den Läufer aktiv und stützt den Bauern d4. @ f8c5
X Der Springer c3 steht vor dem c-Bauern. Wer stur auf d4 und c4 spielt, bekommt keinen harmonischen Aufbau.
L Gegen d5 | Nc3 {Kontrolliert d5 und e4.} d5 e4 {Fordert das Zentrum heraus.} d4 {Schwarz gewinnt Raum.} Nce2 {Der Springer wandert zum Königsflügel.} e5 Ng3 {Schaut auf f5 und h5.} Nf6 Nf3 {Greift e5 an.} Nc6 Bc4 {Der Läufer steht außerhalb der Bauernkette.}
# grob | Grob-Angriff | w | Grob Opening | Gambit | 5 | 1
I Weiß rückt sofort mit g4 vor und bereitet den Läufer auf g2 vor. Dafür schwächt er den eigenen Königsflügel deutlich.
S Reine Überraschung. Objektiv ist der Zug schwach, im Blitz kann er aber verwirren.
W Die Dame geht nach b3 und drückt auf d5 und b7. @ d1b3
B Schwarz nimmt mit h5 den geschwächten Königsflügel aufs Korn. @ h7h5
X Kurz rochieren. Nach g4 und h3 steht dein König dort luftig.
L Mit h3 | g4 {Gewinnt Raum, schwächt aber f4 und h4.} d5 {Schwarz nimmt das Zentrum und greift g4 an.} h3 {Deckt g4.} e5 Bg2 {Der Läufer drückt auf d5.} c6 {Stützt d5.} d4 {Weiß schlägt im Zentrum zurück.} e4 c4 {Greift die Kette an.} Bd6 Nc3 Ne7 {Schwarz steht bequem und hat Raum.}
# alapin | Alapin gegen Sizilianisch | w | Sicilian Defense: Alapin | Solide | 2 | 2
I Weiß bereitet mit c3 das volle Zentrum mit d4 vor. So umgehst du die riesige Theorie des offenen Sizilianisch.
S Praktisch und klar. Oft bekommst du einen vereinzelten Bauern auf d4 und dafür aktive Figuren.
W Nutze den vereinzelten Bauern: Seine Kraft liegt im Feld e5 für den Springer. Stelle zuerst den Turm nach e1. @ f1e1 f3e5
W Nimm dem Springer mit a3 das Feld b4. Später öffnet d5 alle Linien. @ a2a3 d4d5
B Schwarz blockiert den Bauern mit einem Springer auf d5. @ f6d5
B Tausche Leichtfiguren. Im Endspiel wird der Bauer d4 schwach. @ c6b4
X Mit dem Isolani passiv spielen. Wenn du nicht angreifst, wird der Bauer nur zur Schwäche.
L Mit d5 | e4 c5 c3 {Bereitet d4 vor.} d5 {Schwarz schlägt sofort zu, weil Sc3 nicht möglich ist.} exd5 Qxd5 d4 {Das Zentrum steht.} Nf6 Nf3 e6 Bd3 Nc6 O-O cxd4 cxd4 {Der Bauer d4 ist jetzt allein, gibt aber Raum.} Be7 Nc3 {Entwickelt mit Angriff auf die Dame.} Qd6 {Hier steht sie sicher und behält d4 im Blick.}
L Mit Sf6 | e4 c5 c3 Nf6 {Greift e4 an.} e5 {Vertreibt den Springer.} Nd5 d4 cxd4 Nf3 {Weiß entwickelt, der Bauer d4 läuft nicht weg.} Nc6 Bc4 {Greift den Springer an.} Nb6 Bb3 {Der Läufer schaut weiter auf f7.}
# anti | Anti-Sizilianisch für Weiß | w | Sicilian Defense: Closed; Sicilian Defense: Grand Prix; Sicilian Defense: Nyezhmetdinov-Rossolimo; Sicilian Defense: Moscow; Sicilian Defense: Smith-Morra; Sicilian Defense: McDonnell; Sicilian Defense: Wing; Sicilian Defense: Canal; Sicilian Defense: Bowdler; Sicilian Defense: Snyder; Sicilian Defense: Staunton-Cochrane | Angriff | 4 | 2
I Statt d4 baust du dich langsam auf und greifst am Königsflügel an. Schwarz spielt am Damenflügel, es ist ein Wettlauf.
S Für Angreifer, die keine lange Theorie lernen wollen. Im Smith-Morra-Gambit wird es sofort scharf, im Rossolimo ruhig.
W Rücke mit g4 und f5 vor und öffne Linien gegen den König. @ g3g4 f4f5
W Spiele im richtigen Moment d4 und öffne das Zentrum. @ d3d4
B Schwarz besetzt mit dem Springer das starke Feld d4. @ c6d4
B Schwarz stürmt am Damenflügel mit b5. @ a8b8 b7b5
X Als Weiß zu langsam angreifen. Am Damenflügel öffnet Schwarz sonst zuerst die Linien.
L Geschlossenes Sizilianisch | e4 c5 Nc3 {Weiß verzichtet auf schnelles d4.} Nc6 g3 g6 Bg2 Bg7 d3 {Fester Aufbau.} d6 f4 {Bereitet den Vorstoß am Königsflügel vor.} e6 {Bremst f5.} Nf3 Nge7 {Hält den Weg des f-Bauern frei.} O-O O-O Be3 {Stützt d4 und zielt auf c5.}
L Grand-Prix-Angriff | e4 c5 Nc3 Nc6 f4 {Sofort zum Angriff.} g6 Nf3 Bg7 Bc4 {Zielt auf f7.} e6 {Sperrt die Diagonale.} f5 {Ein Bauernopfer, das Linien aufreißt.}
L Rossolimo | e4 c5 Nf3 Nc6 Bb5 {Weiß will auf c6 tauschen und Doppelbauern geben.} g6 Bxc6 dxc6 d3 {Hält das Zentrum geschlossen, das ist gut für die Springer.} Bg7 h3 {Verhindert Lg4.} Nf6 Nc3
L Smith-Morra-Gambit | e4 c5 d4 cxd4 c3 {Bietet einen Bauern für schnelle Entwicklung.} dxc3 Nxc3 {Weiß hat offene c- und d-Linien.} Nc6 Nf3 d6 Bc4 {Zielt auf f7 und e6.} e6 O-O Nf6 Qe2 {Macht d1 für den Turm frei.} Be7 Rd1 {Der Turm drückt auf d6. Oft folgt e5.}
# najdorf | Sizilianisch: Najdorf | b | Sicilian Defense: Najdorf; Sicilian Defense | Scharf | 5 | 5
I Schwarz tauscht seinen c-Bauern gegen den weißen d-Bauern und hat danach eine Mehrheit im Zentrum. a6 nimmt Weiß das Feld b5 und bereitet e5 oder b5 vor.
S Kompromisslos und kämpferisch. Du spielst mit Schwarz auf Gewinn, musst aber viel wissen und genau rechnen.
W Weiß nutzt das Feld d5, das nach e5 schwach geworden ist. @ c3d5
W Mit f4 greift Weiß das schwarze Zentrum an. @ f2f4
B Setze d5 durch. Gelingt das, sind deine Probleme gelöst. @ d6d5
B Der Springer geht über d7 nach b6 und schaut auf c4 und d5. Der Turm kommt auf die offene c-Linie. @ b8d7 d7b6 a8c8
X Das Feld d5 vernachlässigen. Steht dort dauerhaft ein weißer Springer, bist du positionell in Not.
L Mit Le2 und e5 | e4 c5 {Kämpft um d4, ohne die Stellung zu spiegeln.} Nf3 d6 {Kontrolliert e5 und bereitet Sf6 vor.} d4 cxd4 {Du tauschst einen Flügelbauern gegen einen Zentrumsbauern.} Nxd4 Nf6 {Greift e4 an und zwingt Sc3.} Nc3 a6 {Der Najdorf-Zug: Kein Springer und kein Läufer kommt nach b5.} Be2 {Ruhiger Aufbau.} e5 {Vertreibt den Springer und nimmt sich das Zentrum.} Nb3 Be7 {Schnell entwickeln und rochieren.} O-O O-O Be3 Be6 {Kontrolliert d5, das wichtigste Feld.}
L Englischer Angriff | e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 {Weiß plant Dd2, lange Rochade und Bauernsturm.} e5 Nb3 Be6 f3 {Stützt e4 und g4.} Be7 Qd2 O-O O-O-O {Entgegengesetzte Rochaden: Jetzt zählt Tempo.} Nbd7 g4 {Der Sturm beginnt.} b5 {Du greifst am anderen Flügel an.}
# drache | Sizilianisch: Drache | b | Sicilian Defense: Dragon; Sicilian Defense: Accelerated Dragon; Sicilian Defense: Hyperaccelerated | Scharf | 5 | 5
I Der Läufer auf g7 ist der Drache. Er drückt über die lange Diagonale bis zum weißen Damenflügel, während die c-Linie offen steht.
S Ein Wettlauf auf Leben und Tod. Weiß stürmt am Königsflügel, du am Damenflügel. Für Taktiker mit guten Nerven.
W Weiß öffnet mit h4 und h5 die h-Linie. @ h2h4 h4h5
W Der Läufer geht nach h6 und tauscht den Drachenläufer. @ e3h6
B Der Springer springt nach c4 und zwingt Weiß, einen Läufer zu geben. @ e5c4
B Ein Motiv für später: Das Qualitätsopfer auf c3 zerstört die weiße Königsstellung. Rechne es immer genau nach. @ c8c3
X Den Läufer g7 kampflos tauschen. Ohne ihn hat dein König keinen Verteidiger und dein Angriff keine Kraft.
L Jugoslawischer Angriff | e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 {Macht den Drachenläufer bereit.} Be3 Bg7 {Der Drache schaut durch das ganze Brett.} f3 {Verhindert Sg4 und stützt e4.} O-O Qd2 {Bereitet Lh6 und die lange Rochade vor.} Nc6 Bc4 {Verhindert d5.} Bd7 O-O-O Rc8 {Der Turm drückt auf der c-Linie.} Bb3 Ne5 {Zielt auf c4.}
L Beschleunigter Drache | e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 {Schwarz spart d6 und hofft auf d5 in einem Zug.} c4 {Der Maroczy-Aufbau: Weiß verhindert d5.} Bg7 Be3 Nf6 Nc3 O-O Be2 d6 {Schwarz tauscht Figuren und sucht Spiel mit a5 oder b5.}
# svesh | Sizilianisch: Sweschnikow | b | Sicilian Defense: Lasker-Pelikan; Sicilian Defense: Kalashnikov; Sicilian Defense: Löwenthal; Sicilian Defense: Old Sicilian | Scharf | 5 | 4
I Schwarz spielt früh e5 und nimmt ein Loch auf d5 in Kauf. Dafür bekommt er aktive Figuren und das Läuferpaar.
S Dynamisch statt schön. Du akzeptierst Schwächen und verlässt dich auf Aktivität.
W Weiß tauscht erst auf f5. Danach holt er den Springer a3 mit c3 und Sc2 zurück ins Spiel. @ e4f5 c2c3 a3c2
W Der Läufer kommt nach d3 und kontrolliert e4 und f5. @ f1d3
B Greife das Zentrum mit den f-Bauern an. @ f5e4
B Der Läufer geht nach g7 und wird auf der Diagonale stark. @ f8g7
X Passiv auf das Loch d5 starren. Dein Ausgleich sind Läuferpaar und f-Bauern, nutze sie.
L Hauptvariante | e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 {Vertreibt den Springer, gibt aber d5 her.} Ndb5 {Droht Sd6+.} d6 {Verhindert das.} Bg5 {Weiß will den Verteidiger von d5 tauschen.} a6 {Vertreibt den Springer an den Rand.} Na3 b5 {Gewinnt Raum und droht b4.} Bxf6 gxf6 {Der Doppelbauer ist auch eine Waffe: f5 folgt.} Nd5 {Der Traumspringer.} f5 {Greift sofort e4 an.}
# taim | Sizilianisch: Taimanow, Kan und Scheveningen | b | Sicilian Defense: Taimanov; Sicilian Defense: Kan; Sicilian Defense: Paulsen; Sicilian Defense: Scheveningen; Sicilian Defense: Four Knights; Sicilian Defense: French; Sicilian Defense: Pin; Sicilian Defense: Delayed | Flexibel | 4 | 3
I Schwarz spielt e6 und hält das Zentrum klein und fest. Dame c7, a6 und b5 geben Gegenspiel am Damenflügel.
S Elastisch. Du legst dich spät fest und kannst auf vieles reagieren. Weniger Theorie als im Najdorf.
W Weiß stürmt mit g4 am Königsflügel. @ g2g4
W Weiß tauscht auf c6 und spielt danach e5. @ d4c6
B Der Springer geht nach e5 und will nach c4. @ c6e5
B Rochiere und rücke dann mit b5 gegen den König auf c1 vor. @ e8g8 b7b5
X Die Rochade zu lange aufschieben. Der König steht in der Mitte nur so lange gut, wie das Zentrum geschlossen ist.
L Taimanow | e4 c5 Nf3 e6 {Öffnet den Läufer f8 und kontrolliert d5.} d4 cxd4 Nxd4 Nc6 {Greift den Springer an.} Nc3 Qc7 {Kontrolliert e5 und die c-Linie.} Be3 a6 {Nimmt b5 und bereitet b5 vor.} Qd2 Nf6 O-O-O Bb4 {Setzt c3 und damit e4 unter Druck.} f3 {Stützt e4.}
L Scheveningen | e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 {Das kleine Zentrum: Bauern auf d6 und e6.} Be2 Be7 O-O O-O f4 {Weiß bereitet e5 oder f5 vor.} Nc6 Be3 {Beide haben sich aufgebaut. Schwarz sucht Spiel mit a6, Dc7 und b5.}
# franz | Französisch | b | French Defense | Solide | 3 | 3
I Schwarz lässt Weiß Raum und greift die Bauernkette dann an ihrer Basis an. Der wichtigste Hebel ist c5 gegen d4.
S Solide mit Gegenangriff. Dein Problemkind ist der Läufer c8 hinter dem Bauern e6. Dafür kennst du deine Pläne fast immer.
W Weiß vertreibt den Springer f5 mit g4. @ g2g4
W Der Läufer kommt nach d3 und tauscht den starken Springer f5. @ f1d3
B Sichere den starken Springer f5 mit h5 gegen g4. @ h7h5
B Der zweite Hebel ist f6. Bereite ihn mit Le7 und Rochade vor, er greift e5 an und öffnet die f-Linie. @ f8e7 e8g8 f7f6
X Den Hebel c5 vergessen. Ohne ihn bleibst du eingeengt und der Läufer c8 schaut nur zu.
L Vorstoßvariante | e4 e6 {Bereitet d5 vor und nimmt die Gefahr auf f7 heraus.} d4 d5 {Greift e4 an.} e5 {Weiß gewinnt Raum und schließt das Zentrum.} c5 {Der wichtigste Zug: Angriff auf die Basis d4.} c3 {Stützt d4.} Nc6 {Drückt auf d4.} Nf3 Qb6 {Greift d4 und b2 an.} a3 {Bereitet b4 vor.} Nh6 {Der Springer will nach f5.} b4 cxd4 cxd4 Nf5 {Drei Figuren greifen d4 an.} Bb2 {Deckt d4.} Bd7 {Entwickelt den schwierigen Läufer.}
L Winawer-Variante | e4 e6 d4 d5 Nc3 Bb4 {Fesselt den Springer und greift e4 an.} e5 c5 a3 Bxc3+ {Du gibst den Läufer für eine zerstörte Bauernstruktur.} bxc3 Ne7 {Geht nach f5 oder c6.} Qg4 {Greift g7 an, wo dein Läufer fehlt.} O-O Bd3 Nbc6 {Beide greifen an verschiedenen Flügeln an.}
L Klassisch | e4 e6 d4 d5 Nc3 Nf6 {Greift e4 an.} e5 Nfd7 f4 {Stützt e5.} c5 {Sofort gegen die Basis.} Nf3 Nc6 Be3 {Der Kampf dreht sich um d4.}
L Tarrasch-Variante | e4 e6 d4 d5 Nd2 {Vermeidet die Fesselung durch Lb4.} Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2 cxd4 cxd4 f6 {Greift die Spitze der Kette an und öffnet die f-Linie.}
L Abtauschvariante | e4 e6 d4 d5 exd5 exd5 {Dein Läufer c8 ist frei.} Nf3 Nf6 Bd3 Bd6 O-O O-O {Symmetrisch und ausgeglichen. Kämpfe um die e-Linie.}
# caro | Caro-Kann | b | Caro-Kann Defense | Solide | 2 | 3
I Schwarz stützt d5 mit dem c-Bauern. So bleibt der Läufer c8 frei und kommt nach f5 heraus, bevor e6 folgt.
S Sehr stabil, mit gesunder Bauernstruktur und guten Endspielen. Ideal, wenn du nicht früh überfallen werden willst.
W Weiß gewinnt mit c4 Raum und erschwert d5 und c5. @ c2c4
W Weiß entwickelt den Läufer nach f4 und rochiert lang. @ c1f4 e1c1
B Danach greifst du mit c5 das Zentrum an. Das ist dein Befreiungszug. @ g8f6 c6c5
B Zuerst fertig entwickeln: Springer nach f6, Läufer nach e7, Rochade. @ g8f6 f8e7 e8g8
X Den Läufer nach f5 stellen und g4 oder h4 übersehen. Er braucht ein Rückzugsfeld auf h7.
L Klassische Variante | e4 c6 {Bereitet d5 vor, ohne den Läufer c8 einzusperren.} d4 d5 {Fordert das Zentrum heraus.} Nc3 dxe4 {Klärt die Lage.} Nxe4 Bf5 {Der Läufer kommt mit Tempo heraus. Das ist der Sinn der Eröffnung.} Ng3 Bg6 h4 {Droht, den Läufer mit h5 zu fangen.} h6 {Schafft das Feld h7.} Nf3 Nd7 {Verhindert Se5.} h5 Bh7 Bd3 Bxd3 {Tauscht den aktiven weißen Läufer.} Qxd3 e6 {Deine Stellung ist fest und ohne Schwächen.}
L Vorstoßvariante | e4 c6 d4 d5 e5 {Weiß gewinnt Raum.} Bf5 {Wieder zuerst der Läufer, dann e6.} Nf3 e6 Be2 c5 {Greift die Basis d4 an, wie im Französischen, aber mit gutem Läufer.} Be3 {Stützt d4.}
L Panow-Angriff | e4 c6 d4 d5 exd5 cxd5 c4 {Weiß spielt auf offene Linien und nimmt einen vereinzelten Bauern in Kauf.} Nf6 Nc3 e6 {Stützt d5.} Nf3 Be7 {Entwickle ruhig und blockiere später d5.}
# skand | Skandinavisch | b | Scandinavian Defense | Solide | 3 | 2
I Schwarz greift e4 sofort mit d5 an. Du entscheidest damit selbst, welche Stellung entsteht.
S Direkt und mit überschaubarer Theorie. Die Struktur ähnelt dem Caro-Kann, deine Dame kommt aber früh heraus.
W Weiß nutzt den Vorsprung in der Entwicklung mit Sd5 oder De2. @ c3d5
W Weiß rochiert und besetzt dann e5. @ e1g1 f3e5
B Entwickle den Läufer nach b4 und rochiere. @ f8b4
B Bringe den Springer nach d7 und bereite c5 oder e5 vor. @ b8d7
X Mit der Dame weiter umherziehen. Sie hat schon Zeit gekostet, jetzt müssen die anderen Figuren kommen.
L Hauptvariante mit Da5 | e4 d5 {Greift e4 sofort an.} exd5 Qxd5 Nc3 {Entwickelt mit Tempo.} Qa5 {Hier steht die Dame aktiv und schwer angreifbar.} d4 Nf6 Nf3 c6 {Schafft der Dame einen Rückweg.} Bc4 Bf5 {Läufer raus, bevor e6 kommt.} Bd2 {Droht Abzüge gegen die Dame.} e6 {Fest und ohne Schwächen.}
L Moderne Variante | e4 d5 exd5 Nf6 {Holt den Bauern mit dem Springer zurück.} d4 Nxd5 Nf3 g6 {Der Läufer drückt von g7 auf d4.} c4 Nb6 {Der Springer greift c4 an.}
# pirc | Pirc und Moderne Verteidigung | b | Pirc Defense; Modern Defense; Robatsch; Rat Defense; Pterodactyl Defense; Czech Defense | Flexibel | 4 | 3
I Schwarz lässt Weiß das Zentrum bauen und greift es danach mit dem Läufer g7 und den Bauern c5 oder e5 an.
S Kampfbetont und flexibel. Du nimmst weniger Raum in Kauf und wartest auf den Gegenschlag.
W Weiß stützt das Zentrum mit h3, Le3 und Te1. @ h2h3
W Weiß bereitet e5 vor. @ f1e1 e4e5
B Fessle mit Lg4 den Springer f3, der d4 deckt. @ c8g4
B Der klassische Gegenschlag im Zentrum ist e5. @ b8d7 e7e5
X Zu lange warten. Greifst du das Zentrum nicht an, überrollt es dich.
L Klassische Pirc | e4 d6 {Kontrolliert e5.} d4 Nf6 {Greift e4 an.} Nc3 g6 {Bereitet den Läufer auf g7 vor.} Nf3 Bg7 {Drückt auf d4.} Be2 O-O {Der König steht sicher.} O-O c6 {Kontrolliert d5 und bereitet b5 vor.} a4 {Verhindert b5.}
L Österreichischer Angriff | e4 d6 d4 Nf6 Nc3 g6 f4 {Der schärfste Aufbau: Weiß will e5.} Bg7 Nf3 O-O Bd3 Nc6 {Greift d4 an und bereitet e5 vor.}
L Moderne Verteidigung | e4 g6 {Läufer zuerst, der Springer wartet.} d4 Bg7 Nc3 d6 Be3 a6 {Bereitet b5 vor.} Qd2 b5 {Raum am Damenflügel.}
# alj | Aljechin-Verteidigung | b | Alekhine Defense | Scharf | 4 | 3
I Der Springer lockt die weißen Bauern nach vorn. Je weiter sie rücken, desto mehr Angriffsziele hat Schwarz.
S Provokant und selten. Gut für Spieler, die Gegner aus der Komfortzone holen wollen.
W Weiß hält das Zentrum und tauscht auf d6 oder spielt Sc3. @ b1c3
W Weiß fragt mit h3 den Läufer. @ h2h3
B Greife nach der Rochade mit d5 das Zentrum an. @ e8g8 d6d5
B Rochiere und bringe den Springer nach c6. @ e8g8 b8c6
X Mit dem Springer weiterziehen, statt das Zentrum anzugreifen. Ohne d6 und c5 hat Weiß einfach mehr Raum.
L Moderne Variante | e4 Nf6 {Greift e4 an und lockt den Bauern vor.} e5 Nd5 d4 d6 {Greift die Spitze an.} Nf3 Bg4 {Fesselt einen Verteidiger des Zentrums.} Be2 e6 {Stützt d5.} O-O Be7 c4 Nb6 {Der Springer schaut auf c4.}
L Vierbauernangriff | e4 Nf6 e5 Nd5 d4 d6 c4 Nb6 f4 {Weiß nimmt sich alles. Jetzt musst du angreifen.} dxe5 fxe5 Nc6 {Drückt auf d4.} Be3 Bf5 {Entwickelt vor e6.} Nc3 e6 {Danach folgen Le7 und f6 gegen das Zentrum.}
# russ | Russisch (Petrow) | b | Petrov's Defense; Russian Game | Solide | 2 | 3
I Statt e5 zu decken, greift Schwarz sofort e4 an. Das führt zu offenen, symmetrischen Stellungen.
S Sehr solide. Schwer zu besiegen, aber auch schwerer selbst zu gewinnen.
W Weiß greift den Springer e4 mit c4 und Te1 an. @ c2c4 f1e1
B Fessle mit Lg4 und drücke auf d4. @ c8g4
B Rochiere und stütze den Springer notfalls mit f5. @ e8g8
X Nach Sxe5 sofort auf e4 nehmen. Dann folgt De2 und ein Abzugsschach kostet dich die Dame.
L Hauptvariante | e4 e5 Nf3 Nf6 {Gegenangriff statt Verteidigung.} Nxe5 d6 {Erst den Springer vertreiben! Sofort Sxe4 verliert nach De2.} Nf3 Nxe4 {Jetzt ist der Bauer sicher zurück.} d4 d5 {Stützt den Springer im Zentrum.} Bd3 Nc6 {Drückt auf d4.} O-O Be7 {Ruhig und fest.}
L Mit d4 | e4 e5 Nf3 Nf6 d4 {Weiß öffnet das Zentrum.} Nxe4 Bd3 d5 {Stützt den Springer.} Nxe5 Nd7 {Tauscht den starken Springer.} Nxd7 Bxd7 O-O {Offen und ausgeglichen.}
# phil | Philidor | b | Philidor Defense; Lion Defense | Solide | 2 | 2
I Schwarz deckt e5 mit d6 und baut eine feste, etwas gedrängte Stellung auf.
S Zäh und einfach. Du verteidigst geduldig und wartest auf den richtigen Gegenstoß.
W Weiß verhindert mit a4 den Vorstoß b5. @ a2a4
W Weiß stellt die Dame nach e2 und den Läufer nach e3. @ d1e2 c1e3
B Rücke mit b5 am Damenflügel vor. @ b7b5
B Tausche auf d4 und greife danach e4 an. @ e5d4
X Zu passiv bleiben. Ohne b5 oder d5 erstickst du langsam.
L Hanham-Aufbau | e4 d6 d4 Nf6 Nc3 e5 {Hält das Zentrum, ohne die Damen zu tauschen.} Nf3 Nbd7 {Stützt e5.} Bc4 Be7 {Schützt vor Tricks auf f7.} O-O O-O Re1 c6 {Bereitet Dc7 und b5 vor.}
L Abtausch auf d4 | e4 e5 Nf3 d6 {Deckt e5, engt aber den Läufer f8 ein.} d4 exd4 Nxd4 Nf6 {Greift e4 an.} Nc3 Be7 {Schnelle Rochade, danach Te8 gegen e4.}
# nimzo1 | Nimzowitsch-Verteidigung | b | Nimzowitsch Defense | Flexibel | 3 | 2
I Der Springer c6 greift das Zentrum mit Figuren statt mit Bauern an. Schwarz weicht der Theorie ab dem ersten Zug aus.
S Eigenständig und trickreich. Objektiv etwas schlechter als die Hauptverteidigungen, aber gut spielbar.
W Weiß nutzt den Raum am Königsflügel. @ f1b5
B Spiele f6 gegen die Spitze der Bauernkette. @ f7f6
B Der Springer geht nach e7 und g6. @ g8e7 e7g6
X Den Springer c6 vor dem c-Bauern stehen lassen und trotzdem auf c5 hoffen.
L Mit d5 und e5 | e4 Nc6 {Lädt Weiß ein, das Zentrum zu besetzen.} d4 d5 {Greift es sofort an.} e5 Bf5 {Der Läufer steht vor der Bauernkette, besser als im Französischen.} c3 {Stützt d4.} e6 Nf3 {Weiß hat Raum, du eine feste Stellung.}
L Mit Sc3 | e4 Nc6 d4 d5 Nc3 dxe4 d5 {Vertreibt den Springer.} Ne5 {Steht hier aktiv.} Bf4 Ng6 Bg3 {Weiß hat Entwicklung für den Bauern.}
# owen | Owen- und Englische Verteidigung | b | Owen Defense; English Defense; Polish Defense; St. George Defense | Flexibel | 4 | 1
I Der Läufer geht nach b7 und drückt auf e4. Schwarz greift das weiße Zentrum aus der Ferne an.
S Unkonventionell. Du brauchst Geduld, denn Weiß hat zunächst mehr Raum.
W Weiß rochiert und baut das Zentrum aus. @ e1g1
B Tausche auf d4 und nutze die c-Linie. @ c5d4
B Der Springer kommt nach c6 und drückt auf d4. @ b8c6
X Den Bauern e4 mit f5 angreifen, bevor der König sicher steht.
L Owen | e4 b6 {Der Läufer kommt nach b7.} d4 Bb7 {Greift e4 an.} Bd3 {Deckt e4.} e6 Nf3 c5 {Der wichtige Hebel gegen d4.} c3 Nf6 {Drückt noch einmal auf e4.} Qe2 {Deckt e4 und bereitet e5 vor.}
# lett | Lettisches und Mittelgambit mit Schwarz | b | Latvian Gambit; Elephant Gambit | Gambit | 5 | 2
I Schwarz greift schon im zweiten Zug an, mit f5 oder d5. Das ist ein Königsgambit mit vertauschten Farben, aber ohne das Extratempo.
S Wild und riskant. Als Überraschung im Blitz geeignet, bei genauem Spiel steht Weiß besser.
W Weiß öffnet mit f3 die Stellung gegen den unsicheren König. @ f2f3
B Entwickle den Springer nach f6 und rochiere schnell. @ g8f6
X Darauf vertrauen, dass der Gegner die Widerlegung nicht kennt. Lerne lieber zusätzlich eine solide Verteidigung.
L Lettisches Gambit | e4 e5 Nf3 f5 {Greift e4 sofort an, schwächt aber den König.} Nxe5 Qf6 {Greift den Springer an und verhindert Dh5+.} d4 d6 Nc4 fxe4 Nc3 {Entwickelt und greift e4 an.} Qg6 {Deckt e4.}
L Elefantengambit | e4 e5 Nf3 d5 {Gegenschlag im Zentrum.} exd5 e4 {Vertreibt den Springer.} Qe2 {Fesselt den Bauern.} Nf6 d3 {Weiß greift e4 an und behält einen Bauern mehr.}
# dga | Abgelehntes Damengambit | b | Queen's Gambit Declined | Solide | 2 | 4
I Schwarz hält d5 mit e6 fest und entwickelt sich in Ruhe. Der Preis ist der eingesperrte Läufer c8.
S Klassisch und zuverlässig. Seit über hundert Jahren die Standardantwort auf 1. d4.
W Weiß drückt auf der c-Linie mit Tc1. @ a1c1
W Weiß tauscht auf d5 und spielt gegen die hängenden Bauern. @ c4d5
B Der Läufer kommt nach b7 und ist damit frei. @ c8b7
B Der Springer geht nach e4 und tauscht Figuren, das entlastet deine enge Stellung. @ f6e4
B Der Befreiungszug ist c5. @ c7c5
X Zu früh c5 spielen, bevor die Entwicklung steht. Dann bleibt dir nur ein schwacher Bauer d5.
L Tartakower-Variante | d4 d5 c4 e6 Nc3 Nf6 Bg5 {Fesselt den Verteidiger.} Be7 {Hebt die Fesselung auf.} e3 O-O Nf3 h6 {Fragt den Läufer und schafft Luft für den König.} Bh4 b6 {Löst das Problem des Läufers c8.}
L Orthodoxe Variante | d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3 dxc4 {Wartet, bis der Läufer gezogen hat, dann erst tauschen.} Bxc4 Nd5 {Tauscht Figuren und macht dir Platz.}
L Mit Lf4 | d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3 c5 {Sofort der Gegenschlag im Zentrum.} dxc5 Bxc5 {Schwarz hat freies Figurenspiel.}
L Albins Gegengambit | d4 d5 c4 e5 {Schwarz opfert einen Bauern für Raum.} dxe5 d4 {Der Bauer d4 nimmt Weiß die Luft.} Nf3 Nc6 g3 {Der Läufer g2 ist die beste Antwort.} Be6
# dgan | Angenommenes Damengambit | b | Queen's Gambit Accepted | Offen | 3 | 3
I Schwarz nimmt auf c4, will den Bauern aber nicht behalten. Er gibt ihn zurück und bekommt dafür freies Spiel und den Hebel c5.
S Aktiv und klar. Du bekommst offene Linien und musst dich nicht einengen lassen.
W Weiß nutzt die Entwicklung mit De2 und Td1. @ d1e2 f1d1
W Weiß tauscht auf c5 und spielt ein ruhiges Endspiel. @ d4c5
B Rücke mit b5 vor, vertreibe den Läufer und stelle deinen nach b7. @ b7b5 c8b7
B Tausche auf d4 und spiele gegen den vereinzelten Bauern. @ c5d4
X Den Bauern c4 mit b5 festhalten wollen. Das kostet Zeit und schwächt den Damenflügel.
L Klassische Variante | d4 d5 c4 dxc4 {Gibt das Zentrum kurz her.} Nf3 {Verhindert e5.} Nf6 {Verhindert e4.} e3 {Greift c4 an.} e6 Bxc4 c5 {Der wichtigste Hebel gegen d4.} O-O a6 {Bereitet b5 mit Tempo vor.}
L Mit e4 | d4 d5 c4 dxc4 e4 {Weiß nimmt sich das volle Zentrum.} e5 {Sofort dagegenschlagen.} Nf3 exd4 Bxc4 Nc6 O-O {Weiß hat Entwicklung für den Bauern.} Be6 {Tauscht den gefährlichen Läufer.}
# slaw | Slawisch | b | Slav Defense; Slav Indian | Solide | 2 | 4
I Schwarz stützt d5 mit c6. So bleibt der Läufer c8 frei, anders als im abgelehnten Damengambit.
S Felsenfest, mit gesunder Struktur. Du wartest, tauschst klug und nimmst auch mal den Bauern c4 mit.
W Weiß bereitet e4 vor und nimmt sich das Zentrum. @ d1e2 e3e4
W Der Springer geht nach h4 und fragt den Läufer f5. @ f3h4
B Entwickle den Springer nach d7 und bereite c5 oder e5 vor. @ b8d7
B Nutze das Feld b4, das a4 geschwächt hat. @ d8e7
X Den Läufer nach f5 stellen, wenn Db3 zugleich b7 und d5 angreift. Achte immer auf b7.
L Hauptvariante | d4 d5 c4 c6 {Stützt d5 und lässt den Läufer c8 frei.} Nf3 Nf6 Nc3 dxc4 {Jetzt nehmen, denn b5 wäre eine echte Drohung.} a4 {Verhindert b5.} Bf5 {Der Läufer kommt heraus und kontrolliert e4.} e3 e6 Bxc4 Bb4 {Nutzt das geschwächte Feld b4.} O-O O-O {Beide stehen gesund.}
L Abtauschvariante | d4 d5 c4 c6 cxd5 cxd5 {Symmetrisch, Weiß hat nur den Anzug.} Nc3 Nf6 Bf4 Nc6 e3 a6 {Verhindert Lb5 und bereitet b5 vor.}
# halbslaw | Halbslawisch | b | Semi-Slav Defense | Scharf | 4 | 5
I Schwarz spielt c6 und e6 zugleich. Die Stellung wirkt passiv, doch mit dxc4 und b5 explodiert sie plötzlich.
S Fest und zugleich dynamisch. Für fleißige Spieler, die komplizierte Stellungen mögen.
W Weiß setzt e4 durch und öffnet das Zentrum. @ e3e4
W Mit a4 greift Weiß die Bauernkette an. @ a2a4
B Der Befreiungszug ist c5. Danach lebt der Läufer b7 auf. @ c6c5
B Der Läufer geht nach d6 und zielt auf h2. @ f8d6
X Den Zug c5 zu lange aufschieben. Dann steht der Läufer b7 hinter einer Mauer.
L Meraner Variante | d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 {Eine feste Pyramide, dafür ist der Läufer c8 vorerst eingesperrt.} e3 Nbd7 Bd3 dxc4 {Tauscht erst, wenn der Läufer gezogen hat.} Bxc4 b5 {Vertreibt ihn mit Tempo.} Bd3 Bb7 {Die lange Diagonale wird später stark.} O-O a6 {Deckt b5 und bereitet c5 vor.}
L Moskauer Variante | d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6 {Fragt den Läufer.} Bxf6 Qxf6 {Du hast das Läuferpaar, Weiß etwas mehr Raum.} e3 Nd7 Bd3 {Weiß entwickelt schneller, du stehst fest.}
# tarr | Tarrasch-Verteidigung | b | Tarrasch Defense; Queen's Gambit Declined: Tarrasch | Aktiv | 4 | 3
I Schwarz schlägt sofort mit c5 im Zentrum zu und nimmt einen vereinzelten Bauern auf d5 in Kauf. Dafür stehen alle Figuren frei.
S Aktives Figurenspiel statt Verteidigung. Ideal, um das Spiel mit dem Isolani zu lernen.
W Weiß tauscht auf c5 und spielt gegen d5. @ d4c5
W Der Läufer fesselt auf g5 und greift den Verteidiger von d5 an. @ c1g5
B Tausche auf d4 und bringe den Turm nach e8. @ c5d4 f8e8
B Der Läufer kommt nach g4 oder e6. @ c8g4
X Mit dem Isolani Figuren tauschen. Jeder Tausch macht den Bauern d5 schwächer.
L Hauptvariante | d4 d5 c4 e6 Nc3 c5 {Kämpft sofort um das Zentrum.} cxd5 exd5 {Der Läufer c8 ist frei.} Nf3 Nc6 {Drückt auf d4.} g3 {Zielt mit dem Läufer auf d5.} Nf6 Bg2 Be7 O-O O-O {Du hast Aktivität, Weiß ein Angriffsziel auf d5.}
# nimzo | Nimzoindisch | b | Nimzo-Indian Defense | Positionell | 3 | 5
I Der Läufer b4 fesselt den Springer c3 und verhindert so e4. Oft tauscht Schwarz auf c3 und spielt gegen die Doppelbauern.
S Flexibel und tief. Eine der besten Verteidigungen überhaupt, weil sie Solidität mit Gewinnchancen verbindet.
W Weiß setzt e4 durch und lebt vom Läuferpaar. @ f3d2 e3e4
W Weiß tauscht auf d5 und öffnet Linien für die Läufer. @ c4d5
B Tausche auf c4 und spiele e5, damit der Läufer c8 frei wird. @ d5c4 e6e5
B Die Dame geht nach c7 und unterstützt e5. @ d8c7
X Auf c3 tauschen, ohne dass Weiß dazu gezwungen ist oder Doppelbauern bekommt. Dann hat Weiß einfach das Läuferpaar.
L Rubinstein-Variante | d4 Nf6 {Verhindert e4.} c4 e6 Nc3 Bb4 {Fesselt den Springer, e4 ist wieder verhindert.} e3 {Solide Entwicklung.} O-O Bd3 d5 {Besetzt das Zentrum.} Nf3 c5 {Greift d4 an.} O-O Nc6 a3 {Fragt den Läufer.} Bxc3 {Gibt das Läuferpaar für eine schwächere Struktur.} bxc3
L Klassisch mit Dc2 | d4 Nf6 c4 e6 Nc3 Bb4 Qc2 {Weiß will Doppelbauern vermeiden.} O-O a3 Bxc3+ Qxc3 b6 {Der Läufer kontrolliert von b7 aus e4.}
# dind | Damenindisch und Bogoindisch | b | Queen's Indian Defense; Queen's Indian Accelerated; Bogo-Indian Defense; Pseudo Queen's Indian | Solide | 2 | 3
I Schwarz kontrolliert e4 mit dem Läufer auf b7 statt mit Bauern. Die Ergänzung zu Nimzoindisch, wenn Weiß Sf3 spielt.
S Ruhig und fest. Wenig Risiko, dafür langes Manövrieren.
W Weiß spielt Dc2 und will e4 durchsetzen. @ d1c2
W Mit d5 sperrt Weiß den Läufer b7 aus. @ d4d5
B Tausche auf c3 und halte e4 unter Kontrolle. @ e4c3
B Mit f5 festigst du das Feld e4. @ f7f5
X Den Kampf um e4 aufgeben. Bekommt Weiß dort einen Bauern, ist dein Läufer b7 blind.
L Damenindisch mit g3 | d4 Nf6 c4 e6 Nf3 b6 {Der Läufer geht auf die lange Diagonale.} g3 {Weiß stellt sich dagegen.} Bb7 Bg2 Be7 O-O O-O Nc3 {Droht e4.} Ne4 {Besetzt das Feld und tauscht Figuren.}
L Bogoindisch | d4 Nf6 c4 e6 Nf3 Bb4+ {Schach mit Entwicklung.} Bd2 Qe7 {Deckt den Läufer und behält die Spannung.} g3 Nc6 {Bereitet e5 vor.} Bg2 Bxd2+ Nbxd2 d6 {Danach kommt e5 mit gutem Spiel auf den dunklen Feldern.}
# kid | Königsindisch | b | King's Indian Defense; East Indian Defense; Indian Defense: King's Indian | Scharf | 5 | 4
I Schwarz lässt Weiß das Zentrum und schlägt dann mit e5 zu. Nach d5 greift Schwarz am Königsflügel an, Weiß am Damenflügel.
S Volle Kraft auf den König. Für Kämpfer, die mit Schwarz auf Matt spielen wollen.
W Weiß bricht am Damenflügel mit c5 durch. @ b2b4 c4c5
W Der Springer geht über e1 nach d3 und unterstützt c5. @ f3e1 e1d3
B Ziehe den Springer weg und spiele f5. Später folgen f4, g5 und g4 gegen den König. @ f6d7 f7f5
B Der Springer kann auch nach h5 gehen und von dort nach f4 schauen. @ f6h5 h5f4
X Am Damenflügel mitspielen und dort verteidigen. Du gewinnst durch Tempo am Königsflügel, nicht durch Abwarten.
L Klassische Hauptvariante | d4 Nf6 c4 g6 {Der Läufer kommt nach g7.} Nc3 Bg7 e4 {Weiß baut ein großes Zentrum.} d6 {Verhindert e5.} Nf3 O-O Be2 e5 {Der typische Gegenschlag. Der Bauer ist indirekt gedeckt.} O-O Nc6 {Drückt auf d4 und fordert eine Entscheidung.} d5 {Schließt das Zentrum. Jetzt sind die Pläne klar.} Ne7 {Der Springer geht zum Königsflügel.}
L Sämisch-Variante | d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 {Stützt e4 und bereitet einen Bauernsturm vor.} O-O Be3 c5 {Ein starkes Bauernopfer für Aktivität auf den dunklen Feldern.} Nge2 Nc6 {Drückt auf d4.}
L Fianchetto-Variante | d4 Nf6 c4 g6 Nf3 Bg7 g3 {Weiß schützt seinen König im Voraus.} O-O Bg2 d6 O-O Nbd7 {Bereitet e5 vor.} Nc3 e5 {Der übliche Hebel.}
# grun | Grünfeld-Indisch | b | Grünfeld Defense; Neo-Grünfeld Defense | Dynamisch | 5 | 5
I Schwarz lässt Weiß ein großes Zentrum bauen und schießt es dann mit Läufer g7, c5 und Dame zusammen.
S Dynamisch und konkret. Du brauchst genaue Züge, bekommst dafür aktives Spiel ab Zug eins.
W Weiß stützt das Zentrum und nutzt die b-Linie mit Tb1. @ a1b1
W Entwickle den Läufer nach d3 und rochiere. Das Zentrum muss stehen bleiben, bis du fertig bist. @ f1d3 e1g1
B Tausche auf d4 und gehe ins Endspiel gegen das weiße Zentrum. @ c5d4
B Erhöhe den Druck mit Sc6 und Td8. @ b8c6
X Das weiße Zentrum nicht sofort angreifen. Bleibt es stehen, erdrückt es dich.
L Abtauschvariante | d4 Nf6 c4 g6 Nc3 d5 {Der Grünfeld-Zug: Weiß darf ein Zentrum bauen.} cxd5 Nxd5 e4 {Nimmt sich alles.} Nxc3 bxc3 Bg7 {Zielt auf c3 und d4.} Nf3 c5 {Greift das Zentrum an.} Be3 Qa5 {Greift c3 an.} Qd2 {Deckt c3.}
L Russische Variante | d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 {Zwingt Schwarz, auf c4 zu nehmen.} dxc4 Qxc4 O-O e4 {Weiß hat das Zentrum, aber die Dame steht angreifbar.} a6 {Bereitet b5 mit Tempo vor.}
# benoni | Modernes Benoni | b | Benoni Defense | Scharf | 5 | 4
I Schwarz tauscht auf d5 und bekommt eine Bauernmehrheit am Damenflügel. Weiß hat dafür die Mehrheit im Zentrum.
S Unausgeglichen von Anfang an. Riskant, aber mit echten Gewinnchancen für Schwarz.
W Der Springer geht über d2 nach c4 und greift d6 an. @ f3d2 d2c4
W Weiß bereitet den Durchbruch e5 mit f4 vor. @ f3d2 f2f4
B Rücke mit a6 und b5 am Damenflügel vor. @ a7a6 b7b5
B Drücke auf e4, mit Turm e8 und Läufer g7. @ f8e8
X Passiv warten. Bricht Weiß mit e5 durch, fällt deine Stellung auseinander.
L Klassische Variante | d4 Nf6 c4 c5 {Greift d4 an.} d5 {Weiß gewinnt Raum.} e6 {Öffnet die e-Linie.} Nc3 exd5 cxd5 d6 {Stoppt e5.} e4 g6 {Der Läufer g7 wird deine beste Figur.} Nf3 Bg7 Be2 O-O O-O
L Tschechisches Benoni | d4 Nf6 c4 c5 d5 e5 {Schließt die Stellung ganz.} Nc3 d6 e4 Be7 {Fest, aber mit wenig Raum. Ziele sind f5 oder b5.}
# wolga | Wolga-Gambit | b | Benko Gambit | Gambit | 3 | 3
I Schwarz opfert einen Bauern am Damenflügel und bekommt dafür die offenen Linien a und b sowie den Läufer g7.
S Ein positionelles Gambit. Du brauchst keine Mattdrohungen, der Druck hält oft bis ins Endspiel an.
W Weiß festigt sich mit a4 und nutzt das Feld b5. @ a2a4
W Weiß spielt im Zentrum e5. @ e4e5
B Stelle Dame und Türme auf die a- und b-Linie. Der Springer macht über d7 Platz. @ d8a5 b8d7 f8b8
B Der Springer geht nach a6 und weiter nach b4 oder c7. @ b8a6 a6b4
X Den Bauern schnell zurückgewinnen wollen. Dein Trumpf ist der dauerhafte Druck, nicht das Material.
L Angenommen | d4 Nf6 c4 c5 d5 b5 {Bietet einen Bauern für offene Linien.} cxb5 a6 {Bietet auch den zweiten Tausch an.} bxa6 g6 {Entwicklung geht vor.} Nc3 Bxa6 {Der Läufer drückt auf f1.} e4 Bxf1 Kxf1 {Weiß hat das Rochaderecht verloren.} d6 Nf3 Bg7 g3 O-O Kg2 {Der König steht sicher, aber du hast zwei offene Linien.}
# holl | Holländisch | b | Dutch Defense | Scharf | 4 | 3
I Schwarz kontrolliert e4 mit dem f-Bauern und spielt auf Angriff am Königsflügel. Dafür wird der eigene König etwas offener.
S Unausgeglichen und kämpferisch. Du kannst zwischen dem beweglichen Leningrader und der festen Stonewall wählen.
W Weiß öffnet mit e4 die Stellung. @ b1c3 e2e4
W Mit d5 gewinnt Weiß Raum und schwächt e6. @ d4d5
B Dein Ziel ist e5. Bereite es mit De8 vor. @ d8e8 e7e5
B Der Springer kommt nach c6 und unterstützt e5. @ b8c6
X Die Schwäche auf e6 und die Diagonale zum König vergessen. Rochiere früh und achte auf Schachs auf b3.
L Leningrader | d4 f5 {Kontrolliert e4.} g3 {Weiß schaut mit dem Läufer auf die lange Diagonale.} Nf6 Bg2 g6 {Dein Läufer kommt nach g7.} Nf3 Bg7 O-O O-O c4 d6 {Bereitet e5 vor.}
L Stonewall | d4 f5 g3 Nf6 Bg2 e6 Nf3 d5 {Die Mauer: Bauern auf f5, e6, d5 und c6.} O-O Bd6 {Zielt auf den Königsflügel.} c4 c6 {Die Mauer steht. Der Springer geht nach e4.}
# buda | Budapester Gambit | b | Budapest Defense; Englund Gambit | Gambit | 4 | 2
I Schwarz greift mit e5 sofort d4 an und holt sich den Bauern mit dem Springer meist zurück.
S Trickreich und schnell zu lernen. Dafür bekommt Weiß bei genauem Spiel einen kleinen Vorteil.
W Weiß gibt den Bauern zurück und bekommt das Läuferpaar. @ a2a3
W Entwicklung und Rochade gehen vor. @ e2e3
B Hole dir den Bauern e5 zurück. @ g4e5
B Danach folgen Rochade und d6 mit gesundem Spiel. @ e8g8
X Den Bauern e5 vergessen und nur auf Tricks hoffen. Geht der Trick nicht auf, bist du einfach einen Bauern zurück.
L Rubinstein-Variante | d4 Nf6 c4 e5 {Schlägt sofort im Zentrum zu.} dxe5 Ng4 {Greift e5 an.} Bf4 {Deckt den Bauern.} Nc6 {Greift ihn erneut an.} Nf3 Bb4+ {Entwickelt mit Schach.} Nbd2 Qe7 {Drei Angreifer auf e5. Der Bauer fällt.}
# altind | Altindisch | b | Old Indian Defense; Wade Defense | Solide | 2 | 2
I Schwarz spielt wie im Königsindischen, stellt den Läufer aber nach e7. Das ist bescheidener, dafür sehr fest.
S Bodenständig, mit wenig Theorie. Du stehst enger, hast aber kaum Schwächen.
W Weiß gewinnt mit d5 Raum. @ d4d5
W Weiß stützt das Zentrum mit Te1. @ f1e1
B Bereite b5 mit a6 vor. @ a7a6 b7b5
B Tausche auf d4 und spiele gegen e4. @ e5d4 f8e8
X Den Tausch auf d4 zu früh spielen. Dann bekommt Weiß Raum, ohne dass du Druck auf e4 hast.
L Hauptvariante | d4 Nf6 c4 d6 {Bereitet e5 vor.} Nc3 e5 {Greift d4 an.} Nf3 Nbd7 {Stützt e5.} e4 Be7 {Schlicht entwickeln.} Be2 O-O O-O c6 {Kontrolliert d5 und gibt der Dame das Feld c7.}
`;if(typeof module!=="undefined")module.exports=LESSONS;
