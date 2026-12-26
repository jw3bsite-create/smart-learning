/*
 * Das Wasser neben dem ersten Start: Ein Anker hängt darin, und mit jedem
 * Schritt fährt die Ansicht tiefer, vom Fischlein bis zum Anglerfisch. Hier
 * stehen Maße und Bewegung, gezeichnet wird in ui/erststart/Ankerfeld.jsx.
 * Die Werte stammen aus der Vorlage des Nutzers vom 26.12.2026, Fassung
 * „Abtauchen“.
 *
 * Höhen zählen in Feldhöhen, waagerecht in Prozent der Breite, Winkel in Grad.
 * So stimmt alles auch, wenn sich das Fenster mitten in der Fahrt ändert.
 */

import { KALMAR, KALMAR_FELD, QUALLE, QUALLE_FELD, SCHWARM, SCHWARM_FELD, FISCH_FELD, fisch, fischlein } from "./fischbild.js";
import { SCHICHTEN, WASSER } from "./tauchgang.js";

/** So weit fährt die Ansicht je Schritt, und dort hängt der Anker im Bild. */
const FAHRT = 0.62, HAENGT = [0.44, 0.45, 0.46, 0.47, 0.4];
/** Wie tief ein Schritt liegt. Während der Karte zur Probe ist das Feld nicht zu sehen und wartet. */
const STUFE = { willkommen: 0, konto: 0, abi: 1, faecher: 2, karten: 3, probe: 3, gesunken: 4, home: 4 };
export const stufeVon = (schritt) => STUFE[schritt] ?? 0;

/** Verlauf des Wassers über `WASSER_HOCH` Feldhöhen. */
export const WASSER_HOCH = 3.6;
/** So hell ist es an der Oberfläche unter dem Licht. */
export const WASSER_OBEN = "#1a6469";
export const WASSER_VERLAUF = `linear-gradient(${[[WASSER.tag[0], 0], [SCHICHTEN[0], 14], [SCHICHTEN[1], 32], [SCHICHTEN[2], 58], [SCHICHTEN[3], 82], [WASSER.grund, 100]].map(([f, bei]) => f + " " + bei + "%").join(", ")})`;

/** Links und rechts vom Anker bleibt so viel frei. */
export const GASSE = 13;
/** Die Linien: Platz, Länge, `fern` heißt blasser und dünner. Die neben der Gasse enden über dem Anker. */
export const LINIEN = [
  [5, 1.15], [11.5, 0.62, true], [18, 1.72], [24, 0.42, true], [30, 0.98], [36.5, 0.33],
  [63.5, 0.4], [69.5, 1.42], [76, 0.58, true], [82, 0.86], [88.5, 1.95, true], [95, 0.7],
].map(([x, laenge, fern = false]) => ({ x, laenge, fern, neigt: neigung(x) }));

/** Die nächsten Linien gehen kaum merklich mit, je weiter weg, desto weniger. */
function neigung(x) {
  const weg = Math.abs(x - 50);
  return weg < 27 ? 0.35 * (1 - weg / 30) : 0;
}

/** Je Stufe eines, in der Reihenfolge, in der die Tiefen danach erklärt werden. `x` und `breite` in Prozent, `y` in Feldhöhen. */
export const TIERE = [
  { art: "fischlein", feld: "0 0 34 18", bild: fischlein(0, 2, 1.4), farbe: "#7fcdbd", x: 59, y: 0.72, breite: 7, dx: 9 },
  { art: "schwarm", feld: SCHWARM_FELD, bild: SCHWARM, farbe: "#4fa79c", x: 10, y: 0.74, breite: 21, dx: 16 },
  { art: "qualle", feld: QUALLE_FELD, bild: QUALLE, farbe: "#3d8f8c", x: 70, y: 0.62, breite: 12, dx: -12 },
  { art: "kalmar", feld: KALMAR_FELD, bild: KALMAR, farbe: "#2b6c70", x: 9, y: 0.7, breite: 22.5, dx: -14 },
  { art: "angler", feld: FISCH_FELD, bild: fisch({ l: 0.9, miene: "froh" }), farbe: null, x: 30, y: 0.6, breite: 40, dx: 10 },
].map((t, i) => ({ ...t, oben: i * FAHRT + t.y, dauer: 5.2 + i * 0.7 }));
/** Weiter weg steht es still: Zu sehen wäre es dort nicht. */
export const treibt = (i, stufe) => i === stufe || i === stufe - 1;

/* ------------------------------ Bewegung ------------------------------ */

/** Wohin es geht. `fort`: Am Telefon fällt der Anker nach „Loslegen“ aus dem Bild, statt an einer Feder auszulaufen. */
export const zielVon = (stufe, fort = false) => (fort ? { y: 1.3, k: 0, faellt: true } : { y: HAENGT[stufe], k: stufe * FAHRT });
/** `y` Höhe des Ankers, `k` Fahrt der Ansicht, `w` Neigung der Schnur, `a` Neigung des Ankers, jeweils mit Tempo. */
export const steht = ({ y, k }) => ({ y, vy: 0, k, vk: 0, w: 0, vw: 0, a: 0, va: 0 });

/** Der kleine Ruck nach oben und der Schubs zur Seite. Gesetzt statt addiert: Auch wer schnell weiterklickt, bringt ihn nicht ins Schleudern. */
export function ruck(z) {
  const seite = z.vw || z.w ? Math.sign(z.vw || -z.w) : 1;
  return { ...z, vy: Math.min(z.vy, -0.16), vw: seite * 5.4 };
}

/** Feldhöhen je Sekunde im Quadrat: Nach einer Viertelsekunde ist er weg. */
const FALL = 24;
const TEIL = 1 / 240, HOECHSTENS = 0.05;
/** Ein Stück weiter. Rechnet in festen kleinen Teilen, damit es bei jeder Bildrate gleich aussieht. */
export function weiter(z, ziel, sekunden) {
  let { y, vy, k, vk, w, vw, a, va } = z;
  const n = Math.max(1, Math.round(Math.min(sekunden, HOECHSTENS) / TEIL)), h = Math.min(sekunden, HOECHSTENS) / n;
  for (let i = 0; i < n; i += 1) {
    vy += (ziel.faellt ? FALL : (ziel.y - y) * 26 - vy * 7.2) * h; y += vy * h;
    vk += ((ziel.k - k) * 13 - vk * 7) * h; k += vk * h;
    vw += (-w * 13 - vw * 2.1) * h; w += vw * h;
    /* Der Anker richtet sich nach der Schnur, nicht nach der Senkrechten: So sind beide ein Pendel. */
    va += ((w - a) * 160 - va * 22) * h; a += va * h;
  }
  return { y, vy, k, vk, w, vw, a, va };
}

const klein = (wert, grenze) => Math.abs(wert) < grenze;
/** Ob nichts mehr zu sehen wäre: Dann steht es am Ziel, und die Rechnung hört auf. */
export const ruht = (z, ziel) => klein(z.y - ziel.y, 0.0003) && klein(z.vy, 0.001) && klein(z.k - ziel.k, 0.0003) && klein(z.vk, 0.001)
  && klein(z.w, 0.012) && klein(z.vw, 0.04) && klein(z.a, 0.012) && klein(z.va, 0.04);

/** Die Blasen, die beim Sinken aufsteigen: Abstand zur Mitte, Weg nach oben und zur Seite in Punkten, Zeiten in ms. */
export const BLASEN = Array.from({ length: 7 }, (_, n) => ({ x: (n % 2 ? 1 : -1) * (6 + n * 4), hoch: 120 + n * 16, seit: (n % 2 ? 1 : -1) * 8,
  gross: 4 + (n * 3) % 4, dauer: 1500 + n * 130, warten: 260 + n * 70 }));
