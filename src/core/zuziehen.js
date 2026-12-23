/*
 * Etwas nach unten zuziehen: ein Fach, einen Stapel, ein Blatt. Hier steht
 * nur die Rechnung (Regel 258); gezogen wird in ui/zuziehen.js.
 */

const BEGINNT_AB = 8;          // Punkte nach unten, bis es ein Zug ist
/** Ab diesem Weg geht es zu, auch ohne Schwung. */
export const ZU_AB = 90;
const SCHWUNG = 0.45;          // Punkte je Millisekunde
const STILL = 90;              // ms ohne Bewegung: Der Schwung ist verflogen
const GLATT = 25;              // ms, über die das Tempo gemittelt wird
const RUNDUNG = 36;

export const zugAuf = (x, y, zeit) => ({ x, y, letztes: y, zeit, weg: 0, tempo: 0, zieht: false });

/** Der Finger ist weiter: `"wartet"`, `"zieht"` (dann gilt `z.weg`) oder `"nein"`, es ist keiner. */
export function zugFolgt(z, x, y, zeit) {
  if (!z.zieht) {
    const dx = Math.abs(x - z.x), dy = y - z.y;
    if (dy < -4 || dx > Math.abs(dy) + 4) return "nein";
    if (dy < BEGINNT_AB) return "wartet";
    z.zieht = true;
    z.y += BEGINNT_AB;         // sonst spränge es um den Anlauf
  }
  /* Geglättet über die Zeit, nicht je Meldung: Im Stromsparmodus kommen nur halb so viele. */
  const dauer = Math.max(1, zeit - z.zeit), neu = 1 - Math.exp(-dauer / GLATT);
  z.tempo += neu * ((y - z.letztes) / dauer - z.tempo);
  z.letztes = y; z.zeit = zeit;
  z.weg = Math.max(0, y - z.y);
  return "zieht";
}

/** Losgelassen: Geht es zu? Weit genug oder mit Schwung, aber nicht, wenn der Finger schon wieder hochwill. */
export function gehtZu(z, zeit) {
  const tempo = zeit - z.zeit > STILL ? 0 : z.tempo;
  return tempo > -SCHWUNG && (z.weg > ZU_AB || tempo > SCHWUNG);
}

/** So rund sind die Ecken dabei. */
export const ecken = (weg) => Math.min(RUNDUNG, weg / 2);
