/*
 * Meteor als Rechnung: Begriffe sinken, die richtige Antwort hält sie auf.
 * Ohne Oberfläche und ohne Uhr; die Zeit kommt von außen.
 *
 * Ein Brocken: { id, karte, richtung, frage, antwort, bild, spur (0 links,
 * 1 rechts), y }, `y` in Prozent der Höhe, 100 ist der Grund.
 */

import { pruefe } from "./text.js";

export const LEBEN = 3;
export const OBEN = -6;
export const GRUND = 100;

export const meteorBeginnen = () => ({ brocken: [], leben: LEBEN, punkte: 0, stufe: 1, treffer: 0, wurfAb: 0, gezaehlt: 0, aus: false });

/** Prozent der Höhe je Millisekunde. */
export const tempo = (stufe) => 0.011 + 0.0045 * (stufe - 1);
export const hoechstens = (stufe) => Math.min(3, 1 + Math.floor(stufe / 3));
const pause = (stufe) => Math.max(900, 2600 - stufe * 160);

/** Die Spur, in der oben am meisten Platz ist. */
function freieSpur(brocken, zufall) {
  const oben = [0, 1].map((s) => Math.min(Infinity, ...brocken.filter((b) => b.spur === s).map((b) => b.y)));
  return oben[0] === oben[1] ? (zufall() < 0.5 ? 0 : 1) : oben[0] > oben[1] ? 0 : 1;
}

/**
 * Einen Augenblick weiter. `wurf(vergeben)` liefert die nächste Karte als
 * { karte, richtung, frage, antwort, bild } oder null; `vergeben` sind die
 * Kennungen der Karten, die gerade sinken.
 */
export function sinken(stand, { dt, jetzt, wurf, zufall = Math.random }) {
  if (stand.aus) return { stand, gefallen: [] };
  const alle = stand.brocken.map((b) => ({ ...b, y: b.y + tempo(stand.stufe) * dt }));
  const gefallen = alle.filter((b) => b.y >= GRUND);
  const brocken = alle.filter((b) => b.y < GRUND);
  const leben = Math.max(0, stand.leben - gefallen.length);
  const neu = { ...stand, brocken, leben, aus: leben === 0 };
  if (!neu.aus && brocken.length < hoechstens(stand.stufe) && jetzt >= stand.wurfAb) {
    const was = wurf(new Set(brocken.map((b) => b.karte.id)));
    neu.wurfAb = jetzt + pause(stand.stufe);
    if (was) {
      neu.gezaehlt = stand.gezaehlt + 1;
      neu.brocken = [...brocken, { ...was, id: neu.gezaehlt, spur: freieSpur(brocken, zufall), y: OBEN }];
    }
  }
  return { stand: neu, gefallen };
}

/** Eine Antwort trifft den tiefsten Brocken, zu dem sie passt. */
export function abwehren(stand, eingabe, regeln = {}) {
  const getroffen = [...stand.brocken].sort((a, b) => b.y - a.y).find((b) => pruefe(eingabe, b.antwort, regeln).status !== "falsch") || null;
  if (!getroffen) return { stand: { ...stand, punkte: Math.max(0, stand.punkte - 5) }, getroffen, gewinn: 0 };
  const gewinn = Math.round(100 * (1 - Math.max(0, getroffen.y) / GRUND)) + stand.stufe * 10;
  const treffer = stand.treffer + 1;
  return { getroffen, gewinn, stand: { ...stand, treffer, punkte: stand.punkte + gewinn, stufe: treffer % 5 === 0 ? stand.stufe + 1 : stand.stufe,
    brocken: stand.brocken.filter((b) => b !== getroffen) } };
}
