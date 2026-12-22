/*
 * Das Fehlerheft: was schiefging, an einem Ort.
 *
 * Alle Angaben dafür liegen längst in der App — jede Antwort steht mit
 * Bewertung, Selbsteinschätzung und Zeitpunkt in `reviews`. Was fehlte, war
 * die Ansicht. Und die lohnt sich, weil die eigenen Fehler der kürzeste Weg
 * zum nächsten Punkt sind: Sie zeigen nicht, was man noch nicht kann, sondern
 * was man zu können glaubte.
 *
 * Die teuerste Sorte bekommt darum einen eigenen Platz: „sicher" gesagt und
 * doch falsch. Wer sich irrt und es weiß, lernt weiter; wer sich irrt und es
 * nicht weiß, hört auf zu üben.
 *
 * Nicht gezählt werden Fehler im Vorabtest. Dort sind sie ausdrücklich
 * erwünscht (man rät vor dem Unterricht), und sie würden das Heft zumüllen.
 */

import { NOTEN, KONFIDENZ } from "./fsrs.js";
import { lerntagBeginn } from "./util.js";

const TAG = 86400000;

/** Zeiträume für die Auswahl im Heft. `null` heißt: alles. */
export const ZEITRAEUME = {
  woche: { name: "7 Tage", tage: 7 },
  monat: { name: "30 Tage", tage: 30 },
  quartal: { name: "3 Monate", tage: 90 },
  alles: { name: "Alles", tage: null },
};

/** Flags, deren Fehler nicht ins Heft gehören. */
const AUSGENOMMEN = new Set(["pretest"]);

/*
 * Der Fragemodus hat bis Fassung 2 jede Antwort als falsch verbucht. Diese
 * Einträge sagen nichts über das Können und bleiben draußen.
 */
const unzuverlaessig = (r) => r.modus === "fragen" && !(r.fassung >= 2);

export function von(zeitraum, jetzt = Date.now()) {
  const eintrag = ZEITRAEUME[zeitraum] || ZEITRAEUME.monat;
  return eintrag.tage === null ? 0 : jetzt - eintrag.tage * TAG;
}

const schluesselVon = (r) => r.cardId + ":" + (r.richtung || "td");

/**
 * Fasst die Fehler je Karte und Richtung zusammen.
 *
 * Gezählt wird die Bewertung „Nochmal" — das ist die Stelle, an der man selbst
 * gesagt hat: nicht gewusst. Die Schreibprüfung wird bewusst nicht befragt;
 * ein Tippfehler ist kein Wissensfehler, und die Bewertung stand danach.
 */
export function fehlerListe(reviews, { seit = 0, bis = Infinity } = {}) {
  const nach = new Map();
  for (const r of reviews || []) {
    if (!r || r.deleted || !r.cardId) continue;
    if (AUSGENOMMEN.has(r.flag) || unzuverlaessig(r)) continue;
    if (r.zeit < seit || r.zeit > bis) continue;
    if (r.bewertung !== NOTEN.NOCHMAL) continue;

    const schluessel = schluesselVon(r);
    let e = nach.get(schluessel);
    if (!e) {
      e = {
        schluessel, cardId: r.cardId, richtung: r.richtung || "td",
        setId: r.setId || null, subjectId: r.subjectId || null,
        fehler: 0, ueberschaetzt: 0, zuletzt: 0, imLernen: 0,
      };
      nach.set(schluessel, e);
    }
    e.fehler += 1;
    if (r.konfidenz === KONFIDENZ.SICHER) e.ueberschaetzt += 1;
    if (r.flag === "practice") e.imLernen += 1;
    if (r.zeit > e.zuletzt) e.zuletzt = r.zeit;
    if (!e.subjectId && r.subjectId) e.subjectId = r.subjectId;
    if (!e.setId && r.setId) e.setId = r.setId;
  }
  return [...nach.values()];
}

/**
 * Reihenfolge im Heft: erst das Überschätzte, dann das Häufige, dann das
 * Frische. Nicht alphabetisch — das Heft ist keine Liste, sondern eine
 * Rangfolge dessen, was zu tun ist.
 */
export function sortiere(liste) {
  return [...liste].sort((a, b) =>
    (b.ueberschaetzt - a.ueberschaetzt)
    || (b.fehler - a.fehler)
    || (b.zuletzt - a.zuletzt));
}

/** Nur ein Fach. `null` lässt alles durch. */
export function nurFach(liste, subjectId) {
  return subjectId ? liste.filter((e) => e.subjectId === subjectId) : liste;
}

/** Nur die teure Sorte: „sicher" gesagt und doch falsch. */
export function nurUeberschaetzt(liste) {
  return liste.filter((e) => e.ueberschaetzt > 0);
}

/** Je Fach gebündelt, das Fach mit den meisten Fehlern zuerst. */
export function nachFach(liste) {
  const karte = new Map();
  for (const e of liste) {
    const schluessel = e.subjectId || null;
    if (!karte.has(schluessel))
      karte.set(schluessel, { subjectId: schluessel, eintraege: [], fehler: 0, ueberschaetzt: 0 });
    const g = karte.get(schluessel);
    g.eintraege.push(e);
    g.fehler += e.fehler;
    g.ueberschaetzt += e.ueberschaetzt;
  }
  for (const g of karte.values()) g.eintraege = sortiere(g.eintraege);
  return [...karte.values()].sort((a, b) => b.fehler - a.fehler);
}

/** Die Zahlen über dem Heft. */
export function zahlen(liste) {
  return {
    karten: liste.length,
    fehler: liste.reduce((n, e) => n + e.fehler, 0),
    ueberschaetzt: liste.filter((e) => e.ueberschaetzt > 0).length,
  };
}

/**
 * Die Schlüssel für eine Übungsrunde.
 *
 * Wichtig für die Grundregel dieser App: Damit lässt sich *üben*, nicht
 * wiederholen. Der Plan entscheidet weiter allein, wann eine Karte im Abrufen
 * wiederkommt; eine Runde aus dem Fehlerheft zählt als Übung und verschiebt
 * keine Termine.
 */
export function schluessel(liste) {
  return new Set(liste.map((e) => e.schluessel));
}

/** Gibt es überhaupt etwas im Heft? Für die Seitenleiste. */
/**
 * Nur Fehler an Karten, die es noch gibt und die drankommen. Gelöschtes und
 * Abgehaktes gehört nicht ins Heft — man kann dort nichts mehr tun.
 */
export function nurVorhandene(liste, karten) {
  const nachId = new Map((karten || []).map((k) => [k.id, k]));
  return liste.filter((e) => {
    const k = nachId.get(e.cardId);
    return k && !k.deleted && k.nichtRelevant !== true;
  });
}

/**
 * Die Zahl an „Fehlerheft“ in der Seitenleiste — dieselbe wie auf der Seite:
 * gleicher Zeitraum, nur vorhandene Karten. Vorher zählte die Leiste immer
 * 30 Tage und auch Gelöschtes (111 neben 93 auf der Seite, 27.11.2026).
 */
export function fehlerZahlKurz(reviews, { zeitraum = "monat", jetzt = Date.now(), karten = null } = {}) {
  const liste = fehlerListe(reviews, { seit: von(zeitraum, jetzt) });
  return (karten ? nurVorhandene(liste, karten) : liste).length;
}

/**
 * Nachprüfung am Folgetag (UX-Bericht, 27.11.2026): was du am vorigen
 * Lerntag für sicher hieltest und doch nicht wusstest. Solche Fehler werden
 * nach der Rückmeldung besonders gut korrigiert (Hyperkorrektur, Butterfield
 * und Metcalfe 2001), kehren ohne zweite Übung aber nach einer Woche oft
 * zurück (Butler, Fazio und Marsh 2011). Geübt wird als Übung — die Termine
 * bleiben beim Plan.
 *
 * Erledigt ist, was heute schon einmal geübt wurde (gleich wo, gleich wie
 * es ausging): Die Nachprüfung ist die zweite Übung, nicht eine Prüfung —
 * die Fragenrunde wertet nach genauer Übereinstimmung, und eine lange
 * Antwort träfe sie fast nie.
 */
export function sicherAberFalschGestern(reviews, { zeit = Date.now(), karten = null, woche = false } = {}) {
  const heute = lerntagBeginn(zeit);
  const gestern = lerntagBeginn(heute - 1);
  let liste = fehlerListe(reviews, { seit: gestern, bis: heute - 1 }).filter((e) => e.ueberschaetzt > 0);
  /* Nach etwa einer Woche noch einmal (M2, 1.12.2026): Sichere Fehler kehren
     nach rund einer Woche oft zurück. Gemeint ist der Lerntag vor sieben
     Tagen; was gestern schon drin ist, steht nicht doppelt da. */
  if (woche) {
    const vorWoche = lerntagBeginn(heute - 7 * 86400000 + 12 * 3600000);
    const ende = lerntagBeginn(vorWoche + 36 * 3600000) - 1;
    const schon = new Set(liste.map((e) => e.schluessel));
    const alt = fehlerListe(reviews, { seit: vorWoche, bis: ende })
      .filter((e) => e.ueberschaetzt > 0 && !schon.has(e.schluessel))
      .map((e) => ({ ...e, vorWoche: true }));
    liste = [...liste, ...alt];
  }
  if (karten) liste = nurVorhandene(liste, karten);
  const heuteGeuebt = new Set((reviews || [])
    .filter((r) => r && !r.deleted && r.cardId && r.zeit >= heute)
    .map((r) => r.cardId + ":" + (r.richtung || "td")));
  return liste.filter((e) => !heuteGeuebt.has(e.schluessel));
}

/**
 * Alles, was am vorigen Lerntag falsch war (22.12.2026). Heute schon einmal
 * Geübtes ist erledigt, gleich wie es ausging. Sicher Geglaubtes zuerst.
 */
export function fehlerVonGestern(reviews, { zeit = Date.now(), karten = null } = {}) {
  const heute = lerntagBeginn(zeit);
  const liste = fehlerListe(reviews, { seit: lerntagBeginn(heute - 1), bis: heute - 1 });
  const geuebt = new Set();
  for (const r of reviews || [])
    if (r && !r.deleted && r.cardId && r.zeit >= heute) geuebt.add(schluesselVon(r));
  return (karten ? nurVorhandene(liste, karten) : liste)
    .filter((e) => !geuebt.has(e.schluessel))
    .sort((a, b) => b.ueberschaetzt - a.ueberschaetzt || b.zuletzt - a.zuletzt);
}
