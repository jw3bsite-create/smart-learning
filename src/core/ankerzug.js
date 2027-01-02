/*
 * Wie Anker und Wort auf „Abrufen“ in der Seitenleiste der Maus nachgeben
 * (gezeichnet in ui/ankerzug.js, Regel 291).
 *
 * Es sind zwei getrennte Federn: Das Wort geht voran, der Anker kommt etwas
 * später und weniger weit nach. Als ein Stück bewegt wirkte es stumpf
 * verbunden. Gedrückt tauschen sie die Rollen: Der Anker schwingt und folgt der
 * Maus stärker, das Wort weicht ihm aus. Die Zahlen stammen aus der Vorlage des
 * Nutzers vom 2.1.2027; schon etwas mehr Schwung, und der Anker zappelt.
 */

/** So nah muss die Maus dem Knopf kommen, damit er sie spürt. */
export const NAEHE = 24;
/** Wie weit es höchstens geht, in Punkten, und der Anker in Grad. */
export const WORT_WEG = [2.5, 2], ANKER_WEG = [1.7, 1.4], GRAD = 4, GRAD_FEST = 5.5;
const SCHRITT = 0.004;

const feder = (k, c) => ({ k, c, x: 0, vx: 0, zx: 0, y: 0, vy: 0, zy: 0 });
const grenze = (wert, weit) => Math.max(-weit, Math.min(weit, wert));

/** `pendelt: false` für den Blitz: Er hängt an nichts. */
export const neuerZug = (pendelt = true) => ({ pendelt, fest: false, weit: GRAD, x: 0, v: 0, neigt: 0, lehnt: 0, wort: feder(190, 27), anker: feder(70, 15) });

/** Ein Stoß: beim Drücken (`-27`) und nach dem Klick (`-24`). */
export function zugStoss(z, v, dazu = false) { if (z.pendelt) z.v = dazu ? z.v + v : v; }

/**
 * Wohin es jetzt ziehen soll. `maus` ist ihr Abstand von der Mitte des Knopfs
 * samt dessen Maßen, oder null, wenn sie fort ist. `ruck` ist ihr letzter
 * Schritt zur Seite: Er stößt den Anker eine Spur an.
 */
export function zugZiel(z, maus, ruck = 0) {
  let kraft = 0, ax = 0, ay = 0;
  if (maus) {
    const { x, y, breite, hoehe } = maus;
    kraft = Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(x) - breite / 2), Math.max(0, Math.abs(y) - hoehe / 2)) / NAEHE);
    ax = grenze(x / (breite / 2), 1); ay = grenze(y / (hoehe / 2), 1);
  }
  z.anker.zx = ax * kraft; z.anker.zy = ay * kraft;
  if (!z.fest || !z.pendelt) { z.wort.zx = ax * kraft; z.wort.zy = ay * kraft; }
  if (!z.pendelt) return;
  z.neigt = -ax * kraft * (z.fest ? 3 : 2.2) || 0;
  const hub = z.fest ? 1.4 : 0.5;
  if (kraft === 1) z.v += grenze(-ruck * hub * 0.1, hub);
}

/** Rechnet um `sekunden` weiter. → ob alles ruht */
export function zugLauf(z, sekunden) {
  for (let rest = Math.min(0.05, sekunden); rest > 0; rest -= SCHRITT) {
    const d = Math.min(rest, SCHRITT);
    if (z.fest && z.pendelt) {
      /* So weit steht der Anker zur Seite. Nach rechts schiebt er das Wort, nach links rückt es nur wenig nach. */
      const seite = -(z.x + z.lehnt) * 0.66;
      z.wort.zx = (seite > 0 ? 1.4 : 0.4) * seite / WORT_WEG[0]; z.wort.zy = 0.3;
    }
    /* Auch die Grenze wandert, sonst spränge der Anker beim Loslassen. */
    z.weit += ((z.fest ? GRAD_FEST : GRAD) - z.weit) * 6 * d;
    z.v += (-34 * z.x - 4.2 * z.v) * d;
    z.x = grenze(z.x + z.v * d, z.weit);
    z.lehnt += (z.neigt - z.lehnt) * 6 * d;
    for (const f of [z.wort, z.anker]) {
      f.vx += (f.k * (f.zx - f.x) - f.c * f.vx) * d; f.x += f.vx * d;
      f.vy += (f.k * (f.zy - f.y) - f.c * f.vy) * d; f.y += f.vy * d;
    }
  }
  let ruht = true;
  if (Math.abs(z.x) < 0.05 && Math.abs(z.v) < 0.3) { z.x = 0; z.v = 0; } else ruht = false;
  if (Math.abs(z.neigt - z.lehnt) < 0.02) z.lehnt = z.neigt; else ruht = false;
  for (const f of [z.wort, z.anker]) {
    if (Math.abs(f.x - f.zx) + Math.abs(f.y - f.zy) < 0.01 && Math.abs(f.vx) + Math.abs(f.vy) < 0.05) Object.assign(f, { x: f.zx, y: f.zy, vx: 0, vy: 0 });
    else ruht = false;
  }
  return ruht;
}

/** Was zu zeichnen ist. → { grad, wort: [x, y], anker: [x, y] } */
export const zugLage = (z) => ({ grad: grenze(z.x + z.lehnt, z.weit),
  wort: [z.wort.x * WORT_WEG[0], z.wort.y * WORT_WEG[1]], anker: [z.anker.x * ANKER_WEG[0], z.anker.y * ANKER_WEG[1]] });
