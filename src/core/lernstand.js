/*
 * Der Lernstand einer Karte folgt aus ihren Antworten (22.12.2026).
 *
 * Die Antworten selbst gehen nie verloren: Jede ist ein eigener Eintrag. Der
 * Lernstand dagegen ist eine Rechnung über alle bisherigen — und rechneten
 * zwei Geräte ohne Netz an derselben Karte weiter, gewann beim Abgleich eine
 * der beiden Rechnungen. Die Antworten des anderen Geräts standen dann in der
 * Historie, aber nicht im Termin.
 *
 * Darum trägt jeder Stand eine Spur: wie viele Antworten in ihm stecken und
 * eine Prüfzahl über deren Kennungen. Passt sie nach einem Abgleich nicht zu
 * den vorhandenen Antworten, wird nachgerechnet:
 *
 *   1. vom letzten gemeinsamen Stand aus, wenn er bekannt ist (`grund`),
 *   2. sonst von vorn, wenn die Historie vollständig ist,
 *   3. sonst gar nicht — dann gilt der jüngere Stand wie bisher.
 *
 * Danach stimmt die Spur auf jedem Gerät, und es kehrt Ruhe ein.
 */

import { bewerteKarte, neuerZustand, LEECH_AB, NOTEN } from "./fsrs.js";
import { aufschlagFuer } from "./kalibrierung.js";
import { wirksameRetention } from "./warteschlange.js";
import { aktiv } from "./massnahmen.js";
import { gleich } from "./feldzeit.js";
import { lerntagBeginn } from "./util.js";

/** Ab dieser Fassung (`reviews.fassung`) hängt der Termin nicht mehr am Augenblick der Antwort. */
const FEST_AB = 3;

/** Zählt diese Antwort für den Termin? */
const zaehltFuerTermin = (r) => r && !r.deleted && r.flag === "normal";
const nachZeit = (a, b) => (a.zeit - b.zeit) || (a.id < b.id ? -1 : 1);

function pruefzahl(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Spur über Antworten einer Karte in einer Richtung; `ab`: Zurücksetzen. */
export function spurVon(antworten, ab = 0) {
  let n = 0, x = 0;
  for (const r of antworten)
    if (zaehltFuerTermin(r) && r.zeit > ab) { n += 1; x = (x ^ pruefzahl(r.id)) >>> 0; }
  return { n, x, ...(ab ? { ab } : {}) };
}

export const spurPasst = (stand, antworten) => {
  if (!stand?.spur) return null;            // aus der Zeit vor der Spur: unbekannt
  const s = spurVon(antworten, stand.spur.ab || 0);
  return s.n === stand.spur.n && s.x === stand.spur.x;
};

/**
 * Der Stand nach einer Antwort. `historie`: alle Antworten dieser Karte und
 * Richtung bis hierher, diese eingeschlossen.
 */
export function standNachAntwort({ basis, review, historie, fach = null, einstellungen = {} }) {
  const fest = review.fassung >= FEST_AB;
  const neu = bewerteKarte(basis, review.bewertung, {
    zielRetention: wirksameRetention(fach, fest ? lerntagBeginn(review.zeit) : review.zeit, { anheben: !aktiv(einstellungen, "m3") }),
    maximalTage: fach?.maximalTage ?? 3650,
    zeit: review.zeit, wirksam: true, aufschlag: aufschlagFuer(historie), fest,
  });
  return { ...neu, spur: spurVon(historie, basis.spur?.ab || 0) };
}

/**
 * Was jede der vier Noten bewirken würde: → { 1: ms bis zum Termin, … }.
 *
 * Gerechnet wird mit derselben Funktion wie beim Verbuchen und mit der Antwort,
 * die dabei entstünde (`review`, noch ohne Note). Der Aufschlag hängt auch an
 * ihr: Ein „Sicher“ mit „Nochmal“ kürzt schon diesen Termin.
 */
export function vorschau({ basis, review, historie = [], fach = null, einstellungen = {} }) {
  return Object.fromEntries(Object.values(NOTEN).map((note) => {
    const r = { ...review, bewertung: note };
    return [note, standNachAntwort({ basis, review: r, historie: [...historie, r], fach, einstellungen }).due - r.zeit];
  }));
}

/**
 * Rechnet den Stand aus den Antworten nach, oder → null, wenn dafür etwas
 * fehlt.
 *
 * `stand`      der zusammengeführte Stand (Zugehörigkeit, Freigaben)
 * `grund`      der letzte gemeinsame Stand, falls bekannt
 * `antworten`  alle Antworten dieser Karte und Richtung
 */
export function nachrechnen({ stand, grund = null, antworten, fach = null, einstellungen = {} }) {
  const ab = Math.max(stand?.spur?.ab || 0, grund?.spur?.ab || 0);
  const alle = antworten.filter((r) => zaehltFuerTermin(r) && r.zeit > ab).sort(nachZeit);

  let basis = null, rest = [];
  if (grund && (grund.spur?.ab || 0) === ab) {
    const bis = grund.last_review || 0;
    rest = alle.filter((r) => r.zeit > bis);
    const davor = alle.filter((r) => r.zeit <= bis);
    /* Kam nachträglich eine Antwort von vor dem gemeinsamen Stand dazu,
       steckt sie in ihm nicht drin. Dann muss es von vorn gehen. */
    const heil = grund.spur ? spurPasst(grund, davor) : davor.length <= (grund.reps || 0);
    if (heil) basis = grund;
  }
  if (!basis) {
    if (!ab && alle.length < (stand?.reps || 0)) return null;   // Historie unvollständig
    if (!alle.length) return null;
    rest = alle;
    basis = neuerZustand(stand.cardId, stand.richtung, stand.setId, stand.subjectId, alle[0].zeit);
    if (ab) basis.spur = { n: 0, x: 0, ab };
  }

  let neu = basis;
  const bisher = alle.filter((r) => !rest.includes(r));
  for (const r of rest) {
    bisher.push(r);
    neu = standNachAntwort({ basis: neu, review: r, historie: bisher, fach, einstellungen });
  }
  const lapsesFreigabe = Math.min(neu.lapses || 0,
    Math.max(stand.lapsesFreigabe || 0, neu.lapsesFreigabe || 0));
  return {
    ...neu,
    setId: stand.setId, subjectId: stand.subjectId, deleted: Boolean(stand.deleted),
    lapsesFreigabe,
    gesperrt: (neu.lapses || 0) - lapsesFreigabe >= LEECH_AB,
    spur: spurVon(alle, ab),
  };
}

/**
 * Der Stand, wenn eine Antwort zurückgenommen (`neu: null`) oder durch eine
 * andere zur selben Zeit ersetzt wird.
 *
 * `vorher` ist der Stand vor ihr. Kam seither eine andere Antwort dazu, vom
 * anderen Gerät oder aus einer anderen Runde, steckt sie in ihm nicht drin:
 * Dann wird nachgerechnet. → null, wenn die Historie dafür nicht reicht.
 *
 * `stand`      der jetzige Stand
 * `antworten`  alle Antworten dieser Karte und Richtung
 */
export function standNachAenderung({ stand, vorher = null, weg, neu = null, antworten, fach = null, einstellungen = {} }) {
  const zaehlte = zaehltFuerTermin(weg), zaehlt = zaehltFuerTermin(neu);
  if ((!zaehlte && !zaehlt) || (stand?.spur?.ab || 0) >= weg.zeit) return stand;
  const andere = antworten.filter((r) => r.id !== weg.id), alle = zaehlt ? [...andere, neu] : andere;
  const folgt = !andere.some((r) => zaehltFuerTermin(r) && r.zeit > (vorher?.last_review || 0));
  const passt = vorher?.spur ? spurPasst(vorher, andere) : folgt;
  const gerechnet = passt ? null
    : nachrechnen({ stand: { ...stand, reps: Math.max(0, (stand.reps || 0) - (zaehlte ? 1 : 0)) }, grund: vorher, antworten: alle, fach, einstellungen });
  if (gerechnet || (!passt && !folgt)) return gerechnet;
  const basis = vorher || neuerZustand(weg.cardId, weg.richtung, weg.setId, weg.subjectId, weg.zeit);
  return zaehlt ? standNachAntwort({ basis, review: neu, historie: alle, fach, einstellungen }) : basis;
}

/**
 * Für `db.lernstaendeUmrechnen`: der neue Stand, wenn der vorhandene nicht zu
 * den Antworten passt, sonst null.
 */
export function pruefeUndRechne({ stand, grund, antworten, fachVon = () => null, einstellungen = {} }) {
  const passt = spurPasst(stand, antworten);
  if (passt) return null;
  if (passt === null) {
    /* Ein Stand aus der Zeit vor der Spur: nur eingreifen, wenn seit dem
       letzten gemeinsamen Stand mehr geantwortet wurde, als er enthält. */
    const seither = antworten.filter((r) => zaehltFuerTermin(r) && r.zeit > (grund?.last_review || 0)).length;
    if (!grund || seither <= (stand.reps || 0) - (grund.reps || 0)) return null;
  }
  const neu = nachrechnen({ stand, grund, antworten, fach: fachVon(stand.subjectId), einstellungen });
  return neu && !gleich(neu.spur, stand.spur) ? neu : null;
}
