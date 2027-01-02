# Betrieb: Code, Bau, Prüfungen, Veröffentlichen, Erinnerung

## Beim Schreiben von Code

- **(F1)** Keine Hooks nach einem frühen `return`.
- **(129)** Importierte Namen nicht mit Ortsnamen kreuzen: `aktiv` als abgefragte Richtung
  überdeckte den Import aus `massnahmen.js`, und jedes Wischen stürzte ab. Weder Lint noch
  `no-undef` sehen das.
- **(20)** Das schließende deutsche Anführungszeichen ist ein anderes Zeichen als das gerade.
  Mitten in einer Zeichenkette in geraden Anführungszeichen beendet ein falsches sie.
- **(57)** Seiten laden bei Bedarf (`lazy` in `ui/Wegweiser.jsx`), KaTeX erst bei der ersten
  Formel. Ein statischer Import aus einer eifrigen Datei hebt das Aufteilen auf
  (INEFFECTIVE_DYNAMIC_IMPORT). Was beim Start zu sehen ist, nicht lazy machen.
- **(238)** Denken und Zeigen sind getrennt: Rechnung und Ablauf in `src/core` ohne React,
  Verbindung zum Bestand in einem Hook, Zeichnen in der Komponente.

## Prüfen

- **(128)** Vor jedem Commit `npx eslint src --rule '{"no-undef":"error"}'` und `npm test`, und
  den Ausgang wirklich lesen: Eine Pipeline war einmal grün, zwei Prüfungen rot.
- **(59, 229)** Klicktest an der gebauten App: `test-oberflaeche/lauf.mjs [bereich …]`, je
  Bereich eine Datei in `test-oberflaeche/wege`. `seiten` misst bei 360 Punkten, ob etwas über den
  Rand ragt. Die Bereiche lassen sich gleichzeitig starten. `fotos.mjs` macht Bilder mit dem
  erfundenen Bestand aus `werkzeug/probe/bestand.js`, `vergleich.mjs` vergleicht zwei Bauten
  Punkt für Punkt.
- **(239)** Die Probeseite (`werkzeug/probe/start.js`, gebaut mit `werkzeug/probe/bauen.sh`) ist derselbe
  Bau mit erfundenem Bestand, in eine fremde Seite eingebettet: ohne Dienst-Arbeiter und
  Texterkennung. `import.meta.env.MODE === "probe"` hebt nur dort die Sperre aus Regel 158 auf; im
  gewöhnlichen Bau darf hiervon nichts vorkommen.
- **(24)** Ein Sprung auf dieselbe Seite mit anderem `#`-Teil lädt nicht neu; wer eine Rückkehr
  prüfen will, braucht einen echten Seitenaufruf.
- Tastatur und Safari-Eigenheiten zeigen sich nur am Gerät. Was nicht am Gerät geprüft ist,
  steht auch so da.

## Bau und Dienst-Arbeiter

- **(280)** Fehlt beim Einrichten eine Seite, ein Skript oder der Stil, scheitert die neue
  Fassung, und die alte samt Vorrat gilt weiter. Vorher wurde der Fehler verschluckt: Bei
  schwachem Netz stand die App danach offline weiß da. Schriften und Bilder dürfen fehlen.
- **(18)** Keine Pfade ab der Wurzel: `base: "./"`, alles relativ.
- **(19)** Der Dienst-Arbeiter lagert beim Einrichten ein, nicht nebenbei. Die Liste setzt
  `dienstArbeiter` in `vite.config.js`.
- **(21)** `caches.match` braucht `ignoreVary: true`, sonst findet der Browser bei
  `Vary: Origin` nichts. Der Fehler zeigt sich nur ohne Netz.
- **(66)** `resolve.preserveSymlinks` bleibt an: OneDrive macht aus `node_modules` Platzhalter,
  denen Rolldown sonst folgt und nichts mehr findet.
- **(218)** Die Texterkennung liefert Anchor selbst aus (`texterkennung` in `vite.config.js`,
  Ordner `ocr/`, nicht im Vorrat).
- **(237)** Der Zusammenpacker der Stilblätter macht aus einer `animation` ohne Namen `none`.
  Darum den Namen immer in derselben Angabe nennen.
- Neue Fassungen werden gemeldet statt still umgeschaltet (`core/aktualisierung.js`).

## Veröffentlichen

- Ein Push auf `main` geht sofort online (Auftrag `veroeffentlichen.yml`: Lint, Prüfungen,
  Klicktest, Bau, GitHub Pages und anchor-abi.web.app).
- **(299)** Der Klicktest läuft dort in vier Teilen gleichzeitig (`lauf.mjs --teil 2/4`, verteilt in
  `test-oberflaeche/teile.mjs`), jeder an genau der Fassung, die danach online geht. Ein neuer Bereich
  kommt von selbst in einen Teil. Online geht nur, was in allen vier besteht (26.12.2026: vorher
  dreizehn Minuten, weil alles nacheinander lief). Schneller als der längste Bereich wird es nicht.
- **(60)** Am PC ist die veröffentlichte Seite die App. `localhost` dient dem Entwickeln und dem
  Umzug (`core/umzug.js`). Daten liegen je Adresse getrennt im Browser; nur Abgleich oder
  Sicherungsdatei verbinden sie.
- **(307)** Der Umzug auf eine eigene Adresse ist vorbereitet, aber aus: Er beginnt, sobald
  `NEUE_ADRESSE` in `core/umzug.js` gesetzt ist, und erst nach einem Ja des Nutzers. Die alte Adresse
  bleibt erreichbar und leitet nie von selbst weiter, sonst käme niemand mehr an seine Daten dort.
  Reihenfolge und offene Entscheidungen: `notizen/Aufgaben/2026-12-29 Umzug auf eine eigene Adresse.md`.
- **(314)** Von der alten zur neuen Adresse zieht der Bestand von Fenster zu Fenster um (`core/umzugspost.js`,
  `core/bestand/umzug.js`, `ui/umzug/`). Ein versteckter Rahmen geht nicht: Der Browser gibt ihm einen
  eigenen, leeren Speicher. Beide Seiten prüfen Adresse, Fenster und einen einmaligen Zufallswert. Geschrieben
  wird erst, wenn alle Stücke da sind, und immer mit den Regeln des Abgleichs: nie ersetzen, auch beim zweiten
  Mal. „Alles ist angekommen“ steht nur da, wenn jede Kennung in der Datenbank wiedergefunden wurde. Mit Konto
  geht es über den Abgleich, in der App auf dem iPhone über eine Datei. Schlüssel und Anmeldung kommen nicht mit.
  Zum Ausprobieren auf einem einzelnen Gerät: `?umzugsprobe=an` an die Adresse hängen, `?umzugsprobe=aus` nimmt es zurück.
  Die App auf dem iPhone hat keine Adresszeile und einen anderen Speicher als Safari. Dort legt den Schalter um, wer unter
  Erweitert siebenmal auf „Beispieldaten“ tippt, und der Zugangslink wird unter „Projekt eintragen“ eingefügt statt geöffnet.
- **(313)** Beide Adressen bekommen denselben geprüften Bau, in zwei getrennten Aufträgen: Scheitert einer,
  geht der andere trotzdem hinaus. Nach Firebase sendet `werkzeug/firebase-senden.mjs` ohne fremde Pakete.
  Das Werkzeug von Firebase verlangt den Schlüssel als Datei und schrieb ihn beim Einrichten ins Protokoll;
  hier bleibt er im Speicher. Nach Ausfällen gilt: Umgeschaltet wird zuletzt, vorher bleibt die alte Fassung.
  Keine Umleitung auf `index.html`: Alle Wege stehen hinter `#`, und statt eines fehlenden Skripts käme sonst
  die Startseite. Aufgehoben werden fünf Fassungen. Gemessen am 1.1.2027: erster Besuch 1,9 MB,
  Update 0,6 bis 1,7 MB, frei sind 10 GB im Monat.
- **(205)** Die alte Fassung unter `/alt/` gibt es nicht mehr; `aktualisierung.js` und `sw.js`
  räumen ihre Reste auf den Geräten weg.

- **(285)** Jeder Ablauf auf GitHub nennt oben nur Leserechte (oder keine); was schreibt, steht am
  einzelnen Auftrag. `test/ablaeufe.test.js`.

## Erinnerung

- **(52)** Push ohne eigenen Server (`core/pushplan.js`, `core/push.js`,
  `werkzeug/push-senden.mjs`, Auftrag `push-erinnerung.yml`): Die App schreibt nur Zahlen je Tag
  in `anchor_lage`. Die Protokolle des öffentlichen Projekts sind lesbar: dort nie Geräte,
  Adressen oder Kartenzahlen ausgeben, und der Lauf sieht immer gleich aus (`zusammenfassung`).
- **(61)** Verlässlich ist am iPhone „Kurzbefehle“ (`core/kurzbefehl.js`, `anchor_heute`), Push
  über GitHub kommt nur alle paar Stunden. Die Adresse trägt einen eigenen Schlüssel, in der
  Cloud liegt nur sein Fingerabdruck. Antwort nur Zahl und Satz.

## Starter unter Windows

Node liegt unter `C:\Program Files\nodejs` und ist nicht im Pfad. Vorher setzen:
`export PATH="/c/Program Files/nodejs:$PATH"` oder
`$env:Path = "C:\Program Files\nodejs;" + $env:Path`. Die Verknüpfung auf dem Schreibtisch legt
`werkzeug\verknuepfung.ps1` an; sie ruft `werkzeug\starten.ps1` auf (Port prüfen, bei Bedarf
`werkzeug\server.cmd`, Edge ohne Adresszeile).

- **(10)** Keine Ausgabe von Systembefehlen auswerten: Auf deutschem Windows steht `ABHÖREN` statt
  `LISTENING`. Ein Verbindungsversuch antwortet in jeder Sprache gleich.
- **(11)** `.ps1` braucht eine Byte-Marke, Windows PowerShell 5.1 liest sonst ANSI.
- **(12)** Keine deutschen Anführungszeichen in PowerShell-Zeichenketten.
- **(13)** `title` in einer Stapelverarbeitungsdatei (.cmd) gehört vor jeden Klammerblock.
- **(14)** Vite setzt den Fenstertitel der Konsole zurück, darum `Benenne` in `starten.ps1`.
