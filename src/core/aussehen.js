/*
 * Das Aussehen (22.12.2026, Vorlagen des Nutzers): was sich einstellen lässt
 * und welche Farben daraus werden. Reine Rechnung bis auf `anwenden`.
 *
 * Vorgegeben sind sechs Gründe, sechs Akzente und sechs Schriftfarben, dazu
 * je ein helles Gegenstück. Zwei Regler ziehen Grund und Akzent. Was dadurch
 * unlesbar würde, rückt von selbst nach: Text steht immer mindestens 4,5 zu 1.
 *
 * Die Schlüssel stehen in den Einstellungen und in Sicherungsdateien. Die der
 * früheren Erscheinungsbilder (`akzent`, `design`, `dichte` …) bleiben dort
 * liegen und wirken nicht mehr: Alle Geräte beginnen mit Tiefsee.
 */

import { istFarbe, kontrast, lesbar, verschieben, zuHsl, aufLeuchtdichte } from "./farben.js";
import { SCHRIFTEN } from "./schriften.js";

/* Grund, Fläche, Leiste und Blätter, Gewähltes, Linie, Nebentext. */
export const GRUENDE = {
  tiefsee: { name: "Tiefsee", werte: ["#08222a", "#103038", "#17404a", "#2b5a65", "#1e4149", "#a9c9c3"] },
  nachtblau: { name: "Nachtblau", werte: ["#071a2c", "#11283d", "#183650", "#2c5273", "#1f3b54", "#a9bfd3"] },
  schwarz: { name: "Schwarz", werte: ["#0c0d0e", "#1b1d1f", "#232629", "#3a3f43", "#2c2f32", "#adb3b6"] },
  wald: { name: "Wald", werte: ["#0d2118", "#163024", "#1e4030", "#315c48", "#244836", "#b0c9b9"] },
  pflaume: { name: "Pflaume", werte: ["#1d1426", "#2b2036", "#392c47", "#544267", "#423352", "#c4b6d0"] },
  espresso: { name: "Espresso", werte: ["#1f1611", "#2e221b", "#3c2e25", "#594638", "#463629", "#d0bfb2"] },
};
const HELL = ["#f4f1ea", "#e8e4da", "#ddd8cb", "#c6bfae", "#d2ccbd", "#565f5c"];

/* Je Farbe: auf dunklem und auf hellem Grund. */
export const AKZENTE = {
  mint: { name: "Mint", werte: ["#a8f0d8", "#0c6650"] },
  weiss: { name: "Weiß", werte: ["#ffffff", "#14201f"] },
  himmel: { name: "Himmel", werte: ["#a9d3ff", "#1b4d8c"] },
  aprikose: { name: "Aprikose", werte: ["#ffc79a", "#8f4410"] },
  flieder: { name: "Flieder", werte: ["#d6c4ff", "#573b9c"] },
  zitrone: { name: "Zitrone", werte: ["#f3e28f", "#655300"] },
};
export const SCHRIFTFARBEN = {
  weiss: { name: "Weiß", werte: ["#f7fbfa", "#14201f"] },
  kuehl: { name: "Kühl", werte: ["#e2edf7", "#152536"] },
  mint: { name: "Mint", werte: ["#dcf3ea", "#0d2f26"] },
  creme: { name: "Creme", werte: ["#f6eddc", "#33281a"] },
  rose: { name: "Rosé", werte: ["#f8e7e7", "#3a1d22"] },
  grau: { name: "Grau", werte: ["#cfd6d5", "#3c4644"] },
};
/* Oberfläche und Fragen wachsen verschieden: In der Vorlage 26, 31 und 37. */
export const SCHRIFTSTUFEN = {
  klein: { name: "Klein", oberflaeche: 0.94, fragen: 0.84 },
  normal: { name: "Normal", oberflaeche: 1, fragen: 1 },
  gross: { name: "Groß", oberflaeche: 1.12, fragen: 1.19 },
};
const ROT = ["#ff8794", "#a3283a"];

export const STANDARD_AUSSEHEN = {
  helligkeit: "dunkel",          // dunkel | hell | auto
  grundfarbe: "tiefsee",
  grundRegler: 0,                // −10 dunkler bis 10 heller
  akzentfarbe: "mint",
  akzentRegler: 0,               // −10 zarter bis 10 kräftiger
  schriftfarbe: "weiss",
  schriftstufe: "normal",
  fragenschrift: "newsreader",   // Schlüssel aus SCHRIFTEN
  fachflaechen: true,            // farbige Flächen; false: nur farbige Schrift
  abrufzeichen: "anker",         // anker | blitz
  lerntage: "striche",           // striche (eine Woche) | strichliste (die ganze Reihe) | haengend („Mit Anker“; der Name bleibt, er steht in Sicherungen)
  ruhig: false,                  // keine Bewegung
  glasleiste: false,             // die Leiste am Handy aus Glas
  erklaerungen: false,           // Erklärtexte zeigen
};

/* Was jeder Schlüssel sein darf. Aus Sicherungsdateien und der Cloud kommt
   nur an, was die Oberfläche selbst zur Wahl stellt. */
const V = STANDARD_AUSSEHEN;
const aus = (menge, sonst) => (w) => (typeof w === "string" && Object.hasOwn(menge, w) ? w : sonst);
const regler = (w) => (Number.isFinite(+w) && w !== null && w !== "" ? Math.round(Math.min(10, Math.max(-10, +w))) : 0);
export const AUSSEHEN_FORM = {
  helligkeit: aus({ dunkel: 1, hell: 1, auto: 1 }, V.helligkeit),
  grundfarbe: aus(GRUENDE, V.grundfarbe),
  grundRegler: regler,
  akzentfarbe: aus(AKZENTE, V.akzentfarbe),
  akzentRegler: regler,
  schriftfarbe: aus(SCHRIFTFARBEN, V.schriftfarbe),
  schriftstufe: aus(SCHRIFTSTUFEN, V.schriftstufe),
  fragenschrift: aus(SCHRIFTEN, V.fragenschrift),
  fachflaechen: Boolean,
  abrufzeichen: aus({ anker: 1, blitz: 1 }, V.abrufzeichen),
  lerntage: aus({ striche: 1, strichliste: 1, haengend: 1 }, V.lerntage),
  ruhig: Boolean,
  glasleiste: Boolean,
  erklaerungen: Boolean,
};

/** Das Aussehen aus den Einstellungen, jeder Wert in seiner Form. */
export function aussehenAus(einstellungen = {}) {
  return Object.fromEntries(Object.keys(V).map((k) =>
    [k, einstellungen?.[k] === undefined ? V[k] : AUSSEHEN_FORM[k](einstellungen[k])]));
}

export const istStandard = (einstellungen) =>
  Object.entries(aussehenAus(einstellungen)).every(([k, w]) => w === V[k]);

/** Nur die Schlüssel des Aussehens, die in `werte` stehen, in ihrer Form. */
export function aussehenInForm(werte) {
  if (!werte || typeof werte !== "object") return {};
  return Object.fromEntries(Object.keys(AUSSEHEN_FORM)
    .filter((k) => Object.hasOwn(werte, k) && werte[k] !== undefined).map((k) => [k, AUSSEHEN_FORM[k](werte[k])]));
}

/** Gilt gerade das helle Aussehen? `systemDunkel` sagt, was das Gerät will. */
export const istHell = (a, systemDunkel = true) =>
  a.helligkeit === "hell" || (a.helligkeit === "auto" && !systemDunkel);

/** Alle Farben zu einem Aussehen. */
export function farbenFuer(a, hell = false) {
  const seite = hell ? 1 : 0;
  const roh = hell ? HELL : GRUENDE[a.grundfarbe].werte;
  const [grund, flaeche, leiste, gewaehlt, linie] =
    roh.slice(0, 5).map((f) => verschieben(f, 0, a.grundRegler * (hell ? 0.2 : 0.3)));
  const akzent = verschieben(AKZENTE[a.akzentfarbe].werte[seite], a.akzentRegler * 3, -a.akzentRegler * (hell ? 0.4 : 0.9));
  const auf = [grund, flaeche, leiste];
  const text = lesbar(SCHRIFTFARBEN[a.schriftfarbe].werte[seite], [...auf, gewaehlt]);
  /* Schrift auf einer gefüllten Akzentfläche: der Grund, wenn er reicht. */
  const aufAkzent = kontrast(grund, akzent) >= 4.5 ? grund
    : kontrast("#000000", akzent) >= kontrast("#ffffff", akzent) ? "#000000" : "#ffffff";
  return {
    grund, flaeche, leiste, gewaehlt, linie, text,
    neben: lesbar(roh[5], auf),
    akzent, aufAkzent,
    akzentText: lesbar(akzent, [...auf, gewaehlt]),
    aufRot: kontrast(grund, lesbar(ROT[seite], auf)) >= 4.5 ? grund : "#ffffff",
    rot: lesbar(ROT[seite], auf),
  };
}

/**
 * Die drei Töne eines Fachs aus seiner frei gewählten Farbe: die dunkle
 * Fläche, die helle Schrift darauf (und auf dunklem Grund) und die dunkle
 * Schrift auf hellem Grund. Farbton und Sättigung kommen vom Nutzer, die
 * Helligkeit aus der Vorlage: Mathe #12304f und #9cc4ff, hell #1b4d8c.
 * Gelb und Grün wirken bei gleicher Leuchtdichte dunkler und bekommen mehr.
 * Sechs der angebotenen Farben tragen die Töne der Vorlage selbst.
 */
const gemerkt = new Map(Object.entries({
  "#5b8bff": ["#12304f", "#9cc4ff", "#1b4d8c"], "#3fbf7f": ["#0f4238", "#8ce8bd", "#0c6650"],
  "#f08a5b": ["#5a3a1c", "#ffc48e", "#8f4410"], "#8b97a8": ["#26363b", "#d5ddd6", "#4b5a54"],
  "#ef5b6b": ["#4f2232", "#ffa9b8", "#99304a"], "#e8b84b": ["#463f1a", "#eedb8c", "#655300"],
}).map(([f, [flaeche, hell, dunkel]]) => [f, { flaeche, hell, dunkel }]));
export function fachToene(farbe) {
  const f = istFarbe(farbe) ? farbe.toLowerCase() : "#8b97a8";
  if (gemerkt.has(f)) return gemerkt.get(f);
  const [h, s] = zuHsl(f);
  const naehe = (ton) => Math.cos(((h - ton) * Math.PI) / 180);
  const warm = naehe(75), satt = Math.min(1, 0.5 + s * 0.65);
  const grau = s < 0.2;
  /* Blau und Grün tragen auf der dunklen Fläche mehr Sättigung als Rot und Violett. */
  const flaeche = aufLeuchtdichte(h, grau ? s : satt * (0.44 + 0.19 * Math.max(0, naehe(185))), 0.036 + 0.011 * warm);
  const hell = aufLeuchtdichte(h, grau ? s * 0.8 : Math.min(1, 0.45 + s * 0.55), 0.6 + 0.09 * warm);
  const dunkel = aufLeuchtdichte(h, grau ? s * 0.8 : satt * (0.6 + 0.3 * Math.max(0, naehe(50))), 0.085);
  const toene = { flaeche, hell: lesbar(hell, flaeche), dunkel };
  gemerkt.set(f, toene);
  return toene;
}

/** Dasselbe als Stil für ein Element mit der Klasse `fach` (stil/grund.css). */
export function fachStil(farbe) {
  const t = fachToene(farbe);
  return { "--f-flaeche": t.flaeche, "--f-hell": t.hell, "--f-dunkel": t.dunkel };
}

const VORRAT = "anchor:aussehen";

/** Vor dem ersten Zeichnen: das zuletzt Gezeigte, sonst blitzte Tiefsee auf. */
export function ausVorrat() {
  try { return JSON.parse(localStorage.getItem(VORRAT)) || null; } catch { return null; }
}

/** Das Aussehen an die Wurzel hängen. */
export function anwenden(el, einstellungen = {}) {
  if (!el) return;
  const a = aussehenAus(einstellungen);
  const systemDunkel = typeof window === "undefined" || !window.matchMedia
    || !window.matchMedia("(prefers-color-scheme: light)").matches;
  const hell = istHell(a, systemDunkel);
  const f = farbenFuer(a, hell);
  const stufe = SCHRIFTSTUFEN[a.schriftstufe];
  const ohneSerifen = SCHRIFTEN[a.fragenschrift].gruppe !== "serifen";
  const werte = {
    "--grund": f.grund, "--flaeche": f.flaeche, "--leiste": f.leiste, "--gewaehlt": f.gewaehlt,
    "--linie": f.linie, "--text": f.text, "--neben": f.neben, "--akzent": f.akzent,
    "--auf-akzent": f.aufAkzent, "--akzent-text": f.akzentText, "--rot": f.rot, "--auf-rot": f.aufRot,
    "--gr": String(stufe.oberflaeche), "--fr": String(stufe.fragen),
    "--fragenschrift": SCHRIFTEN[a.fragenschrift].stapel,
    "--fragen-gewicht": ohneSerifen ? "500" : "400",
    "--wechsel": a.ruhig ? "0" : "1",
  };
  for (const [k, w] of Object.entries(werte)) el.style.setProperty(k, w);
  el.dataset.hell = hell ? "ja" : "nein";
  el.dataset.flaechen = a.fachflaechen ? "farbig" : "schrift";
  el.dataset.erklaerungen = a.erklaerungen ? "an" : "aus";
  el.dataset.ruhig = a.ruhig ? "ja" : "nein";
  el.dataset.glas = a.glasleiste ? "ja" : "nein";
  if (typeof document !== "undefined") {
    document.querySelector?.('meta[name="theme-color"]')?.setAttribute("content", f.grund);
    try { localStorage.setItem(VORRAT, JSON.stringify(a)); } catch { /* gesperrt: dann ohne */ }
  }
}
