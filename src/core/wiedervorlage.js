/*
 * Wiedervorlage in derselben Sitzung — nach Richtigkeit und Erinnerungszeit.
 *
 * Angelehnt an die Lernschritte in Anki und an ARTS (Adaptive Response-Time-
 * based Sequencing, Mettler, Massey und Kellman): Wann eine Karte
 * wiederkommt, hängt davon ab, ob sie gewusst wurde und wie schnell —
 * gemessen nicht in Sekunden, sondern im Verhältnis zu dem, was für diesen
 * Stapel und diese Karte üblich ist. Vokabeln mit sechs Sekunden je Karte
 * und Rechenwege mit vierzig brauchen verschiedene Abstände.
 *
 *   falsch            nach A Karten wieder; erledigt erst nach einem
 *                     richtigen Versuch danach, wieder falsch beginnt von vorn
 *   richtig, langsam  einmal erneut, nach 2 · A Karten
 *   richtig, schnell  für diese Sitzung fertig
 *   FEHLER_PROBLEM-mal falsch   Problemkarte: nicht weiter wiederholen,
 *                     am Ende auflisten (umformulieren, aufteilen)
 *
 * Nur die Reihenfolge innerhalb einer Sitzung. Die Planung über Tage macht
 * FSRS (core/fsrs.js); dorthin gehen die Antworten wie bisher, die
 * Erinnerungszeit steht zusätzlich an jeder Antwort (`erinnerungszeit`).
 *
 * Vom Nutzer gewünscht am 24. November 2026, zuerst für die Karteikarten.
 */

import { anzahl } from "./util.js";

/* ----------------------- Alle Zahlen an einer Stelle ---------------------- */

export const WERTE = {
  ZIEL_MS: 90000,              // Abstand A = ZIEL / Stapel-Median, in Karten
  ABSTAND_MIN: 3,
  ABSTAND_MAX: 10,
  LANGSAM_FAKTOR: 1.5,         // langsam heißt: über 1,5 × Referenz
  LANGSAM_ABSTAND_MIN: 6,      // Abstand nach „richtig, aber langsam“ = 2 · A,
  LANGSAM_ABSTAND_MAX: 20,     //   begrenzt auf 6 bis 20 Karten
  FEHLER_PROBLEM: 4,           // so viele Fehler machen eine Problemkarte
  START_MEDIAN_MS: 8000,       // Stapel-Median, solange zu wenig gemessen ist
  STAPEL_MIN_PUNKTE: 5,        // ab so vielen richtigen Antworten gilt der Stapel-Median
  KARTE_MIN_PUNKTE: 2,         // ab so vielen gilt der Median der Karte selbst
  KAPPUNG_FAKTOR: 3,           // Ausreißer: höchstens 3 × Stapel-Median …
  KAPPUNG_MAX_MS: 120000,      // … und nie über zwei Minuten
  ZEIT_FALSCH_MS: 40000,       // falsch: spätestens nach so viel echter Zeit wieder …
  ZEIT_MIN_KARTEN: 2,          // … wenn mindestens so viele Karten dazwischen lagen
  NACH_AUFDECKEN_MS: 3000,     // Lösung lesen und bewerten, für die Schätzung in `wannWieder`
};

/*
 * Spätere Wiedervorlage (M5, Recherche 1.12.2026): Falsch Beantwortetes
 * frühestens nach 8 Karten, in kürzeren Runden am Ende — längere Abstände
 * nach Fehlern verbessern das Behalten nach einem Tag und einer Woche. Es
 * kommt in der Runde aber in jedem Fall noch einmal (`einschieben`).
 */
export const WERTE_SPAET = { ...WERTE, ABSTAND_MIN: 8, ABSTAND_MAX: Math.max(WERTE.ABSTAND_MAX, 8),
  ZEIT_FALSCH_MS: 60000, ZEIT_MIN_KARTEN: 3 };

/** Die Werte nach den Einstellungen (Schalter `spaeteWiedervorlage`). */
export const werteFuer = (spaet) => (spaet ? WERTE_SPAET : WERTE);

/**
 * Ist die Karte (in dieser Richtung) schon eine Problemkarte? So viele
 * „Nochmal“ im Abrufen wie `FEHLER_PROBLEM`, über alle Sitzungen. Beim
 * nächsten Fehler fragt Anchor, ob sie umgebaut werden soll (M5): Eine
 * schwache Verbindung zwischen Frage und Antwort heilt Wiederholung allein
 * nicht.
 */
export function istProblemkarte(reviews, schluessel, w = WERTE) {
  const i = String(schluessel).lastIndexOf(":");
  const cardId = schluessel.slice(0, i), richtung = schluessel.slice(i + 1);
  let n = 0;
  for (const r of reviews || []) {
    if (r && !r.deleted && r.cardId === cardId && (r.richtung || "td") === richtung
      && r.flag === "normal" && r.bewertung === 1) n += 1;
  }
  return n >= w.FEHLER_PROBLEM;
}

/* ------------------------------- Zeiten ---------------------------------- */

export function median(werte) {
  const s = werte.filter((w) => Number.isFinite(w)).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Der Median des Stapels aus den richtigen Antworten, mit Startwert. */
export function stapelMedian(richtigeZeiten, w = WERTE) {
  return richtigeZeiten.length >= w.STAPEL_MIN_PUNKTE ? median(richtigeZeiten) : w.START_MEDIAN_MS;
}

/** Die Referenz einer Karte: ihr eigener Median, sonst der des Stapels. */
export function referenz(karteZeiten, stapelMs, w = WERTE) {
  return karteZeiten.length >= w.KARTE_MIN_PUNKTE ? median(karteZeiten) : stapelMs;
}

/** Ausreißer kappen — wer abgelenkt war, soll nicht als „langsam“ gelten. */
export function kappen(ms, stapelMs, w = WERTE) {
  return Math.max(0, Math.min(ms, w.KAPPUNG_FAKTOR * stapelMs, w.KAPPUNG_MAX_MS));
}

const klemmen = (x, a, b) => Math.max(a, Math.min(b, x));

/** Abstand A in Karten: 90 s Erinnerungszeit dazwischen, 3 bis 10 Karten. */
export function abstandFuer(stapelMs, w = WERTE) {
  return klemmen(Math.round(w.ZIEL_MS / Math.max(1, stapelMs)), w.ABSTAND_MIN, w.ABSTAND_MAX);
}

export function langsamAbstandFuer(stapelMs, w = WERTE) {
  return klemmen(2 * abstandFuer(stapelMs, w), w.LANGSAM_ABSTAND_MIN, w.LANGSAM_ABSTAND_MAX);
}

/**
 * Die richtigen Erinnerungszeiten aus dem Verlauf (`reviews`) — für einen
 * Stapel, und je Karte. Falsche Antworten zählen für die Planung nicht.
 */
export function zeitenAusVerlauf(reviews, setId) {
  const stapel = [];
  const jeKarte = new Map();
  for (const r of reviews) {
    if (r.deleted || r.setId !== setId || !(r.erinnerungszeit > 0) || !(r.bewertung >= 2)) continue;
    stapel.push(r.erinnerungszeit);
    if (!jeKarte.has(r.cardId)) jeKarte.set(r.cardId, []);
    jeKarte.get(r.cardId).push(r.erinnerungszeit);
  }
  return { stapel, jeKarte };
}

/* -------------------------------- Sitzung -------------------------------- */

/**
 * Eine Sitzung beginnen. `folge`: was nacheinander drankommt, jeder Eintrag
 * `{ id, grund }` mit grund "erst", "falsch" oder "langsam".
 */
export function sitzungBeginnen(ids) {
  return {
    folge: ids.map((id) => ({ id, grund: "erst" })),
    fehler: {},            // je Karte: wie oft falsch in dieser Sitzung
    langsamSchon: {},      // je Karte: schon einmal wegen Langsamkeit erneut gezeigt
    problem: [],           // Problemkarten, in der Reihenfolge ihres Entstehens
    verlauf: [],           // jede Antwort: { id, richtig, zeit, grund, langsam }
  };
}

/*
 * Eine Wiedervorlage einschieben. Reichen die übrigen Karten nicht für den
 * Abstand, kommt sie ans Ende — so stehen die Wiedervorlagen dort in der
 * Reihenfolge ihres Fälligwerdens. Nie direkt hinter der Karte selbst,
 * solange noch eine andere übrig ist.
 */
function einschieben(folge, stelle, eintrag, abstand) {
  const rest = folge.length - (stelle + 1);
  let ziel = rest >= abstand ? stelle + 1 + abstand : folge.length;
  if (ziel === stelle + 1 && rest > 0) ziel = stelle + 2;
  return [...folge.slice(0, ziel), eintrag, ...folge.slice(ziel)];
}

/**
 * Die Antwort auf die Karte an `stelle` verbuchen. Zurück kommt die neue
 * Sitzung und als `ergebnis`, was mit der Karte geschieht:
 *   { art: "fertig" | "falsch" | "langsam" | "problem", abstand? }
 *
 * `zeitMs` ist die (schon gekappte) Erinnerungszeit, `referenzMs` die der
 * Karte, `stapelMs` der Stapel-Median.
 */
export function antworten(sitzung, stelle, { richtig, muehe = false, zeitMs = 0, referenzMs, stapelMs, jetzt }, w = WERTE) {
  const eintrag = sitzung.folge[stelle];
  if (!eintrag) return { sitzung, ergebnis: { art: "fertig" } };
  const { id, grund } = eintrag;
  /* „Gewusst, mit Mühe“ (Karteikarten, nach oben gewischt): richtig, kommt
     in dieser Runde nicht wieder — auch nicht wegen Langsamkeit —, wird aber
     am Ende zum Wiederholen angeboten (`mitMuehe`). */
  if (richtig && muehe) {
    return { sitzung: { ...sitzung,
      verlauf: [...sitzung.verlauf, { id, richtig: true, muehe: true, zeit: zeitMs, grund, langsam: false }] },
    ergebnis: { art: "fertig" } };
  }
  const langsam = richtig && zeitMs > w.LANGSAM_FAKTOR * referenzMs;
  const verlauf = [...sitzung.verlauf, { id, richtig, zeit: zeitMs, grund, langsam }];

  if (!richtig) {
    const fehler = { ...sitzung.fehler, [id]: (sitzung.fehler[id] || 0) + 1 };
    if (fehler[id] >= w.FEHLER_PROBLEM) {
      return { sitzung: { ...sitzung, fehler, verlauf,
        problem: sitzung.problem.includes(id) ? sitzung.problem : [...sitzung.problem, id] },
      ergebnis: { art: "problem" } };
    }
    const abstand = abstandFuer(stapelMs, w);
    return { sitzung: { ...sitzung, fehler, verlauf,
      folge: einschieben(sitzung.folge, stelle, { id, grund: "falsch",
        ...(Number.isFinite(jetzt) ? { faelligAb: jetzt + w.ZEIT_FALSCH_MS, seit: stelle } : {}) }, abstand) },
    ergebnis: { art: "falsch", abstand } };
  }

  /* Langsam, aber richtig: einmal erneut — nur beim ersten Zeigen. Nach
     einem Fehler ist die Karte mit dem richtigen Versuch erledigt; wer die
     Antwort eben gesehen hat, ist ohnehin nicht schnell. */
  if (langsam && grund === "erst" && !sitzung.langsamSchon[id]) {
    const abstand = langsamAbstandFuer(stapelMs, w);
    return { sitzung: { ...sitzung, verlauf, langsamSchon: { ...sitzung.langsamSchon, [id]: true },
      folge: einschieben(sitzung.folge, stelle, { id, grund: "langsam" }, abstand) },
    ergebnis: { art: "langsam", abstand } };
  }

  return { sitzung: { ...sitzung, verlauf }, ergebnis: { art: "fertig" } };
}

/*
 * Nach der Uhr vorziehen (7.12.2026, Nutzer: „es dauert zu lange, bis die
 * falschen Dinge wieder abgefragt werden“). Der Abstand in Karten ist der
 * späteste Zeitpunkt; bei langen Antworten waren acht Karten aber mehrere
 * Minuten. Ist die Wartezeit eines falschen Eintrags (`faelligAb`) um und
 * lagen genug andere Karten dazwischen, kommt er an die Stelle `naechste`.
 * Der am längsten fällige zuerst. Nur die Reihenfolge, nie die Termine.
 */
export function zeitlichVorziehen(sitzung, naechste, jetzt, w = WERTE) {
  const folge = sitzung?.folge;
  if (!folge || !Number.isFinite(jetzt) || naechste >= folge.length) return sitzung;
  let beste = -1;
  for (let i = naechste + 1; i < folge.length; i++) {
    const e = folge[i];
    if (e.grund !== "falsch" || !Number.isFinite(e.faelligAb) || e.faelligAb > jetzt) continue;
    if (naechste - e.seit - 1 < w.ZEIT_MIN_KARTEN) continue;
    if (folge[naechste]?.id === e.id) continue;
    if (beste < 0 || e.faelligAb < folge[beste].faelligAb) beste = i;
  }
  if (beste < 0) return sitzung;
  const neu = [...folge];
  const [eintrag] = neu.splice(beste, 1);
  neu.splice(naechste, 0, eintrag);
  return { ...sitzung, folge: neu };
}

/**
 * Wann die Karte an der Stelle `ziel` drankommt, wenn gerade die an `stelle`
 * beantwortet ist, in Worten für den Knopf. Für Falsches ist der Abstand in
 * Karten nur das Späteste (`zeitlichVorziehen`): Ist bei üblichem Tempo vorher
 * die Wartezeit um, steht dort die Zeit.
 */
export function wannWieder(sitzung, stelle, ziel, stapelMs, w = WERTE) {
  const { folge } = sitzung, dazwischen = ziel - stelle - 1;
  if (dazwischen <= 0) return "gleich";
  const nachUhr = folge[ziel].grund !== "falsch" ? Infinity
    : Math.max(w.ZEIT_MIN_KARTEN, Math.ceil(w.ZEIT_FALSCH_MS / (stapelMs + w.NACH_AUFDECKEN_MS)));
  if (nachUhr < dazwischen)
    return nachUhr === w.ZEIT_MIN_KARTEN ? "in " + nachUhr + " Karten" : Math.max(1, Math.round(w.ZEIT_FALSCH_MS / 60000)) + " Min.";
  return ziel === folge.length - 1 ? "am Ende" : "in " + anzahl(dazwischen, "Karte", "Karten");
}

/*
 * Stand je Karte (8.12.2026, Nutzer: zweimal nicht gewusst, dann gewusst —
 * und unten standen weiter „2 falsch“). Gezählt werden Karten, nicht
 * Versuche, und je Karte gilt ihre letzte Antwort: Was zuletzt gewusst war,
 * ist richtig, was zuletzt nicht gewusst war, ist noch offen.
 */
export function standJeKarte(verlauf = []) {
  const zuletzt = new Map();
  for (const v of verlauf) zuletzt.set(v.id, v.richtig);
  let richtig = 0, falsch = 0;
  for (const r of zuletzt.values()) if (r) richtig += 1; else falsch += 1;
  return { richtig, falsch };
}

/**
 * Die Karten, deren letzte Antwort falsch war — für „Nur die nicht
 * gewussten noch einmal“ am Ende der Karteikarten (8.12.2026). Reihenfolge
 * wie in der Sitzung.
 */
export function nichtGewusst(verlauf = []) {
  const zuletzt = new Map();
  for (const v of verlauf) zuletzt.set(v.id, v.richtig);
  return [...zuletzt].filter(([, r]) => !r).map(([id]) => id);
}

/**
 * Die Karten, deren letzte Antwort „gewusst, mit Mühe“ war — für „Die mit
 * Mühe noch einmal“ am Ende der Karteikarten (10.12.2026). Reihenfolge wie
 * in der Sitzung.
 */
export function mitMuehe(verlauf = []) {
  const zuletzt = new Map();
  for (const v of verlauf) zuletzt.set(v.id, Boolean(v.richtig && v.muehe));
  return [...zuletzt].filter(([, m]) => m).map(([id]) => id);
}

/**
 * Was am Ende der Sitzung gezeigt wird: Fehler, Problemkarten, und die
 * mittlere Erinnerungszeit je Stapel (nur richtige Antworten).
 * `stapelVonKarte`: id → Stapelkennung.
 */
export function zusammenfassung(sitzung, stapelVonKarte = () => null) {
  const fehler = sitzung.verlauf.filter((v) => !v.richtig).length;
  const zeiten = new Map();
  for (const v of sitzung.verlauf) {
    if (!v.richtig || !(v.zeit > 0)) continue;
    const s = stapelVonKarte(v.id);
    if (!zeiten.has(s)) zeiten.set(s, []);
    zeiten.get(s).push(v.zeit);
  }
  const mittel = [...zeiten].map(([stapel, z]) => ({
    stapel, ms: Math.round(z.reduce((a, b) => a + b, 0) / z.length), anzahl: z.length,
  }));
  const ersteVersuche = sitzung.verlauf.filter((v) => v.grund === "erst");
  return {
    fehler, problem: sitzung.problem, mittel,
    wiedervorlagen: sitzung.verlauf.filter((v) => v.grund !== "erst").length,
    ersteRichtig: ersteVersuche.filter((v) => v.richtig).length,
    ersteGesamt: ersteVersuche.length,
  };
}

/** Nur erste Versuche zählen für das Ergebnis der Sitzung (Kalibrierung, Quote). */
export const ersterVersuch = (e) => !e.wiederholung;

/**
 * Karten, die in dieser Runde mindestens zweimal falsch waren — auch wenn
 * die letzte Antwort richtig war (16.12.2026, Wunsch des Nutzers). Wer eine
 * Karte erst im dritten Anlauf weiß, hat sie noch nicht sicher.
 */
export function mehrmalsFalsch(verlauf = [], mindestens = 2) {
  const fehler = new Map();
  for (const v of verlauf) if (!v.richtig) fehler.set(v.id, (fehler.get(v.id) || 0) + 1);
  return [...fehler].filter(([, n]) => n >= mindestens).map(([id]) => id);
}

/** Wie lange die Fehlerliste eines Stapels zurückschaut. */
export const FEHLERLISTE_TAGE = 60;

/**
 * Die dauerhafte Fehlerliste eines Stapels in den Karteikarten, über Tage
 * hinweg (16.12.2026): Karten, deren letzte Karteikarten-Antwort (`modus:
 * "karten"`) „Noch üben“ war. Gelesen aus `reviews`, also abgeglichen und
 * ohne eigene Ablage; eine zurückgenommene Antwort zählt nicht. Übung —
 * keine Wirkung auf Termine. Reihenfolge: zuletzt falsch zuerst.
 */
export function fehlerlisteStapel(reviews = [], setId, jetzt = Date.now(), tage = FEHLERLISTE_TAGE) {
  const ab = jetzt - tage * 86400000;
  const letzte = new Map();
  for (const r of reviews) {
    if (!r || r.deleted || r.setId !== setId || r.modus !== "karten" || !r.cardId) continue;
    if (!(r.zeit >= ab)) continue;
    const da = letzte.get(r.cardId);
    if (!da || r.zeit >= da.zeit) letzte.set(r.cardId, r);
  }
  return [...letzte.values()]
    .filter((r) => r.bewertung === 1)
    .sort((a, b) => b.zeit - a.zeit)
    .map((r) => r.cardId);
}
