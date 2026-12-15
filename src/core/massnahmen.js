/*
 * Die Maßnahmen aus der Literaturrecherche vom 1.12.2026.
 *
 * Jede Verhaltensänderung lässt sich abschalten und trägt einen Stichtag,
 * ab dem sie gilt — damit sich später auswerten lässt, was sie bewirkt hat.
 * Der Stichtag wird gesetzt, sobald eine Maßnahme zum ersten Mal läuft, und
 * neu gesetzt, wenn man sie wieder einschaltet. Zusätzlich trägt jede
 * Antwort im Abrufen die Liste der Maßnahmen, die gerade galten
 * (`reviews.massnahmen`); so bleibt die Auswertung richtig, auch wenn
 * zwischendurch etwas aus und wieder an war.
 *
 * Jede Maßnahme soll eines erreichen: mehr echte Abrufe oder eine genauere
 * Selbstbewertung, aus der FSRS lernt.
 */

export const MASSNAHMEN = [
  { id: "m3", schalter: "klausurTakt", titel: "Klausur-Takt",
    text: "Karten einer nahen Klausur kommen höchstens doppelt so oft dran, und die Zielbehaltung wird vor Prüfungen nicht mehr angehoben." },
  { id: "m2", schalter: "einschaetzungDanach", titel: "Einschätzung nach dem Antworten",
    text: "Erst antworten, dann einschätzen, dann aufdecken. Urteile über eine schon gegebene Antwort sind genauer als Vorhersagen. Sicher, aber falsch Beantwortetes kommt nach einer Woche noch einmal zur Nachprüfung." },
  { id: "m1", schalter: "kernpunkte", titel: "Kernpunkte abhaken",
    text: "Zeilen der Rückseite, die mit • beginnen, werden beim Aufdecken zur Abhakliste und belegen die Bewertung vor. Ohne getippte Stichworte gibt es bei solchen Karten kein Leicht." },
  { id: "m4", schalter: "bruecke", titel: "Brücke aus den Übungsmodi",
    text: "Nach einer guten Runde Karteikarten, Lernen oder Test: die richtigen Karten, die bald fällig sind, gleich echt abrufen. Der Mindesttag für die Strähne gilt immer." },
  { id: "m5", schalter: "spaeteWiedervorlage", titel: "Spätere Wiedervorlage",
    text: "Falsch Beantwortetes kommt frühestens nach 8 Karten wieder, in kurzen Runden am Ende, aber immer noch in derselben Runde." },
  { id: "m5b", schalter: "umbauFrage", titel: "Problemkarten umbauen",
    text: "Fällt eine Karte nach vier Fehlern wieder durch, bietet Anchor an, sie zu zerlegen, eine Merkhilfe zu ergänzen oder die Frage zu schärfen." },
  { id: "m8", schalter: "kiNurFragen", titel: "KI schlägt nur Fragen vor",
    text: "Bei Entwürfen der KI schreibst du die Rückseite selbst. Den Vorschlag der KI siehst du erst danach zum Vergleich, übernehmen lässt er sich nicht." },
  /* Aus der Flow-Recherche vom 15.12.2026 (core/flow.js). */
  { id: "f1", schalter: "einTipp", titel: "Antworten und einschätzen in einem Tipp",
    text: "Unter dem Antwortfeld stehen gleich Sicher, Unsicher und Keine Ahnung. Ein Tipp schließt die Antwort ab und deckt auf — ein Schritt weniger je Karte, die Einschätzung kommt weiter vor der Lösung." },
  { id: "f5", schalter: "sanfterRahmen", titel: "Leicht, schwer, leicht",
    text: "Aus den Karten der Runde kommt eine leichte zuerst und die leichteste zuletzt. Es kommt keine Karte dazu, nur die Reihenfolge ändert sich." },
  { id: "f7", schalter: "rueckstauPortion", titel: "Rückstau in Tagesportionen",
    text: "Liegen in einem Fach viele Karten seit Tagen offen, kommen dort keine neuen dazu, bis das abgebaut ist. Vorn steht dann die Tagesportion statt der ganzen Menge; fällig bleibt fällig." },
  { id: "f8", schalter: "sicherFalschInnehalten", titel: "Innehalten bei sicher, aber falsch",
    text: "Warst du dir sicher und lagst falsch, bleibt die Lösung nach der Bewertung noch einen Moment allein stehen. Genau dann wirkt eine Korrektur am besten." },
  /* Weitere Maßnahmen kommen mit ihrem Commit dazu — erst dann beginnt ihr
     Stichtag. Ein Eintrag vor dem Bau gäbe der Auswertung ein falsches Datum. */
];

const nachId = new Map(MASSNAHMEN.map((m) => [m.id, m]));

/** Läuft die Maßnahme? Fehlt der Schalter, gilt sie (Vorgabe an). */
export function aktiv(einstellungen, id) {
  const m = nachId.get(id);
  return Boolean(m) && (einstellungen || {})[m.schalter] !== false;
}

/** Die Kennungen aller laufenden Maßnahmen, für `reviews.massnahmen`. */
export function aktiveMassnahmen(einstellungen) {
  return MASSNAHMEN.filter((m) => aktiv(einstellungen, m.id)).map((m) => m.id);
}

/** Stichtage für laufende Maßnahmen ohne einen; `null`, wenn nichts fehlt. */
export function fehlendeStichtage(einstellungen, jetzt = Date.now()) {
  const seit = { ...((einstellungen || {}).massnahmenSeit || {}) };
  let neu = false;
  for (const m of MASSNAHMEN) {
    if (aktiv(einstellungen, m.id) && !seit[m.id]) { seit[m.id] = jetzt; neu = true; }
  }
  return neu ? seit : null;
}

/** Ein- oder ausschalten; beim Einschalten beginnt der Stichtag neu. */
export function umschalten(einstellungen, id, an, jetzt = Date.now()) {
  const m = nachId.get(id);
  if (!m) return {};
  const seit = { ...((einstellungen || {}).massnahmenSeit || {}) };
  if (an) seit[id] = jetzt;
  return { [m.schalter]: Boolean(an), massnahmenSeit: seit };
}

/* ------------------------------------------------ M3 Zielbehaltung je Fach */

/* Empfehlung der Recherche: 90 % für Fächer mit viel Prüfungsgewicht,
   85 % für die übrigen. Erkannt am Namen, ohne Groß- und Kleinschreibung. */
const EMPFEHLUNG = [
  [/\bgmt\b|technik|deutsch|mathe|ethik/i, 0.9],
  [/chemie|ggk|gemeinschaftskunde|geschichte|informatik|\bit\b|spanisch/i, 0.85],
];

export function empfohleneRetention(name) {
  for (const [muster, wert] of EMPFEHLUNG) if (muster.test(String(name || ""))) return wert;
  return null;
}

/** Welche Fächer eine andere Zielbehaltung bekämen: [{ fach, bisher, neu }]. */
export function retentionVorschlaege(faecher) {
  return (faecher || [])
    .filter((f) => f && !f.deleted)
    .map((f) => ({ fach: f, bisher: Number(f.zielRetention) || 0.9, neu: empfohleneRetention(f.name) }))
    .filter((x) => x.neu !== null && Math.abs(x.neu - x.bisher) > 0.001);
}

export const RETENTION_MIN = 0.7;
export const RETENTION_MAX = 0.99;
