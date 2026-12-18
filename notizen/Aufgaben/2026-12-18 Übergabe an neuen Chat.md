# Übergabe an einen neuen Chat (18.12.2026)

Stand: Der Umbau „Tiefe“ ist fertig und auf main veröffentlicht. Regeln 201–213 stehen in der CLAUDE.md, die Gestaltungsregeln in DESIGN.md.

## Was zuletzt geschah

1. **Neues Design in sechs Phasen** (Auftrag „Anchor neu gestalten“)
   - Phase 0: Sicherung (Tag), Vorher-Bilder.
   - Phase 1: Stufen und Bausteine (`Flaeche`, `Liste`/`Zeile`, `Pillen`, eine Balkenhöhe).
   - Phase 2–6: Startseite, Stapel, Fächer und Punkte, Abrufen, kleine Fehler.
   - Erscheinungsbild „Tiefe“ mit eigenen Schriften (Schibsted Grotesk, Literata), das Tiefenprofil in Fächern und Stapeln, Menü „Mehr“ in drei Gruppen, PC mit Liste und Detail nebeneinander.
   - Die alte Fassung läuft zum Vergleich unter `/alt/` (Regel 205).
2. **Kleine Fehler nach den Bausteinen** (Regel 212)
   - Mehrere offene Runden (`kk:abrufRunden`, höchstens drei).
   - Notiz zum falschen Schritt im Rechenweg (`core/schrittnotiz.js`).
   - Achse der Lernzeit, Skala der „letzten drei Monate“.
3. **Startseite wieder zum Scrollen** (Regel 213)
   - Unter „Weitermachen“ und Nachprüfung steht `StartNebenbei`.
   - Reihenfolge dort: zuletzt gelernte Fächer, Reaktionsgleichung des Tages, nächste Prüfungen, Vorschläge.
   - Auf „Fächer“ stehen diese Blöcke nicht mehr.
4. **Karteikarten von der Startseite genommen**
   - Ich hatte den Satz zuerst falsch gelesen und nur ein Etikett entfernt.
   - Jetzt ist der ganze Block weg. Die Einstellung `startseiteModus: "karteikarten"` (Karteikarten statt Lernsnack oben) bleibt.

## Zuletzt geprüft

- Lint, no-undef, 849 Prüfungen, Bau, alte Fassung, Oberflächentest: grün.
- Ablauf „Veröffentlichen“: erfolgreich.

## Nicht geprüft

- Kein echtes iPhone (Tastatur, Safe-Area, Gefühl beim Tippen).
- Reaktionsgleichung auf der Startseite nie am Bild gesehen, die Beispieldaten haben kein Chemie-Fach.
- Nacht und Groß nur teilweise fotografiert.
- Notiz zum falschen Schritt nur gerechnet, nicht mit einer echten Rechenweg-Karte am Bildschirm.
- Die Hochrechnung je Halbjahr ist schlicht der aktuelle Schnitt.

## Hinweise für den nächsten Chat

- Immer direkt auf main veröffentlichen, keine Pull Requests. Ablauf: lint, Prüfungen, Bau, Oberflächentest, dann schieben.
- Nächste freie Regelnummer in der CLAUDE.md: 214.
- Der Nutzer will keine Rückfragen vor dem Anfangen, wenn die Richtung klar ist.
- Persönliche Daten gehören nicht ins öffentliche Repo.
