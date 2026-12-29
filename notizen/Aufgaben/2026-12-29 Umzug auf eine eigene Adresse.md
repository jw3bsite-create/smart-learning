# Umzug auf eine eigene Adresse

Stand 29.12.2026: vorbereitet, nichts umgestellt. Wunschadresse: `anchor-abi.web.app`.
Unter ihr antwortet heute keine Seite („Site Not Found“). Sicher frei ist sie erst, wenn sie angelegt ist.

## Was schon bereitliegt

- `NEUE_ADRESSE` in `src/core/umzug.js` ist der Schalter. Solange dort `null` steht, ändert sich nichts.
  Eingetragen bietet die alte Adresse unter „Daten und Sicherung“ den Umzug an: abgleichen oder sichern,
  neue Adresse öffnen, dort zählt die App nach, ob alle Karten da sind.
- Derselbe Bau läuft an beiden Adressen, die Wege im Bau sind alle relativ.
- Neue Konten kommen nur auf Einladung hinein, und je Konto gelten Obergrenzen (`wolke.sql`).

## Was sich nicht von selbst mitnimmt

| Was | Warum | Was zu tun ist |
|---|---|---|
| Karten und Lernstand | liegen je Adresse getrennt im Browser | abgleichen oder Sicherungsdatei |
| Einstellungen | gehen nicht mit dem Abgleich | Sicherungsdatei mit „Alles ersetzen“, oder neu einstellen |
| App auf iPhone und PC | gehört zur alten Adresse | dort neu als App einrichten, alte erst danach löschen |
| Push | das Abo gehört zur Adresse | auf jedem Gerät neu einrichten |
| Quizlet-Knopf | trägt die Adresse in sich | neu in die Lesezeichen ziehen |
| Anmeldung, neues Passwort | Supabase schickt nur auf eingetragene Adressen zurück | neue Adresse in Supabase bei den erlaubten Adressen ergänzen, alte stehen lassen |

## Reihenfolge

1. Entscheidungen unten treffen.
2. **Nutzer:** Projekt bei Firebase anlegen und den Namen sichern. Zugang für GitHub als Geheimnis im
   Repo hinterlegen, nie als Datei.
3. Ablauf „Veröffentlichen“ um die neue Adresse ergänzen. Die alte bekommt weiter denselben Bau.
4. **Nutzer:** neue Adresse in Supabase eintragen.
5. Mit erfundenen Karten prüfen: Anmelden, Abgleich, neues Passwort, Offline, Push, Installieren.
6. **Nutzer:** an jedem Gerät „Alles sichern“ und die Datei aufheben.
7. `NEUE_ADRESSE` setzen, ebenso `ABSENDER` in `werkzeug/push-senden.mjs` und `$Adresse` in
   `werkzeug/verknuepfung.ps1`. Veröffentlichen.
8. Erst den PC umziehen, Zahlen vergleichen, dann das iPhone.
9. Die alte Adresse mindestens ein halbes Jahr stehen lassen, ohne Weiterleitung: Dahinter käme
   niemand mehr an Karten, die nur dort liegen.

Zurück geht es bis Schritt 9 jederzeit: `NEUE_ADRESSE` wieder auf `null`, die alten Daten liegen noch da.

## Entscheiden

1. **Anbieter:** Firebase (`anchor-abi.web.app`, kostenlos im kleinen Rahmen) oder eine eigene Domain vor
   GitHub Pages (kostet jährlich etwas, bleibt aber bei jedem Wechsel des Anbieters). Der Bau ist rund
   15 MB groß; vorher das tägliche Freivolumen von Firebase gegen eine ganze Klasse rechnen.
2. **Cloud für die Klasse:** alle in einem Supabase-Projekt (du lädst ein und bist für ihre Daten
   verantwortlich) oder ohne Cloud, jeder nur auf seinem Gerät. Die App enthält keine Cloud-Adresse,
   „Konto anlegen“ führt Neue heute zu „Projekt eintragen“.
3. **Datenschutz:** Sobald fremde Konten dazukommen, braucht die Seite Impressum und
   Datenschutzerklärung. Mitschüler können minderjährig sein, das vorher mit einer Lehrkraft klären.

Empfehlung: zuerst umziehen und die Klasse ohne Cloud einladen. Beides zugleich macht Fehler schwer zu finden.
