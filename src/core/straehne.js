/*
 * Die Strähne — und warum sie hier anders gebaut ist.
 *
 * Eine Flamme, die das Öffnen der App belohnt, produziert genau das: geöffnete
 * Apps. Wer seine Strähne mit dreißig Sekunden Durchklicken retten kann, tut es
 * irgendwann jeden Abend, und die Zahl misst dann Gewohnheit statt Lernen.
 *
 * Darum gelten hier drei Regeln:
 *
 * 1. Gezählt werden **abgerufene Karten**, nicht Sitzungen und nicht Aufrufe.
 * 2. Zu schnell Beantwortetes zählt nicht — es trägt den Vermerk
 *    `implausible` und bleibt draußen.
 * 3. Zwei Ruhetage im Monat werden automatisch verbraucht, ehe eine Strähne
 *    reißt. Eine gerissene Strähne nach achtzig Tagen ist ein Grund
 *    aufzuhören, kein Ansporn.
 *
 * Und: Neben der Strähne steht immer die Kalibrierung. Die Strähne misst
 * Beharrlichkeit, die Kalibrierung misst Können. Wer nur auf die erste sieht,
 * lernt fleißig am Ziel vorbei.
 */

import { lerntagBeginn, tagesSchluessel } from "./util.js";

/** So viele echte Abrufe machen einen Tag zum Lerntag. */
export const TAGESPENSUM = 15;

/**
 * Mindesttag (M4, 1.12.2026): Schon so viele echte Abrufe halten die
 * Strähne — als „gehaltener Tag“, sichtbar anders als ein voller. Schwache
 * Tage sind das Hauptrisiko: Ein Ausfall schadet der Gewohnheit nicht,
 * Serien schon. Einstellbar (`mindesttagAbrufe`), abschalten lässt er sich
 * nicht — dafür setzt man die Schwelle auf 15.
 */
export const MINDESTTAG = 5;

/** Welcher Art ein Tag ist: "voll" | "gehalten" | "leer". */
export function tagesArt(anzahl, pensum = TAGESPENSUM, mindest = MINDESTTAG) {
  if (anzahl >= pensum) return "voll";
  if (anzahl >= Math.min(mindest, pensum)) return "gehalten";
  return "leer";
}

/** So viele Ruhetage stehen je Monat zur Verfügung. */
export const RUHETAGE_JE_MONAT = 2;

/** Zählt für die Strähne: gewertete Abrufe und Übung, aber nichts Unechtes. */
export const zaehltFuerTag = (r) =>
  r.flag === "normal" || r.flag === "practice" || r.flag === "cram";

/**
 * Wie viele echte Abrufe an jedem Tag.
 * → Map von Tagesschlüssel auf Anzahl.
 */
export function abrufeJeTag(reviews) {
  const nach = new Map();
  for (const r of reviews) {
    if (!zaehltFuerTag(r)) continue;
    const tag = tagesSchluessel(r.zeit);
    nach.set(tag, (nach.get(tag) || 0) + 1);
  }
  return nach;
}

/** Ein Tag zählt, wenn das Pensum erreicht ist oder alles Fällige weg war. */
export function istLerntag(anzahl, pensum = TAGESPENSUM) {
  return anzahl >= pensum;
}

/* Tage als laufende Nummer: Gerechnet wird mit ganzen Tagen, ohne Uhrzeit und Zeitumstellung. */
const TAG_MS = 86400000;
const nummer = (schluessel) => { const [j, m, t] = schluessel.split("-").map(Number); return Date.UTC(j, m - 1, t) / TAG_MS; };
const monatVon = (tag) => new Date(tag * TAG_MS).toISOString().slice(0, 7);

/**
 * Die Tage, die für die Strähne zählen, als Nummern (für core/laune.js):
 * `{ tage: Map(nummer → Abrufe), heute, heuteZahl }`. Schon der gehaltene Tag zählt (M4).
 */
export function lerntage(reviews, { pensum = TAGESPENSUM, mindest = MINDESTTAG, jetzt = Date.now() } = {}) {
  const tage = new Map(), jeTag = abrufeJeTag(reviews), heute = tagesSchluessel(jetzt);
  for (const [schluessel, zahl] of jeTag)
    if (tagesArt(zahl, pensum, mindest) !== "leer") tage.set(nummer(schluessel), zahl);
  return { tage, heute: nummer(heute), heuteZahl: jeTag.get(heute) || 0 };
}

/**
 * War der Tag schon geschafft, ohne dass diese Runde ihn voll machte? `zeiten`: wann in der
 * Runde geantwortet wurde. Es entscheidet, wessen Antwort die `mindest`-te des Tages war.
 * Gerechnet wird mit dem Tag der Runde: Ihr Ende steht vielleicht über Nacht offen.
 */
export function weitereRunde(reviews, zeiten, { pensum = TAGESPENSUM, mindest = MINDESTTAG } = {}) {
  if (!zeiten.length) return false;
  const ab = lerntagBeginn(zeiten.at(-1)), tag = tagesSchluessel(ab), eigene = new Set(zeiten);
  const heute = reviews.filter((r) => r.zeit >= ab && zaehltFuerTag(r) && tagesSchluessel(r.zeit) === tag).map((r) => r.zeit).sort((a, b) => a - b);
  const volle = heute[Math.min(mindest, pensum) - 1];
  return volle !== undefined && !eigene.has(volle);
}

/**
 * Die Reihe, die am Tag `ende` endet, rückwärts gezählt. Lücken werden mit
 * Ruhetagen überbrückt, solange im betreffenden Monat noch welche übrig sind.
 * Strähne und Rekord zählen beide hiermit; getrennt gerechnet war der Rekord
 * kürzer als die Reihe, die gerade lief.
 */
function reiheBis(tage, ende) {
  let laenge = 0;
  let verbrauchteRuhetage = 0;
  const ruhetageJeMonat = new Map();

  /* Ruhetage werden erst gültig, wenn danach wieder ein Lerntag kommt. Sonst
     würde das bloße Ende der Aufzeichnung Ruhetage aufbrauchen — und wer erst
     seit gestern lernt, stünde schon mit leerem Konto da. */
  let schwebend = [];

  /* `schwebend` zählt zugleich, wie viele Tage die laufende Lücke schon hat.
     Das Monatskontingent allein genügt nicht: Eine Lücke über den Monatswechsel
     läge in zwei Monaten und bekäme das Kontingent doppelt — vier ausgelassene
     Tage am Stück hätten die Strähne dann überstanden, dieselben vier Tage in
     der Monatsmitte nicht. Wie lang eine Unterbrechung sein darf, kann nicht
     vom Kalender abhängen. */
  for (let tag = ende; ; tag -= 1) {
    if (tage.has(tag)) {
      laenge += 1;
      // Alles, was seit dem letzten Lerntag übersprungen wurde, gilt jetzt.
      for (const monat of schwebend) ruhetageJeMonat.set(monat, (ruhetageJeMonat.get(monat) || 0) + 1);
      verbrauchteRuhetage += schwebend.length;
      schwebend = [];
      continue;
    }
    // Lücke: Lässt sie sich mit einem Ruhetag überbrücken?
    const monat = monatVon(tag);
    const schonVerbraucht = (ruhetageJeMonat.get(monat) || 0) + schwebend.filter((m) => m === monat).length;
    if (!laenge || schonVerbraucht >= RUHETAGE_JE_MONAT || schwebend.length >= RUHETAGE_JE_MONAT)
      return { laenge, anfang: tag + schwebend.length + 1, verbrauchteRuhetage, ruhetageJeMonat };
    schwebend.push(monat);
  }
}

/**
 * Die Strähne, rückwärts vom heutigen Tag.
 *
 * Ist heute noch nichts geschehen, bricht das die Strähne nicht — der Tag ist
 * ja noch nicht vorbei. Gezählt wird dann ab gestern.
 *
 * `mitHeute` ist die Länge, sobald der heutige Tag zählt. Nach einem Ruhetag
 * steht `laenge` bis dahin auf 0, die Reihe ist aber nicht verloren. Die
 * Ruhetage gehören zu dieser Länge: Wer gestern aussetzte, hat einen weniger.
 *
 * `nummern` sind die Lerntage dieser Reihe, ältester zuerst, der letzte ist
 * immer heute, auch wenn er noch nicht zählt. Ruhetage stehen nicht darin.
 */
export function straehne(reviews, { pensum = TAGESPENSUM, mindest = MINDESTTAG, jetzt = Date.now() } = {}) {
  const { tage, heute, heuteZahl } = lerntage(reviews, { pensum, mindest, jetzt });
  const reihe = reiheBis(tage, tage.has(heute) ? heute : heute - 1);
  const mitHeute = tage.has(heute) ? reihe : reiheBis(new Map(tage).set(heute, mindest), heute);
  const nummern = [...tage.keys()].filter((tag) => reihe.laenge && tag >= reihe.anfang && tag <= heute).sort((a, b) => a - b);
  const gehalten = nummern.filter((tag) => !istLerntag(tage.get(tag), pensum)).length;

  return {
    laenge: reihe.laenge,
    nummern: tage.has(heute) ? nummern : [...nummern, heute],
    mitHeute: mitHeute.laenge,
    heuteGeschafft: istLerntag(heuteZahl, pensum),
    heuteGehalten: tagesArt(heuteZahl, pensum, mindest) === "gehalten",
    heuteAbrufe: heuteZahl,
    gehalten,
    fehlendGehalten: Math.max(0, Math.min(mindest, pensum) - heuteZahl),
    fehlendHeute: Math.max(0, pensum - heuteZahl),
    verbrauchteRuhetage: mitHeute.verbrauchteRuhetage,
    ruhetageUebrig: Math.max(0,
      RUHETAGE_JE_MONAT - (mitHeute.ruhetageJeMonat.get(monatVon(heute)) || 0)),
  };
}

/* Zu jedem Lerntag die Länge der Reihe, die an ihm endet, ältester zuerst. */
function reihenJeTag(tage) {
  const laengen = new Map();
  for (const tag of [...tage.keys()].sort((a, b) => a - b))
    laengen.set(tag, laengen.has(tag - 1) ? laengen.get(tag - 1) + 1 : reiheBis(tage, tag).laenge);
  return laengen;
}

/** Die längste Strähne, die je zustande kam — für den Rückblick. */
export function laengsteStraehne(reviews, pensum = TAGESPENSUM, mindest = MINDESTTAG) {
  return Math.max(0, ...reihenJeTag(lerntage(reviews, { pensum, mindest }).tage).values());
}

/** Ab so vielen Tagen ist eine längste Reihe ein Rekord, sonst wäre es jeder Anfang. */
export const REKORD_AB = 3;

/**
 * Ist heute der Tag, an dem die laufende Reihe die bisher längste überholt hat?
 * Nur dieser eine: Sonst wäre jeder weitere Tag derselben Reihe wieder einer.
 */
export function rekordHeute(reviews, { pensum = TAGESPENSUM, mindest = MINDESTTAG, jetzt = Date.now() } = {}) {
  const { tage, heute } = lerntage(reviews, { pensum, mindest, jetzt });
  const laengen = [...reihenJeTag(tage)].filter(([tag]) => tag <= heute);
  if (laengen.at(-1)?.[0] !== heute) return false;
  let beste = 0, rekord = false, vorher = false;
  for (const [, laenge] of laengen) {
    vorher = rekord && laenge > 1;      // eine neue Reihe beginnt ohne Rekord
    rekord = laenge >= REKORD_AB && laenge > beste;
    beste = Math.max(beste, laenge);
  }
  return rekord && !vorher;
}

/** Wie viele Karten heute noch fehlen — für die ruhige Tagesbenachrichtigung. */
export function tagesLage(reviews, faellig, pensum = TAGESPENSUM) {
  const s = straehne(reviews, { pensum });
  return {
    ...s, faellig,
    text: s.heuteGeschafft
      ? "Heute erledigt."
      : faellig > 0
        ? (faellig === 1 ? "Eine Karte ist fällig." : faellig + " Karten sind fällig.")
        : s.fehlendHeute + " Antworten fehlen für heute",
  };
}
