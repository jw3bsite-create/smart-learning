/*
 * Wie viele Karten eine Runde hat: 5, 10, 20 oder alles, was noch dran ist.
 * Runden messen sich an der Kartenmenge, nie an der Zeit. Die Kennungen
 * stehen in gespeicherten Einstellungen und bleiben, wie sie sind.
 */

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

/** Für die Einstellungen: „5 Karten“ … „alle fälligen“. */
export const mengeName = (id) => {
  const m = MENGEN.find((x) => x.id === id) || MENGEN[1];
  return Number.isFinite(m.zahl) ? m.zahl + " Karten" : "Alle fälligen";
};
