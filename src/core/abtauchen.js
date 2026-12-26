/*
 * Am Telefon taucht der erste Start genau einmal ab: vom Willkommen zum Schritt
 * danach. Beide Seiten liegen untereinander im selben Wasser, dazwischen ist
 * Platz. Alles hängt nur am Ort der Kamera (0 Willkommen, 1 darunter), darum
 * lässt sich die Fahrt unterwegs umlenken. Die Werte stammen aus der Vorlage
 * des Nutzers vom 26.12.2026 („Nur am Anfang“).
 */

/** So weit liegen die Seiten auseinander, in Bildschirmhöhen: eine Seite und 40 Prozent Wasser. */
export const ABSTAND = 1.4;
/** Zeiten in ms: die Fahrt, und für alle anderen Schritte erst weg, dann da. */
export const FAHRT_MS = 700, WEG_MS = 110, DA_MS = 200;
/** Sanft an und aus; unterwegs umgelenkt ist sie schon in Bewegung und läuft nur noch aus. */
export const FAHRT_KURVE = "cubic-bezier(0.65, 0, 0.35, 1)", UMGELENKT_KURVE = "cubic-bezier(0.33, 1, 0.68, 1)";

/** Das Wasser über zwei Bildschirmhöhen. Unten ist es ganz der Grund der Seite, auch bei heller Farbwahl. */
export const TAUCHWASSER = "linear-gradient(#1d5f63, #124b55 17%, #0d3d48 34%, #0a313b 50%, var(--grund) 66%)";
/** Platz in Prozent der Breite, Länge in Bildschirmhöhen, `fern` heißt blasser. */
export const TAUCHLINIEN = [
  [4, 0.4], [10, 0.3, true], [17, 0.52, true], [24, 0.17, true], [36, 0.13],
  [64, 0.17], [71, 0.42, true], [78, 0.24, true], [86, 0.5], [93, 0.29],
].map(([x, laenge, fern = false]) => ({ x, laenge, fern }));

const klemm = (x) => Math.min(1, Math.max(0, x));
/** Der Text oben geht früh, der unten kommt spät: Dazwischen ist nur Wasser da. */
const deckt = (weg, breite) => 1 - klemm((weg - 0.05) / breite);

/**
 * Wo alles steht, wenn die Kamera bei `ort` ist, `h` Punkte hoch. Bei 0 und 1
 * ist jede Verschiebung dessen, was zu sehen ist, null: In Ruhe reicht das Stilblatt.
 */
export function lage(ort, h) {
  return {
    welt: { y: -ort * ABSTAND * h },
    /* Er fällt kurz voraus, dann überholt ihn die Kamera, und er verschwindet nach oben. */
    lot: { y: -(h * 0.2 + 90) * ort + Math.sin(Math.PI * ort) * h * 0.17 },
    nebel: { deckt: 1 - klemm(ort / 0.35) },
    oben: { y: -ort * ABSTAND * h, deckt: deckt(ort, 0.22) },
    unten: { y: (1 - ort) * ABSTAND * h, deckt: deckt(1 - ort, 0.4) },
  };
}

const BILDER = 32;
/** Die Fahrt als Bilder für den Browser, je Teil. Zwischen ihnen geht es gerade weiter, Tempo gibt die Kurve. */
export function bahnen(von, nach, h) {
  const orte = Array.from({ length: BILDER + 1 }, (_, i) => lage(von + ((nach - von) * i) / BILDER, h));
  return Object.fromEntries(Object.keys(orte[0]).map((teil) => [teil, orte.map((o) => ({
    ...("y" in o[teil] ? { transform: `translateY(${o[teil].y.toFixed(2)}px)` } : {}),
    ...("deckt" in o[teil] ? { opacity: Number(o[teil].deckt.toFixed(4)) } : {}),
  }))]));
}
