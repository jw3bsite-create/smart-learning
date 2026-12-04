---
typ: analyse
projekt: Anchor
datum: 2026-12-04
tags: [anchor, sicherheit, datenschutz, veroeffentlichung]
---

# Weg zur Veröffentlichung: Sicherheit und Datenschutz

**Ziel des Nutzers:** Erst selbst lernen, dann an ein paar Leute aus der Klasse
geben, vielleicht später veröffentlichen, eventuell als kleine Nebeneinnahme.
Erst einmal zählt die Sicherheit, und zwar so, dass sie auch einem App Store
genügen würde.

## Stand nach dem 4.12.2026

### Erledigt

| Bereich | Was | Wo |
|---|---|---|
| Repo | Datenbank-Sicherung entfernt, `.gitignore` schließt Sicherungen aus | Regel 154 |
| Repo | **Wächter-Prüfung**: `npm test` schlägt an bei Sicherungsdateien, echten E-Mail-Adressen, Tokens, API-Schlüsseln | `test/repo-datenschutz.test.js` |
| Repo | Ganze Git-Geschichte durchsucht: außer der bekannten Sicherung keine Adressen oder Schlüssel. Commits laufen über die anonyme GitHub-Adresse; sichtbar ist nur der Vorname. | — |
| Browser | Content-Security-Policy: nur eigene Skripte, kein eval | `vite.config.js` |
| Browser | Läuft nicht eingebettet in fremden Seiten (Schutz vor untergeschobenen Klicks) | `main.jsx` |
| Cloud | Zeilenregeln: jedes Konto sieht nur seine Daten, auch im Dateispeicher | `wolke.sql` |
| Cloud | **Einladungen**: Nur eingeladene Adressen können ein Konto anlegen; einladen darf nur der Verwalter | `wolke.sql` Fassung 7, Einstellungen → Cloud |
| Cloud | **Konto löschen** in der App, samt Dateien und allen Zeilen | `kontoLoeschen` in `cloud.js` |
| Cloud | Ein Link kann die Cloud-Adresse nicht mehr still auf ein fremdes Projekt umstellen | `zugangUebernehmen` |
| Cloud | Grenze je Datei im Speicher (25 MB) | `wolke.sql` |
| Schlüssel | Cloud-, Sprachmodell-, Kurzbefehl- und Push-Schlüssel stehen nie in Sicherungsdateien oder im Abgleich | Regel 154 |
| Hilfe | „Wer kann meine Daten sehen?“, „Wie gebe ich Anchor weiter?“ | `core/hilfe.js` |

### Offen, vom Nutzer zu tun

- [ ] Passwort ändern mit „andere Geräte abmelden“ (das alte Token lag öffentlich).
- [ ] `wolke.sql` (Fassung 7) im SQL-Editor des Projekts ausführen.
- [ ] In Supabase prüfen: *Authentication → Sign In / Providers → Email →
      Confirm email* **an**. „Allow new users to sign up“ **an lassen**:
      Die Einladungsliste übernimmt das Sperren.
- [ ] Optional: *Leaked password protection* (falls im kostenlosen Plan
      angeboten) und eine Mindestlänge für Passwörter von 8 statt 6.
- [ ] Entscheiden, ob die Git-Geschichte bereinigt wird (erzwungener Push).

### Bekannt und bewusst gelassen

- **KaTeX** meldet eine Lücke niedriger Stufe. Sie wirkt nur, wenn schon eine
  andere Lücke (Prototype Pollution) vorhanden ist. Die Lösung wäre KaTeX
  0.19 mit Bruch der Schnittstelle (Formel-Editor, Regel 37). Beim nächsten
  größeren Umbau mitnehmen.
- **Entwicklungswerkzeuge** (brace-expansion, cross-spawn) haben Lücken, die
  nur beim Entwickeln auf dem eigenen Rechner zählen, nicht in der App.
  `npm audit fix` (ohne `--force`) behebt sie.
- **Daten im Gerät** liegen unverschlüsselt in IndexedDB. Das ist bei
  Web-Apps üblich; wer das Gerät entsperrt hat, kommt heran.

## Was für eine echte Veröffentlichung noch fehlt

Nicht jetzt zu bauen, nur damit nichts überrascht.

1. **Ein Verantwortlicher.** Wer Anchor öffentlich anbietet, braucht eine
   Datenschutzerklärung und, sobald Geld fließt, ein Impressum mit echtem
   Namen und ladungsfähiger Anschrift. Bei Minderjährigen braucht es dafür
   meist die Eltern. Bis dahin: nur im Bekanntenkreis, ohne Geld.
2. **Eigener Server statt „jeder sein Projekt“.** Für viele Nutzer ein einziges
   Supabase-Projekt (Region EU), dazu ein Vertrag zur Auftragsverarbeitung
   mit Supabase (gibt es als Formular). Der kostenlose Plan schläft nach einer
   Woche ein; für Fremde braucht es den bezahlten (etwa 25 $ im Monat).
3. **Einwilligung und Alter.** In Deutschland können Jugendliche ab 16 selbst
   in die Verarbeitung einwilligen; jüngere brauchen die Eltern.
   Mitschüler der Kursstufe sind meist 16 oder älter.
4. **App Store.** Apple verlangt: Konto löschen in der App (erledigt),
   Datenschutzerklärung als Link, ausgefüllte Angaben zum Datenschutz
   („Privacy Nutrition Label“), Altersfreigabe. Eine reine Web-App kommt nicht
   hinein; sie müsste verpackt werden (etwa mit Capacitor). Entwicklerkonto
   99 € im Jahr. Google Play: einmalig 25 $, ähnliche Angaben.
5. **Sprachmodell.** Wer ein Sprachmodell eines Anbieters einträgt, schickt
   Karteninhalte dorthin. In einer öffentlichen Fassung gehört das in die
   Datenschutzerklärung, und der Anbieter muss genannt sein.
6. **Missbrauch.** Bei offener Anmeldung: Grenzen je Konto (Zahl der Zeilen,
   Speicher), Schutz der Anmeldung gegen Roboter (Captcha bei Supabase
   einschaltbar).

## Gerüst einer Datenschutzerklärung (für später)

Platzhalter in eckigen Klammern; nicht ins Repo mit echten Angaben.

- **Verantwortlich:** [Name, Anschrift, E-Mail]
- **Ohne Cloud:** Alle Daten bleiben im Browser des Geräts. Anchor überträgt
  nichts.
- **Mit Cloud:** Gespeichert werden E-Mail-Adresse, Passwort (nur als Hash),
  Karten, Lernstand, Antworten, Punkte, Bilder und Tonaufnahmen, beim Anbieter
  Supabase [Region]. Zweck: Abgleich zwischen eigenen Geräten. Grundlage:
  Vertrag (Art. 6 Abs. 1 b DSGVO).
- **Erinnerungen:** Für Push-Nachrichten nur die Zahl fälliger Karten je Tag
  und die Adresse des Geräts beim Push-Dienst des Browsers.
- **Sprachmodell:** Nur wenn selbst eingerichtet; Inhalte gehen an den
  gewählten Anbieter.
- **Löschen:** Jederzeit selbst unter Einstellungen → Cloud → Konto löschen.
- **Rechte:** Auskunft, Berichtigung, Löschung, Datenübertragbarkeit (die
  Sicherungsdatei), Beschwerde bei der Aufsichtsbehörde
  [Landesbeauftragter für den Datenschutz Baden-Württemberg].
