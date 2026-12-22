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

import { NOTEN, KONFIDENZ, rueckfaelleSeitFreigabe } from "./fsrs.js";
import { istRelevant, richtungenFuer, ruht } from "./model.js";
import { lerntagBeginn } from "./util.js";


/** Zeiträume für die Auswahl im Heft. */
export const ZEITRAEUME = { gestern: "Gestern", woche: "Diese Woche", alles: "Alle" };
/** „Diese Woche“ sind sieben Lerntage bis heute — am Montag ist sie sonst leer. */
const WOCHE_TAGE = 7;

/** Flags, deren Fehler nicht ins Heft gehören. */
const AUSGENOMMEN = new Set(["pretest"]);

/*
 * Der Fragemodus hat bis Fassung 2 jede Antwort als falsch verbucht. Diese
 * Einträge sagen nichts über das Können und bleiben draußen.
 */
const unzuverlaessig = (r) => r.modus === "fragen" && !(r.fassung >= 2);

const schluesselVon = (r) => r.cardId + ":" + (r.richtung || "td");

/**
 * Fasst die Fehler je Karte und Richtung zusammen.
 *
 * Gezählt wird die Bewertung „Nochmal" — das ist die Stelle, an der man selbst
 * gesagt hat: nicht gewusst. Die Schreibprüfung wird bewusst nicht befragt;
 * ein Tippfehler ist kein Wissensfehler, und die Bewertung stand danach.
 *
 * `weg` sagt, wann eine Abfrage aus dem Heft genommen wurde: Was bis dahin
 * falsch war, zählt nicht mehr. Der nächste Fehler bringt sie zurück.
 */
export function fehlerListe(reviews, { seit = 0, bis = Infinity, weg = null } = {}) {
  const nach = new Map();
  for (const r of reviews || []) {
    if (!r || r.deleted || !r.cardId) continue;
    if (AUSGENOMMEN.has(r.flag) || unzuverlaessig(r)) continue;
    if (r.zeit < seit || r.zeit > bis) continue;
    if (r.bewertung !== NOTEN.NOCHMAL) continue;

    const schluessel = schluesselVon(r);
    if (weg && r.zeit <= weg[schluessel]) continue;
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

/* Heute schon einmal Geübtes ist erledigt, gleich wo und gleich wie es
   ausging: Gesucht ist die zweite Übung, nicht eine Prüfung. */
function heuteUngeuebt(liste, reviews, heute) {
  const geuebt = new Set();
  for (const r of reviews || [])
    if (r && !r.deleted && r.cardId && r.zeit >= heute) geuebt.add(schluesselVon(r));
  return liste.filter((e) => !geuebt.has(e.schluessel));
}

/**
 * Was man vor einer Woche für sicher hielt und doch nicht wusste (M2). Solche
 * Fehler werden nach der Rückmeldung besonders gut korrigiert (Butterfield und
 * Metcalfe 2001), kehren ohne zweite Übung aber nach etwa einer Woche oft
 * zurück (Butler, Fazio und Marsh 2011). Gemeint ist der Lerntag vor sieben
 * Tagen; was gestern wieder falsch war, steht schon bei den Fehlern von gestern.
 */
export function sicherVorEinerWoche(reviews, { zeit = Date.now(), karten = null, weg = null } = {}) {
  const heute = lerntagBeginn(zeit);
  const tag = lerntagBeginn(heute - 7 * 86400000 + 12 * 3600000);
  const gestern = new Set(fehlerVonGestern(reviews, { zeit }).map((e) => e.schluessel));
  const liste = fehlerListe(reviews, { seit: tag, bis: lerntagBeginn(tag + 36 * 3600000) - 1, weg })
    .filter((e) => e.ueberschaetzt > 0 && !gestern.has(e.schluessel));
  return heuteUngeuebt(karten ? nurVorhandene(liste, karten) : liste, reviews, heute);
}

/**
 * Alles, was am vorigen Lerntag falsch war (22.12.2026). Heute schon einmal
 * Geübtes ist erledigt, gleich wie es ausging. Sicher Geglaubtes zuerst.
 */
export function fehlerVonGestern(reviews, { zeit = Date.now(), karten = null, weg = null } = {}) {
  const heute = lerntagBeginn(zeit);
  const liste = fehlerListe(reviews, { seit: lerntagBeginn(heute - 1), bis: heute - 1, weg });
  return heuteUngeuebt(karten ? nurVorhandene(liste, karten) : liste, reviews, heute)
    .sort((a, b) => b.ueberschaetzt - a.ueberschaetzt || b.zuletzt - a.zuletzt);
}

/** Was in diesem Zeitraum im Heft steht, das Wichtigste zuerst. */
export function heftListe(reviews, { zeitraum = "gestern", karten = null, weg = null, fach = null, zeit = Date.now() } = {}) {
  if (zeitraum === "gestern") return nurFach(fehlerVonGestern(reviews, { zeit, karten, weg }), fach);
  let seit = 0;
  if (zeitraum === "woche") { seit = lerntagBeginn(zeit); for (let i = 1; i < WOCHE_TAGE; i += 1) seit = lerntagBeginn(seit - 1); }
  const liste = fehlerListe(reviews, { seit, weg });
  return sortiere(nurFach(karten ? nurVorhandene(liste, karten) : liste, fach));
}

/**
 * Das Heft in seinen drei Teilen: „Da warst du dir sicher“, „Bleibt nicht
 * hängen“ (stillgelegt, unabhängig vom Zeitraum) und „Auch falsch“. Jede
 * Abfrage steht nur in einem Teil. `ueben` sind die Schlüssel für die Runde;
 * Stillgelegtes und Ruhendes fehlt darin, denn es kommt nirgends dran.
 */
export function heftLage({ reviews, karten, zustaende, stapelVon, zeitraum = "gestern", weg = null, fach = null, zeit = Date.now() }) {
  const nachId = new Map(karten.map((k) => [k.id, k]));
  const haengend = new Map();
  for (const z of Object.values(zustaende)) {
    const karte = z.gesperrt && nachId.get(z.cardId);
    if (!karte || !istRelevant(karte) || (fach && stapelVon(karte.setId)?.subjectId !== fach)) continue;
    const e = haengend.get(karte.id) || { schluessel: karte.id, cardId: karte.id, richtung: z.richtung || "td", setId: karte.setId, rueckfaelle: 0 };
    e.rueckfaelle = Math.max(e.rueckfaelle, rueckfaelleSeitFreigabe(z));
    haengend.set(karte.id, e);
  }
  const liste = heftListe(reviews, { zeitraum, karten, weg, fach, zeit }).filter((e) => !haengend.has(e.cardId));
  const uebbar = (e) => { const s = stapelVon(e.setId); return s && !ruht(s) && richtungenFuer(nachId.get(e.cardId), s).includes(e.richtung); };
  return { sicher: liste.filter((e) => e.ueberschaetzt > 0), haengend: [...haengend.values()], sonst: liste.filter((e) => !e.ueberschaetzt),
    ueben: liste.filter(uebbar).map((e) => e.schluessel) };
}

/** Die Fehler von gestern, die sich üben lassen — dieselben auf der Startseite, unter „Mehr“ und im Heft. */
export const gesternZumUeben = (lage) => heftLage({ ...lage, zeitraum: "gestern" }).ueben;

/** Eine Abfrage aus dem Heft nehmen. Vermerke zu Karten, die es nicht mehr gibt, fallen weg. */
export function ausHeftNehmen(weg, schluessel, karten, zeit = Date.now()) {
  const da = new Set(karten.map((k) => k.id));
  return Object.fromEntries([...Object.entries(weg || {}).filter(([k]) => da.has(k.split(":")[0])), [schluessel, zeit]]);
}
