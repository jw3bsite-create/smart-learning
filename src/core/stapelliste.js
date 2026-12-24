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
import { datumKurz } from "./util.js";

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

const klein = (text) => String(text || "").toLocaleLowerCase("de");
/** Der Text zum Suchen, einmal je Karte: roh und mit gelesenen Formeln. */
export function suchtext(karte) {
  const teile = [karte.term, karte.definition, ...schritteVon(karte).flatMap((s) => [s.frage, s.antwort])];
  const roh = teile.map(klein).join("\n");
  return roh.includes("$") ? roh + "\n" + teile.map((t) => klein(alsKlartext(t))).join("\n") : roh;
}

/** Findet, was alle Wörter enthält: Fächer, Ordner, Stapel, Karten. */
export function suche(begriff, { stapel, karten, faecher, ordner, texte }) {
  const worte = klein(begriff).split(/\s+/).filter(Boolean);
  if (!worte.length) return null;
  const passt = (text) => worte.every((w) => text.includes(w));
  const treffer = karten.filter((k) => !k.deleted && passt(texte ? texte.get(k.id) || "" : suchtext(k)));
  return {
    faecher: faecher.filter((f) => !f.deleted && passt(klein(f.name))),
    ordner: ordner.filter((o) => !o.deleted && passt(klein(o.name))),
    stapel: stapel.filter((s) => !s.deleted && passt(klein(s.title) + "\n" + klein(s.description))),
    karten: treffer,
  };
}
