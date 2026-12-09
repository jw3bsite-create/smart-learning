# Beispiele je Fach

Ausschnitte aus Stapeldateien. Kopf (`format`, `fassung`, `titel`, `fach`)
hier weggelassen; jede Karte steht so in `"karten": [ … ]`.

## Inhalt

- Mathematik und Physik — Rechenwege, Formeln
- Sprachen — Vokabeln, Grammatik
- Chemie — Formeln ohne Formelsatz, Reaktionen
- Deutsch, Geschichte, Ethik, GK — Merkmale, Aufgaben mit Operator
- Informatik und Technik — Begriffe, Verfahren

## Mathematik und Physik

Rechenaufgabe vom Arbeitsblatt → Rechenweg. Die Fragen der Schritte sagen,
*was* zu tun ist, nicht *wie* das Ergebnis aussieht:

```json
{ "art": "mehrschritt", "abschnitt": "Extremstellen",
  "vorderseite": "Bestimme die Extremstellen von $f(x) = x^3 - 3x$.",
  "schritte": [
    { "frage": "Erste Ableitung", "antwort": "$f'(x) = 3x^2 - 3$" },
    { "frage": "Notwendige Bedingung lösen", "antwort": "$x = -1$ oder $x = 1$" },
    { "frage": "Zweite Ableitung an beiden Stellen", "antwort": "$f''(-1) = -6 < 0$, $f''(1) = 6 > 0$" },
    { "frage": "Ergebnis", "antwort": "Hochpunkt $(-1 \\mid 2)$, Tiefpunkt $(1 \\mid -2)$" }
  ] }
```

Formel als Lückentext — die ganze Formel in der Lücke, nie eine Lücke
mitten in `$…$`:

```json
{ "art": "cloze", "abschnitt": "Formeln",
  "vorderseite": "Ein Körper der Masse $m$ mit der Geschwindigkeit $v$ hat die kinetische Energie {{$E_{kin} = \\frac{1}{2} m v^2$}}." }
```

Begriff mit Pflichtbegriffen:

```json
{ "vorderseite": "Was ist eine Stammfunktion von $f$?",
  "rueckseite": "Eine Funktion $F$ mit $F'(x) = f(x)$ für alle $x$ im Definitionsbereich.",
  "pflichtbegriffe": "Ableitung, F'" }
```

Häufige KaTeX-Befehle, im JSON immer mit doppeltem Backslash:
`\\frac{a}{b}`, `\\sqrt{x}`, `\\cdot`, `\\times`, `\\le`, `\\ge`, `\\neq`,
`\\infty`, `\\int_a^b`, `\\lim_{x \\to 0}`, `\\vec{v}`, `\\Delta`, `\\pi`,
`\\alpha`, `\\mid` (Punkt-Koordinaten), `\\text{m/s}` (Einheiten in Formeln).

## Sprachen

Vokabeln: eine Richtung, Fremdwort vorne. Grammatische Angaben gehören zur
Vorderseite, wenn sie die Frage eindeutig machen:

```json
{ "vorderseite": "el compromiso", "rueckseite": "die Verpflichtung; das Engagement", "abschnitt": "Unidad 3" },
{ "vorderseite": "acordarse de (o → ue)", "rueckseite": "sich erinnern an" }
```

Grammatik als Lückentext mit Beispielsatz:

```json
{ "art": "cloze",
  "vorderseite": "Si tuviera tiempo, {{iría}} al cine. (ir, condicional)",
  "rueckseite": "Irreale Bedingung: si + Imperfecto de subjuntivo, Hauptsatz im Condicional." }
```

Für Wortlisten genügt auch eine Tabelle:

```
Wort;Bedeutung;Thema
el compromiso;die Verpflichtung;Unidad 3
acordarse de;sich erinnern an;
```

## Chemie

Formeln als Unicode, nicht als KaTeX: H₂O, CO₂, Fe³⁺, SO₄²⁻, ⇌, →.

```json
{ "vorderseite": "Reaktionsgleichung: Verbrennung von Methan",
  "rueckseite": "CH₄ + 2 O₂ → CO₂ + 2 H₂O" },
{ "art": "cloze",
  "vorderseite": "Ein Katalysator senkt die {{Aktivierungsenergie}}, verändert aber nicht die {{Lage des Gleichgewichts}}." }
```

Redox in Schritten:

```json
{ "art": "mehrschritt",
  "vorderseite": "Stelle die Redoxgleichung für Kupfer mit Silbernitrat-Lösung auf.",
  "schritte": [
    { "frage": "Oxidation", "antwort": "Cu → Cu²⁺ + 2 e⁻" },
    { "frage": "Reduktion", "antwort": "Ag⁺ + e⁻ → Ag" },
    { "frage": "Elektronen ausgleichen und addieren", "antwort": "Cu + 2 Ag⁺ → Cu²⁺ + 2 Ag" }
  ] }
```

## Deutsch, Geschichte, Ethik, GK

Mehrteilige Antwort → Kernpunkte statt Fließtext:

```json
{ "abschnitt": "Weimarer Republik",
  "vorderseite": "Nenne drei strukturelle Schwächen der Weimarer Verfassung.",
  "rueckseite": "• Notverordnungsrecht des Reichspräsidenten (Art. 48)\n• reines Verhältniswahlrecht ohne Sperrklausel\n• Reichspräsident konnte den Reichstag auflösen (Art. 25)" }
```

Prüfungsaufgabe mit Operator und Erwartungshorizont. Die Punkte stehen in
Klammern am Anfang jeder Zeile; die Summe entspricht der Bewertung der
Aufgabe:

```json
{ "art": "aufgabe", "operator": "analysiere", "minuten": 25, "abschnitt": "Lyrik",
  "vorderseite": "Analysiere die erste Strophe von Eichendorffs „Mondnacht“ im Hinblick auf das romantische Naturverständnis.",
  "rueckseite": "• (2) Konjunktiv „als hätt'“ — Vorstellung, keine Wirklichkeit\n• (2) Himmel und Erde als Liebende: Natur beseelt\n• (2) Bezug zur Sehnsucht nach Einheit\n• (1) Kreuzreim mit abwechselnd weiblicher und männlicher Kadenz" }
```

## Informatik und Technik

Verfahren als Rechenweg, Begriffe als gewöhnliche Karte:

```json
{ "art": "mehrschritt",
  "vorderseite": "Wandle $45_{10}$ ins Binärsystem um.",
  "schritte": [
    "45 : 2 = 22 Rest 1", "22 : 2 = 11 Rest 0", "11 : 2 = 5 Rest 1",
    "5 : 2 = 2 Rest 1", "2 : 2 = 1 Rest 0", "1 : 2 = 0 Rest 1",
    { "frage": "Reste von unten nach oben", "antwort": "$101101_2$" }
  ] },
{ "vorderseite": "Was unterscheidet eine Klasse von einem Objekt?",
  "rueckseite": "• Klasse: Bauplan (Attribute und Methoden)\n• Objekt: konkrete Instanz mit eigenen Attributwerten" }
```
