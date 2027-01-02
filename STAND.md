# Stand: Seitenleiste und Umzug

Auftrag vom 1.1.2027 in zwei Teilen, Zweig `seitenleiste`. Teil 2 beginnt erst, wenn Teil 1 an der alten
Adresse online ist und der Nutzer bestätigt hat, dass alles läuft.

| Teil | Stand |
|---|---|
| 1 Seitenleiste am PC | am 1.1.2027 mit Ja des Nutzers veröffentlicht, von ihm bestätigt: alles läuft, die Daten sind da |
| Feinschliff der Seitenleiste | Zweig `seitenleiste-feinschliff`, 2.1.2027: Abrufen unten, Punkte und Fehlerheft in der Leiste, drei Stufen, Vergrößern statt Fläche unter der Maus, Auswahl lässt sich ziehen, Anker an der Schnur, vier Fehler behoben (Regeln 291, 308 bis 312). Mit Ja des Nutzers veröffentlicht |
| 2 Umzug auf die eigene Adresse, Schritte 1 bis 10 | Zweig `umzug-anchor-abi`. Schritt 1 fertig: Projekt `anchor-abi` und Hosting stehen, Tarif Spark. Schritt 2 fertig: Geheimnis `FIREBASE_SERVICE_ACCOUNT_ANCHOR_ABI` liegt bei GitHub. Schritt 3 mit Ja des Nutzers veröffentlicht (Regel 313), beide Adressen liefern denselben Bau. Schritt 4, Stapel von selbst mitnehmen, mit Ja des Nutzers veröffentlicht (Regel 314, Klicktest `umzug`), sichtbar nur über `?umzugsprobe=an`. Schritt 5, erlaubte Adressen bei Supabase, vom Nutzer erledigt. Schritt 6 läuft: an der neuen Adresse mit erfundenen Karten geprüft sind Umzug von Fenster zu Fenster, Datei, Update und Start ohne Netz; der Nutzer bestätigt Anmelden, den Abgleich von neu nach alt und das neue Passwort. Offen: Abgleich von alt nach neu, Umzug mit Konto, iPhone. Push prüft erst sein eigenes Konto, denn es gibt nur ein Geheimnis `ANCHOR_PUSH`. Mit Ja des Nutzers veröffentlicht: Link einfügen und versteckter Schalter für die App auf dem iPhone, dazu „Neues Konto anlegen“ im ersten Start |

Entschieden unterwegs: Seitenleiste ab 1100 Punkten, Liste neben dem offenen Stapel erst ab 1280 (Regel 204).
Auf der Karte „Fortsetzen“ in der Leiste bleibt das Kreuz zum Beenden, obwohl die Vorlage keins zeigt.

# Davor: Stand des Feinschliffs

Sammelzweig `feinschliff`, begonnen am 24.12.2026, abgeschlossen am 25.12.2026.

## Wo es gerade steht

| Block | Stand |
|---|---|
| A Wünsche (A1 bis A3) | fertig, zusammengeführt |
| B Fehler (B1 bis B19) | fertig, unabhängig durchgesehen, zusammengeführt. 1109 Prüfungen, 109 an der nachgebauten Cloud, alle Klicktests bestanden |
| E Anker und Anglerfisch | fertig, unabhängig durchgesehen, zusammengeführt. 1132 Prüfungen, alle 30 Klickbereiche bestanden |
| C Klarer machen (C1 bis C25) | fertig, unabhängig durchgesehen, nachgebessert, zusammengeführt. C5 (Fächer zusammenlegen) ist zurückgelegt: Es wurde doch viel Aufwand und greift tief in den Abgleich ein. Die Arbeit liegt im Zweig `bau/zusammen` |
| Strichliste „Anker leuchtet auf“ | fertig, seit 25.12. die einzige Darstellung der Lerntage, die Auswahl ist entfernt. Der Anker links ist aus, solange heute noch offen ist, und leuchtet, sobald der Tag zählt |
| D Adresse | verschoben: wird ein eigener Auftrag (Wunsch vom 24.12.), siehe „Später“ |
| Teil 2, Suchtrupp | nachgeprüft, das meiste gleich behoben (Regeln 277 bis 285). Was offen bleibt, steht in `AUFGABEN.md`. 1273 Prüfungen, 109 an der nachgebauten Cloud, alle 34 Klickbereiche |

**Als Nächstes:** nichts Offenes in diesem Auftrag. Neues steht in `AUFGABEN.md`.

**Veröffentlicht** am 25.12.2026 mit Ja des Nutzers: A, B, E, C (ohne C5), Strichliste und die Behebungen aus Teil 2.

Bilder: [Handy](stand/a-handy.webp), [PC](stand/a-pc.webp) für Block A, [Anker vorher und nachher](stand/e-anker.webp), [Logbuch](stand/e-logbuch.webp), [Rundenende](stand/e-rundenende.webp), [Punkte](stand/c-punkte.webp), [Karten](stand/c-karten.webp), [Hinweis und Stapelname](stand/c-hinweis.webp), [Startseite und Fortschritt](stand/c-start.webp), [Strichliste mit Anker](stand/f-strichliste.webp), [am PC](stand/f-strichliste-pc.webp).

## Entscheidungen, wo der Auftrag offen war

- **Vorlagen.** Das Zip lag auch beim zweiten Mal nicht bei, die Symbole sind darum aus denselben Zeichnungen erzeugt. Die Vorlage im Netz enthält alle Zeichnungen, Zeiten und
  Formeln als Code, sie sind von dort Zeichen für Zeichen übernommen. Nur die Android-Fassung mit
  mehr Rand entsteht hier aus demselben Bild, kleiner gesetzt.
- **Widget (E6).** Eine Scriptable-Aufgabe gibt es im Projekt nicht. Es entstehen nur die Bilder.
- **Schläft (E4).** Zwei Vorgaben treffen sich: Er schläft, wenn alles erledigt ist, und Lernen weckt
  ihn für eine Stunde. Es gilt erst die Stunde nach der letzten Karte, danach schläft er.
- **App-Symbol (E1, D6).** Das neue Symbol liegt im Sammelzweig. Am iPhone zeigt es sich erst, wenn
  Anchor neu zum Home-Bildschirm kommt. Der Nutzer möchte es unabhängig vom Umzug. Nach dem
  Veröffentlichen gibt es dafür eine Anleitung: erst Abgleich und Sicherung prüfen, dann das neue
  neben das alte legen und die Zahlen vergleichen.

- **„Leicht“ mit Punkten zum Abhaken (B18).** Bisher blieb „Leicht“ bei solchen Karten immer weg, wenn
  im Kopf geantwortet wurde, auch mit allen Häkchen. Jetzt gilt: alle abgehakt, dann geht es.
- **Tippfehler in der Suche (B13)** gelten ab fünf Buchstaben und nie in Zahlen.
- **„Ein Wisch ist eine Karte“ (A2)** gilt für den Schwung. Wer mit dem Finger selbst über mehrere
  Karten zieht, kommt so weit, wie er zieht.

- **Neue Abstände (B1)** streuen fest je Karte: Was auf dem Knopf steht, wird gespeichert. Das gilt für
  neue Antworten, alte Termine bleiben, wie sie sind.
- **„Leicht“ (B18)** steht immer an seinem Platz, blass, solange es nicht geht, auch in „Diese Runde“.
- **„Doch zählen“ (B12)** gibt es an der Meldung und danach in „Diese Runde“.
- **Fortsetzen (C13)** schrumpft zu einem runden Knopf rechts über der Leiste: Daneben ist kein Platz.
- **Seiten am PC (B16)** begannen links an derselben Kante. Auf Wunsch vom 25.12. stehen sie wieder mittig
  neben der Leiste, die gemeinsame Höhe bleibt.
- **Offene Runde auf zwei Geräten.** Was am anderen Gerät beantwortet ist, fällt nach dem Abgleich aus
  der Runde. Beantworten beide dieselbe Karte vor dem Abgleich, zählen beide Antworten.
- **Licht (E3)** wird auch an einem Ruhetag kleiner, die Reihe reißt dabei nicht. **Rekord** ist nur der
  Tag, an dem die alte längste Reihe überholt wird, sonst strahlte er wochenlang.
- **Kürzung vom 24.12.** Block C kommt ganz, C5 in einer schlanken Fassung (Zurücknehmen gleich danach
  und über die Sicherung). Teil 2 prüft vor allem die vorhandenen Funde nach, die Sicherheit bleibt gründlich.

- **„Beide Richtungen abfragen“ (Teil 2, Z1)** am Fach wirkte bisher nicht. Jetzt kommen in diesem Fach die
  Rückrichtungen als neue Karten dazu, im Rahmen des Tageslimits. Wer das nicht will, schaltet es dort aus.
- **Weitere Runden am selben Tag (Regel 288)** enden ohne Lerntage und „Genug für heute.“, groß steht „Noch eine
  Runde“. Eine Runde, die nicht zählte, behält „Zu schnell.“, eine Übung „Geschafft.“ Geht es nicht weiter, bleibt „Fertig“.
- **Endspurt (L3)** gibt es die letzten sieben Tage, vorher waren es fünf im Abrufen und sieben im Vorschlag.
- **Planer anpassen (L7)** braucht 1.000 statt 300 Wiederholungen und einen Vorsprung über dem Zufall.

## Am iPhone zu prüfen

- Strichliste: Leuchtet der Anker auf, wenn die Karte zählt, mit der der Tag gilt?
- Geht beim Tipp auf die Lupe die Tastatur gleich auf?
- Weitermachen und „Heute dran“ schnell wischen, auch senkrecht auf einer Karte beginnen.
- Neues Symbol im Browser-Reiter und beim Laden; Anker in der Leiste und in der Strichliste.
- Tonkarte vom anderen Gerät: Erscheint die Zeit beim Abspielen?

## Später, als eigener Auftrag

- **Neue Adresse und Nutzung durch die Klasse.** Wunschadresse: anchor-abi.web.app, es eilt nicht.
  Adresse, Anbieter und fremde Konten zusammen betrachten. Vorher zu klären: Rechte und
  Mengengrenzen der Cloud mit mehreren Konten, Datenschutz, wer die Daten der anderen verwaltet, und
  ob Fächer und Vorgaben für andere passen. Ausgangspunkt für den Umzug ist Abschnitt D des Auftrags.

## Offen für dich

- Enter am Ende einer Runde (PC) tut, was der große Knopf sagt: nach der ersten Runde des Tages „Fertig“, danach „Noch eine Runde“. Recht so?
- Aufgabe 2 in `AUFGABEN.md` (fällig ab 4 Uhr) und die fünf Vorschläge unter „Weglassen“.
