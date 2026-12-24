/*
 * Zeit je Fach: teilt die Zeitblöcke (lernzeit.js) auf die Fächer auf. Nur für
 * die Anzeige, gespeichert bleibt jeder Block, wie er ist.
 *
 * Ein Block aus einem Stapel gehört ganz zu dessen Fach. Eine Runde über alle
 * Fächer kennt keins, dort sagen es die Antworten:
 *
 *   - Die Zeit bis zu einer Antwort zählt zum Fach ihrer Karte, die erste ab
 *     dem Beginn des Blocks.
 *   - Nach der letzten Antwort bleibt ein Rest. Stand die nächste Karte schon
 *     da, zählt er zu ihr. Sonst gehört er zum Fach, in dem die Runde lief,
 *     und in einer gemischten Runde allen beteiligten im Verhältnis ihrer Zeit.
 *   - Ist dieser Rest länger als die längste Denkpause (`LEERLAUF`) oder fiel
 *     gar keine Antwort, lässt sich nichts sicher sagen: `GEMISCHT`.
 *
 * Beim Erklären steht eine gesicherte Fassung für die Antwort, bei Prüfungen
 * die Abgabe; beide tragen ihr Fach selbst. Aufgeteilt werden immer die ganzen
 * Sekunden des Blocks: Zusammen ergeben die Fächer genau die Gesamtzeit.
 */

import { LEERLAUF, addiere, fachOderKeins, gueltig, leer } from "./lernzeit.js";
import { aufteilen } from "./util.js";

/** Unter dieser Kennung steht die Zeit aller Fächer, die es nicht mehr gibt. */
export const GELOESCHT = "geloescht";
/** … und unter dieser, was sich keinem Fach sicher zuordnen lässt. */
export const GEMISCHT = "gemischt";

const TAG = 86400000;
/* Zwischen der letzten Regung und dem Verbuchen liegt das Loslassen. */
const NACHLAUF = 3000;

const nachZeit = (a, b) => a.zeit - b.zeit;
/** Seit wann das da war, was hier fertig wurde. */
const seit = (s) => s.seit ?? s.zeit - Math.max(s.antwortzeit || 0, NACHLAUF);
/* Länger als einen Tag sitzt niemand an derselben Sache. */
const innerhalb = (beginn, zeit) => Math.max(beginn || 0, zeit - TAG);

/** Wann woran etwas fertig wurde, je Art der Zeit geordnet. Einmal gerechnet, für jeden Zeitraum dasselbe. */
export function zeitspuren({ reviews = [], erklaerungen = [], pruefungen = [] } = {}) {
  return {
    antworten: reviews.filter((r) => r && !r.deleted && r.zeit > 0).sort(nachZeit),
    erklaeren: erklaerungen.flatMap(({ subjectId, setId, createdAt, fassungen = [] }) => fassungen.map((f, i) =>
      ({ zeit: f.zeit, seit: innerhalb(i ? fassungen[i - 1].zeit : createdAt, f.zeit), subjectId, setId }))).sort(nachZeit),
    pruefung: pruefungen.filter((p) => p.begonnen && p.abgegeben)
      .map((p) => ({ zeit: p.abgegeben, seit: innerhalb(p.begonnen, p.abgegeben), subjectId: p.subjectId })).sort(nachZeit),
    tutor: [],
  };
}

/** Die erste Stelle ab `zeit`. */
function stelleAb(spur, zeit) {
  let von = 0, bis = spur.length;
  while (von < bis) {
    const mitte = (von + bis) >> 1;
    if (spur[mitte].zeit < zeit) von = mitte + 1; else bis = mitte;
  }
  return von;
}

/** Die Fächer eines Blocks mit ihrer Zeit in Millisekunden. */
function anteile(block, spur, fachFuer) {
  if (block.setId) return new Map([[fachFuer(block), 1]]);
  const ende = block.ende ?? block.beginn + (block.sekunden || 0) * 1000;
  const zeiten = new Map(), dazu = (fach, ms) => zeiten.set(fach, (zeiten.get(fach) || 0) + ms);
  let ab = block.beginn, i = stelleAb(spur, ab);
  for (; i < spur.length && spur[i].zeit <= ende; i += 1) {
    dazu(fachFuer(spur[i]), spur[i].zeit - ab);
    ab = spur[i].zeit;
  }
  const rest = ende - ab;
  if (spur[i] && seit(spur[i]) <= ende) dazu(fachFuer(spur[i]), rest);
  else if (fachOderKeins(block.subjectId)) dazu(fachFuer(block), rest);
  else if (!zeiten.size || rest > LEERLAUF) dazu(GEMISCHT, rest);
  return zeiten;
}

/**
 * Je Fach im Zeitraum `{ subjectId, lernen, erstellen }` in Sekunden, das meiste
 * Lernen zuerst: So lang ist auch der Balken, und Karten schreiben ist kein
 * Lernen. Stapel ohne Fach stehen unter `null`. Mit `gibtEs` kommen gelöschte
 * Fächer in eine Zeile, `anzahl` sagt, wie viele.
 *
 *   spuren    aus `zeitspuren`
 *   stapelVon Stapel zur Kennung, `setVon` der Stapel, in dem eine Karte heute
 *             liegt: Es gilt das Fach von heute und nur, wenn es keins mehr
 *             gibt, das damals gespeicherte.
 */
export function jeFach(bloecke, von = -Infinity, bis = Infinity, { gibtEs = null, spuren = zeitspuren(), stapelVon = () => null, setVon = () => null } = {}) {
  const weg = new Set();
  const fachFuer = ({ cardId, setId, subjectId }) => {
    const fach = stapelVon((cardId && setVon(cardId)) || setId)?.subjectId || fachOderKeins(subjectId);
    if (!fach) return setId ? null : GEMISCHT;
    if (!gibtEs || gibtEs(fach)) return fach;
    weg.add(fach);
    return GELOESCHT;
  };
  const zeilen = new Map();
  for (const b of bloecke) {
    if (!gueltig(b) || b.beginn < von || b.beginn >= bis) continue;
    const zeiten = anteile(b, spuren[b.bereich] || spuren.antworten, fachFuer);
    const sekunden = aufteilen(b.sekunden || 0, [...zeiten.values()]);
    [...zeiten.keys()].forEach((fach, i) => {
      if (!zeilen.has(fach)) zeilen.set(fach, { subjectId: fach, ...leer() });
      addiere(zeilen.get(fach), { art: b.art, sekunden: sekunden[i] });
    });
  }
  if (weg.size) zeilen.get(GELOESCHT).anzahl = weg.size;
  return [...zeilen.values()].filter((z) => z.lernen || z.erstellen)
    .sort((x, y) => y.lernen - x.lernen || y.erstellen - x.erstellen);
}
