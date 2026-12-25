/*
 * Wo man gerade steht — auf jedem Gerät (22.12.2026, Wunsch des Nutzers).
 *
 * Einiges merkt sich die App im Gerät (localStorage), weil das sofort und
 * auch beim abrupten Schließen am iPhone gelingt:
 *
 *   karteikarten:<stapel>  Reihenfolge, Stelle und Urteile in den Karteikarten
 *   runde:<kennung>        eine offene Runde im Abrufen
 *   zuletzt:<stapel>       wann und womit ein Stapel zuletzt offen war
 *   abitur                 wann das Abitur beginnt (core/abitur.js)
 *   vorschlag:<name>       welcher Vorschlag der Startseite weggetippt ist
 *   halbjahr:<…>           Antworten zu fehlenden Fächern (core/halbjahrwechsel.js)
 *
 * Dieselben Angaben liegen als Einträge in der Ablage `stellen` und gehen mit
 * dem Abgleich zu den anderen Geräten. Es gilt immer der jüngere Stand als
 * Ganzes: Die Reihenfolge vom einen und die Stelle vom anderen Gerät ergäben
 * zusammen Unsinn. Reine Rechnung, das Lesen und Schreiben macht ui/stellen.js.
 */

export const KARTEIKARTEN = "kk:karteikarten:";
export const RUNDEN = "kk:abrufRunden";
export const ZULETZT = "kk:zuletztStapel";
export const ABITUR = "kk:abitur";
export const VORSCHLAG = "kk:vorschlagWeg:";
/** Kennung → { zeit }, für jede Antwort ein eigener Eintrag im Bestand. */
export const HALBJAHRE = "kk:halbjahre";

const alsListe = (w) => (Array.isArray(w) ? w.filter(Boolean) : []);

/* Stände von vor dem 22.12.2026 kennen nur ihren Lerntag. Zeit 0 heißt: bloß
   geöffnet, noch nichts getan. */
const standZeit = (s) => (Number.isFinite(s.zeit) ? s.zeit : Date.parse(s.lerntag + "T12:00:00") || 0);

/** Aus dem Gerätespeicher: Kennung → { inhalt, zeit }. `lies(schluessel)` gibt den Wert. */
export function stellenImGeraet(schluessel, lies) {
  const da = new Map();
  for (const s of schluessel) {
    if (s.startsWith(KARTEIKARTEN)) {
      const inhalt = lies(s);
      if (inhalt) da.set("karteikarten:" + s.slice(KARTEIKARTEN.length), { inhalt, zeit: standZeit(inhalt) });
    } else if (s.startsWith(VORSCHLAG)) {
      const inhalt = lies(s);
      if (inhalt) da.set("vorschlag:" + s.slice(VORSCHLAG.length), { inhalt, zeit: inhalt.zeit || 0 });
    } else if (s === RUNDEN) {
      for (const r of alsListe(lies(s))) if (r.id) da.set("runde:" + r.id, { inhalt: r, zeit: r.zeit || 0 });
    } else if (s === ZULETZT) {
      for (const z of alsListe(lies(s))) if (z.setId) da.set("zuletzt:" + z.setId, { inhalt: z, zeit: z.zeit || 0 });
    } else if (s === ABITUR) {
      const inhalt = lies(s);
      if (inhalt) da.set("abitur", { inhalt, zeit: inhalt.zeit || 0 });
    } else if (s === HALBJAHRE) {
      for (const [id, inhalt] of Object.entries(lies(s) || {})) if (id.startsWith("halbjahr:") && inhalt) da.set(id, { inhalt, zeit: inhalt.zeit || 0 });
    }
  }
  return da;
}

/**
 * Was vom Bestand ins Gerät übernommen wird und was umgekehrt noch fehlt.
 * `eintraege`: Sätze der Ablage `stellen`, samt Grabsteinen.
 * → { setzen: [{ id, inhalt }], entfernen: [id], fehlen: [{ id, inhalt, zeit }] }
 */
export function stellenVergleich(imGeraet, eintraege) {
  const setzen = [], entfernen = [];
  const bekannt = new Set();
  for (const e of eintraege) {
    bekannt.add(e.id);
    const hier = imGeraet.get(e.id);
    if (e.deleted) {
      if (hier && hier.zeit <= (e.updatedAt || 0)) entfernen.push(e.id);
    } else if (e.inhalt && typeof e.inhalt === "object" && (!hier || hier.zeit < (e.zeit || 0)))
      setzen.push({ id: e.id, inhalt: e.inhalt });
  }
  const fehlen = [...imGeraet].filter(([id, w]) => !bekannt.has(id) && w.zeit > 0).map(([id, w]) => ({ id, ...w }));
  return { setzen, entfernen, fehlen };
}

/** Der Satz für die Ablage; `inhalt: null` heißt vorbei. */
export const stellenSatz = ({ id, inhalt, zeit }) => ({
  id, inhalt: inhalt || null, zeit, updatedAt: zeit, deleted: !inhalt,
});

/** Gleicher Stand, wenn man die Uhrzeit außer Acht lässt? Dann ist es keiner Rede wert. */
export function gleicheStelle(a, b) {
  if (!a || !b) return false;
  const ohne = (x) => JSON.stringify({ ...x, zeit: 0, lerntag: "" });
  return ohne(a) === ohne(b);
}
