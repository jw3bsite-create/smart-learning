/*
 * Farben rechnen: umwandeln, vergleichen, verschieben. Reine Rechnung.
 *
 * Farben sind hier immer "#rrggbb". Was keine ist, kommt unverändert zurück.
 */

const FARBE = /^#([0-9a-f]{6})$/i;
export const istFarbe = (w) => typeof w === "string" && FARBE.test(w);

const kanaele = (farbe) => {
  const zahl = parseInt(farbe.slice(1), 16);
  return [(zahl >> 16) & 255, (zahl >> 8) & 255, zahl & 255];
};
const klemme = (w, von, bis) => Math.min(bis, Math.max(von, w));

/** Farbton (0–360), Sättigung und Helligkeit (0–1). */
export function zuHsl(farbe) {
  const [r, g, b] = kanaele(farbe).map((k) => k / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, Math.min(1, s), l];
}

export function ausHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, k = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((k % 2) - 1)), m = l - c / 2;
  const teile = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(k) % 6];
  return "#" + teile.map((v) => Math.round(klemme(v + m, 0, 1) * 255).toString(16).padStart(2, "0")).join("");
}

/** Sättigung und Helligkeit um Prozentpunkte verschieben. Grau bleibt grau. */
export function verschieben(farbe, saettigung, helligkeit) {
  if (!istFarbe(farbe) || (!saettigung && !helligkeit)) return farbe;
  const [h, s, l] = zuHsl(farbe);
  return ausHsl(h, s ? klemme(s + saettigung / 100, 0, 1) : 0, klemme(l + helligkeit / 100, 0.015, 0.99));
}

/** Leuchtdichte nach WCAG, 0 bis 1; null bei keiner Farbe. */
export function leuchtdichte(farbe) {
  if (!istFarbe(farbe)) return null;
  const [r, g, b] = kanaele(farbe).map((k) => {
    const c = k / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Kontrast nach WCAG, 1 bis 21; null bei keiner Farbe. */
export function kontrast(a, b) {
  const la = leuchtdichte(a), lb = leuchtdichte(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Eine Farbe, die auf allen genannten Gründen lesbar ist. Reicht sie schon,
 * bleibt sie; sonst wird sie heller (dunkler Grund) oder dunkler, der Ton
 * bleibt. Erst ganz am Ende hilft Weiß oder Schwarz.
 */
export function lesbar(farbe, gruende, mindest = 4.5) {
  const liste = (Array.isArray(gruende) ? gruende : [gruende]).filter(istFarbe);
  if (!istFarbe(farbe) || !liste.length) return farbe;
  const reicht = (f) => liste.every((g) => kontrast(f, g) >= mindest);
  if (reicht(farbe)) return farbe;
  const dunkel = liste.reduce((a, g) => a + leuchtdichte(g), 0) / liste.length < 0.18;
  const [h, s, l] = zuHsl(farbe);
  for (let schritt = 1; schritt <= 100; schritt++) {
    const neu = dunkel ? l + schritt / 100 : l - schritt / 100;
    if (neu > 1 || neu < 0) break;
    const f = ausHsl(h, s, neu);
    if (reicht(f)) return f;
  }
  return dunkel ? "#ffffff" : "#000000";
}

/** Derselbe Ton mit genau dieser Leuchtdichte (auf ein Tausendstel). */
export function aufLeuchtdichte(h, s, ziel) {
  let unten = 0, oben = 1;
  for (let i = 0; i < 24; i++) {
    const mitte = (unten + oben) / 2;
    if (leuchtdichte(ausHsl(h, s, mitte)) < ziel) unten = mitte; else oben = mitte;
  }
  return ausHsl(h, s, (unten + oben) / 2);
}
