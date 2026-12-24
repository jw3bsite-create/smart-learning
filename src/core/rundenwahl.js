/*
 * Wie viele Karten eine Runde hat: 5, 10, 20 oder alles, was noch dran ist.
 * Runden messen sich an der Kartenmenge, nie an der Zeit. Die Kennungen
 * stehen in gespeicherten Einstellungen und bleiben, wie sie sind.
 */

import { dranText, heuteAnstehend } from "./warteschlange.js";
import { lageSatz } from "./faecherseite.js";

export const MENGEN = [
  { id: "klein", zahl: 5 }, { id: "mittel", zahl: 10 }, { id: "gross", zahl: 20 }, { id: "frei", zahl: Infinity },
];
export const VORGABE_MENGE = "klein";

/** Die Zahl zu einer Kennung; „alle“ als große, aber endliche Zahl. */
export function umfangVon(id) {
  const z = (MENGEN.find((m) => m.id === id) || MENGEN[1]).zahl;
  return Number.isFinite(z) ? z : 100000;
}

/** Was zur Wahl steht, wenn `offen` Karten da sind: zu große Mengen fallen weg, und was nicht über `schon` hinausgeht. */
export function mengenFuer(offen, schon = 0) {
  const wahl = MENGEN.filter((m) => m.zahl > schon && m.zahl < offen).map((m) => ({ ...m, name: String(m.zahl) }));
  return [...wahl, { id: "frei", zahl: offen, name: offen === 1 ? "Eine" : "Alle " + offen }];
}

/**
 * Was im Blatt „Wie viele Karten?“ steht. `offen` ist die Zählung aus dem
 * Datenspeicher, `gewaehlt` die Fächer (leer: alle), der Rest wie für
 * `heuteAnstehend`. Ergebnis `{ jeFach: [{ fach, offen }], zahl, satz }`.
 *
 * `zahl` ist, was die Runde dann bringt. Über mehrere Fächer wird sie neu
 * gezählt und nicht zusammengerechnet: Mit einem gemeinsamen Tageslimit für
 * neue Karten ergäben die Fächer einzeln mehr. Im Rückstand nimmt „Alles“ nur
 * die Tagesportion.
 */
export function rundenStand({ faecher, offen, gewaehlt = [], ...daten }) {
  const zaehlen = (mehr) => heuteAnstehend({ ...daten, faecherVon: () => faecher, ...mehr });
  const dran = gewaehlt.length ? zaehlen({ faecherIds: gewaehlt }) : offen;
  const portion = !gewaehlt.length && offen.portion && offen.heute > 0;
  return {
    jeFach: faecher.map((fach) => ({ fach, offen: zaehlen({ fach }).gesamt })).filter((x) => x.offen > 0),
    zahl: portion ? offen.heute : dran.gesamt,
    satz: dranText(dran) + (portion ? ". " + lageSatz(offen) : ""),
  };
}

/** Für die Einstellungen: „5 Karten“ … „Alle von heute“. */
export const mengeName = (id) => {
  const m = MENGEN.find((x) => x.id === id) || MENGEN[1];
  return Number.isFinite(m.zahl) ? m.zahl + " Karten" : "Alle von heute";
};
