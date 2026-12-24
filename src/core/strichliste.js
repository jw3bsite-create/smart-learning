/*
 * Die Lerntage als Strichliste, wie mit dem Stift gezogen: vier Striche, der
 * fünfte quer darüber. Jeder Strich hat seine feste kleine Unregelmäßigkeit
 * nach seiner Nummer, sonst wackelte die Liste bei jedem Zeichnen anders.
 *
 * Gezeichnet werden höchstens vier Bündel, die jüngsten; die Zahl daneben sagt
 * das Ganze. Gezählt wird nicht hier, sondern in core/straehne.js.
 */

export const HOEHE = 32;
const BUENDEL = 4;
const NEIGUNG = [0.9, -0.5, 0.4, 1.2, -0.2, 0.7, -0.9, 0.2, 1, -0.4];
const LAENGE = [0, 1.6, 0.5, -0.6, 1.1, 0, 1.9, 0.3, -0.4, 1.2];
const r = (x) => Math.round(x * 100) / 100;
const weg = (...teile) => teile.map((t) => (typeof t === "number" ? r(t) : t)).join(" ");

/** Ein Strich von oben nach unten, in der Mitte am dicksten. */
function strich(x, i, dicke) {
  const n = NEIGUNG[i % 10], oben = 1.5 + LAENGE[i % 10], unten = HOEHE - 1 + LAENGE[(i + 3) % 10] * 0.6;
  const mitte = (oben + unten) / 2, q = x + n * 0.5 + NEIGUNG[(i + 4) % 10] * 0.7, b = dicke * 0.62;
  return weg("M", x + n - 0.9, oben, "Q", x + n, oben - 1.3, x + n + 0.9, oben, "Q", q + b, mitte, x - n + 0.8, unten,
    "Q", x - n, unten + 1.3, x - n - 0.7, unten, "Q", q - b, mitte, x + n - 0.9, oben, "Z");
}
const quer = (x) => weg("M", x - 33, HOEHE - 8, "Q", x - 34, HOEHE - 6.4, x - 32.3, HOEHE - 6.4, "Q", x - 14, HOEHE / 2 + 2.4, x + 1, 7.6,
  "Q", x + 1.8, 6.2, x, 6.2, "Q", x - 17, HOEHE / 2 - 1.6, x - 33, HOEHE - 8, "Z");

/**
 * `tage`: Länge der Reihe. → { breite, mehr, da, kreuz, offen, letzter }
 *   da       ein Pfad für alle senkrechten Striche bis auf den letzten
 *   kreuz    ein eigener für die queren; in einem gemeinsamen höben sich beide auf, wo sie sich kreuzen
 *   letzter  { d, x, quer } der jüngste Strich, null ohne einen
 *   offen    was dem Bündel noch fehlt (der Querstrich zeigt sich erst, wenn er da ist)
 *   mehr     links geht es weiter, als zu sehen ist
 */
export function strichliste(tage) {
  const n = Math.max(0, Math.floor(tage) || 0);
  const ende = Math.max(1, Math.ceil(n / 5)) * 5, ab = Math.max(0, ende - BUENDEL * 5);
  const da = [], kreuz = [], offen = [];
  let x = 5, letzter = null;
  for (let i = ab; i < ende; i += 1) {
    const schraeg = i % 5 === 4;
    if (i < n) {
      const d = schraeg ? quer(x - 1.5) : strich(x, i, 3.5);
      if (i === n - 1) letzter = { d, x: r(schraeg ? x - 34 : x), quer: schraeg }; else (schraeg ? kreuz : da).push(d);
    } else if (!schraeg) offen.push(strich(x, i, 2.6));
    x += schraeg ? 12 : 7.6;
  }
  return { breite: r(Math.max(40, x - 8)), mehr: ab > 0, da: da.join(""), kreuz: kreuz.join(""), offen: offen.join(""), letzter };
}

/*
 * „Hängend“: gerade Striche, die wie die Karten von einer Leine hängen, der
 * fünfte quer. Am heutigen hängt der Anker. Gezeichnet wird nur, was war,
 * dazu heute; wie oben höchstens vier Bündel.
 */

export const HAENGEND = 40;
const ABSTAND = 10, BUENDELSCHRITT = 52, EIN_BUENDEL = 52;

/**
 * `heute`: Zählt der heutige Tag schon zu den `tage`? Wenn nicht, ist sein
 * Strich der nächste und nur vorgezeichnet. → { breite, mehr, da, letzter }
 *   letzter  { d, x, y, quer, da }: der heutige Strich, der Anker hängt mit dem Ring bei x, y
 */
export function haengend(tage, heute) {
  const n = Math.max(0, Math.floor(tage) || 0), fertig = heute && n > 0;
  const m = fertig ? n : n + 1;
  const ab = Math.max(0, Math.ceil(m / 5) * 5 - BUENDEL * 5);
  const da = [];
  let letzter = null, rechts = 0;
  for (let i = ab; i < m; i += 1) {
    const platz = i % 5, x0 = 8 + Math.floor((i - ab) / 5) * BUENDELSCHRITT, quer = platz === 4;
    const x = quer ? x0 + 40 : x0 + platz * ABSTAND, heutiger = i === m - 1, y = quer ? 13 : 21;
    /* Am heutigen endet die Linie im Strich des Rings, sonst ragte ihr rundes Ende in sein Loch. Vom queren hängt der Anker an einem kurzen Stück senkrecht. */
    const d = quer ? weg("M", x0 - 7, 27, "L", x, 9, ...(heutiger ? ["V", y - 0.4] : [])) : weg("M", x, 1, "V", heutiger ? y - 0.4 : 32);
    if (heutiger) letzter = { d, x, y, quer, da: fertig }; else da.push(d);
    rechts = x;
  }
  return { breite: Math.max(EIN_BUENDEL, rechts + 9), mehr: ab > 0, da: da.join(""), letzter };
}
