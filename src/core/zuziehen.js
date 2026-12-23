/*
 * Etwas nach unten zuziehen: ein Fach, einen Stapel, ein Blatt. Hier steht
 * nur die Rechnung (Regel 258); gezogen wird in ui/zuziehen.js.
 */

const BEGINNT_AB = 8;          // Punkte nach unten, bis es ein Zug ist
const HAELFTE = 240;           // weiter muss auch eine ganze Seite nicht
const AUSLAUF = 500;           // ms: So weit trüge der Schwung noch, liefe es einfach aus
const STILL = 90;              // ms ohne Bewegung: Der Schwung ist verflogen
const GLATT = 25;              // ms, über die das Tempo gemittelt wird
const RUNDUNG = 36;

/** `hinauf`: Es darf auch gegen den oberen Rand gezogen werden, der dann nachgibt. */
export const zugAuf = (x, y, zeit, hinauf = false) => ({ x, y, letztes: y, zeit, weg: 0, tempo: 0, zieht: false, hinauf });

/** Der Finger ist weiter: `"wartet"`, `"zieht"` (dann gilt `z.weg`, über dem Rand unter 0) oder `"nein"`, es ist keiner. */
export function zugFolgt(z, x, y, zeit) {
  if (!z.zieht) {
    const dx = Math.abs(x - z.x), dy = y - z.y;
    if ((dy < -4 && !z.hinauf) || dx > Math.abs(dy) + 4) return "nein";
    if (Math.abs(dy) < BEGINNT_AB) return "wartet";
    z.zieht = true;
    z.y += Math.sign(dy) * BEGINNT_AB;         // sonst spränge es um den Anlauf
  }
  /* Geglättet über die Zeit, nicht je Meldung: Im Stromsparmodus kommen nur halb so viele. */
  const dauer = Math.max(1, zeit - z.zeit), neu = 1 - Math.exp(-dauer / GLATT);
  z.tempo += neu * ((y - z.letztes) / dauer - z.tempo);
  z.letztes = y; z.zeit = zeit;
  z.weg = y - z.y;
  return "zieht";
}

/** So schnell war der Finger beim Loslassen. Hielt er vorher still, ist der Schwung verflogen. */
export const tempoAmEnde = (z, zeit) => (zeit - z.zeit > STILL ? 0 : z.tempo);

/**
 * Losgelassen: Geht es zu? Es zählt, wohin der Finger wollte, nicht nur, wo er
 * war: über die halbe Höhe hinaus oder nicht. `hoch` ist die Höhe des Ganzen.
 */
export const gehtZu = (z, zeit, hoch = Infinity) =>
  z.weg > 0 && z.weg + tempoAmEnde(z, zeit) * AUSLAUF > Math.min(HAELFTE, hoch / 2);

/** So rund sind die Ecken dabei. */
export const ecken = (weg) => Math.min(RUNDUNG, Math.max(0, weg / 2));
