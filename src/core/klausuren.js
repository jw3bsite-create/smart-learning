/*
 * Klausuren — mehrere je Fach, jede mit Datum und den Stapeln, die
 * dazugehören (Wunsch des Nutzers, 25. November 2026).
 *
 * Vorher hatte ein Fach genau einen Prüfungstermin (`pruefungsdatum`). Daran
 * hängen Endspurt, „Reicht die Zeit?“, Kalender und Startseite. Das bleibt
 * so: Sobald ein Fach Klausuren hat, ist sein `pruefungsdatum` die nächste
 * kommende Klausur — abgeleitet im Datenspeicher (`mitKlausurTermin`), nicht
 * gespeichert. Ein Fach ohne Klausurliste behält seinen alten Termin; in der
 * Oberfläche erscheint er als erste Klausur und wird beim ersten Ändern zu
 * einer echten.
 *
 * Zuordnen lassen sich Fachordner (ein Ordner auch zu mehreren Klausuren,
 * mit seinen Unterordnern) und einzelne Stapel. Ohne jede Zuordnung gehört
 * das ganze Fach dazu.
 *
 * Nach dem Tag der Klausur zählt sie nicht mehr: Ihre Stapel bleiben ganz
 * normal im Plan, nur Sortierung und Marke vergessen sie.
 */

import { gleich } from "./feldzeit.js";
import { aktiv } from "./massnahmen.js";
import { id, jetzt } from "./model.js";
import { abrufStapel } from "./fachordner.js";

const TAG = 24 * 3600 * 1000;

export function neueKlausur({ name = "", datum = null, ordnerIds = [], stapelIds = [] } = {}) {
  return {
    id: id("kl"),
    name: String(name || "").trim(),
    datum: datum === null || datum === undefined ? null : Number(datum),
    ordnerIds: [...new Set(ordnerIds || [])],
    stapelIds: [...new Set(stapelIds || [])],
    createdAt: jetzt(),
  };
}

/** Die Klausuren eines Fachs — ältere Fächer mit nur einem Termin bekommen ihn als erste. */
export function klausurenVon(fach) {
  if (!fach) return [];
  if (Array.isArray(fach.klausuren)) return fach.klausuren;
  if (fach.pruefungsdatum) {
    /* Die Kennung hängt am Fach: Machen zwei Geräte ohne Netz eine echte daraus, ist es danach dieselbe. */
    return [{ id: "termin-" + fach.id, name: "Prüfung", datum: Number(fach.pruefungsdatum), ordnerIds: [], stapelIds: [] }];
  }
  return [];
}

/* ------------------------------- Abgleich ------------------------------- */

/*
 * Klausuren stehen als Liste am Fach. Gälte beim Abgleich die jüngere Liste
 * als Ganzes, verlöre eine, die das andere Gerät ohne Netz eintrug. Darum wie
 * bei den Leistungen: Jede geänderte trägt `geaendert`, gelöschte stehen mit
 * ihrer Zeit in `klausurenWeg` am Fach.
 */
export const klausurStand = (k) => Number(k?.geaendert) || 0;
const alsKlausur = (k) => { const rest = { ...k }; delete rest.geaendert; return rest; };

/** Die neue Liste eines Fachs mit Zeiten und dem, was gegenüber `fach` fehlt. */
export function klausurenGestempelt(fach, liste, zeit) {
  const alte = new Map(klausurenVon(fach).map((k) => [k.id, k])), ids = new Set(liste.map((k) => k.id));
  const klausuren = liste.map((k) => { const alt = alte.get(k.id); return alt && gleich(alsKlausur(alt), alsKlausur(k)) ? alt : { ...k, geaendert: Math.max(zeit, klausurStand(alt) + 1, (fach.klausurenWeg?.[k.id] || 0) + 1) }; });
  const weg = [...alte.keys()].filter((id) => !ids.has(id));
  return { klausuren, ...(weg.length ? { klausurenWeg: { ...fach.klausurenWeg, ...Object.fromEntries(weg.map((id) => [id, zeit])) } } : {}) };
}

/**
 * Zwei Fassungen desselben Fachs. `sieger` ist die mit der jüngeren Liste. Was
 * nur in der anderen steht und keine Zeit trägt, war dort nicht neu, sondern
 * ist im Sieger gelöscht (Listen von vor dem 25.12.2026).
 */
export function klausurenMischen(sieger, andere) {
  if (!sieger.klausuren && !andere.klausuren) return {};
  const liste = sieger.klausuren || andere.klausuren, je = new Map(liste.map((k) => [k.id, k])), weg = { ...andere.klausurenWeg };
  for (const [id, t] of Object.entries(sieger.klausurenWeg || {})) weg[id] = Math.max(weg[id] || 0, t);
  for (const k of andere.klausuren || []) if (klausurStand(k) > klausurStand(je.get(k.id))) je.set(k.id, k);
  const raus = [...je.values()].filter((k) => !(weg[k.id] >= klausurStand(k)));
  return { klausuren: raus.length === liste.length && raus.every((k, i) => k === liste[i]) ? liste
    : raus.sort((a, b) => (a.datum || 0) - (b.datum || 0) || (a.id < b.id ? -1 : 1)),
  ...(Object.keys(weg).length ? { klausurenWeg: weg } : {}) };
}

/* Am Tag der Klausur zählt sie noch, ab dem Tag danach nicht mehr. */
const kommt = (k, zeit) => Number.isFinite(k?.datum) && k.datum + TAG > zeit;

/** Ab wann eine Karte nicht mehr drankommt, weil ihre Klausur (`zweckKlausur`) vorbei ist; ohne solches Ende Infinity. */
export function endeDerKarte(karte, fach) {
  const k = karte?.zweck === "klausur" ? klausurenVon(fach).find((x) => x.id === karte.zweckKlausur) : null;
  return Number.isFinite(k?.datum) ? k.datum + TAG : Infinity;
}

/** Die kommenden Klausuren eines Fachs, die nächste zuerst. */
export function kommendeKlausuren(fach, zeit = Date.now()) {
  return klausurenVon(fach).filter((k) => kommt(k, zeit)).sort((a, b) => a.datum - b.datum);
}

/** Die Kennungen aller Klausuren, deren Tag vorbei ist. */
export function vergangeneKlausuren(faecher, zeit = Date.now()) {
  const vorbei = new Set();
  for (const f of faecher || [])
    if (f && !f.deleted) for (const k of klausurenVon(f)) if (Number.isFinite(k.datum) && !kommt(k, zeit)) vorbei.add(k.id);
  return vorbei;
}

/**
 * Die Karten, wie der Rest der App sie sieht: Was nur bis zu einer Klausur
 * gebraucht wurde (`zweck: "klausur"`), kommt nach deren Tag nicht mehr dran.
 * Abgeleitet wie `mitKlausurTermin`, gespeichert wird es nicht: Verschiebt
 * sich die Klausur, ist die Karte wieder da. Ist die Klausur gelöscht, bleibt
 * die Karte im Plan.
 */
export function mitAbgelaufenen(karten, vorbei) {
  const um = (k) => k.zweck === "klausur" && vorbei.has(k.zweckKlausur) && k.nichtRelevant !== true;
  return vorbei.size && karten.some(um) ? karten.map((k) => (um(k) ? { ...k, nichtRelevant: true } : k)) : karten;
}

export function naechsteKlausur(fach, zeit = Date.now()) {
  return kommendeKlausuren(fach, zeit)[0] || null;
}

/**
 * Das Fach, wie es der Rest der App sieht: mit `pruefungsdatum` = nächste
 * kommende Klausur. Ohne Klausurliste unverändert.
 */
export function mitKlausurTermin(fach, zeit = Date.now()) {
  if (!fach || !Array.isArray(fach.klausuren)) return fach;
  const n = naechsteKlausur(fach, zeit);
  return { ...fach, pruefungsdatum: n ? n.datum : null, naechsteKlausur: n };
}

/** Gehört die Klausur zum ganzen Fach (nichts Einzelnes zugeordnet)? */
export const ganzesFach = (k) => !(k?.ordnerIds?.length) && !(k?.stapelIds?.length);

/** Die Kennungen der Stapel, die zu einer Klausur gehören. */
export function stapelDerKlausur(klausur, fach, stapel, ordner) {
  const eigene = (stapel || []).filter((s) => !s.deleted && s.subjectId === fach?.id);
  if (ganzesFach(klausur)) return new Set(eigene.map((s) => s.id));
  const ids = abrufStapel(stapel || [], ordner || [], fach.id, klausur.ordnerIds || []);
  for (const sid of klausur.stapelIds || []) if (eigene.some((s) => s.id === sid)) ids.add(sid);
  return ids;
}

/**
 * Für jeden Stapel die nächste kommende Klausur, zu der er gehört —
 * für Sortierung und Marke. Zurück: Map stapelId → { klausur, fach }.
 */
export function klausurJeStapel(faecher, stapel, ordner, zeit = Date.now()) {
  const ergebnis = new Map();
  for (const fach of faecher || []) {
    if (!fach || fach.deleted) continue;
    for (const k of kommendeKlausuren(fach, zeit)) {
      for (const sid of stapelDerKlausur(k, fach, stapel, ordner)) {
        const da = ergebnis.get(sid);
        if (!da || k.datum < da.klausur.datum) ergebnis.set(sid, { klausur: k, fach });
      }
    }
  }
  return ergebnis;
}

/** Tage bis zur Klausur (0 = heute). */
export function tageBis(klausur, zeit = Date.now()) {
  if (!klausur || !Number.isFinite(klausur.datum)) return null;
  const heute = new Date(zeit); heute.setHours(0, 0, 0, 0);
  const tag = new Date(klausur.datum); tag.setHours(0, 0, 0, 0);
  return Math.round((tag - heute) / TAG);
}

/** „heute“, „morgen“, „in 6 Tagen“. */
export function tageText(tage) {
  if (tage === null) return "";
  if (tage <= 0) return "heute";
  if (tage === 1) return "morgen";
  return "in " + tage + " Tagen";
}

/* ----------------------------- Sortieren ----------------------------- */

export const SORTIERUNGEN = [
  { id: "geaendert", name: "Zuletzt geändert" },
  { id: "name", name: "Name" },
  { id: "karten", name: "Anzahl Karten" },
  { id: "gelernt", name: "Zuletzt gelernt" },
  { id: "erstellt", name: "Erstellt" },
  { id: "faellig", name: "Fällig" },
  { id: "klausur", name: "Klausur" },
];

/** Bei diesen Sortierungen kommt eine flache Liste aller Stapel (auch aus Unterordnern). */
export const FLACH = new Set(["faellig", "klausur"]);

/**
 * Sortiert Stapel. `info(s)` liefert, was die Sortierung braucht:
 * { karten, faellig, neu, gelernt, klausurDatum }. Bei Gleichstand: Name.
 */
export function stapelSortieren(liste, art, info) {
  const name = (s) => (s.title || "").toLocaleLowerCase("de");
  const nachName = (a, b) => name(a).localeCompare(name(b), "de");
  const zahl = (wert, ersatz) => (Number.isFinite(wert) ? wert : ersatz);
  const vergleich = {
    geaendert: (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0),
    name: () => 0,
    karten: (a, b) => info(b).karten - info(a).karten,
    gelernt: (a, b) => zahl(info(b).gelernt, -1) - zahl(info(a).gelernt, -1),
    erstellt: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
    faellig: (a, b) => info(b).faellig - info(a).faellig || (info(b).neu || 0) - (info(a).neu || 0),
    klausur: (a, b) => zahl(info(a).klausurDatum, Infinity) - zahl(info(b).klausurDatum, Infinity),
  }[art] || (() => 0);
  return [...liste].sort((a, b) => vergleich(a, b) || nachName(a, b));
}

/*
 * Wie stark eine Klausur ihre Karten nach vorn zieht (Wunsch des Nutzers,
 * 26.11.2026): Beim Zusammenstellen einer Runde wird unter den fälligen
 * Karten zufällig gezogen, aber gewichtet. Bis 30 Tage vor der Klausur
 * wächst das Gewicht gleichmäßig bis aufs Fünffache am Klausurtag. Ohne
 * Klausur, nach ihr oder weiter weg: 1. Welche Karten überhaupt fällig sind,
 * entscheidet weiter FSRS; das Gewicht ändert nur, welche davon zuerst kommen.
 */
export const KLAUSUR_VORLAUF_TAGE = 30;
/* Klausur-Takt (M3, Recherche 1.12.2026): höchstens doppelt statt fünffach.
   Wiederholungen bei sehr hoher Abrufwahrscheinlichkeit bringen dem
   Langzeitgedächtnis wenig. Abgeschaltet gilt der alte Wert. */
export const KLAUSUR_HOECHSTGEWICHT = 2;
export const KLAUSUR_HOECHSTGEWICHT_ALT = 5;

/** Das Höchstgewicht nach den Einstellungen (Schalter `klausurTakt`). */
export const klausurHoechst = (einstellungen) =>
  (aktiv(einstellungen, "m3") ? KLAUSUR_HOECHSTGEWICHT : KLAUSUR_HOECHSTGEWICHT_ALT);

/** So viele Tage vor der Klausur kommen ihre neuen Karten vor allen anderen des Fachs; sonst bliebe ein Teil bis zum Termin ungesehen. */
export const KLAUSUR_ZUERST_TAGE = 14;

export function klausurGewicht(tage, hoechst = KLAUSUR_HOECHSTGEWICHT) {
  if (tage === null || tage === undefined || !Number.isFinite(tage) || tage < 0) return 1;
  const naehe = Math.max(0, (KLAUSUR_VORLAUF_TAGE - tage) / KLAUSUR_VORLAUF_TAGE);
  return 1 + (hoechst - 1) * naehe;
}

/**
 * Das Gewicht je Aufgabe für `baueSitzung`: Klausurnähe (über die Stapel
 * der Klausur, sonst das ganze Fach) mal einem kleinen Zuschlag für
 * Überfälliges — bis zu doppelt nach zwei Wochen, damit lange Liegengebliebenes
 * nicht hinter einer nahen Klausur verschwindet.
 */
export function gewichtNachKlausur(faecher, stapel, ordner, zeit = Date.now(), hoechst = KLAUSUR_HOECHSTGEWICHT) {
  const je = klausurJeStapel(faecher, stapel, ordner, zeit);
  const tage = (e) => { const k = je.get(e?.stapel?.id); return k ? tageBis(k.klausur, zeit) : null; };
  const gewicht = (e) => {
    const ueber = e?.zustand?.due ? Math.max(0, (zeit - e.zustand.due) / TAG) : 0;
    return klausurGewicht(tage(e), hoechst) * (1 + Math.min(14, ueber) / 14);
  };
  gewicht.zuerst = (e) => { const t = tage(e); return t !== null && t >= 0 && t <= KLAUSUR_ZUERST_TAGE; };
  return gewicht;
}

