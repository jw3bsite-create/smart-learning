/*
 * Die Stapeldatei: ein ganzer Stapel in einer Datei.
 *
 * CSV und Text kennen nur Vorderseite und Rückseite. Für Mathematik reicht
 * das nicht: Ein Rechenweg hat Schritte, ein Lückentext Lücken, und eine
 * Aufgabe braucht manchmal einen Hinweis. Die Stapeldatei trägt all das —
 * dazu Titel und Fach, damit der Stapel gleich dort landet, wo er hingehört.
 *
 * Gedacht ist sie vor allem für Stapel, die außerhalb der App entstehen,
 * etwa aus einem Arbeitsblatt im Chat. Darum ist sie von Hand lesbar und
 * schreibbar, mit deutschen Schlüsseln:
 *
 *   {
 *     "format": "anchor-stapel", "fassung": 1,
 *     "titel": "Ableitungen", "fach": "Mathematik",
 *     "karten": [
 *       { "vorderseite": "Ableitung von $x^n$", "rueckseite": "$n \\cdot x^{n-1}$" },
 *       { "art": "mehrschritt", "vorderseite": "Leite $f(x)=(2x+1)^3$ ab.",
 *         "schritte": [ { "frage": "Äußere Ableitung", "antwort": "$3(2x+1)^2$" },
 *                       { "frage": "Mal innere", "antwort": "$6(2x+1)^2$" } ] },
 *       { "art": "cloze", "vorderseite": "Die {{Kettenregel}} gilt für Verkettungen." }
 *     ]
 *   }
 *
 * Jede Karte darf `"pflichtbegriffe": "Begriff, Begriff"` tragen (oder eine
 * Liste): Was eine Antwort beim Üben enthalten muss, um als richtig zu zählen.
 *
 * Jede Karte darf `"abschnitt": "Merkmale der Romantik"` tragen. Gleiche
 * Namen ergeben einen Abschnitt, in der Reihenfolge ihres ersten Auftretens
 * (siehe core/abschnitte.js).
 *
 * Eine Datei, die nicht stimmt, wird nicht halb eingelesen: Der Leser sagt,
 * was fehlt, und legt nichts an.
 *
 * Auch eine Tabelle (CSV, mit Semikolon oder Tabulator, 01.12.2026) geht
 * hier hinein — siehe `tabelleLesen`: Eine Spalte „Thema“ oder „Abschnitt“
 * (oder bei drei Spalten ohne Kopfzeile die erste) ergibt Abschnitte.
 */

import { ausZelle } from "./importer.js";
import { KARTENARTEN, clozeAnzahl, artBeimEinlesen, nurLueckenLoesungen } from "./model.js";
import { anzahl } from "./util.js";
import { FELD_MAX, KARTEN_MAX } from "./grenzen.js";

export const FORMAT = "anchor-stapel";
/* Dateien aus der Zeit, als die App Smart Learning hieß, werden weiter
   gelesen — sie liegen auf der Platte und sollen nicht ungültig werden. */
export const FORMAT_FRUEHER = ["smart-learning-stapel", "deep-learning-stapel",
  "deep-dive-stapel"];
export const FASSUNG = 1;

const text = (w) => (w === undefined || w === null ? "" : String(w)).trim().slice(0, FELD_MAX);

/** Eine Karte der Datei prüfen und in die Form der App bringen. */
function karteLesen(roh, nr, meldungen) {
  const wo = "Karte " + nr;
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) {
    meldungen.fehler.push(wo + " ist keine Karte.");
    return null;
  }
  /* Lücken in der Vorderseite machen einen Lückentext, auch ohne "art". */
  const art = artBeimEinlesen(text(roh.art), text(roh.vorderseite ?? roh.term));
  if (art === "bild") {
    meldungen.fehler.push(wo + ": Bildkarten lassen sich nicht über eine Stapeldatei anlegen.");
    return null;
  }
  if (!KARTENARTEN[art]) {
    meldungen.fehler.push(wo + ": unbekannte Art „" + art + "“.");
    return null;
  }
  const vorderseite = text(roh.vorderseite ?? roh.term);
  const rueckseite = text(roh.rueckseite ?? roh.definition);
  const hinweis = text(roh.hinweis ?? roh.hint);
  if (vorderseite.length === FELD_MAX || rueckseite.length === FELD_MAX)
    meldungen.hinweise.push(wo + " war länger als " + FELD_MAX + " Zeichen und wurde gekürzt.");
  /* Pflichtbegriffe: Text mit Kommas oder eine Liste (core/text.js). */
  const pflichtRoh = roh.pflichtbegriffe ?? roh.pflicht;
  const pflicht = Array.isArray(pflichtRoh) ? pflichtRoh.map(text).filter(Boolean).join(", ") : text(pflichtRoh);
  // Die Überschrift, unter der die Karte steht (core/abschnitte.js).
  const abschnitt = text(roh.abschnitt);
  const mit = (karte) => ({ ...karte, ...(abschnitt ? { abschnitt } : {}), ...(pflicht ? { pflicht } : {}) });
  /* Aufgabe (M9): Operator und Zeitvorgabe in Minuten, Rückseite = Erwartungshorizont. */
  if (art === "aufgabe") {
    if (!vorderseite) { meldungen.fehler.push(wo + " hat keine Aufgabenstellung."); return null; }
    if (!rueckseite) { meldungen.fehler.push(wo + " hat keinen Erwartungshorizont."); return null; }
    const minuten = Number(roh.minuten);
    return mit({ art, term: vorderseite, definition: rueckseite, hint: hinweis,
      operator: text(roh.operator), ...(minuten > 0 ? { minuten: Math.round(minuten) } : {}) });
  }

  if (!vorderseite) {
    meldungen.fehler.push(wo + " hat keine Vorderseite.");
    return null;
  }

  if (art === "mehrschritt") {
    const liste = Array.isArray(roh.schritte) ? roh.schritte.slice(0, 100) : [];
    const schritte = liste
      .map((s) => (typeof s === "string" ? { frage: "", antwort: text(s) }
        : { frage: text(s?.frage), antwort: text(s?.antwort) }))
      .filter((s) => s.antwort);
    if (!schritte.length) {
      meldungen.fehler.push(wo + " ist ein Rechenweg ohne Schritte.");
      return null;
    }
    if (schritte.length < liste.length)
      meldungen.hinweise.push(wo + ": Schritte ohne Antwort wurden weggelassen.");
    return mit({ art, term: vorderseite, definition: rueckseite, hint: hinweis, schritte });
  }

  if (art === "cloze") {
    if (!clozeAnzahl(vorderseite)) {
      meldungen.fehler.push(wo + " ist ein Lückentext ohne Lücke. Lücken stehen in {{doppelten Klammern}}.");
      return null;
    }
    const zusatz = nurLueckenLoesungen(vorderseite, rueckseite) ? "" : rueckseite;
    return mit({ art, term: vorderseite, definition: zusatz, hint: hinweis });
  }

  if (!rueckseite) {
    meldungen.fehler.push(wo + " hat keine Rückseite.");
    return null;
  }
  return mit({ art, term: vorderseite, definition: rueckseite, hint: hinweis });
}

/* ------------------------------------------------------------ Tabellen */

const ZU_VIELE = "Mehr als " + KARTEN_MAX + " Karten liest Anchor nicht auf einmal. Teil die Datei auf.";

/* Welche Kopfzeile welche Spalte meint (klein, ohne Umlaute verglichen). */
const KOPF = {
  abschnitt: ["thema", "themen", "abschnitt", "kapitel", "ueberschrift", "gruppe", "topic", "section"],
  vorderseite: ["vorderseite", "vorne", "begriff", "frage", "term", "front", "wort", "aufgabe"],
  rueckseite: ["rueckseite", "hinten", "antwort", "definition", "erklaerung", "bedeutung", "back", "loesung"],
  hinweis: ["hinweis", "tipp", "hint", "eselsbruecke"],
  pflichtbegriffe: ["pflichtbegriffe", "pflicht", "schluesselwoerter"],
};
const flach = (t) => text(t).toLocaleLowerCase("de").replace(/ä/g, "ae").replace(/ö/g, "oe")
  .replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z]/g, "");

/** Das Trennzeichen der ersten Zeile, außerhalb von Anführungszeichen: Tab vor ; vor ,. */
export function trennerRaten(inhalt) {
  const zaehl = { "\t": 0, ";": 0, ",": 0 };
  let inA = false;
  for (const z of String(inhalt || "")) {
    if (z === '"') inA = !inA;
    else if (!inA && z === "\n") break;
    else if (!inA && z in zaehl) zaehl[z] += 1;
  }
  if (zaehl["\t"]) return "\t";
  if (zaehl[";"]) return ";";
  return zaehl[","] ? "," : null;
}

/* CSV mit genau einem Trennzeichen, samt Anführungszeichen und Umbrüchen darin. */
function zeilenLesen(inhalt, trenner) {
  const zeilen = [];
  let feld = "", zeile = [], inA = false;
  const s = String(inhalt || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const z = s[i];
    if (inA) {
      if (z === '"') { if (s[i + 1] === '"') { feld += '"'; i++; } else inA = false; } else feld += z;
    } else if (z === '"' && !feld.trim()) inA = true;
    else if (z === trenner) { zeile.push(feld); feld = ""; }
    else if (z === "\n") { zeile.push(feld); zeilen.push(zeile); zeile = []; feld = ""; }
    else feld += z;
  }
  if (feld || zeile.length) { zeile.push(feld); zeilen.push(zeile); }
  return zeilen.map((z) => z.map((f) => ausZelle(f).trim())).filter((z) => z.some(Boolean));
}

/**
 * Liest eine Tabelle als Stapel. Mit Kopfzeile nach deren Namen; ohne:
 * zwei Spalten = Vorder- und Rückseite, drei = Thema, Vorder-, Rückseite.
 * Ein leeres Thema übernimmt das darüber — so sieht eine Tabelle aus, in
 * der das Thema nur einmal oben steht.
 */
export function tabelleLesen(inhalt, { dateiname = "" } = {}) {
  const meldungen = { fehler: [], hinweise: [] };
  const trenner = trennerRaten(inhalt);
  if (!trenner) {
    meldungen.fehler.push("Das ist weder eine Stapeldatei (kein gültiges JSON) noch eine Tabelle (kein Tabulator, Semikolon oder Komma).");
    return { stapel: null, ...meldungen };
  }
  let zeilen = zeilenLesen(inhalt, trenner);
  if (zeilen.length > KARTEN_MAX + 1 || !zeilen.length) {
    meldungen.fehler.push(zeilen.length ? ZU_VIELE : "In der Tabelle steht keine Karte.");
    return { stapel: null, ...meldungen };
  }
  const kopf = zeilen[0].map(flach);
  const spalteVon = {};
  for (const [feld, namen] of Object.entries(KOPF)) {
    const i = kopf.findIndex((k) => namen.includes(k));
    if (i >= 0) spalteVon[feld] = i;
  }
  if (spalteVon.vorderseite !== undefined || spalteVon.rueckseite !== undefined) {
    zeilen = zeilen.slice(1);
    // Kopfzeile mit nur einem erkannten Namen: die übrigen Spalten der Reihe nach
    const frei = kopf.map((_, i) => i).filter((i) => !Object.values(spalteVon).includes(i));
    if (spalteVon.vorderseite === undefined) spalteVon.vorderseite = frei.shift();
    if (spalteVon.rueckseite === undefined) spalteVon.rueckseite = frei.shift();
  } else if (spalteVon.abschnitt !== undefined) {
    zeilen = zeilen.slice(1);
    const frei = kopf.map((_, i) => i).filter((i) => i !== spalteVon.abschnitt);
    spalteVon.vorderseite = frei[0]; spalteVon.rueckseite = frei[1];
  } else {
    const breite = zeilen.reduce((n, z) => Math.max(n, z.length), 0);
    if (breite >= 3) { spalteVon.abschnitt = 0; spalteVon.vorderseite = 1; spalteVon.rueckseite = 2; }
    else { spalteVon.vorderseite = 0; spalteVon.rueckseite = 1; }
    if (breite >= 3) meldungen.hinweise.push("Drei Spalten ohne Kopfzeile: Die erste gilt als Thema (Abschnitt).");
  }

  const karten = [];
  let thema = "";
  const ohne = [];
  zeilen.forEach((z, i) => {
    const wert = (feld) => (spalteVon[feld] === undefined ? "" : z[spalteVon[feld]] || "");
    if (spalteVon.abschnitt !== undefined && wert("abschnitt")) thema = wert("abschnitt");
    const vorn = wert("vorderseite"), hinten = wert("rueckseite");
    if (!vorn && !hinten) return;               // nur ein Thema in der Zeile
    const luecke = clozeAnzahl(vorn) > 0;      // Lückentext braucht keine Rückseite
    if (!vorn || (!hinten && !luecke)) { ohne.push(i + 1); return; }
    const roh = { vorderseite: vorn, rueckseite: hinten, hinweis: wert("hinweis"),
      pflichtbegriffe: wert("pflichtbegriffe"), abschnitt: thema };
    const k = karteLesen(roh, karten.length + 1, meldungen);
    if (k) karten.push(k);
  });
  if (ohne.length) meldungen.hinweise.push(anzahlZeilen(ohne.length) + " ohne Vorder- oder Rückseite übersprungen.");
  if (!karten.length) {
    meldungen.fehler.push("In der Tabelle steht keine Karte.");
    return { stapel: null, ...meldungen };
  }
  if (meldungen.fehler.length) return { stapel: null, ...meldungen };
  return {
    stapel: { titel: titelAusDatei(dateiname) || "Eingelesener Stapel", fach: "", beschreibung: "", karten },
    ...meldungen,
  };
}

const anzahlZeilen = (n) => (n === 1 ? "Eine Zeile" : n + " Zeilen");
const titelAusDatei = (name) => text(name).replace(/\.[a-z0-9]{1,5}$/i, "").replace(/[_]+/g, " ").trim();

/** Sieht der Text nach JSON aus (oder nach JSON im Codeblock)? */
const wieJson = (inhalt) => /^\s*(```[a-z]*\s*)?[{[]/i.test(String(inhalt || ""));

/**
 * Liest eine Stapeldatei — oder, wenn es kein JSON ist, eine Tabelle.
 * Ergebnis: `{ stapel: { titel, fach, beschreibung, karten }, fehler, hinweise }`.
 * `stapel` ist null, sobald es einen Fehler gibt.
 */
export function stapeldateiLesen(inhalt, { dateiname = "" } = {}) {
  if (!wieJson(inhalt)) return tabelleLesen(inhalt, { dateiname });
  const meldungen = { fehler: [], hinweise: [] };
  const aus = () => ({ stapel: null, ...meldungen });

  let daten;
  try {
    /* Aus dem Chat kopiert, steckt die Datei gern noch in einem Codeblock. */
    const roh = String(inhalt || "").trim()
      .replace(/^```[a-z]*\s*/i, "").replace(/\s*```$/, "");
    daten = JSON.parse(roh);
  } catch (e) {
    meldungen.fehler.push("Das ist keine lesbare Stapeldatei (kein gültiges JSON).");
    return aus();
  }

  /* Die frühere Ausfuhr der App: { stapel, karten } in ihrer eigenen Form. */
  if (daten && daten.stapel && Array.isArray(daten.karten) && !daten.format) {
    daten = {
      format: FORMAT, fassung: FASSUNG,
      titel: daten.stapel.title, beschreibung: daten.stapel.description,
      karten: daten.karten.filter((k) => k && !k.deleted),
    };
  }

  if (!daten || typeof daten !== "object" || Array.isArray(daten)) {
    meldungen.fehler.push("Das ist keine Stapeldatei.");
    return aus();
  }
  if (daten.format && daten.format !== FORMAT && !FORMAT_FRUEHER.includes(daten.format)) {
    meldungen.fehler.push("Unbekanntes Format „" + daten.format + "“.");
    return aus();
  }
  if (Number(daten.fassung) > FASSUNG) {
    meldungen.fehler.push("Die Datei stammt aus einer neueren Fassung der App.");
    return aus();
  }
  if (!Array.isArray(daten.karten) || daten.karten.length === 0) {
    meldungen.fehler.push("Die Datei enthält keine Karten.");
    return aus();
  }

  if (daten.karten.length > KARTEN_MAX) {
    meldungen.fehler.push(ZU_VIELE);
    return aus();
  }

  const karten = daten.karten.map((k, i) => karteLesen(k, i + 1, meldungen));
  if (meldungen.fehler.length) return aus();

  return {
    stapel: {
      titel: text(daten.titel) || titelAusDatei(dateiname) || "Eingelesener Stapel",
      fach: text(daten.fach),
      beschreibung: text(daten.beschreibung),
      karten,
    },
    ...meldungen,
  };
}

/** Das Fach der Datei unter den vorhandenen finden, ohne auf Groß und klein zu achten. */
export function passendesFach(name, faecher) {
  const gesucht = text(name).toLocaleLowerCase("de");
  if (!gesucht) return null;
  return faecher.find((f) => !f.deleted && text(f.name).toLocaleLowerCase("de") === gesucht) || null;
}

/** Wie viele Karten welcher Art — für die Vorschau vor dem Anlegen. */
export function artenZaehlen(karten) {
  const zahl = {};
  for (const k of karten) zahl[k.art] = (zahl[k.art] || 0) + 1;
  return zahl;
}

const MEHRZAHL = { cloze: ["Lückentext", "Lückentexte"], bild: ["Bildkarte", "Bildkarten"],
  mehrschritt: ["Rechenweg", "Rechenwege"], aufgabe: ["Aufgabe", "Aufgaben"] };

/** „12 Karten, davon 3 Lückentexte und 1 Rechenweg“ */
export function artenSatz(karten) {
  const zahl = artenZaehlen(karten);
  const besondere = Object.keys(MEHRZAHL).filter((art) => zahl[art]).map((art) => anzahl(zahl[art], ...MEHRZAHL[art]));
  const alle = anzahl(karten.length, "Karte", "Karten");
  if (!besondere.length) return alle;
  return alle + ", davon " + (besondere.length > 1 ? besondere.slice(0, -1).join(", ") + " und " : "") + besondere.at(-1);
}

/** Ein Stapel der App als Stapeldatei. Lernstand und Bilder bleiben draußen. */
export function alsStapeldatei(stapel, karten, fach = null) {
  const abschnittName = new Map((stapel?.abschnitte || []).map((a) => [a.id, a.titel]));
  const aus = {
    format: FORMAT, fassung: FASSUNG,
    titel: stapel?.title || "",
    ...(fach?.name ? { fach: fach.name } : {}),
    ...(stapel?.description ? { beschreibung: stapel.description } : {}),
    karten: karten.filter((k) => !k.deleted).map((k) => alsEintrag(k, abschnittName)).filter(lesbar),
  };
  return JSON.stringify(aus, null, 2);
}

/** Eine Karte, wie sie in der Stapeldatei steht. */
function alsEintrag(k, abschnittName = new Map()) {
  // Bilder reisen nicht mit; eine Bildkarte wird so zur gewöhnlichen.
  const art = k.art && KARTENARTEN[k.art] && k.art !== "bild" ? k.art : "frei";
  const karte = { ...(art !== "frei" ? { art } : {}), vorderseite: k.term || "" };
  if (k.definition) karte.rueckseite = k.definition;
  if (art === "mehrschritt")
    karte.schritte = (k.schritte || []).map((s) => ({ frage: s.frage || "", antwort: s.antwort || "" }));
  if (k.hint) karte.hinweis = k.hint;
  if (k.pflicht) karte.pflichtbegriffe = k.pflicht;
  if (art === "aufgabe") {
    if (k.operator) karte.operator = k.operator;
    if (k.minuten) karte.minuten = k.minuten;
  }
  if (k.abschnitt && abschnittName.get(k.abschnitt)) karte.abschnitt = abschnittName.get(k.abschnitt);
  return karte;
}

/* Eine einzige unlesbare Karte, etwa ohne Antwort oder nur mit Bild, machte
   die ganze Datei beim Einlesen ungültig. Sie bleibt darum draußen, und das
   Blatt „Sichern als“ sagt es (`ohneStapeldatei`). */
const lesbar = (eintrag) => karteLesen(eintrag, 1, { fehler: [], hinweise: [] }) !== null;

/** Wie viele Karten in einer Stapeldatei keinen Platz haben. */
export const ohneStapeldatei = (karten) => karten.filter((k) => !k.deleted && !lesbar(alsEintrag(k))).length;

/**
 * Kommt eine Datei als Stapeldatei in Frage? Gesammelt wird beim Ablegen eines
 * ganzen Ordners, dort liegen auch Bilder und anderes. Nur nach dem Namen
 * entschieden; was dann nicht lesbar ist, meldet das Einlesen selbst.
 */
export function istStapelDateiname(name) {
  return /\.(json|csv|tsv|txt)$/i.test(String(name || "")) && !String(name).startsWith(".");
}
