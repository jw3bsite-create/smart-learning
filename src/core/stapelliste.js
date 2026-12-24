/*
 * Was die Seiten „Stapel“, „Ordner“ und „Suche“ zeigen: was heute dran ist,
 * welche Filter und Sortierungen es gibt, wie die Liste gegliedert steht und
 * was die Suche findet. Reine Rechnung; gezeichnet wird in ui/stapel/.
 */

import { dranText, heuteAnstehend, stapelStand } from "./warteschlange.js";
import { klausurJeStapel, stapelSortieren, SORTIERUNGEN, FLACH, tageBis, tageText, KLAUSUR_VORLAUF_TAGE } from "./klausuren.js";
import { allgemeineOrdner, stapelImZweig } from "./fachordner.js";
import { ordnerZweig, ruht, schritteVon } from "./model.js";
import { alsKlartext } from "./formel.js";
import { anzahl, datumKurz } from "./util.js";

/** Nach Fach gliedert die Liste, alle übrigen reihen sie durch. */
export const NACH_FACH = "fach";
export const STAPEL_SORTIERUNGEN = [{ id: NACH_FACH, name: "Nach Fach" }, ...SORTIERUNGEN];

/**
 * Was heute dran ist, je Stapel: `[{ stapel, fach, heute, faellig, neu }]`, das Meiste
 * zuerst. Gerechnet wie das Abrufen selbst (Regel 91): Stapel ohne Fach und
 * ruhende stehen nicht hier.
 */
export function heuteDran({ stapel, kartenVon, zustaende, faecher, zeit = Date.now() }) {
  const nachId = new Map(faecher.filter((f) => !f.deleted).map((f) => [f.id, f]));
  const liste = [];
  for (const s of stapel) {
    const fach = !s.deleted && s.subjectId ? nachId.get(s.subjectId) : null;
    if (!fach || ruht(s)) continue;
    const { gesamt, faellig, neu } = heuteAnstehend({ karten: kartenVon(s.id), zustaende, fach, zeit,
      stapelVon: (id) => (id === s.id ? s : null), faecherVon: () => faecher });
    if (gesamt > 0) liste.push({ stapel: s, fach, heute: gesamt, faellig, neu });
  }
  return liste.sort((a, b) => b.heute - a.heute || (a.stapel.title || "").localeCompare(b.stapel.title || "", "de"));
}

/** Je Stapel, was Sortierung und Zeile brauchen. `heute`: Ergebnis von `heuteDran`. */
export function stapelAngaben({ stapel, kartenVon, faecher, ordner, reviews = [], heute = [], zeit = Date.now() }) {
  const gelernt = new Map();
  for (const r of reviews) if (!r.deleted && r.setId && (gelernt.get(r.setId) || 0) < r.zeit) gelernt.set(r.setId, r.zeit);
  const klausuren = klausurJeStapel(faecher, stapel, ordner, zeit);
  const dran = new Map(heute.map((x) => [x.stapel.id, x]));
  return new Map(stapel.map((s) => {
    const k = klausuren.get(s.id);
    return [s.id, { karten: kartenVon(s.id).length, faellig: dran.get(s.id)?.faellig || 0, neu: dran.get(s.id)?.neu || 0, gelernt: gelernt.get(s.id) ?? null,
      klausurDatum: k?.klausur.datum ?? null, klausurTage: k ? tageBis(k.klausur, zeit) : null, klausurName: k?.klausur.name || "" }];
  }));
}

/** Die Filter über der Liste; Aufräumen nur, wenn es etwas aufzuräumen gibt. */
export function filterFuer({ stapel, faecher, angaben }) {
  const da = stapel.filter((s) => !s.deleted);
  const mitStapel = new Set(da.map((s) => s.subjectId));
  const bekannt = new Set(faecher.map((f) => f.id));
  return [{ id: "alle", name: "Alle" },
    ...faecher.filter((f) => mitStapel.has(f.id)).map((f) => ({ id: "fach:" + f.id, name: f.name })),
    ...(da.some((s) => !bekannt.has(s.subjectId)) ? [{ id: "ohneFach", name: "Ohne Fach" }] : []),
    ...(da.some((s) => !angaben.get(s.id)?.gelernt) ? [{ id: "nieGelernt", name: "Nie gelernt" }] : [])];
}

const gefiltert = (stapel, filter, angaben, bekannt) => {
  if (filter === "ohneFach") return stapel.filter((s) => !bekannt.has(s.subjectId));
  if (filter === "nieGelernt") return stapel.filter((s) => !angaben.get(s.id)?.gelernt);
  if (filter?.startsWith("fach:")) return stapel.filter((s) => s.subjectId === filter.slice(5));
  return stapel;
};

/**
 * Die Liste in Gruppen: `[{ fach, name, stapel }]`. Eine Überschrift (`name`)
 * gibt es nur bei „Nach Fach“ über alle Fächer; sonst ist es eine Gruppe.
 */
export function stapelGruppen({ stapel, faecher, angaben, sortierung = NACH_FACH, filter = "alle" }) {
  const bekannt = new Set(faecher.map((f) => f.id));
  const liste = gefiltert(stapel.filter((s) => !s.deleted), filter, angaben, bekannt);
  const leer = { karten: 0, faellig: 0, neu: 0, gelernt: null, klausurDatum: null };
  const sortiert = stapelSortieren(liste, sortierung === NACH_FACH ? "name" : sortierung, (s) => angaben.get(s.id) || leer);
  if (sortierung !== NACH_FACH || filter !== "alle") return sortiert.length ? [{ fach: null, name: null, stapel: sortiert }] : [];
  return [...faecher.map((fach) => ({ fach, name: fach.name, stapel: sortiert.filter((s) => s.subjectId === fach.id) })),
    { fach: null, name: "Ohne Fach", stapel: sortiert.filter((s) => !bekannt.has(s.subjectId)) }].filter((g) => g.stapel.length);
}

/**
 * Die kleine Zeile unter dem Namen. Sie sagt, wonach gerade sortiert ist,
 * dazu immer, was man wissen muss: ruht, Klausur in Sicht.
 */
export function stapelZusatz(stapel, angabe, sortierung) {
  if (ruht(stapel)) return "Ruht im Abrufen";
  if (!angabe) return "";
  const { klausurTage: tage } = angabe;
  if (tage !== null && (sortierung === "klausur" || tage <= KLAUSUR_VORLAUF_TAGE / 2)) return (angabe.klausurName || "Klausur") + " " + tageText(tage);
  if (sortierung === "karten") return angabe.karten === 1 ? "Eine Karte" : angabe.karten + " Karten";
  if (sortierung === "faellig") return dranText(angabe);
  if (sortierung === "gelernt") return angabe.gelernt ? "Gelernt am " + datumKurz(angabe.gelernt) : "Noch nie gelernt";
  if (sortierung === "erstellt") return stapel.createdAt ? datumKurz(stapel.createdAt) : "";
  return "";
}

/** Was VoiceOver nach Name und Zusatz liest; „fällig“ zählt wie `heuteDran` und steht nicht doppelt. */
export function vorlesText({ stapel, karten, zustaende, zusatz = "" }) {
  const zahl = stapel.subjectId && !ruht(stapel) && !zusatz.includes("fällig") ? stapelStand(karten, zustaende, stapel).faellig : 0;
  return [karten.length === 1 ? "eine Karte" : karten.length + " Karten", dranText({ faellig: zahl })].filter(Boolean).join(", ");
}

/** Unterordner einer Stelle, mit der Zahl aller Stapel darin; `null` = ganz oben. */
export function unterordner({ ordner, stapel, faecher, ordnerId = null }) {
  return (ordnerId ? ordner : allgemeineOrdner(ordner, faecher))
    .filter((o) => !o.deleted && (o.parentId || null) === ordnerId)
    .sort((a, b) => a.name.localeCompare(b.name, "de"))
    .map((o) => ({ ordner: o, stapel: stapelImZweig(stapel, ordner, o.id) }));
}

/** Die Stapel eines Ordners. „Fällig“ und „Klausur“ nehmen auch die aus Unterordnern. */
export function stapelImOrdner({ ordner, stapel, ordnerId, sortierung }) {
  const zweig = FLACH.has(sortierung) ? ordnerZweig(ordner, ordnerId) : new Set([ordnerId]);
  return stapel.filter((s) => !s.deleted && zweig.has(s.folderId));
}

/** Der Weg vom obersten Ordner bis zu diesem. */
export function ordnerPfad(ordner, id) {
  const pfad = [];
  const gesehen = new Set();
  for (let o = ordner.find((x) => x.id === id); o && !gesehen.has(o.id); o = o.parentId ? ordner.find((x) => x.id === o.parentId) : null) {
    gesehen.add(o.id);
    pfad.unshift(o);
  }
  return pfad;
}

/* --------------------------------- Suche ------------------------------- */

/* Erst ab so vielen Buchstaben verzeiht ein Suchwort einen Tippfehler; „IT“
   oder „Haus“ träfen sonst halbe Stapel. Wörter mit Ziffern nie. */
export const TIPPFEHLER_AB = 5;

/* Gleich ist, was man gleich meint: groß und klein, ä und ae, ß und ss, é und e. */
const UMSCHRIFT = { "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss" };
const klein = (text) => String(text || "").toLocaleLowerCase("de").normalize("NFC")
  .replace(/[äöüß]/g, (z) => UMSCHRIFT[z]).normalize("NFD").replace(/\p{M}/gu, "");

/** Der Text zum Suchen, einmal je Karte: roh und mit gelesenen Formeln. */
export function suchtext(karte) {
  const teile = [karte.term, karte.definition, ...schritteVon(karte).flatMap((s) => [s.frage, s.antwort])];
  const roh = teile.map(klein).join("\n");
  return roh.includes("$") ? roh + "\n" + teile.map((t) => klein(alsKlartext(t))).join("\n") : roh;
}

const woerterIn = (text) => text.match(/[\p{L}\p{N}]+/gu) || [];

/* Beginnt irgendwo in `wort` etwas, das `such` bis auf einen Fehler gleicht:
   ein Zeichen zu viel, zu wenig, falsch oder zwei vertauscht? */
export function fastDarin(such, wort) {
  const n = such.length;
  for (let i = 0; i + n - 1 <= wort.length; i++) {
    let k = 0;
    while (k < n && such[k] === wort[i + k]) k++;
    const rest = (abSuch, abWort) => wort.startsWith(such.slice(abSuch), i + abWort);
    if (k === n || rest(k + 1, k + 1) || rest(k, k + 1) || rest(k + 1, k)
      || (such[k] === wort[i + k + 1] && such[k + 1] === wort[i + k] && rest(k + 2, k + 2))) return true;
  }
  return false;
}

/* Die Wörter aller Karten, einmal je Textsammlung zerlegt. */
const zerlegt = new WeakMap();
export function wortschatz(texte) {
  let w = zerlegt.get(texte);
  if (!w) {
    const jeKarte = new Map(), alle = new Set();
    for (const [id, text] of texte) {
      const eigene = [...new Set(woerterIn(text))];
      jeKarte.set(id, eigene);
      for (const x of eigene) alle.add(x);
    }
    zerlegt.set(texte, w = { jeKarte, alle: [...alle] });
  }
  return w;
}

/**
 * Findet, was jedes Wort enthält: Fächer, Ordner, Stapel, Karten. Ein
 * Tippfehler je Wort ist erlaubt; was genau passt, steht vorn.
 */
export function suche(begriff, { stapel, karten, faecher, ordner, texte }) {
  const eingabe = klein(begriff).split(/\s+/).filter(Boolean);
  if (!eingabe.length) return null;
  const sammlung = texte || new Map(karten.map((k) => [k.id, suchtext(k)]));
  const { jeKarte, alle } = wortschatz(sammlung);
  const gesucht = eingabe.map((wort) => {
    const kern = wort.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    const nachsicht = kern.length >= TIPPFEHLER_AB && /^\p{L}+$/u.test(kern);
    return { wort, kern: nachsicht ? kern : null };
  });
  /* Welche Wörter der Karten einem Suchwort fast gleichen, steht vorab fest. */
  const aehnlich = gesucht.map((g) => g.kern && new Set(alle.filter((x) => fastDarin(g.kern, x))));
  /* 0: genau, 1: mit Tippfehlern, -1: passt nicht. */
  const rang = (text, fast) => {
    let r = 0;
    for (let i = 0; i < gesucht.length; i++) {
      if (text.includes(gesucht[i].wort)) continue;
      if (!gesucht[i].kern || !fast(i)) return -1;
      r = 1;
    }
    return r;
  };
  const geordnet = (liste, bewerte) => {
    const genau = [], ungefaehr = [];
    for (const x of liste) {
      if (x.deleted) continue;
      const r = bewerte(x);
      if (r === 0) genau.push(x); else if (r === 1) ungefaehr.push(x);
    }
    return genau.concat(ungefaehr);
  };
  const nachText = (text) => rang(text, (i) => woerterIn(text).some((x) => fastDarin(gesucht[i].kern, x)));
  return {
    faecher: geordnet(faecher, (f) => nachText(klein(f.name))),
    ordner: geordnet(ordner, (o) => nachText(klein(o.name))),
    stapel: geordnet(stapel, (s) => nachText(klein(s.title) + "\n" + klein(s.description))),
    karten: geordnet(karten, (k) => rang(sammlung.get(k.id) || "", (i) => jeKarte.get(k.id)?.some((x) => aehnlich[i].has(x)))),
  };
}

/** „3 Karten, 1 Fach“: was die Suche gefunden hat, ohne Nullen. */
export function trefferText({ karten, stapel, faecher, ordner }) {
  return [[karten, "Karte", "Karten"], [stapel, "Stapel", "Stapel"], [faecher, "Fach", "Fächer"], [ordner, "Ordner", "Ordner"]]
    .filter(([liste]) => liste.length).map(([liste, ein, mehr]) => anzahl(liste.length, ein, mehr)).join(", ");
}
