/*
 * Lernmaterial aus Dateien (6.12.2026, Wunsch des Nutzers).
 *
 * Holt den Text aus einer Datei, damit daraus Karten oder Entwürfe werden
 * können. Was daraus wird, entscheidet der Mensch in der Durchsicht
 * (`ui/einlesen/Datei.jsx`); hier wird nur gelesen.
 *
 *   PDF         Text mit seiner Lage (pdf.js, wie bei Quizlet-Dateien).
 *               Größere Schrift ergibt Überschriften, zwei Spalten einen
 *               Tabulator, ein weiter Abstand einen neuen Absatz.
 *   Word        .docx: ein ZIP-Archiv mit `word/document.xml`. Überschriften
 *               an der Formatvorlage, Tabellen zeilenweise.
 *   PowerPoint  .pptx: je Folie der Titel als Überschrift, darunter der Text.
 *   Excel       .xlsx: Zeile um Zeile, Zellen durch Tabulator getrennt.
 *   OpenDocument .odt/.odp (LibreOffice), wie Word und PowerPoint.
 *   Text        .txt, .md, .csv — Markdown-Überschriften werden erkannt.
 *   Webseite    .html, Webarchiv, MHTML.
 *
 * Keine neue Abhängigkeit: ZIP entpackt der Browser selbst
 * (`DecompressionStream("deflate-raw")`), das XML lesen hier Suchmuster.
 * Das reicht für Text, Überschriften, Listen und Tabellen; Bilder, Formeln
 * aus dem Formeleditor und Textfelder bleiben draußen.
 *
 * Zurück kommt `{ art, artName, text, abschnitte, seiten, hinweis }`:
 * `text` mit einer Zeile je Absatz, Listenpunkt oder Tabellenzeile (Zellen
 * durch Tabulator) und Leerzeilen zwischen Absätzen — so lesen ihn sowohl
 * `zerlege` (Paare je Zeile) als auch `inHaeppchen` (Schnitt an Absätzen).
 * `abschnitte` sind die Überschriften mit dem Text darunter.
 */

import { artErkennen, webarchivHtml, mhtmlHtml, pdfStuecke, zeilenBilden, pdfjsLaden } from "./quizletdatei.js";
import { FORMAT, FORMAT_FRUEHER } from "./stapeldatei.js";
import { elemente, elementeErsetzen, innen, kopfVon, ohneKommentare, ohneMarken } from "./auszeichnung.js";
import { ENTPACKT_MAX, SEITEN_MAX, begrenztLesen, dateiPruefen } from "./grenzen.js";

export const ART_NAME = {
  pdf: "PDF", docx: "Word", pptx: "PowerPoint", xlsx: "Excel", odt: "OpenDocument-Text",
  odp: "OpenDocument-Präsentation", text: "Text", markdown: "Markdown", html: "Webseite",
  stapeldatei: "Stapeldatei",
};

/* Was die Dateiauswahl anbietet. Auf dem iPhone zählt die Endung nicht viel;
   erkannt wird am Inhalt. */
export const DATEI_ANNAHME = [
  ".pdf", ".docx", ".pptx", ".xlsx", ".odt", ".odp", ".txt", ".md", ".markdown", ".csv", ".tsv",
  ".html", ".htm", ".webarchive", ".mhtml", ".mht", ".json",
  "application/pdf", "text/plain", "text/markdown", "text/csv", "text/html",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.oasis.opendocument.text", "application/vnd.oasis.opendocument.presentation",
].join(",");

/* ---------------------------------- ZIP ---------------------------------- */

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

/**
 * Das Inhaltsverzeichnis eines ZIP-Archivs: Name → { methode, gepackt, versatz }.
 * Gelesen wird das zentrale Verzeichnis am Ende, nicht die Kopfzeilen vorn —
 * dort fehlen bei manchen Programmen die Größen.
 */
export function zipVerzeichnis(b) {
  let ende = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (u32(b, i) === 0x06054b50) { ende = i; break; }
  }
  if (ende < 0) throw new Error("Kein gültiges ZIP-Archiv.");
  const anzahl = u16(b, ende + 10);
  let o = u32(b, ende + 16);
  const namen = new TextDecoder("utf-8");
  const verzeichnis = new Map();
  for (let n = 0; n < anzahl; n++) {
    if (u32(b, o) !== 0x02014b50) throw new Error("Das ZIP-Verzeichnis ist beschädigt.");
    const laenge = u16(b, o + 28), extra = u16(b, o + 30), kommentar = u16(b, o + 32);
    verzeichnis.set(namen.decode(b.subarray(o + 46, o + 46 + laenge)), {
      methode: u16(b, o + 10), gepackt: u32(b, o + 20), versatz: u32(b, o + 42),
    });
    o += 46 + laenge + extra + kommentar;
  }
  return verzeichnis;
}

/**
 * Eine Datei aus dem Archiv, entpackt, als Text (UTF-8). Alle zusammen dürfen
 * höchstens `ENTPACKT_MAX` groß werden; der Rest steht am Verzeichnis.
 */
export async function zipText(b, verzeichnis, name) {
  const e = verzeichnis.get(name);
  if (!e) return null;
  if (u32(b, e.versatz) !== 0x04034b50) throw new Error("Das ZIP-Archiv ist beschädigt.");
  const anfang = e.versatz + 30 + u16(b, e.versatz + 26) + u16(b, e.versatz + 28);
  const roh = b.subarray(anfang, anfang + e.gepackt);
  let daten;
  if (e.methode === 0) daten = roh;
  else if (e.methode === 8) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Dieser Browser kann die Datei nicht entpacken. Speichere sie als PDF und versuch es damit.");
    }
    const strom = new Blob([roh]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    daten = await begrenztLesen(strom, verzeichnis.rest ?? ENTPACKT_MAX);
  } else throw new Error("Unbekannte Packart im Archiv (" + e.methode + ").");
  verzeichnis.rest = (verzeichnis.rest ?? ENTPACKT_MAX) - daten.length;
  return new TextDecoder("utf-8").decode(daten);
}

/* ---------------------------------- XML ---------------------------------- */

const ZEICHEN = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: "\u00a0" };

export function entschluesseln(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (ganz, w) => {
    if (w[0] === "#") {
      const n = w[1] === "x" || w[1] === "X" ? parseInt(w.slice(2), 16) : parseInt(w.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ganz;
    }
    return ZEICHEN[w.toLowerCase()] ?? ganz;
  });
}

const aufraeumen = (s) => s.replace(/[ \u00a0]+/g, " ").replace(/ *\n */g, "\n").trim();

/* ----------------------------- Bausteine → Text ---------------------------- */

/*
 * Jedes Format wird erst zu Bausteinen, dann zu Text:
 *   { art: "titel", stufe, text }          Überschrift
 *   { art: "absatz", text, punkt }         Absatz oder Listenpunkt
 *   { art: "zeile", zellen }               Tabellenzeile
 */
const ZUSAMMEN = new Set(["punkt", "zeile"]);

function gruppe(b) {
  if (b.art === "absatz" && b.punkt) return "punkt";
  return b.art;
}

function bausteinText(b) {
  if (b.art === "zeile") return b.zellen.join("\t");
  return (b.punkt ? "• " : "") + b.text;
}

/* Für den Auszug eines Entwurfs: Zeilen eines Absatzes zusammenziehen,
   Silbentrennung am Zeilenende aufheben. */
function fliesstext(s) {
  return s.replace(/(\p{Ll})-\n(\p{Ll})/gu, "$1$2").replace(/\n(?!• )/g, " ").replace(/ {2,}/g, " ").trim();
}

export function ausBausteinen(bausteine) {
  const leer = (b) => (b.art === "zeile" ? !b.zellen.some((z) => z.trim()) : !String(b.text || "").trim());
  const liste = bausteine.filter((b) => !leer(b));
  let text = "";
  let vorige = null;
  const abschnitte = [];
  let laufend = null;
  for (const b of liste) {
    const g = gruppe(b);
    if (text) text += vorige === g && ZUSAMMEN.has(g) ? "\n" : "\n\n";
    text += bausteinText(b);
    vorige = g;
    if (b.art === "titel") {
      laufend = { titel: b.text.replace(/\s+/g, " ").trim(), stufe: b.stufe ?? 1, teile: [] };
      abschnitte.push(laufend);
    } else if (laufend) {
      laufend.teile.push(b.art === "zeile" ? b.zellen.filter((z) => z.trim()).join(" – ") : bausteinText(b));
    }
  }
  return {
    text,
    abschnitte: abschnitte
      .map((a) => ({ titel: a.titel, stufe: a.stufe, text: fliesstext(a.teile.join("\n")) }))
      .filter((a) => a.text),
  };
}

/* ---------------------------------- Word --------------------------------- */

function wordAbsatzText(p) {
  const ohneFormat = elementeErsetzen(p, ["w:pPr", "w:delText"]);
  let s = "";
  for (const m of ohneFormat.matchAll(/<w:t(?:\s[^<>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr|noBreakHyphen)\b[^<>]*\/>/g)) {
    if (m[1] !== undefined) s += entschluesseln(m[1]);
    else if (m[2] === "tab") s += "\t";
    else if (m[2] === "noBreakHyphen") s += "-";
    else s += "\n";
  }
  return s;
}

const WORD_TITEL = /^(heading|berschrift|überschrift|title|titel)\s*(\d?)$/i;

export function wordBausteine(xml) {
  const koerper = xml.slice(Math.max(0, xml.indexOf("<w:body")));
  const bausteine = [];
  for (const teil of elemente(koerper, "w:tr", "w:p")) {
    if (teil.startsWith("<w:tr")) {
      const zellen = elemente(teil, "w:tc").map((zelle) =>
        elemente(zelle, "w:p").map(wordAbsatzText)
          .join(" ").replace(/\s+/g, " ").trim());
      bausteine.push({ art: "zeile", zellen });
      continue;
    }
    const text = aufraeumen(wordAbsatzText(teil));
    const stil = teil.match(/<w:pStyle w:val="([^"]+)"/)?.[1] || "";
    const titel = stil.match(WORD_TITEL);
    const ebene = teil.match(/<w:outlineLvl w:val="(\d)"/)?.[1];
    if (titel || ebene !== undefined) {
      const stufe = titel ? (Number(titel[2]) || (/^ti/i.test(titel[1]) ? 0 : 1)) : Number(ebene) + 1;
      bausteine.push({ art: "titel", stufe, text });
    } else {
      bausteine.push({ art: "absatz", text, punkt: /<w:numPr>/.test(teil) || /^list/i.test(stil) || /^listenabsatz/i.test(stil) });
    }
  }
  return bausteine;
}

/* ------------------------------- PowerPoint ------------------------------- */

function folienAbsatzText(p) {
  let s = "";
  for (const m of p.matchAll(/<a:t>([^<]*)<\/a:t>|<a:t\s[^<>]*>([^<]*)<\/a:t>|<a:br\b[^<>]*\/>/g)) {
    if (m[1] !== undefined || m[2] !== undefined) s += entschluesseln(m[1] ?? m[2]);
    else s += " ";
  }
  return s;
}

export function folienBausteine(xml, nummer) {
  let titel = "";
  const inhalt = [];
  for (const teil of elemente(xml, "p:sp", "a:tr")) {
    if (teil.startsWith("<a:tr")) {
      const zellen = elemente(teil, "a:tc").map((zelle) =>
        elemente(zelle, "a:p").map(folienAbsatzText)
          .join(" ").replace(/\s+/g, " ").trim());
      inhalt.push({ art: "zeile", zellen });
      continue;
    }
    const platz = teil.match(/<p:ph\b[^<>]*>/)?.[0] || "";
    const typ = platz.match(/type="([^"]+)"/)?.[1] || (platz ? "body" : "");
    if (["sldNum", "dt", "ftr", "hdr"].includes(typ)) continue;
    const absaetze = elemente(teil, "a:p").map((p) => ({
      text: aufraeumen(folienAbsatzText(p)),
      punkt: /<a:bu(Char|AutoNum)\b/.test(p) || (typ === "body" && !/<a:buNone\b/.test(p)),
    })).filter((a) => a.text);
    if ((typ === "title" || typ === "ctrTitle") && !titel) {
      titel = absaetze.map((a) => a.text).join(" ");
      continue;
    }
    for (const a of absaetze) inhalt.push({ art: "absatz", text: a.text, punkt: a.punkt });
  }
  return [{ art: "titel", stufe: 1, text: titel || "Folie " + nummer }, ...inhalt];
}

/* --------------------------------- Excel --------------------------------- */

const spalteVon = (ref) => {
  const buchstaben = String(ref || "").match(/^[A-Z]+/)?.[0] || "";
  let n = 0;
  for (const z of buchstaben) n = n * 26 + (z.charCodeAt(0) - 64);
  return n - 1;
};

/* Excel kennt 16.384 Spalten; eine Karte hat selten mehr als drei. Ohne Grenze
   legte eine Zelle ganz rechts in jeder Zeile Tausende leere davor an. */
const SPALTEN_MAX = 200;

export function tabellenBausteine(xml, gemeinsam = []) {
  const bausteine = [];
  for (const zeile of elemente(xml, "row")) {
    const zellen = [];
    for (const zelle of elemente(zeile, "c")) {
      const attr = kopfVon(zelle), inhalt = innen(zelle);
      const typ = attr.match(/\bt="([^"]+)"/)?.[1];
      const wert = inhalt.match(/<v>([^<]*)<\/v>/)?.[1];
      let text = "";
      if (typ === "s") text = gemeinsam[Number(wert)] ?? "";
      else if (typ === "inlineStr") text = [...inhalt.matchAll(/<t(?:\s[^<>]*)?>([^<]*)<\/t>/g)].map((t) => entschluesseln(t[1])).join("");
      else if (wert !== undefined) text = entschluesseln(wert);
      const stelle = spalteVon(attr.match(/\br="([^"]+)"/)?.[1]);
      const i = stelle >= 0 ? stelle : zellen.length;
      if (i >= SPALTEN_MAX) continue;
      while (zellen.length < i) zellen.push("");
      zellen[i] = text.replace(/\s+/g, " ").trim();
    }
    bausteine.push({ art: "zeile", zellen });
  }
  return bausteine;
}

export function gemeinsameTexte(xml) {
  return elemente(xml, "si").map((si) =>
    [...si.matchAll(/<t(?:\s[^<>]*)?>([^<]*)<\/t>/g)].map((t) => entschluesseln(t[1])).join(""));
}

/* ------------------------------ OpenDocument ------------------------------ */

function odfText(s) {
  return entschluesseln(ohneMarken(elementeErsetzen(s, ["text:note"])
    .replace(/<text:tab\b[^<>]*\/>/g, "\t")
    .replace(/<text:line-break\b[^<>]*\/>/g, "\n")
    .replace(/<text:s\b[^<>]*text:c="(\d+)"[^<>]*\/>/g, (_, n) => " ".repeat(Math.min(Number(n), 20)))
    .replace(/<text:s\b[^<>]*\/>/g, " ")));
}

export function odfBausteine(xml) {
  const koerper = elementeErsetzen(xml.slice(Math.max(0, xml.indexOf("<office:body"))), ["text:note"])
    .replace(/<text:list-item\b[^<>]*>\s*<text:p\b/g, "<text:p anchor-punkt=\"1\"");
  const bausteine = [];
  for (const teil of elemente(koerper, "table:table-row", "text:h", "text:p")) {
    if (teil.startsWith("<table:")) {
      const zellen = elemente(teil, "table:table-cell")
        .map((z) => odfText(z).replace(/\s+/g, " ").trim());
      bausteine.push({ art: "zeile", zellen });
    } else if (teil.startsWith("<text:h")) {
      bausteine.push({ art: "titel", stufe: Number(teil.match(/text:outline-level="(\d+)"/)?.[1]) || 1, text: aufraeumen(odfText(teil)) });
    } else {
      bausteine.push({ art: "absatz", text: aufraeumen(odfText(teil)), punkt: teil.includes("anchor-punkt=") });
    }
  }
  return bausteine;
}

export function odpBausteine(xml) {
  const bausteine = [];
  let n = 0;
  for (const seite of elemente(xml, "draw:page")) {
    n += 1;
    const ohneNotizen = elementeErsetzen(seite, ["presentation:notes"]);
    let titel = "";
    const inhalt = [];
    for (const rahmen of elemente(ohneNotizen, "draw:frame")) {
      const klasse = rahmen.match(/presentation:class="([^"]+)"/)?.[1] || "";
      if (["page-number", "footer", "date-time", "header"].includes(klasse)) continue;
      const absaetze = odfBausteine("<office:body>" + rahmen).filter((b) => b.art !== "absatz" || b.text);
      if (klasse === "title" && !titel) { titel = absaetze.map((b) => b.text || "").join(" ").trim(); continue; }
      inhalt.push(...absaetze);
    }
    bausteine.push({ art: "titel", stufe: 1, text: titel || "Folie " + n }, ...inhalt);
  }
  return bausteine;
}

/* -------------------------------- Markdown -------------------------------- */

export function markdownBausteine(text) {
  const bausteine = [];
  let absatz = [];
  const absatzEnde = () => {
    if (absatz.length) bausteine.push({ art: "absatz", text: absatz.join("\n") });
    absatz = [];
  };
  for (const roh of String(text).replace(/\r\n?/g, "\n").split("\n")) {
    const zeile = roh.replace(/\s+$/, "");
    const titel = zeile.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    const punkt = zeile.match(/^\s*(?:[-*+•▪●–]|\d+[.)])\s+(.*)$/);
    if (!zeile.trim()) absatzEnde();
    else if (titel) { absatzEnde(); bausteine.push({ art: "titel", stufe: titel[1].length, text: titel[2] }); }
    else if (/^\s*\|.*\|\s*$/.test(zeile)) {
      absatzEnde();
      if (/^\s*\|[\s:|-]+\|\s*$/.test(zeile)) continue;   // Trennzeile |---|---|
      bausteine.push({ art: "zeile", zellen: zeile.trim().slice(1, -1).split("|").map((z) => z.trim()) });
    } else if (punkt) { absatzEnde(); bausteine.push({ art: "absatz", text: punkt[1], punkt: true }); }
    else absatz.push(zeile.trim() ? zeile : "");
  }
  absatzEnde();
  return bausteine;
}

/* --------------------------------- Webseite -------------------------------- */

/* Eine Webseite zu Markdown-artigem Text, dann wie Markdown. Ohne DOMParser,
   damit es auch in den Prüfungen läuft. */
export function htmlBausteine(html) {
  const nurInhalt = ohneKommentare(elementeErsetzen(String(html), ["script", "style", "noscript", "svg", "head", "template"]));
  const s = ohneMarken(elementeErsetzen(nurInhalt, ["h1", "h2", "h3", "h4", "h5", "h6"],
    (t, name) => "\n\n" + "#".repeat(Number(name[1])) + " " + ohneMarken(t, " ").replace(/\n/g, " ") + "\n\n")
    .replace(/<li\b[^<>]*>/gi, "\n- ")
    .replace(/<tr\b[^<>]*>/gi, "\n\u0001")
    .replace(/<\/t[dh]>\s*<t[dh]\b[^<>]*>/gi, "\t")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|ul|ol|table|blockquote|dd|dt)>/gi, "\n\n"));
  const text = entschluesseln(s).replace(/\u00a0/g, " ");
  // Tabellenzeilen tragen ein Steuerzeichen am Anfang: aus ihnen werden Zeilen.
  const bausteine = [];
  const rest = [];
  const flush = () => { if (rest.length) for (const b of markdownBausteine(rest.join("\n"))) bausteine.push(b); rest.length = 0; };
  for (const zeile of text.split("\n")) {
    if (zeile.startsWith("\u0001")) {
      flush();
      bausteine.push({ art: "zeile", zellen: zeile.slice(1).split("\t").map((z) => z.replace(/\s+/g, " ").trim()) });
    } else rest.push(zeile.replace(/[ \t]+/g, " "));
  }
  flush();
  return bausteine;
}

/* ---------------------------------- PDF ---------------------------------- */

const SEITENZAHL = /^(seite\s+)?\d{1,4}(\s*(\/|von|of)\s*\d{1,4})?$/i;
const PDF_PUNKT = /^[•▪●◦‣∙·–-]\s+/;

/**
 * Zeilen einer PDF (aus `zeilenBilden`) zu Bausteinen. Überschrift: deutlich
 * größere Schrift als üblich, kurz, ohne Satzzeichen am Ende. Zwei Spalten
 * einer Zeile: eine Tabellenzeile. Ein weiter Abstand oder eine neue Seite
 * beginnt einen neuen Absatz.
 */
export function pdfBausteine(zeilen) {
  const brauchbar = zeilen.filter((z) => !(z.teile.length === 1 && SEITENZAHL.test(z.teile[0].text)));
  const hoehen = brauchbar.map((z) => z.h).sort((a, b) => a - b);
  const ueblich = hoehen[Math.floor(hoehen.length / 2)] || 10;
  const bausteine = [];
  let absatz = null, vorige = null;
  for (const z of brauchbar) {
    const text = z.teile.map((t) => t.text).join(" ");
    const neu = !vorige || vorige.seite !== z.seite || z.y - vorige.y > 1.8 * Math.max(z.h, vorige.h);
    vorige = z;
    if (z.h >= 1.2 * ueblich && text.length <= 100 && z.teile.length === 1
      && /\p{L}/u.test(text) && !/[.,;:]$/.test(text)) {
      // Eine Überschrift über zwei Zeilen bleibt eine.
      const letzte = bausteine[bausteine.length - 1];
      if (letzte?.art === "titel" && !neu && absatz === null) letzte.text += " " + text;
      else bausteine.push({ art: "titel", stufe: 1, text });
      absatz = null;
      continue;
    }
    if (z.teile.length > 1) {
      bausteine.push({ art: "zeile", zellen: z.teile.map((t) => t.text) });
      absatz = null;
      continue;
    }
    if (PDF_PUNKT.test(text)) {
      absatz = { art: "absatz", text: text.replace(PDF_PUNKT, ""), punkt: true };
      bausteine.push(absatz);
      continue;
    }
    if (absatz && !neu) absatz.text += "\n" + text;
    else { absatz = { art: "absatz", text }; bausteine.push(absatz); }
  }
  return bausteine;
}

/* --------------------------------- Ablauf --------------------------------- */

function textEntschluesseln(bytes) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("windows-1252").decode(bytes); }   // ältere Windows-Dateien
}

const ALT_OFFICE = "Das ist eine ältere Office-Datei (.doc, .ppt oder .xls). Speichere sie in Word oder "
  + "PowerPoint mit „Speichern unter“ als .docx/.pptx oder als PDF und wähle die neue Datei.";
const APPLE = "Das ist eine Datei aus Pages, Keynote oder Numbers. Dort über Teilen → Exportieren als "
  + "Word, PowerPoint oder PDF sichern und die neue Datei wählen.";

function ergebnis(art, bausteine, seiten = 0) {
  const { text, abschnitte } = ausBausteinen(bausteine);
  return {
    art, artName: ART_NAME[art], text, abschnitte, seiten,
    hinweis: text.trim() ? "" : "In der Datei steht kein lesbarer Text. Ist es ein eingescanntes Blatt? "
      + "Dann geht es über „Aus Bild“ mit der Texterkennung.",
  };
}

async function archivLesen(bytes) {
  const v = zipVerzeichnis(bytes);
  const nummer = (name) => Number(name.match(/(\d+)\.xml$/)?.[1] || 0);
  if (v.has("word/document.xml")) return ergebnis("docx", wordBausteine(await zipText(bytes, v, "word/document.xml")));
  if (v.has("ppt/presentation.xml")) {
    const folien = [...v.keys()].filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => nummer(a) - nummer(b)).slice(0, SEITEN_MAX);
    const bausteine = [];
    for (const [i, name] of folien.entries()) bausteine.push(...folienBausteine(await zipText(bytes, v, name), i + 1));
    return ergebnis("pptx", bausteine, folien.length);
  }
  if (v.has("xl/workbook.xml")) {
    const gemeinsam = gemeinsameTexte(await zipText(bytes, v, "xl/sharedStrings.xml"));
    const blaetter = [...v.keys()].filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => nummer(a) - nummer(b)).slice(0, SEITEN_MAX);
    const bausteine = [];
    for (const [i, name] of blaetter.entries()) {
      if (blaetter.length > 1) bausteine.push({ art: "titel", stufe: 1, text: "Blatt " + (i + 1) });
      for (const b of tabellenBausteine(await zipText(bytes, v, name), gemeinsam)) bausteine.push(b);
    }
    return ergebnis("xlsx", bausteine, blaetter.length);
  }
  const typ = (await zipText(bytes, v, "mimetype"))?.trim() || "";
  if (typ.endsWith("opendocument.text")) return ergebnis("odt", odfBausteine(await zipText(bytes, v, "content.xml")));
  if (typ.endsWith("opendocument.presentation")) {
    const bausteine = odpBausteine(await zipText(bytes, v, "content.xml"));
    return ergebnis("odp", bausteine, bausteine.filter((b) => b.art === "titel").length);
  }
  if ([...v.keys()].some((n) => n.startsWith("Index/") && n.endsWith(".iwa"))) return { art: "apple", hinweis: APPLE };
  return { art: "unbekannt", hinweis: "Dieses Archiv kennt Anchor nicht. Es liest Word, PowerPoint, Excel und OpenDocument." };
}

/**
 * Eine Datei lesen. `pdfjs` nur für die Prüfungen; im Browser wird es bei
 * Bedarf geladen.
 */
export async function textAusDatei(datei, { pdfjs = null } = {}) {
  const bytes = new Uint8Array(await dateiPruefen(datei).arrayBuffer());
  const name = String(datei.name || "");
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return { ...await archivLesen(bytes), dateiname: name };
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    return { art: "alt", hinweis: ALT_OFFICE, dateiname: name };
  }
  const art = artErkennen(bytes);
  let e;
  if (art === "pdf") {
    const stuecke = await pdfStuecke(bytes, pdfjs || await pdfjsLaden());
    e = ergebnis("pdf", pdfBausteine(zeilenBilden(stuecke)), stuecke.reduce((m, s) => Math.max(m, s.seite), 0));
  } else if (art === "webarchiv") e = ergebnis("html", htmlBausteine(webarchivHtml(bytes) || ""));
  else if (art === "mhtml") e = ergebnis("html", htmlBausteine(mhtmlHtml(textEntschluesseln(bytes)) || ""));
  else if (art === "html") e = ergebnis("html", htmlBausteine(textEntschluesseln(bytes)));
  else {
    const roh = textEntschluesseln(bytes).replace(/^\ufeff/, "");
    if (/^\s*\{/.test(roh)) {
      try {
        const format = JSON.parse(roh)?.format;
        if (format === FORMAT || FORMAT_FRUEHER.includes(format)) {
          return { art: "stapeldatei", artName: ART_NAME.stapeldatei, roh, dateiname: name, hinweis: "" };
        }
      } catch { /* dann eben Text */ }
    }
    const markdown = /\.(md|markdown)$/i.test(name) || /^#{1,6}\s+\S/m.test(roh);
    e = ergebnis(markdown ? "markdown" : "text", markdownBausteine(roh));
    // Eine Tabelle oder Liste bleibt, wie sie war: Zeile für Zeile.
    if (!markdown) e.text = roh.replace(/\r\n?/g, "\n").trim();
  }
  return { ...e, dateiname: name };
}

/** Welche Lesart passt? Eine Liste, wenn die meisten Zeilen Paare sind. */
export function wegVorschlagen(paare, zeilen, abschnitte) {
  if ((paare >= 3 && paare >= 0.6 * zeilen) || (paare >= 2 && paare === zeilen)) return "liste";
  if (abschnitte >= 2) return "abschnitte";
  if (paare >= 3) return "liste";
  return abschnitte ? "abschnitte" : "ki";
}

/** Der Dateiname ohne Endung, als Name des neuen Stapels. */
export function stapelNameAus(dateiname) {
  const ohne = String(dateiname || "").replace(/\.[a-z0-9]{1,10}$/i, "").replace(/[_]+/g, " ").trim();
  return ohne.slice(0, 80) || "Neuer Stapel";
}
