# Umbau „100x“

Auftrag vom 22.12.2026. Diese Datei reicht einer neuen Sitzung zum Weiterarbeiten;
sie wird nach jeder Phase nachgeführt.

**Stand:** Phase 0 fertig, STOPP. Am Code ist noch nichts geändert.
**Sicherung:** Commit `1cf869a` (steht auf main; der Tag `sicherung-2026-12-22-vor-umbau`
ließ sich aus der Cloud-Sitzung nicht hochladen, es zählt der Commit).
**Zweig:** `claude/quirky-ride-hg8coz`. Nach main nur mit ausdrücklichem Ja.
**Sicherheit:** Offene Funde stehen nicht hier, weil das Repo öffentlich ist.
Sie wurden im Chat berichtet und kommen erst nach der Behebung in eine Datei.

## Messwerte

Handy 390 × 844, PC 1440 × 900, Chromium, nur Beispieldaten. Kein echtes iPhone.

| Was | Ziel | 22.12.2026 | Nachher |
|---|---|---|---|
| Öffnen bis erste Karte eingeschätzt | 1 Tipp | 1 | |
| Tipps je Karte (im Kopf) | 2 | 2 | |
| 5er-Runde ab Startseite | 10 | 10, ohne Bildschirmwechsel | |
| Weitermachen, Karteikarten, nächster Tag | 1 Tipp, richtige Karte | erfüllt | |
| … nachdem eine Karte dazukam | 1 Tipp, richtige Karte | **falsch: wieder Karte 1** | |
| Weitermachen, Abrufen, nächster Tag | 1 Tipp, richtige Karte | **falsch: neue Runde, andere Karte** | |
| Stapel finden, Karteikarten starten | – | 3 Tipps | |
| Bis zum Editor eines Stapels | – | 4 Tipps (Handy) | |
| Gefüllte Knöpfe je Seite | höchstens 1 | Handy 0–1, Fortschritt und Fehlerheft 2; PC bis 3 | |
| Schriftstufen | 7 | 7 (dazu benannte Ausnahmen) | |
| Rundungen | 4 | 4, dazu 6 Einzelwerte (1–8 px) | |
| Schatten | 2 | 2 | |
| Abstände | 6 | 6, dazu Einzelwerte für Leisten und Feinheiten | |
| Dauern | 3 | 3, dazu 1 Ausnahme (70 ms) | |
| Bildschirmbreiten | höchstens 3 | **9** (480, 520, 560, 600, 640, 700, 780, 860, 1200) | |
| Komponenten über 400 Zeilen | 0 | **6** (Abrufen 1679, Stapelansicht 512, Karteikarten 508, Wolkenteil 473, FachSeite 461, Lernen 413) | |
| Tippflächen am Handy | 44 px | viele Knöpfe 40 px | |
| Taste im Abrufen | nur das Feld | ganzer Modus, etwa 2 ms je Taste | |
| Taste im Editor | nur das Feld | alle Zeilen, etwa 700 Bauteile, 17–20 ms je Taste | |
| Start bis bedienbar | – | 0,36 s; 6-fach gedrosselt 0,8 s | |
| Start, rund 10.000 Karten und 50.000 Antworten | – | **5,1 s**; gedrosselt 7,3 s | |
| Fehlerheft am Handy | – | 22.700 px lang | |
| CLAUDE.md | kürzer | 130 KB | |
| Prüfungen | grün | 857, Oberfläche 9 von 9, Lint sauber | |

Tastenmessung am Entwicklungsserver (langsamer als der Bau), Startzeiten am Bau.

## Schon erledigt (Befund vom 2.12. überholt)

- Stelle in den Karteikarten verfällt nicht mehr um 4 Uhr (Regel 193).
- Mehrere Runden nebeneinander (212); KW-Achse und Legende (212).
- Noten werden je Leistung gemischt (148). Der Fall „dasselbe Fach auf zwei Geräten
  getrennt angelegt“ ist noch nicht nachgestellt.
- Stufen und sechs Bausteine (191, 207), Konto löschen (156), Inhaltsregel für Skripte (153).
- Startseite, Stapel, Fächer, Punkte, Abrufen nach den Entscheidungen angelegt (208–211).
- „Wirklich beenden?“, Notiz am falschen Schritt, Kernpunkte im Lösungskasten (211).
- Tagesportion, Fazit in Tagen, ruhiger Abschluss, Innehalten bei „sicher, aber falsch“,
  leichteste Karte ans Ende (190), alles mit Schalter.
- +-Knopf ersetzt, Alt+N und Alt+E (194, 201).

## Abstand zum abgenommenen Entwurf

- **Stapelseite:** Beschreibung, Datum und Fachwahl schieben die Frage nach unten; am Handy
  sind die drei Einschätzungen ohne Scrollen nicht zu sehen. „Karte 3 von 10“ fehlt bei Karteikarten.
- **Fächer:** „n fällig“ steht unter dem Namen statt rechts; der Ausblick braucht vier Zeilen
  und ein Diagramm statt einer Zeile; dazu die Karte zur Zielbehaltung.
- **Startseite:** Einschätzungen übereinander statt nebeneinander, „Weitermachen“ rutscht unter den Rand.
- **Abrufen am PC:** untere Bildschirmhälfte leer, die Frage klein.

## Plan nach Phasen

1. **Vertrauen:** Stelle übersteht neue, gelöschte und abgehakte Karten; Abrufen setzt am nächsten
   Tag bei der offenen Karte an; doppelt angelegtes Notenfach nachstellen.
2. **Fundament:** Abrufen zerlegen (Zustandsmaschine in core, vorher Prüfungen), Editorzeilen
   einzeln zeichnen, neun Breiten auf drei. Stufen und Bausteine sind schon da.
3. **Gestaltung:** zwei Richtungen als Bilder.
4.–6. **Seiten:** auf den Entwurf bringen, Rest auf die Bausteine.
7. **Lernwirkung:** fast fertig, nur offene Fragen.
8. **Sicherheit**, 9. **Veröffentlichungsreif**, 10. **Tempo und Ordnung** wie im Auftrag.

## Entscheidungen

Noch keine. Offene Fragen stehen im Chat vom 22.12.2026.

- Passwort, alte Daten in der Git-Geschichte (Vorgehen)
- Stelle zwischen Handy und PC abgleichen?
- Abrufen am nächsten Tag: mit der offenen Karte beginnen?
- Startseite: Blöcke unter „Weitermachen“ behalten?
- Einschätzung am Handy: nebeneinander (Entwurf) oder übereinander (Wunsch vom 19.12.)?
- Alte Fassung unter `/alt/` entfernen?
- Neues Erscheinungsbild: ersetzt es „Tiefe“ und „Anchor“?
- Zwei große Bewertungsknöpfe?
- Veröffentlichen je Phase oder erst am Ende?

## Ideen, nicht gebaut

- Fortschritt, Kalibrierung und Auswertung zu einer Seite.
- Fehlerheft: erst 20 Einträge, dann „mehr“.
