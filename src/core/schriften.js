/*
 * Die Schriften der App und die Frage, welche davon ein Gerät hat.
 *
 * Mitgeliefert (ohne Netz da, `ui/schriften.css`): Hanken Grotesk für die
 * Bedienung, Newsreader für Fragen, Titel und Zahlen, dazu Schibsted Grotesk
 * und Literata. Alle übrigen kommen vom Gerät. Die Schlüssel stehen in
 * gespeicherten Einstellungen und Sicherungen und verschwinden darum nie.
 */

export const SCHRIFT_GRUPPEN = {
  ohne: "Ohne Serifen",
  serifen: "Mit Serifen",
  gleichlauf: "Gleiche Zeichenbreite",
};

export const SCHRIFTEN = {
  /* ------------------------------ Ohne Serifen ------------------------- */
  newsreader: { name: "Newsreader", gruppe: "serifen", mitgeliefert: true, stapel:
    '"Newsreader", "Literata", Georgia, "Times New Roman", serif' },
  hanken: { name: "Hanken Grotesk", gruppe: "ohne", mitgeliefert: true, stapel:
    '"Hanken Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif' },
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
const MITGELIEFERT = new Set(["Hanken Grotesk", "Newsreader", "Schibsted Grotesk", "Literata"]);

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
