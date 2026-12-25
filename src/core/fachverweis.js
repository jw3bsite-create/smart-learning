/*
 * Fächer, die in einem anderen aufgegangen sind (faecherzusammen.js).
 *
 * Das alte Fach bleibt als Grabstein mit `vereintMit`. Grabsteine verschwinden
 * nach 60 Tagen, die Antworten von damals nennen das alte Fach aber für immer
 * (Regel 3). Darum steht die alte Kennung auch am neuen Fach, in `frueher`.
 */

import { gleich } from "./feldzeit.js";
import { klausurenVon } from "./klausuren.js";
import { STUECKE, WIEDER_DA, ende, standVon, stueckeOrdnen, wiederIn, fehltIm } from "./stuecke.js";

/** Alte Kennung → das Fach, das heute gilt. `faecher` mit oder ohne Grabsteine. */
export function fachWohin(faecher) {
  const nach = new Map(faecher.map((f) => [f.id, f])), wohin = new Map();
  for (const f of faecher) {
    const ziel = f.deleted && ende(f, (id) => nach.get(id));
    if (ziel && !ziel.deleted) wohin.set(f.id, ziel.id);
    if (!f.deleted) for (const alt of f.frueher || []) if (!wohin.has(alt) && (!nach.has(alt) || nach.get(alt).deleted)) wohin.set(alt, f.id);
  }
  return wohin;
}

/** Was mit einem Fach gelöscht wird (`geloeschtMit`, stuecke.js). `saetze` mit Grabsteinen. */
export function geloeschtMit(ablage, saetze, satz) {
  const nach = new Map(saetze.map((s) => [s.id, s]));
  return [...new Set([...(satz.frueher || []), ...(satz[STUECKE[ablage][0]] || []).map((x) => x.id),
    ...saetze.filter((s) => s.id !== satz.id && s.deleted && s.vereintMit && ende(s, (id) => nach.get(id))?.id === satz.id).map((s) => s.id)])];
}

const gemerkt = new WeakMap();
/** Einträge mit dem Fach, das heute gilt. Nur zum Lesen: Gespeichert bleibt jede Antwort, wie sie ist. */
export function mitHeutigemFach(liste, wohin) {
  if (!wohin.size) return liste;
  return liste.map((r) => {
    const subjectId = wohin.get(r.subjectId);
    if (!subjectId) return r;
    if (gemerkt.get(r)?.subjectId !== subjectId) gemerkt.set(r, { ...r, subjectId });
    return gemerkt.get(r);
  });
}

/* Als ganzes Fach gilt eine Klausur, der nichts Einzelnes zugeordnet ist (klausuren.js). */
const stoffZusammen = (a, b, feld) => {
  const ganz = (k) => !k.ordnerIds?.length && !k.stapelIds?.length;
  return ganz(a) || ganz(b) ? [] : [...new Set([...(a[feld] || []), ...(b[feld] || [])])];
};
const tag = (k) => (Number.isFinite(k.datum) ? new Date(k.datum).toDateString() : null);

/**
 * Die Klausuren zweier Fächer in einer Liste. Am selben Tag ist es dieselbe:
 * Namen und Stoff kommen zusammen, `mit` nennt, was darin aufging.
 * → { klausuren, ersetzt: alte → neue Kennung }
 */
export function klausurenVereinen(ziel, quelle) {
  const weg = "klausurenWeg", dort = { [weg]: quelle[weg] };
  const klausuren = klausurenVon(ziel).map((k) => ({ ...wiederIn(dort, weg, k) })), ersetzt = new Map();
  for (const k of klausurenVon(quelle)) {
    const da = klausuren.find((x) => x.id === k.id || (tag(x) && tag(x) === tag(k)));
    if (!da) { klausuren.push({ ...wiederIn(ziel, weg, k) }); continue; }
    if (da.id === k.id) { if (standVon(k) > standVon(da)) Object.assign(da, k); continue; }
    ersetzt.set(k.id, da.id);
    Object.assign(da, { ordnerIds: stoffZusammen(da, k, "ordnerIds"), stapelIds: stoffZusammen(da, k, "stapelIds"),
      name: da.name.trim().toLowerCase() === k.name.trim().toLowerCase() || !k.name.trim() ? da.name : [da.name, k.name].filter((x) => x.trim()).join(", "),
      mit: { ...da.mit, ...k.mit, [k.id]: standVon(k) },
      /* Jünger als beide, aber älter als jede Änderung von Hand. */
      geaendert: Math.max(standVon(da), standVon(k)) + 1 });
  }
  return { klausuren, ersetzt };
}

/** Was am alten Fach neu oder jünger ist, und was dort gelöscht wurde. → Änderungen am neuen, leer wenn keine */
function klausurenNachziehen(ziel, quelle) {
  const liste = klausurenVon(ziel), weg = {};
  const bleibt = liste.filter((k) => { const t = quelle.klausurenWeg?.[k.id]; if (!(t >= standVon(k))) return true; weg[k.id] = t; return false; });
  const kommt = klausurenVon(quelle).filter((k) => {
    const da = liste.find((x) => x.id === k.id);
    if (da) return standVon(k) > standVon(da);
    return !(ziel.klausurenWeg?.[k.id] >= standVon(k)) && !liste.some((x) => x.mit?.[k.id] >= standVon(k));
  });
  if (!kommt.length && !Object.keys(weg).length) return {};
  return { klausuren: [...bleibt.filter((k) => !kommt.some((x) => x.id === k.id)), ...kommt.map((k) => wiederIn(ziel, "klausurenWeg", k))],
    ...(Object.keys(weg).length ? { klausurenWeg: { ...ziel.klausurenWeg, ...weg } } : {}) };
}

/**
 * Für den Abgleich: was ein anderes Gerät noch am alten Fach getan hat.
 *
 *   - Steht eine Klausur des alten Fachs nicht im neuen, kommt sie hinein,
 *     außer sie wurde dort gelöscht: Eine Änderung am neuen Fach kann die
 *     Liste mitgebracht haben, die es vor dem Zusammenlegen hatte.
 *   - Hat es das andere Gerät inzwischen gelöscht, lebt es wieder auf.
 *   - Beide Geräte legten ohne Netz zusammen, in verschiedener Richtung: Dann
 *     zeigen die Grabsteine im Kreis. Es lebt das mit der kleineren Kennung,
 *     so einigen sich die Geräte ohne Absprache.
 * → die zu schreibenden Fächer
 */
export function verweiseRichten(faecher, jetzt = Date.now()) {
  const jetzige = new Map(faecher.map((f) => [f.id, f])), neu = new Set();
  const von = (id) => jetzige.get(id);
  const aendern = (f, was) => { jetzige.set(f.id, { ...f, ...was, updatedAt: jetzt }); neu.add(f.id); };
  for (const { id } of faecher) {
    const f = von(id);
    if (f.deleted && f.vereintMit && ende(f, von) === f) {
      const kreis = [id];
      for (let x = von(f.vereintMit); x.id !== id; x = von(x.vereintMit)) kreis.push(x.id);
      aendern(von(kreis.sort()[0]), { deleted: false, vereintMit: undefined });
    }
  }
  for (const { id } of faecher) {
    const f = von(id), ziel = f.deleted && f.vereintMit && ende(f, von);
    if (!ziel || ziel.id === id || (ziel.deleted && !fehltIm(ziel, f, "subjects"))) continue;
    const dazu = klausurenNachziehen(ziel, f), frueher = [...new Set([...(ziel.frueher || []), id])];
    if (ziel.deleted) aendern(ziel, { ...WIEDER_DA, frueher, ...dazu });
    else if (dazu.klausuren || !gleich(frueher, ziel.frueher)) aendern(ziel, { frueher, ...dazu });
  }
  for (const f of stueckeOrdnen([...jetzige.values()], "subjects", jetzt)) aendern(f, f);
  return [...neu].map(von);
}
