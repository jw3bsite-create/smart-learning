# Wirken die Recherche-Maßnahmen?

Stand 3.12.2026 · Code: `src/core/wirkung.js`, Seite `#/auswertung`

## Die Frage

Seit dem 1.12.2026 laufen die Maßnahmen M1–M8 aus der Literaturrecherche.
Jede soll **mehr echte Abrufe** oder **eine genauere Selbstbewertung** bringen.
Jede Antwort im Abrufen trägt `reviews.massnahmen` — die Liste dessen, was
gerade galt.

## Methode

Je Maßnahme: echte Abrufe (`flag: "normal"`) *mit* ihr gegen *ohne* sie.

| Maßnahme | Messgröße | gut ist … |
|---|---|---|
| alle | Behaltensquote bei Wiederholungen (späterer Lerntag, nicht „Nochmal“) | nah an der Zielbehaltung, nicht schlechter |
| M2 Einschätzung danach | „Sicher“ stimmt; Anteil „sicher, aber falsch“ | höher; **niedriger** |
| M1 Kernpunkte | Vorbelegung stehen gelassen / höher / tiefer | weder „immer stehen gelassen“ noch „meist höher“ |
| M3 Klausur-Takt | Behaltensquote; Schwankung der Tageslast | gleich; niedriger |
| M4 Brücke | angeboten / angenommen; echte Abrufe je Tag | oft angenommen; mehr |
| M5 späte Wiedervorlage | nach „Nochmal“: nächste Wiederholung an späterem Tag gewusst | höher |
| M5b, M8 | nicht messbar (nicht protokolliert) | — |

**Urteil** erst ab 30 Antworten je Seite. „Wirkt“ nur, wenn sich die
Wilson-Bereiche (95 %) nicht überlappen; sonst „kein klarer Unterschied“.

## Grenzen

- Vorher-Nachher, kein Experiment: Klausurphase, reifende Karten und die
  Jahreszeit verändern die Zahlen mit.
- „Sicher stimmt“ steigt mit M2 fast zwangsläufig (urteilen nach dem
  Antworten ist leichter). Aussagekräftiger ist „sicher, aber falsch“.
- Sauberer wäre ein Wechselplan: eine Maßnahme z. B. zwei Wochen aus, zwei an.
  Die Schalter gibt es; der Stichtag setzt sich beim Einschalten neu.

## Ergebnis

Noch keines — zwei Tage Daten reichen nicht. Nächster Blick: **Mitte
Dezember 2026** (Seite *Auswertung* oder `node werkzeug/auswertung.mjs
<sicherung.json>`), Ergebnis dann hier eintragen.
