/*
 * Gelöschtes ansehen und ausprobieren, ohne es zurückzuholen (28.11.2026).
 *
 * Reine Rechnung: was zu einem gelöschten Stapel oder Ordner gehört, und eine
 * Datenbank, die nichts speichert. Wer aus dem Papierkorb „trotzdem
 * weitermacht“, lernt auf einem eigenen Bestand im Arbeitsspeicher
 * (`erzeugeBestand` mit `stummeDb`): Rechnen wie immer, aber kein Lernstand,
 * keine Strähne, keine Statistik — und nichts geht in den Abgleich.
 *
 * Zusammen gelöscht heißt: derselbe Zeitstempel, wie beim Zurückholen
 * (`wiederherstellen` in bestand.js). Karten, die schon vorher einzeln im
 * Papierkorb lagen, gehören nicht dazu.
 */

import { ordnerZweig } from "./model.js";

const lebt = (r) => ({ ...r, deleted: false });

/** Wann gelöscht. Seit dem 22.12.2026 steht es am Eintrag selbst: `updatedAt`
    kann der Abgleich nachträglich hochsetzen. */
export const geloeschtUm = (r) => r.geloescht ?? r.updatedAt;
const nachName = (a, b) => (a.name || a.title || "").localeCompare(b.name || b.title || "", "de");

/** Ein gelöschter Stapel samt den Karten, die mit ihm gingen. */
export function stapelImKorb(inhalt, kennung) {
  const stapel = inhalt.stapel.find((s) => s.id === kennung);
  if (!stapel) return null;
  const karten = inhalt.karten
    .filter((k) => k.setId === kennung && geloeschtUm(k) === geloeschtUm(stapel))
    .sort((a, b) => (a.order - b.order) || a.id.localeCompare(b.id));
  return { stapel, karten };
}

/** Ein gelöschter Ordner mit dem, was unmittelbar mit ihm ging. */
export function ordnerImKorb(inhalt, kennung) {
  const ordner = inhalt.ordner.find((o) => o.id === kennung);
  if (!ordner) return null;
  const mit = (r) => geloeschtUm(r) === geloeschtUm(ordner);
  return {
    ordner,
    unterordner: inhalt.ordner.filter((o) => o.parentId === kennung && mit(o)).sort(nachName),
    stapel: inhalt.stapel.filter((s) => s.folderId === kennung && mit(s)).sort(nachName),
  };
}

/** So lange liegt Gelöschtes (wie GRABSTEIN_FRIST in db.js). */
export const KORB_TAGE = 60;
const TAG = 86400000;

/**
 * Was zu einem Eintrag gehört, wenn er zurückkommt oder endgültig geht: zum
 * Stapel die Karten, zum Ordner alles darin — aber nur, was im selben Zug
 * gelöscht wurde. Ordner, Stapel und Karten hier samt den lebenden.
 */
export function mitgegangen({ folders, sets, cards }, art, kennung) {
  const leer = { ordner: [], stapel: [], karten: [] };
  if (art === "karte") return { ...leer, karten: cards.filter((k) => k.id === kennung && k.deleted) };
  const kopf = (art === "stapel" ? sets : folders).find((x) => x.id === kennung);
  /* Schon wieder da (zweites Tippen, anderes Gerät)? Dann ist nichts mitgegangen. */
  if (!kopf?.deleted) return leer;
  const mit = (r) => r.deleted && geloeschtUm(r) === geloeschtUm(kopf);
  if (art === "stapel") return { ...leer, stapel: [kopf], karten: cards.filter((k) => k.setId === kennung && mit(k)) };
  const zweig = ordnerZweig(folders.filter((x) => x.id === kennung || mit(x)), kennung);
  const stapel = sets.filter((s) => zweig.has(s.folderId) && mit(s)), ids = new Set(stapel.map((s) => s.id));
  return { ordner: folders.filter((x) => zweig.has(x.id) && (x.id === kennung || mit(x))), stapel, karten: cards.filter((k) => ids.has(k.setId) && mit(k)) };
}

/**
 * Der Papierkorb als Liste, das zuletzt Gelöschte zuerst. Was mit einem
 * Stapel oder Ordner ging, steht bei ihm und nicht noch einmal für sich.
 * `woher(setId)` nennt Fach oder Stapel einer Karte; null, wenn es ihn nicht
 * mehr gibt — dann hätte sie keinen Platz, an den sie zurückkönnte.
 */
export function korbListe(inhalt, { woher = () => "", zeit = Date.now() } = {}) {
  const tage = (r) => Math.max(0, Math.ceil(KORB_TAGE - (zeit - geloeschtUm(r)) / TAG));
  const rest = (n) => (n === 1 ? "noch ein Tag" : "noch " + n + " Tage");
  const menge = (n, eine, viele) => (n === 0 ? "leer" : n === 1 ? eine : n + " " + viele);
  const stapelNach = new Map(inhalt.stapel.map((s) => [s.id, s])), ordnerNach = new Map(inhalt.ordner.map((o) => [o.id, o]));
  const mit = (r, eltern) => eltern && geloeschtUm(r) === geloeschtUm(eltern);
  const zeile = (art, r, name, was) => ({ art, id: r.id, name, was: was + ", " + rest(tage(r)), tage: tage(r), um: geloeschtUm(r), subjectId: r.subjectId || null });
  const raus = [];
  for (const o of inhalt.ordner) if (!mit(o, ordnerNach.get(o.parentId))) {
    const drin = mitgegangen({ folders: inhalt.ordner, sets: inhalt.stapel, cards: [] }, "ordner", o.id).stapel.length;
    raus.push(zeile("ordner", o, o.name || "Ohne Namen", "Ordner, " + menge(drin, "ein Stapel", "Stapel")));
  }
  const kartenJe = new Map();
  for (const k of inhalt.karten) if (mit(k, stapelNach.get(k.setId))) kartenJe.set(k.setId, (kartenJe.get(k.setId) || 0) + 1);
  for (const s of inhalt.stapel) if (!mit(s, ordnerNach.get(s.folderId)))
    raus.push(zeile("stapel", s, s.title || "Ohne Titel", "Stapel, " + menge(kartenJe.get(s.id) || 0, "eine Karte", "Karten")));
  for (const k of inhalt.karten) {
    const aus = stapelNach.has(k.setId) ? null : woher(k.setId);
    if (aus !== null) raus.push({ ...zeile("karte", k, k.term || "Ohne Frage", "Karte" + (aus ? " aus " + aus : "")), karte: k });
  }
  return raus.filter((z) => z.tage > 0).sort((a, b) => b.um - a.um);
}

/* Diese Felder des Bestands braucht der Probelauf. */
const FELDER = ["ordner", "stapel", "karten", "staende", "sitzungen", "einstellungen", "faecher",
  "zustaende", "reviews", "entwuerfe", "erklaerungen", "pruefungen", "notenfaecher"];

/**
 * Der Anfangsstand des Probelaufs: der jetzige Bestand, dazu der gelöschte
 * Stapel mit seinen Karten, als wäre er da. Ein Ruhen zählt hier nicht —
 * sonst fände das Abrufen nichts.
 */
export function probeAnfang(bestand, { stapel, karten }) {
  const anfang = Object.fromEntries(FELDER.map((f) => [f, bestand[f]]));
  return {
    ...anfang,
    stapel: [...anfang.stapel.filter((s) => s.id !== stapel.id),
      { ...lebt(stapel), folderId: null, ruht: null }],
    karten: [...anfang.karten.filter((k) => k.setId !== stapel.id), ...karten.map(lebt)],
  };
}

/** Eine Datenbank, die alles schluckt und nichts hergibt. */
export const stummeDb = {
  all: async () => [],
  get: async () => undefined,
  getSetting: async () => undefined,
  lesenMehrere: async (ablagen) => Object.fromEntries(ablagen.map((a) => [a, []])),
  schreibeMehrere: async () => {},
  ersetzeUndSchreibe: async () => {},
  pruneTombstones: async () => {},
  sicherungAnlegen: async () => {},
};
