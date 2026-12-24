/*
 * Der Anker, der an einer Linie hängt. Es gibt nur diese eine Zeichnung (Regel 267): Die Leiste,
 * die Linien, die Strichliste, der Fisch und die Zeichen der App nehmen alle
 * diese Pfade. Aus der Vorlage des Nutzers vom 24.12.2026 übernommen.
 *
 * Ursprung ist die Oberkante des Rings, Mitte des Strichs: Dort endet jede
 * Linie, und darum schwingt der Anker. So bleibt sie auch beim Pendeln dran.
 */

export const RING = { cy: 2.7, r: 2.7 };
export const SCHAFT = "M0 5.4V18.6M-3.5 8.8H3.5M-7 11.8C-6.8 16 -4 18.6 0 18.6S6.8 16 7 11.8";
/** Maßstab und Strichstärke der Zeichnung gegenüber den Angaben k und w. */
export const MASS = 0.95, STRICH = 0.9;

/** Weicher Übergang einer dünnen Linie (Breite b) in den Ring, am Ursprung des Ankers, als gefüllter Pfad. */
export function ansatzWeg(k, w, b) {
  const v = w * STRICH * k * MASS, h = 4.6 * k, r = (x) => Math.round(x * 1000) / 1000;
  return `M${r(-b / 2)} ${r(-h)}C${r(-b / 2)} ${r(-h * 0.35)} ${r(-v * 0.42)} ${r(-h * 0.25)} ${r(-v * 0.75)} 0.3H${r(v * 0.75)}C${r(v * 0.42)} ${r(-h * 0.25)} ${r(b / 2)} ${r(-h * 0.35)} ${r(b / 2)} ${r(-h)}Z`;
}

/** Der Anker als Text für ein SVG: Ringoberkante bei (x, y), Größe k, Farbe c, Strichstärke w. */
export const ankerBild = (x, y, k, c, w = 2) => `<g transform="translate(${x} ${y}) scale(${k * MASS})" fill="none" stroke="${c}" stroke-width="${w * STRICH}" stroke-linecap="round" stroke-linejoin="round"><circle cy="${RING.cy}" r="${RING.r}"/><path d="${SCHAFT}"/></g>`;
