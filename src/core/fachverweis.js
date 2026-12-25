/*
 * Fächer, die in einem anderen aufgegangen sind (faecherzusammen.js).
 *
 * Das alte Fach bleibt als Grabstein mit `vereintMit`. Grabsteine verschwinden
 * nach 60 Tagen, die Antworten von damals nennen das alte Fach aber für immer
 * (Regel 3). Darum steht die alte Kennung auch am neuen Fach, in `frueher`.
 */

import { gleich } from "./feldzeit.js";
import { klausurenVon } from "./klausuren.js";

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

/** Dem Verweis nach bis zum Ende. Zeigen Grabsteine im Kreis aufeinander, kommt `f` selbst heraus. */
function ende(f, von) {
  const gesehen = new Set();
  let x = f;
  while (x?.deleted && x.vereintMit && !gesehen.has(x.id)) { gesehen.add(x.id); x = von(x.vereintMit); }
  return x;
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
 * Namen und Stoff kommen zusammen. → { klausuren, ersetzt: alte → neue Kennung }
 */
export function klausurenVereinen(ziel, quelle) {
  const klausuren = klausurenVon(ziel).map((k) => ({ ...k })), ersetzt = new Map();
  for (const k of klausurenVon(quelle)) {
    const da = klausuren.find((x) => tag(x) && tag(x) === tag(k));
    if (!da) {
      const id = klausuren.some((x) => x.id === k.id) ? k.id + "-" + quelle.id : k.id;
      klausuren.push({ ...k, id });
      if (id !== k.id) ersetzt.set(k.id, id);
      continue;
    }
    ersetzt.set(k.id, da.id);
    Object.assign(da, { ordnerIds: stoffZusammen(da, k, "ordnerIds"), stapelIds: stoffZusammen(da, k, "stapelIds"),
      name: da.name.trim().toLowerCase() === k.name.trim().toLowerCase() || !k.name.trim() ? da.name : [da.name, k.name].filter((x) => x.trim()).join(", ") });
  }
  return { klausuren, ersetzt };
}

/**
 * Für den Abgleich: was ein anderes Gerät noch am alten Fach getan hat.
 *
 *   - Dort noch bearbeitet, lebte das alte Fach wieder auf („gelöscht hier,
 *     bearbeitet dort“). Es bleibt zusammengelegt; eine neue oder verlegte
 *     Klausur zieht um. `umgezogen` hält fest, welche schon drüben sind.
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
    const f = von(id), ziel = f.vereintMit && ende({ ...f, deleted: true }, von);
    if (!ziel || ziel.deleted || ziel.id === id) continue;
    const dazu = klausurenVon(f).filter((k) => !(f.umgezogen || []).some((u) => gleich(u, k)));
    const frueher = [...new Set([...(ziel.frueher || []), id])];
    if (dazu.length || !gleich(frueher, ziel.frueher)) aendern(ziel, { frueher,
      ...(dazu.length ? { klausuren: [...klausurenVon(ziel).filter((k) => !dazu.some((d) => d.id === k.id)), ...dazu] } : {}) });
    if (!f.deleted || dazu.length) aendern(f, { deleted: true, umgezogen: klausurenVon(f) });
  }
  return [...neu].map(von);
}
