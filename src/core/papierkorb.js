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
