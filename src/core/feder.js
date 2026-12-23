/*
 * Federn: Was der Finger loslässt, läuft mit seinem Tempo weiter (Regel 263).
 * Hier steht nur die Rechnung. Zeiten in Millisekunden, Tempo in Punkten je
 * Millisekunde.
 */

const BILD = 1000 / 60;
const LAENGSTENS = 1200;

/** So geht etwas zu, zurück, und so schwingt es dabei eine Spur über. */
export const FEDER = {
  zu: { antwort: 380, daempfung: 1 },
  zurueck: { antwort: 420, daempfung: 1 },
  landen: { antwort: 460, daempfung: 1 },
  schwingt: { antwort: 420, daempfung: 0.82 },
};

/** Eine Feder von `von` nach `ziel`, die mit `tempo` beginnt. → (t) => { ort, tempo } */
export function feder(von, ziel, tempo, { antwort, daempfung }) {
  const w = (2 * Math.PI) / antwort, x = von - ziel;
  if (daempfung >= 1) {
    const b = tempo + w * x;
    return (t) => { const e = Math.exp(-w * t); return { ort: ziel + (x + b * t) * e, tempo: (b - w * (x + b * t)) * e }; };
  }
  const g = w * Math.sqrt(1 - daempfung * daempfung), a = daempfung * w, b = (tempo + a * x) / g;
  return (t) => {
    const e = Math.exp(-a * t), c = Math.cos(g * t), s = Math.sin(g * t);
    return { ort: ziel + e * (x * c + b * s), tempo: e * ((b * g - a * x) * c - (x * g + a * b) * s) };
  };
}

/**
 * Die Orte der Feder, Bild für Bild, für eine gleichmäßige Bewegung des
 * Browsers: So läuft sie auch dann glatt, wenn die App gerade rechnet.
 * `hinaus`: Sie endet, sobald das Ziel erreicht ist, und kommt mit Fahrt an.
 */
export function federlauf(von, ziel, tempo = 0, art = FEDER.zurueck, { hinaus = false } = {}) {
  const f = feder(von, hinaus ? ziel + Math.max(24, (ziel - von) * 0.06) : ziel, tempo, art), orte = [von];
  for (let t = BILD; t < LAENGSTENS; t += BILD) {
    const j = f(t);
    if (hinaus ? j.ort >= ziel : Math.abs(j.ort - ziel) < 0.4 && Math.abs(j.tempo) < 0.02) break;
    orte.push(j.ort);
  }
  orte.push(ziel);
  return { orte, dauer: (orte.length - 1) * BILD };
}

/** Wie viel von einem Weg nach jedem Bild noch fehlt: 1, dann immer weniger. */
export const federrest = (art, bilder) => { const f = feder(1, 0, 0, art); return Array.from({ length: bilder }, (_, i) => (i === bilder - 1 ? 0 : f(i * BILD).ort)); };

/** Gummiband: So weit gibt der Rand nach, wenn der Finger um `weg` darüber hinauszieht. */
export const gummi = (weg, hoch) => (weg <= 0 || hoch <= 0 ? 0 : (1 - 1 / ((weg * 0.55) / hoch + 1)) * hoch);

/** Dieselbe Kurve wie `cubic-bezier` im Stilblatt, und `zurueck`: wann sie bei `y` war. */
export function kurve(x1, y1, x2, y2) {
  const f = (p, q, t) => 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + t ** 3;
  const wo = (p, q, wert) => { let a = 0, b = 1; for (let i = 0; i < 26; i += 1) { const m = (a + b) / 2; if (f(p, q, m) < wert) a = m; else b = m; } return (a + b) / 2; };
  const mit = (a1, b1, a2, b2) => (w) => (w <= 0 ? 0 : w >= 1 ? 1 : f(b1, b2, wo(a1, a2, w)));
  return { bei: mit(x1, y1, x2, y2), zurueck: mit(y1, x1, y2, x2) };
}
