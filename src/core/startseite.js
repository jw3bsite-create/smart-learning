/*
 * Was auf der Startseite steht, als reine Rechnung: die Tagesfrage, „Genug
 * für heute“, die Karten unter „Weitermachen“ und die Lernwoche.
 *
 * Nichts davon wählt Karten nach Gefühl (Regel 7): Welche Karte fällig ist,
 * entscheidet der Plan. Die Startseite nimmt daraus zuerst eine aus den
 * Stapeln, die zuletzt offen waren.
 */

import { istNeu } from "./fsrs.js";
import { istRelevant, richtungenFuer, ruht } from "./model.js";
import { stapelDerKlausur, ganzesFach, tageBis, tageText, KLAUSUR_VORLAUF_TAGE } from "./klausuren.js";
import { dranText, heuteAnstehend } from "./warteschlange.js";
import { loteVon, lotLaenge } from "./lote.js";
import { abrufeJeTag, tagesArt, MINDESTTAG, TAGESPENSUM } from "./straehne.js";
import { lerntagBeginn, tagesSchluessel } from "./util.js";
import { umfangVon } from "./rundenwahl.js";

/** Mehr Karten stehen unter „Weitermachen“ nicht. */
export const WEITER_HOECHSTENS = 5;
/** So viele seiner Stapel zeigt ein Ordner. */
export const ORDNER_ZEIGT = 3;
/** Auf dieser Höhe der Klausurkarte liegt der Termin (Punkte von oben). */
export const TERMIN_LINIE = 72;

const WORTE = ["keine", "eine", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];
/** Zahlen bis zwölf als Wort („eine“, für Karten). */
export const zahlwort = (n) => WORTE[n] ?? String(n);
export const gross = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/* ------------------------------ Tagesfrage ------------------------------ */

/**
 * Die Frage der Startseite. `aufgaben` kommt vom Plan (baueSitzung), `zuletzt`
 * sind Stapelkennungen, jüngste zuerst. `gemerkt` bleibt stehen, solange die
 * Karte dran ist: Wer zurückkommt, findet dieselbe Frage. `schon` enthält,
 * was heute beantwortet wurde; das kommt erst wieder, wenn sonst nichts wartet.
 */
export function tagesfrage(aufgaben, { gemerkt = null, zuletzt = [], schon = new Set() } = {}) {
  const frisch = aufgaben.filter((a) => !schon.has(a.schluessel));
  const liste = frisch.length ? frisch : aufgaben;
  const alt = gemerkt && liste.find((a) => a.schluessel === gemerkt);
  if (alt) return alt;
  for (const id of zuletzt) {
    const treffer = liste.find((a) => a.karte.setId === id);
    if (treffer) return treffer;
  }
  return liste[0] || null;
}

/**
 * Zuletzt offen, das jüngste zuerst: was man bewusst geöffnet (`gemerkt`, ui/zuletzt.js)
 * oder geübt hat, nicht, was in einer Runde über alles zufällig dran war (`nicht`: deren Modi).
 * → [{ s: Stapel, zeit }]
 */
export function zuletztGeoeffnet({ reviews, gemerkt, stapelVon, nicht }) {
  const juengster = new Map();
  const merken = (id, zeit) => { if ((juengster.get(id) || 0) < zeit) juengster.set(id, zeit); };
  for (const r of reviews) if (r && !r.deleted && r.setId && !nicht.has(r.modus)) merken(r.setId, r.zeit);
  for (const x of gemerkt) merken(x.setId, x.zeit);
  return [...juengster].map(([id, zeit]) => ({ s: stapelVon(id), zeit })).filter((x) => x.s && !x.s.deleted).sort((a, b) => b.zeit - a.zeit);
}

/** Was heute schon echt abgerufen wurde, jüngstes zuletzt, je Abfrage einmal. */
export function heuteGelernt(reviews, zeit = Date.now()) {
  const ab = lerntagBeginn(zeit);
  const liste = new Map();
  for (const r of reviews || []) {
    if (!r || r.deleted || r.flag !== "normal" || !(r.zeit >= ab)) continue;
    const s = r.cardId + ":" + (r.richtung || "td");
    if (!liste.has(s) || liste.get(s).zeit < r.zeit) liste.set(s, { schluessel: s, cardId: r.cardId, setId: r.setId, zeit: r.zeit });
  }
  return [...liste.values()].sort((a, b) => a.zeit - b.zeit);
}

/**
 * Wie es heute steht: `frage` (es geht los), `genug` (eine Runde in der
 * eingestellten Größe ist geschafft oder alles Fällige ist durch) oder
 * `nichts` (heute war nichts dran).
 */
export function tagesLageStart({ gelernt = 0, offen = 0, menge = "klein" } = {}) {
  if (!offen) return gelernt ? "genug" : "nichts";
  return gelernt >= umfangVon(menge) ? "genug" : "frage";
}

/** „Fünf abgerufen, morgen warten sechs.“ `neu`: so viele von `offen` sind neue Karten. */
export function genugSatz({ gelernt, offen = 0, neu = 0, morgen = 0 }) {
  const anfang = gross(zahlwort(gelernt)) + " abgerufen, ";
  if (neu) return anfang + "heute noch " + dranText({ faellig: offen - neu, neu }) + ".";
  if (offen) return anfang + zahlwort(offen) + (offen === 1 ? " ist" : " sind") + " noch fällig.";
  if (!morgen) return anfang + "morgen ist frei.";
  return anfang + "morgen " + (morgen === 1 ? "wartet" : "warten") + " " + zahlwort(morgen) + ".";
}

/* ----------------------------- Weitermachen ----------------------------- */

/**
 * Die nächste Klausur, die eine eigene Karte bekommt: höchstens dreißig Tage
 * entfernt. `haelt` zählt Karten, die in jeder Richtung bis zum Termin
 * sitzen; `heute` ist, was der Plan daraus heute bringt — dieselbe Zahl wie
 * in der Runde, zu der die Karte führt.
 */
export function klausurKarte({ faecher, stapel, ordner, karten, zustaende, zeit = Date.now() }) {
  let beste = null;
  for (const fach of faecher || []) {
    const klausur = fach?.naechsteKlausur;
    const tage = tageBis(klausur, zeit);
    if (fach?.deleted || tage === null || tage < 0 || tage > KLAUSUR_VORLAUF_TAGE) continue;
    if (!beste || tage < beste.tage) beste = { fach, klausur, tage };
  }
  if (!beste) return null;
  const { fach, klausur, tage } = beste;
  const dabei = stapelDerKlausur(klausur, fach, stapel, ordner);
  const nachId = new Map((stapel || []).filter((s) => !s.deleted && dabei.has(s.id) && !ruht(s)).map((s) => [s.id, s]));
  const stapelVon = (id) => nachId.get(id) || null;
  const derStoff = (karten || []).filter((k) => !k.deleted && nachId.has(k.setId) && istRelevant(k));
  let gesamt = 0, haelt = 0;
  for (const k of derStoff) {
    const alle = richtungenFuer(k, stapelVon(k.setId)).map((r) => zustaende[k.id + ":" + r]);
    if (!alle.length) continue;
    gesamt += 1;
    if (alle.every((z) => z && !istNeu(z) && !z.gesperrt && z.due >= klausur.datum)) haelt += 1;
  }
  if (!gesamt) return null;
  const heute = heuteAnstehend({ karten: derStoff, zustaende, stapelVon, faecherVon: () => faecher, fach, zeit }).gesamt;
  const ganz = ganzesFach(klausur);
  const einer = nachId.size === 1 ? [...nachId.values()][0].title : null;
  return {
    art: "klausur", id: "klausur:" + fach.id + ":" + klausur.id, fach, klausur, tage, haelt, gesamt, heute,
    kopf: "Klausur " + tageText(tage),
    titel: (/^(Prüfung|Klausur|Klassenarbeit)?$/i.test(klausur.name || "") ? null : klausur.name) || einer || fach.name,
    lote: loteVon(derStoff, zustaende, stapelVon, zeit),
    /* So hoch, dass ein Lot, das gerade bis zum Termin reicht, dort endet. */
    hoehe: Math.round(TERMIN_LINIE / lotLaenge(Math.max(1, tage))),
    weg: "/abrufen/" + fach.id + (ganz ? "" : "/stapel/" + [...nachId.keys()].join(",")),
  };
}

/**
 * Stapel und Ordner gemischt, jüngste zuerst, dazu die Klausur an zweiter
 * Stelle (in der letzten Woche davor an erster). Liegen mehrere der zuletzt
 * offenen Stapel im selben Ordner, steht der Ordner da — mit den Stapeln, in
 * denen man zuletzt war (`drin`, höchstens drei, jeder mit seinem Weg).
 *
 *   zuletzt   [{ stapel, zeit }], jüngste zuerst
 *   feldVon   stapel → { art, karte, richtung, stelle, gesamt, weg } | null
 */
export function weitermachenKarten({ zuletzt, feldVon, ordner = [], fachVon = () => null, klausur = null,
  hoechstens = WEITER_HOECHSTENS }) {
  const jeOrdner = new Map();
  for (const { stapel: s } of zuletzt) if (s.folderId) jeOrdner.set(s.folderId, (jeOrdner.get(s.folderId) || 0) + 1);
  const liste = [];
  const schon = new Map();
  for (const { stapel: s, zeit } of zuletzt) {
    const o = s.folderId && jeOrdner.get(s.folderId) > 1 ? ordner.find((x) => x.id === s.folderId && !x.deleted) : null;
    const da = o && schon.get(o.id);
    if (da?.length >= ORDNER_ZEIGT) continue;
    const feld = feldVon(s);
    if (!feld) continue;
    const fach = fachVon(s.subjectId) || null;
    const stelle = feld.offen ?? "Karte " + (feld.stelle + 1) + " von " + feld.gesamt;
    const drin = o ? da || [] : null;
    if (o) drin.push({ stapel: s, titel: s.title || "Ohne Titel", stelle, weg: feld.weg });
    if (da) continue;
    if (o) schon.set(o.id, drin);
    liste.push({
      art: o ? "ordner" : "stapel", id: (o || s).id, stapel: s, fach, zeit, feld, weg: feld.weg,
      kopf: (o ? "Ordner" : "Stapel") + (fach ? " in " + fach.name : ""),
      titel: (o ? o.name : s.title) || "Ohne Titel", stelle, drin, ordnerFach: o?.subjectId || null,
    });
  }
  const platz = hoechstens - (klausur ? 1 : 0);
  const karten = liste.slice(0, platz);
  if (klausur) karten.splice(klausur.tage <= 7 ? 0 : Math.min(1, karten.length), 0, klausur);
  return karten;
}

/* ------------------------------- Lernwoche ------------------------------ */

/**
 * Sieben Striche: drei Tage zurück, heute, drei voraus. Ein Tag zählt ab dem
 * Mindesttag (wie die Strähne), darunter ist der Strich halb.
 */
export function lernwoche(reviews, { zeit = Date.now(), mindest = MINDESTTAG } = {}) {
  const jeTag = abrufeJeTag(reviews);
  const mitte = lerntagBeginn(zeit) + 8 * 3600000;
  return Array.from({ length: 7 }, (_, i) => {
    const tag = new Date(mitte);
    tag.setDate(tag.getDate() + i - 3);
    const zahl = i > 3 ? 0 : jeTag.get(tagesSchluessel(tag.getTime())) || 0;
    const an = tagesArt(zahl, TAGESPENSUM, mindest) !== "leer";
    return { name: tag.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", ""), an, halb: zahl > 0 && !an,
      heute: i === 3, zahl };
  });
}
