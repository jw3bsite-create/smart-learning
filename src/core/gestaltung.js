/*
 * Die Gestaltung, wie der Nutzer sie einstellt.
 *
 * Alles hier landet als CSS-Veränderliche am Wurzelelement und überschreibt
 * damit die Vorgaben aus `stil.css`. Der Vorteil dieser Bauweise: Es gibt
 * keine zweite Wahrheit — dieselben Werte, die die App verwendet, stehen auch
 * in der Vorschau und in der Sicherungsdatei.
 *
 * Was hier NICHT einstellbar ist: die Farben für richtig, falsch und
 * unsicher. Grün, Gelb und Rot tragen in dieser App Bedeutung; wer sie frei
 * wählen dürfte, könnte sich eine Oberfläche bauen, in der man Zustände nicht
 * mehr auseinanderhält.
 */

/*
 * Die Schriften.
 *
 * Genannt werden sie nach ihrem wirklichen Namen, „Georgia" statt „Serifen".
 * Wer schon einmal in einem Textprogramm eine Schrift gewählt hat, weiß dann,
 * was er bekommt; „schmal humanistisch" muss man erst ausprobieren.
 *
 * Jeder Eintrag nennt zuerst die gewünschte Schrift und danach Rückfälle für
 * Geräte, die sie nicht haben: Windows, iPhone und iPad liefern verschiedene
 * Schriften mit, und die App läuft auf allen drei.
 *
 * Die alten Schlüssel (`serifen`, `humanistisch`, `schmal`, `buch`) bleiben
 * bestehen und wirken weiter, sie stehen nur nicht mehr zur Wahl: Sie stecken
 * in gespeicherten Einstellungen und in Sicherungen. Ohne sie stünde die App
 * nach dieser Änderung plötzlich in einer anderen Schrift da.
 */

export const SCHRIFT_GRUPPEN = {
  ohne: "Ohne Serifen",
  serifen: "Mit Serifen",
  gleichlauf: "Gleiche Zeichenbreite",
};

export const SCHRIFTEN = {
  /* ------------------------------ Ohne Serifen ------------------------- */
  system: { name: "System (wie das Gerät)", gruppe: "ohne", stapel:
    'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
  segoe: { name: "Segoe UI", gruppe: "ohne", stapel:
    '"Segoe UI", system-ui, sans-serif' },
  calibri: { name: "Calibri", gruppe: "ohne", stapel:
    'Calibri, Carlito, "Segoe UI", sans-serif' },
  candara: { name: "Candara", gruppe: "ohne", stapel:
    'Candara, Calibri, "Segoe UI", sans-serif' },
  verdana: { name: "Verdana", gruppe: "ohne", stapel:
    'Verdana, Geneva, "DejaVu Sans", sans-serif' },
  tahoma: { name: "Tahoma", gruppe: "ohne", stapel:
    'Tahoma, Geneva, Verdana, sans-serif' },
  trebuchet: { name: "Trebuchet MS", gruppe: "ohne", stapel:
    '"Trebuchet MS", "Lucida Grande", sans-serif' },
  arial: { name: "Arial", gruppe: "ohne", stapel:
    'Arial, Helvetica, sans-serif' },
  helvetica: { name: "Helvetica Neue", gruppe: "ohne", stapel:
    '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  avenir: { name: "Avenir Next", gruppe: "ohne", stapel:
    '"Avenir Next", Avenir, "Segoe UI", sans-serif' },
  optima: { name: "Optima", gruppe: "ohne", stapel:
    'Optima, Candara, "Gill Sans", sans-serif' },
  gill: { name: "Gill Sans", gruppe: "ohne", stapel:
    '"Gill Sans", "Gill Sans MT", Calibri, sans-serif' },
  franklin: { name: "Franklin Gothic Book", gruppe: "ohne", stapel:
    '"Franklin Gothic Book", "Franklin Gothic Medium", "Libre Franklin", sans-serif' },
  /* Mitgeliefert (17.12.2026, „Tiefe“): liegen der App bei und laden auch
     ohne Netz (`ui/schriften.css`, im Vorrat des Dienst-Arbeiters). */
  schibsted: { name: "Schibsted Grotesk", gruppe: "ohne", mitgeliefert: true, stapel:
    '"Schibsted Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif' },
  arialschmal: { name: "Arial Narrow", gruppe: "ohne", stapel:
    '"Arial Narrow", "Roboto Condensed", "Segoe UI Semilight", sans-serif' },

  /* ------------------------------- Mit Serifen ------------------------- */
  literata: { name: "Literata", gruppe: "serifen", mitgeliefert: true, stapel:
    '"Literata", Georgia, "Times New Roman", serif' },
  georgia: { name: "Georgia", gruppe: "serifen", stapel:
    'Georgia, "Times New Roman", serif' },
  times: { name: "Times New Roman", gruppe: "serifen", stapel:
    '"Times New Roman", Times, serif' },
  palatino: { name: "Palatino", gruppe: "serifen", stapel:
    'Palatino, "Palatino Linotype", "Book Antiqua", serif' },
  garamond: { name: "Garamond", gruppe: "serifen", stapel:
    'Garamond, "EB Garamond", "Apple Garamond", Georgia, serif' },
  cambria: { name: "Cambria", gruppe: "serifen", stapel:
    'Cambria, Caladea, Georgia, serif' },
  constantia: { name: "Constantia", gruppe: "serifen", stapel:
    'Constantia, Georgia, serif' },
  baskerville: { name: "Baskerville", gruppe: "serifen", stapel:
    'Baskerville, "Libre Baskerville", "Baskerville Old Face", Georgia, serif' },
  iowan: { name: "Iowan Old Style", gruppe: "serifen", stapel:
    '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif' },
  charter: { name: "Charter", gruppe: "serifen", stapel:
    'Charter, "Bitstream Charter", Georgia, serif' },

  /* --------------------------- Gleiche Zeichenbreite ------------------- */
  consolas: { name: "Consolas", gruppe: "gleichlauf", stapel:
    'Consolas, "Cascadia Mono", monospace' },
  courier: { name: "Courier New", gruppe: "gleichlauf", stapel:
    '"Courier New", Courier, monospace' },
  menlo: { name: "Menlo", gruppe: "gleichlauf", stapel:
    'Menlo, Monaco, "SF Mono", monospace' },
  systemgleich: { name: "System (gleiche Breite)", gruppe: "gleichlauf", stapel:
    'ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace' },

  /* ------------------ Alte Schlüssel, nicht mehr zur Wahl -------------- */
  serifen: { name: "Serifen (alt)", alt: true, stapel:
    '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif' },
  humanistisch: { name: "Humanistisch (alt)", alt: true, stapel:
    'Calibri, Candara, "Segoe UI", "Trebuchet MS", sans-serif' },
  schmal: { name: "Schmal (alt)", alt: true, stapel:
    '"Segoe UI Semilight", "Roboto Condensed", "Arial Narrow", sans-serif' },
  schreibmaschine: { name: "Schreibmaschine (alt)", alt: true, stapel:
    'ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace' },
  buch: { name: "Buchschrift (alt)", alt: true, stapel:
    'Constantia, "Book Antiqua", "Times New Roman", Georgia, serif' },
};

/** Die Schriften zur Wahl, nach Gruppen. Die alten Schlüssel bleiben aussen. */
export function schriftenZurWahl() {
  const gruppen = {};
  for (const [schluessel, s] of Object.entries(SCHRIFTEN)) {
    if (s.alt) continue;
    if (!gruppen[s.gruppe]) gruppen[s.gruppe] = [];
    gruppen[s.gruppe].push({ schluessel, ...s });
  }
  return gruppen;
}

/** Der erste Name eines Stapels, ohne Anfuehrungszeichen. */
export function ersteFamilie(stapel) {
  const erster = String(stapel || "").split(",")[0].trim();
  return erster.replace(/^["']|["']$/g, "");
}

/*
 * Ist die Schrift auf diesem Gerät vorhanden?
 *
 * Gemessen, nicht gefragt: Ein Browser sagt zu jedem Namen bereitwillig „ja"
 * und setzt dann doch die Rückfallschrift. Darum wird ein Probetext zweimal
 * ausgemessen, einmal mit der Schrift vor einer Rückfallschrift und einmal
 * nur mit der Rückfallschrift. Unterscheiden sich die Breiten, ist sie da.
 *
 * Nützlich, weil dieselbe Einstellung für Rechner, iPhone und iPad gilt:
 * Cambria gibt es auf dem einen, Iowan Old Style nur auf dem anderen.
 */
const gemessen = new Map();
const PROBE = "Handgewebte Schrift 0123";

/* Gattungsnamen sind keine Schriften, sondern Auftraege an den Browser. */
export const GATTUNGEN = new Set(["system-ui", "ui-monospace", "ui-serif",
  "ui-sans-serif", "ui-rounded", "sans-serif", "serif", "monospace", "cursive",
  "fantasy", "-apple-system", "blinkmacsystemfont"]);

/** Alle Namen eines Stapels, ohne Anfuehrungszeichen und ohne Gattungen. */
export function familienVon(stapel) {
  return String(stapel || "").split(",")
    .map((t) => t.trim().replace(/^["']|["']$/g, ""))
    .filter((t) => t && !GATTUNGEN.has(t.toLowerCase()));
}

/**
 * Ist von einem Stapel ueberhaupt etwas da?
 *
 * Gewarnt wird nur, wenn keiner der genannten Namen auf dem Gerät liegt.
 * „Palatino" etwa gibt es auf Windows als „Palatino Linotype" — das sieht aus
 * wie gewuenscht, und eine Warnung waere dort nur Verwirrung. Ein Stapel ganz
 * ohne eigene Namen (nur Gattungen, etwa „System") gilt immer als vorhanden.
 */
/* Die mitgelieferten Schriften laden erst, wenn sie gebraucht werden; das
   Ausmessen hielte sie vorher für fehlend. */
const MITGELIEFERT = new Set(["Schibsted Grotesk", "Literata"]);

export function stapelVorhanden(stapel) {
  const familien = familienVon(stapel);
  if (familien.some((f) => MITGELIEFERT.has(f))) return true;
  return familien.length === 0 || familien.some(schriftVorhanden);
}

export function schriftVorhanden(familie) {
  if (typeof document === "undefined" || !document.createElement) return true;
  if (GATTUNGEN.has(String(familie).toLowerCase())) return true;
  if (gemessen.has(familie)) return gemessen.get(familie);
  let ergebnis = true;
  try {
    const stift = document.createElement("canvas").getContext("2d");
    const breite = (schrift) => {
      stift.font = "32px " + schrift;
      return stift.measureText(PROBE).width;
    };
    ergebnis = ["monospace", "serif"].some((rueckfall) =>
      Math.abs(breite('"' + familie + '", ' + rueckfall) - breite(rueckfall)) > 0.5);
  } catch (e) {
    ergebnis = true;                  // im Zweifel anbieten
  }
  gemessen.set(familie, ergebnis);
  return ergebnis;
}

export const DICHTEN = {
  eng: { name: "Eng", wert: 0.8 },
  normal: { name: "Normal", wert: 1 },
  luftig: { name: "Luftig", wert: 1.25 },
};

export const BREITEN = {
  schmal: { name: "Schmal", wert: "820px" },
  normal: { name: "Normal", wert: "1120px" },
  breit: { name: "Breit", wert: "1500px" },
  voll: { name: "Ganze Breite", wert: "100%" },
};

/** Fertige Zusammenstellungen — ein Klick, und alles passt zueinander. */
/*
 * Die vorgegebenen Erscheinungsbilder (vom Nutzer als Datei geschickt,
 * 3.12.2026). Erst die mit dunklem Grund, dann die hellen. Jedes trägt alle
 * Schlüssel, auch `logoHintergrund`: Wer ein Bild wählt, bekommt das Logo
 * so, wie es dazu gehört. „Anchor grün“ ist zugleich die Vorgabe beim
 * ersten Öffnen (STANDARD_GESTALTUNG). Aus „Heft“ wurde „Papier“.
 */
const GEMEINSAM = { zeilenhoehe: 1.5, breite: "normal", kartenhoehe: 340, ruhig: false,
  sinnbilderFarbig: true, erklaerungen: false, logoHintergrund: false, farbsatz: null };

/*
 * Farbsätze (17.12.2026, „Tiefe“): eigene Werte je Stufe von „Hell oder
 * dunkel“. Ein Bild mit `farbsatz` bekommt Grund, Flächen, Schrift und die
 * Farben für richtig und falsch aus dieser Tabelle; ohne (alle älteren und
 * eigenen Bilder) bleibt alles wie vorher. Der Akzent folgt der Stufe nur,
 * solange er der Vorgabe des Satzes entspricht — wer ihn ändert, behält seinen.
 */
export const FARBSAETZE = {
  tiefe: {
    dunkel: { grund: "#0b1716", flaeche: "#142523", gehoben: "#203633", schrift: "#e8eeea",
      neben: "#9db0aa", akzent: "#f2b24a", aufAkzent: "#1b1204", gut: "#5fb892", fehler: "#f07a6e" },
    hell: { grund: "#eef3f1", flaeche: "#ffffff", gehoben: "#dfe8e5", schrift: "#10201e",
      neben: "#4a5f5a", akzent: "#985000", aufAkzent: "#ffffff", gut: "#1f6f50", fehler: "#b3352b" },
    tief: { grund: "#000000", flaeche: "#0e1716", gehoben: "#1a2725", schrift: "#e8eeea",
      neben: "#9db0aa", akzent: "#f2b24a", aufAkzent: "#1b1204", gut: "#5fb892", fehler: "#f07a6e" },
  },
  /* „Anchor“ (19.12.2026, vom Nutzer erbeten: eine optimierte Grundeinstellung):
     kühles Nachtblau, das Grün des Logos als einzige Haupttaste, „fällig“
     in gedämpftem Gold statt im Akzent (`faellig`), damit Grün nicht
     zugleich „fällig“ und „richtig“ heißt. Alle Werte geprüft in
     test/tiefe.test.js (Text 4,5 : 1, Tasten und Zeichen 3 : 1). */
  anker: {
    dunkel: { grund: "#0f1620", flaeche: "#17212d", gehoben: "#212d3b", schrift: "#e7ecf2",
      neben: "#a3afbe", akzent: "#2fb08a", aufAkzent: "#04201a", gut: "#5fbf91", fehler: "#e9808a",
      faellig: "#d8b866" },
    hell: { grund: "#f3f5f8", flaeche: "#ffffff", gehoben: "#e4e9ef", schrift: "#121a24",
      neben: "#4b5869", akzent: "#0d7a5b", aufAkzent: "#ffffff", gut: "#1f7a52", fehler: "#b83a45",
      faellig: "#8a5d00" },
    tief: { grund: "#000000", flaeche: "#0d131b", gehoben: "#18212c", schrift: "#e7ecf2",
      neben: "#a3afbe", akzent: "#2fb08a", aufAkzent: "#04201a", gut: "#5fbf91", fehler: "#e9808a",
      faellig: "#d8b866" },
  },
};

export const PALETTEN = [
  { name: "Tiefe", beschreibung: "Signalgelb auf tiefem Petrol, Karten in Buchschrift",
    werte: { ...GEMEINSAM, design: "dunkel", akzent: "#f2b24a", schriftgroesse: 15, zeilenhoehe: 1.5,
      schriftOberflaeche: "schibsted", schriftKarten: "literata", dichte: "normal", rundung: 20,
      grundton: null, sinnbilderFarbig: false, logoHintergrund: false, farbsatz: "tiefe" } },
  { name: "Anchor grün", beschreibung: "die Vorgabe: tiefes Grün auf Nachtblau, Logo auf Grün",
    werte: { ...GEMEINSAM, design: "dunkel", akzent: "#064237", schriftgroesse: 14,
      schriftOberflaeche: "helvetica", schriftKarten: "tahoma", dichte: "eng", rundung: 24,
      grundton: "#0e1725", logoHintergrund: true } },
  /* Die optimierte Grundeinstellung (19.12.2026): mitgelieferte Schriften
     (laufen auch ohne Netz), mittlere Dichte und Rundung, 15 Punkte. */
  { name: "Anchor", beschreibung: "abgestimmt: Logo-Grün auf kühlem Nachtblau, ruhige Töne, Karten in Buchschrift",
    werte: { ...GEMEINSAM, design: "dunkel", akzent: "#2fb08a", schriftgroesse: 15, zeilenhoehe: 1.5,
      schriftOberflaeche: "schibsted", schriftKarten: "literata", dichte: "normal", rundung: 16,
      grundton: null, sinnbilderFarbig: true, logoHintergrund: true, farbsatz: "anker" } },
  { name: "Grün", beschreibung: "kräftiges Grün auf Anthrazit, Systemschrift, eng",
    werte: { ...GEMEINSAM, design: "dunkel", akzent: "#0a9e54", schriftgroesse: 14,
      schriftOberflaeche: "system", schriftKarten: "system", dichte: "eng", rundung: 10,
      grundton: "#14171d" } },
  { name: "Blau", beschreibung: "Türkis auf Nachtblau, runde Ecken, eng",
    werte: { ...GEMEINSAM, design: "hell", akzent: "#4bc6d8", schriftgroesse: 14,
      schriftOberflaeche: "helvetica", schriftKarten: "tahoma", dichte: "eng", rundung: 24,
      grundton: "#0f1a2b" } },
  { name: "Nacht", beschreibung: "ruhiges Blau auf Nachtblau, Karten in Buchschrift",
    werte: { ...GEMEINSAM, design: "system", akzent: "#5b8bff", schriftgroesse: 15, zeilenhoehe: 1.4,
      schriftOberflaeche: "system", schriftKarten: "georgia", dichte: "normal", rundung: 14,
      grundton: "#0f1a2b" } },
  { name: "Groß", beschreibung: "große Schrift und viel Luft, für müde Augen",
    werte: { ...GEMEINSAM, design: "system", akzent: "#e8b84b", schriftgroesse: 18, zeilenhoehe: 1.4,
      schriftOberflaeche: "candara", schriftKarten: "system", dichte: "luftig", rundung: 18,
      grundton: "#14171d" } },
  { name: "Papier dunkel", beschreibung: "warmes Braun auf dunklem Grund, Karten in Buchschrift",
    werte: { ...GEMEINSAM, design: "hell", akzent: "#a9743f", schriftgroesse: 16, zeilenhoehe: 1.45,
      schriftOberflaeche: "calibri", schriftKarten: "constantia", dichte: "luftig", rundung: 20,
      grundton: "#14171d" } },
  { name: "Papier", beschreibung: "hell und warm wie ein Blatt Papier, Karten in Buchschrift",
    werte: { ...GEMEINSAM, design: "hell", akzent: "#a9743f", schriftgroesse: 16, zeilenhoehe: 1.45,
      schriftOberflaeche: "calibri", schriftKarten: "constantia", dichte: "luftig", rundung: 20,
      grundton: "#f3efe6" } },
];

/**
 * Die Vorgaben beim ersten Öffnen: „Anchor grün“ (seit 3.12.2026, Wunsch
 * des Nutzers). `stil.css` hält dunkle Grundwerte für den ersten Augenblick,
 * bis die App ihre Werte an das Wurzelelement schreibt.
 */
export const STANDARD_GESTALTUNG = {
  design: "dunkel",              // system | hell | dunkel | tief
  akzent: "#064237",
  schriftgroesse: 14,            // 12 bis 22
  zeilenhoehe: 1.5,              // 1.3 bis 1.9
  schriftOberflaeche: "helvetica",
  schriftKarten: "tahoma",
  dichte: "eng",
  breite: "normal",
  rundung: 24,                   // 0 bis 24
  kartenhoehe: 340,              // 240 bis 520
  ruhig: false,                  // Übergänge abschalten
  sinnbilderFarbig: true,        // Sinnbilder je Funktion in eigenem Ton (aus: schlicht, einheitlich)
  erklaerungen: false,           // Erklärtexte zeigen (aus: „Minimal“, seit 25.11.2026)
  grundton: "#0e1725",           // eigene Hintergrundfarbe (#rrggbb) oder null (26.11.2026)
  logoHintergrund: true,         // Logo oben links auf Grün; false: nur der Buchstabe (28.11.2026)
  farbsatz: null,                // eigene Farben je Stufe aus FARBSAETZE, etwa "tiefe" (17.12.2026)
};

/* ------------------------------- Prüfung --------------------------------- */

/* Gestaltungswerte landen im Aussehen der Seite. Aus einer Datei gilt darum
   genau das, was die Oberfläche selbst zur Wahl stellt (22.12.2026). */
const V = STANDARD_GESTALTUNG;
const aus = (menge, sonst) => (w) => (typeof w === "string" && Object.hasOwn(menge, w) ? w : sonst);
const zwischen = (von, bis, sonst) => (w) => {
  const n = typeof w === "string" && w.trim() ? Number(w) : w;
  return typeof n === "number" && Number.isFinite(n) ? Math.min(bis, Math.max(von, n)) : sonst;
};
const farbton = (sonst) => (w) => (typeof w === "string" && /^#[0-9a-f]{6}$/i.test(w) ? w : sonst);
const schalter = (w) => Boolean(w);

export const GESTALTUNG_FORM = {
  design: aus({ system: 1, hell: 1, dunkel: 1, tief: 1 }, V.design),
  akzent: farbton(V.akzent),
  schriftgroesse: zwischen(10, 28, V.schriftgroesse),
  zeilenhoehe: zwischen(1, 2.5, V.zeilenhoehe),
  schriftOberflaeche: aus(SCHRIFTEN, V.schriftOberflaeche),
  schriftKarten: aus(SCHRIFTEN, V.schriftKarten),
  dichte: aus(DICHTEN, V.dichte),
  breite: aus(BREITEN, V.breite),
  rundung: zwischen(0, 40, V.rundung),
  kartenhoehe: zwischen(160, 800, V.kartenhoehe),
  ruhig: schalter, sinnbilderFarbig: schalter, erklaerungen: schalter, logoHintergrund: schalter,
  grundton: farbton(null),
  farbsatz: aus(FARBSAETZE, null),
};

/** Die Werte eines Erscheinungsbilds; Unbekanntes fällt weg. */
export function gestaltungInForm(werte) {
  if (!werte || typeof werte !== "object") return {};
  return Object.fromEntries(Object.keys(GESTALTUNG_FORM)
    .filter((k) => Object.hasOwn(werte, k) && werte[k] !== undefined).map((k) => [k, GESTALTUNG_FORM[k](werte[k])]));
}

/* ------------------------- Eigene Erscheinungsbilder --------------------- */

/*
 * Ein Erscheinungsbild ist eine Momentaufnahme der Gestaltung: dieselben
 * Schlüssel wie STANDARD_GESTALTUNG, nicht mehr. Die vorgegebenen lassen
 * sich ausblenden, aber nicht zerstören — sie stehen im Code, und wer sich
 * verklickt, soll sie zurückholen können.
 */

/*
 * Ein Wert aus den Einstellungen, sonst die Vorgabe. Nur *fehlende* Werte
 * fallen auf die Vorgabe — `null` ist ein echter Wert („keine eigene
 * Grundfarbe“). Seit die Vorgabe selbst eine Grundfarbe hat (3.12.2026),
 * hätte `??` jede Wahl von hell oder dunkel überdeckt.
 */
const wert = (quelle, k) => (quelle?.[k] === undefined ? STANDARD_GESTALTUNG[k] : quelle[k]);

/** Die Gestaltungswerte aus den Einstellungen. */
export function gestaltungAus(einstellungen = {}) {
  return Object.fromEntries(Object.keys(STANDARD_GESTALTUNG)
    .map((k) => [k, wert(einstellungen, k)]));
}

/**
 * Was beim Wählen wirklich eingestellt wird. Wer ein Design wählt (hell,
 * dunkel, tiefschwarz, ein Erscheinungsbild), meint dessen Hintergrund: Eine
 * eigene Grundfarbe von vorher fällt weg, sonst überdeckte sie die Wahl, und
 * der Wechsel schien nicht zu gehen (Nutzer, 28.11.2026).
 */
export function werteZumAnlegen(werte = {}) {
  let w = "design" in werte && !("grundton" in werte) ? { ...werte, grundton: null } : werte;
  /* Ein ganzes Bild ohne Farbsatz (alle älteren, auch eigene) nimmt einen
     vorher gewählten weg. Die Wahl von hell, dunkel oder tiefschwarz allein
     behält ihn: „Tiefe“ hat für jede Stufe eigene Werte. */
  if ("schriftKarten" in w && !("farbsatz" in w)) w = { ...w, farbsatz: null };
  return w;
}

/** Passt die jetzige Gestaltung zu einem Erscheinungsbild? */
export function istAktiv(werte = {}, einstellungen = {}) {
  const eintraege = Object.entries(werteZumAnlegen(werte));
  return eintraege.length > 0 && eintraege.every(([k, v]) =>
    wert(einstellungen, k) === v);
}

/** Vorgegebene (ohne die ausgeblendeten) und eigene, in dieser Reihenfolge. */
export function sichtbareBilder(eigene = [], ausgeblendet = []) {
  const vorgegeben = PALETTEN
    .filter((p) => !ausgeblendet.includes(p.name))
    .map((p) => ({ ...p, id: "vorgabe:" + p.name, eigenes: false }));
  /* Eigene, die eine Vorgabe nur doppeln (gleicher Name oder gleiche Werte —
     so kamen die Vorgaben vom 3.12.2026 zustande), stehen nicht zweimal da.
     Gespeichert bleiben sie. */
  const gleich = (a, b) => Object.keys(STANDARD_GESTALTUNG).every((k) =>
    wert(a, k) === wert(b, k));
  const doppelt = (b) => PALETTEN.some((p) => p.name === b.name || gleich(p.werte, b.werte));
  return [...vorgegeben, ...(eigene || []).filter((b) => !doppelt(b)).map((b) => ({ ...b, eigenes: true }))];
}

/**
 * Ein eigenes Erscheinungsbild aus der jetzigen Gestaltung. Das Logo gehört
 * immer dazu (`logoHintergrund`, 3.12.2026): mit `logo` lässt es sich beim
 * Speichern noch umstellen, sonst gilt, wie es gerade eingestellt ist.
 */
export function neuesBild(name, einstellungen, jetzt = Date.now(), { beschreibung = "", logo } = {}) {
  const werte = gestaltungAus(einstellungen);
  if (typeof logo === "boolean") werte.logoHintergrund = logo;
  return {
    id: "eb_" + jetzt.toString(36),
    name: String(name || "").trim() || "Eigenes",
    beschreibung: String(beschreibung || "").trim(),
    werte,
  };
}

/**
 * Ein eigenes Bild umbenennen, neu beschreiben oder das Logo umstellen
 * (3.12.2026). Die übrigen Werte bleiben, wie sie gespeichert wurden.
 */
export function bildAendern(bild, { name, beschreibung, logo } = {}) {
  return {
    ...bild,
    ...(name !== undefined ? { name: String(name).trim() || bild.name } : {}),
    ...(beschreibung !== undefined ? { beschreibung: String(beschreibung).trim() } : {}),
    werte: { ...bild.werte, ...(typeof logo === "boolean" ? { logoHintergrund: logo } : {}) },
  };
}

/** Steht das Logo bei diesem Bild auf Grün? Ältere Bilder ohne Angabe: wie die Vorgabe. */
export function logoVon(werte) {
  return (werte?.logoHintergrund ?? STANDARD_GESTALTUNG.logoHintergrund) !== false;
}

/*
 * Erscheinungsbilder als Datei (Wunsch des Nutzers, 1.12.2026): Wer eigene
 * gespeichert hat, lädt sie herunter und schickt sie — dann werden sie im
 * Code zu Vorgaben (PALETTEN). Gelesen werden nur bekannte Schlüssel.
 */
const kurz = (w, laenge) => (typeof w === "string" ? w.trim().slice(0, laenge) : "");
export const BILDER_FORMAT = "anchor-erscheinungsbilder";

export function bilderAlsDatei(bilder) {
  return JSON.stringify({ format: BILDER_FORMAT, fassung: 1,
    bilder: (bilder || []).map((b) => ({ name: b.name, beschreibung: b.beschreibung || "", werte: b.werte })) }, null, 2);
}

/** → { bilder: [{ id, name, werte }], fehler } — unbekannte Schlüssel fallen weg. */
export function bilderAusDatei(text, jetzt = Date.now()) {
  let d;
  try { d = JSON.parse(String(text || "")); } catch { return { bilder: [], fehler: "Die Datei ist kein lesbares JSON." }; }
  if (!d || d.format !== BILDER_FORMAT || !Array.isArray(d.bilder))
    return { bilder: [], fehler: "Das ist keine Datei mit Erscheinungsbildern." };
  const bilder = d.bilder.filter((b) => b && b.werte && typeof b.werte === "object").slice(0, 200).map((b, i) => ({
    id: "eb_" + (jetzt + i).toString(36),
    name: kurz(b.name, 200) || "Eingelesen",
    beschreibung: kurz(b.beschreibung, 2000),
    werte: gestaltungInForm(b.werte),
  }));
  return { bilder, fehler: bilder.length ? null : "In der Datei steht kein Erscheinungsbild." };
}

/** Etwas dunkler für den gedrückten Zustand eines Knopfes. */
function abdunkeln(farbe, anteil = 0.16) {
  const treffer = /^#?([0-9a-f]{6})$/i.exec(String(farbe || "").trim());
  if (!treffer) return farbe;
  const zahl = parseInt(treffer[1], 16);
  const teile = [(zahl >> 16) & 255, (zahl >> 8) & 255, zahl & 255]
    .map((k) => Math.max(0, Math.round(k * (1 - anteil))));
  return "#" + teile.map((k) => k.toString(16).padStart(2, "0")).join("");
}

/** Mischt eine Farbe mit Weiß (anteil > 0) oder Schwarz (anteil < 0). */
export function mischen(farbe, anteil) {
  const treffer = /^#?([0-9a-f]{6})$/i.exec(String(farbe || "").trim());
  if (!treffer) return farbe;
  const zahl = parseInt(treffer[1], 16);
  const ziel = anteil > 0 ? 255 : 0;
  const a = Math.abs(anteil);
  const teile = [(zahl >> 16) & 255, (zahl >> 8) & 255, zahl & 255]
    .map((k) => Math.round(k + (ziel - k) * a));
  return "#" + teile.map((k) => k.toString(16).padStart(2, "0")).join("");
}

/** Hell genug für dunkle Schrift darauf? Entscheidet über die Knopfbeschriftung. */
export function istHell(farbe) {
  const treffer = /^#?([0-9a-f]{6})$/i.exec(String(farbe || "").trim());
  if (!treffer) return false;
  const zahl = parseInt(treffer[1], 16);
  const [r, g, b] = [(zahl >> 16) & 255, (zahl >> 8) & 255, zahl & 255];
  // Wahrgenommene Helligkeit, nicht der arithmetische Mittelwert.
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
}

/** Relative Leuchtdichte nach WCAG (0 schwarz … 1 weiß). */
function leuchtdichte(farbe) {
  const treffer = /^#?([0-9a-f]{6})$/i.exec(String(farbe || "").trim());
  if (!treffer) return null;
  const zahl = parseInt(treffer[1], 16);
  const [r, g, b] = [(zahl >> 16) & 255, (zahl >> 8) & 255, zahl & 255].map((k) => {
    const c = k / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Kontrastverhältnis zweier Farben nach WCAG (1 … 21). */
export function kontrast(a, b) {
  const la = leuchtdichte(a), lb = leuchtdichte(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Grund und Fläche je Design, wie im Stilblatt (`stil.css`, `:root`). */
export const GRUENDE = {
  dunkel: ["#0f1115", "#171a21"],
  tief: ["#000000", "#0b0d11"],
  hell: ["#f6f7fa", "#ffffff"],
};

/**
 * Der Akzent als Schrift- und Symbolfarbe (8.12.2026): so weit aufgehellt
 * (auf dunklem Grund) oder abgedunkelt (auf hellem), bis er gegen jeden der
 * Gründe mindestens `mindest` erreicht. Ein dunkler Akzent wie in „Anchor
 * grün“ (#064237, 1,6 : 1) taugt als Knopffläche, aber nicht als Schrift —
 * 46 Stellen färbten Text damit, fast unsichtbar. Der Ton bleibt erhalten.
 */
export function lesbareFarbe(farbe, gruende, mindest = 4.5) {
  const liste = (Array.isArray(gruende) ? gruende : [gruende]).filter((g) => leuchtdichte(g) !== null);
  if (leuchtdichte(farbe) === null || !liste.length) return farbe;
  const reicht = (f) => liste.every((g) => kontrast(f, g) >= mindest);
  if (reicht(farbe)) return farbe;
  const dunklerGrund = liste.reduce((a, g) => a + leuchtdichte(g), 0) / liste.length < 0.18;
  // Erst die Helligkeit im HSL-Raum (der Ton bleibt satt), dann notfalls Weiß/Schwarz.
  const [h, sat, l] = zuHsl(farbe);
  for (let schritt = 1; schritt <= 50; schritt++) {
    const neuL = dunklerGrund ? Math.min(1, l + schritt * 0.02) : Math.max(0, l - schritt * 0.02);
    const f = ausHsl(h, sat, neuL);
    if (reicht(f)) return f;
  }
  return dunklerGrund ? "#ffffff" : "#000000";
}

function zuHsl(farbe) {
  const zahl = parseInt(/^#?([0-9a-f]{6})$/i.exec(String(farbe).trim())[1], 16);
  const [r, g, b] = [(zahl >> 16) & 255, (zahl >> 8) & 255, zahl & 255].map((k) => k / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, sat, l];
}

function ausHsl(h, sat, l) {
  const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q;
  const kanal = (t) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return "#" + [kanal(h + 1 / 3), kanal(h), kanal(h - 1 / 3)]
    .map((k) => Math.round(k * 255).toString(16).padStart(2, "0")).join("");
}

/**
 * Schreibt die Gestaltung an ein Element (üblicherweise das Wurzelelement).
 * Wird auch für die Vorschau benutzt — darum das Element als Argument.
 */
export function anwenden(el, g = {}) {
  if (!el) return;
  const w = { ...STANDARD_GESTALTUNG, ...g };

  const dunkelGewuenscht = w.design === "system"
    ? (typeof window !== "undefined"
      && window.matchMedia("(prefers-color-scheme: dark)").matches)
    : w.design !== "hell";
  el.dataset.design = w.design === "system"
    ? (dunkelGewuenscht ? "dunkel" : "hell")
    : w.design;

  const s = el.style;
  s.setProperty("--akzent", w.akzent);
  s.setProperty("--akzent-tief", abdunkeln(w.akzent));
  s.setProperty("--akzent-schrift", istHell(w.akzent) ? "#111418" : "#ffffff");
  s.setProperty("--schriftgroesse", w.schriftgroesse + "px");
  s.setProperty("--zeilenhoehe", String(w.zeilenhoehe));
  s.setProperty("--schrift-oberflaeche",
    (SCHRIFTEN[w.schriftOberflaeche] || SCHRIFTEN.system).stapel);
  s.setProperty("--schrift-karten",
    (SCHRIFTEN[w.schriftKarten] || SCHRIFTEN.georgia).stapel);
  s.setProperty("--dichte", String((DICHTEN[w.dichte] || DICHTEN.normal).wert));
  s.setProperty("--breite", (BREITEN[w.breite] || BREITEN.normal).wert);
  s.setProperty("--rund", w.rundung + "px");
  s.setProperty("--kartenhoehe", w.kartenhoehe + "px");
  s.setProperty("--wechsel", w.ruhig ? "0s" : "0.12s");
  el.dataset.sinnbilder = w.sinnbilderFarbig === false ? "schlicht" : "farbig";
  el.dataset.erklaerungen = w.erklaerungen === false ? "aus" : "an";

  /* Eigener Grundton (Wunsch des Nutzers, 26.11.2026): der Hintergrund in
     einer selbst gewählten Farbe. Flächen und Ränder werden daraus abgeleitet,
     und hell oder dunkel richtet sich nach dem Ton — sonst stünde helle
     Schrift auf hellem Grund. */
  const ton = /^#[0-9a-f]{6}$/i.test(String(w.grundton || "")) ? w.grundton : null;
  if (ton) {
    const hell = istHell(ton);
    el.dataset.design = hell ? "hell" : "dunkel";
    s.setProperty("--grund", ton);
    s.setProperty("--grund-2", mischen(ton, hell ? 0.55 : 0.06));
    s.setProperty("--grund-3", mischen(ton, hell ? -0.05 : 0.11));
    s.setProperty("--rand", mischen(ton, hell ? -0.13 : 0.2));
  } else {
    for (const v of ["--grund", "--grund-2", "--grund-3", "--rand"]) s.removeProperty(v);
  }
  /* Farbsatz (17.12.2026): je Stufe eigene Werte. Eine eigene Grundfarbe
     geht vor, die Stufe richtet sich dann nach ihr (oben). */
  const satz = FARBSAETZE[w.farbsatz]?.[el.dataset.design] || null;
  const SATZ_VARS = ["--schrift", "--schrift-matt", "--schrift-blass", "--gruen", "--rot",
    "--ton-gruen", "--ton-rot", "--gelb", "--ton-gelb"];
  let akzent = w.akzent;
  if (satz) {
    if (!ton) {
      s.setProperty("--grund", satz.grund);
      s.setProperty("--grund-2", satz.flaeche);
      s.setProperty("--grund-3", satz.gehoben);
      s.setProperty("--rand", mischen(satz.gehoben, istHell(satz.grund) ? -0.06 : 0.08));
    }
    s.setProperty("--schrift", satz.schrift);
    s.setProperty("--schrift-matt", satz.neben);
    s.setProperty("--schrift-blass", satz.neben);
    for (const v of ["--gruen", "--ton-gruen"]) s.setProperty(v, satz.gut);
    for (const v of ["--rot", "--ton-rot"]) s.setProperty(v, satz.fehler);
    if (w.akzent === FARBSAETZE[w.farbsatz].dunkel.akzent) {
      akzent = satz.akzent;
      s.setProperty("--akzent", akzent);
      s.setProperty("--akzent-tief", abdunkeln(akzent));
      s.setProperty("--akzent-schrift", satz.aufAkzent);
    }
    /* „fällig“ ist im Satz der Akzent — außer der Satz nennt eine eigene
       Farbe dafür (`faellig`, „Anchor“). */
    for (const v of ["--gelb", "--ton-gelb"]) s.setProperty(v, satz.faellig || akzent);
  } else {
    for (const v of SATZ_VARS) s.removeProperty(v);
  }
  /* Der Akzent als Schrift: lesbar gegen Grund und Fläche des Designs. */
  const gruende = ton
    ? [ton, mischen(ton, istHell(ton) ? 0.55 : 0.06)]
    : satz ? [satz.grund, satz.flaeche]
      : GRUENDE[el.dataset.design] || GRUENDE.dunkel;
  s.setProperty("--akzent-text", lesbareFarbe(akzent, gruende));
  s.setProperty("--akzent-rand", lesbareFarbe(akzent, gruende, 3));
}
