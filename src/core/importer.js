/*
 * Einfuhr und Ausfuhr von Karten als Text.
 *
 * Vorlage ist die Einfuhr bei Quizlet: ein Kasten zum Hineinkopieren, dazu die
 * Wahl, was Vorder- von Rückseite trennt und was eine Karte von der nächsten.
 */

import { seitenFuer } from "./kartenseiten.js";
import { kartenArt } from "./model.js";

export const SPALTEN_TRENNER = [
  ["tab", "Tabulator", "\t"],
  ["komma", "Komma", ","],
  ["semikolon", "Semikolon", ";"],
  ["strich", "Gedankenstrich", " - "],
  ["doppelpunkt", "Doppelpunkt", ":"],
  ["gleich", "Gleichheitszeichen", "="],
  ["eigen", "Eigenes Zeichen", null],
];

export const ZEILEN_TRENNER = [
  ["zeile", "Neue Zeile", "\n"],
  ["leerzeile", "Leerzeile", "\n\n"],
  ["semikolon", "Semikolon", ";"],
  ["eigen", "Eigenes Zeichen", null],
];

/*
 * Ein Tabellenprogramm hält eine Zelle für eine Formel, die mit = + - oder @
 * beginnt: Aus „-ung“ würde ein Fehler, aus „=1+1“ eine 2. Davor steht in der
 * Datei darum ein Apostroph mit geschütztem Leerzeichen; ein Apostroph allein
 * wäre von einem echten („'-ing' form“) nicht zu unterscheiden. Beim Lesen
 * fällt genau einer dieser Vorsätze wieder weg (Regel 284).
 */
const SCHUTZ = "'\u00A0";
const alsZelle = (t) => {
  const s = String(t ?? "");
  return '"' + (/^\s*[=+\-@＝＋－＠]/.test(s) || s.startsWith(SCHUTZ) ? SCHUTZ + s : s).replace(/"/g, '""') + '"';
};
export const ausZelle = (s) => (s.startsWith(SCHUTZ) ? s.slice(SCHUTZ.length) : s);

function zeichenFuer(liste, schluessel, eigen) {
  if (schluessel === "eigen") return eigen || "\t";
  const treffer = liste.find((t) => t[0] === schluessel);
  return treffer ? treffer[2] : "\t";
}

/**
 * Zerlegt einen Textblock in Kartenpaare.
 * Gibt `{ paare, uebrig }` zurück — `uebrig` sind Zeilen ohne erkennbare Rückseite.
 */
export function zerlege(text, opt = {}) {
  const {
    spalte = "tab", spalteEigen = "", zeile = "zeile", zeileEigen = "",
    tauschen = false,
  } = opt;
  const spaltenZeichen = zeichenFuer(SPALTEN_TRENNER, spalte, spalteEigen);
  const zeilenZeichen = zeichenFuer(ZEILEN_TRENNER, zeile, zeileEigen);

  const roh = String(text || "").replace(/\r\n/g, "\n");
  const stuecke = zeilenZeichen === "\n\n"
    ? roh.split(/\n{2,}/)
    : roh.split(zeilenZeichen);

  const paare = [], uebrig = [];
  for (const stueck of stuecke) {
    const s = stueck.trim();
    if (!s) continue;
    let stelle = s.indexOf(spaltenZeichen);
    // Der Gedankenstrich kommt auch als Halbgeviertstrich vor.
    if (stelle < 0 && spaltenZeichen === " - ") stelle = s.indexOf(" – ");
    if (stelle < 0) { uebrig.push(s); continue; }
    const laenge = s.slice(stelle).startsWith(" – ") ? 3 : spaltenZeichen.length;
    const vorn = ausZelle(s.slice(0, stelle).trim());
    const hinten = ausZelle(s.slice(stelle + laenge).trim()).replace(/\n/g, " ");
    if (!vorn && !hinten) continue;
    paare.push(tauschen ? { term: hinten, definition: vorn } : { term: vorn, definition: hinten });
  }
  return { paare, uebrig };
}

/** Vollwertiges CSV-Lesen samt Anführungszeichen. */
export function csvLesen(text) {
  const zeilen = [];
  let feld = "", zeile = [], inAnfuehrung = false;
  const s = String(text || "").replace(/\r\n/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const z = s[i];
    if (inAnfuehrung) {
      if (z === '"') {
        if (s[i + 1] === '"') { feld += '"'; i++; } else inAnfuehrung = false;
      } else feld += z;
    } else if (z === '"') inAnfuehrung = true;
    else if (z === "," || z === ";" || z === "\t") { zeile.push(feld); feld = ""; }
    else if (z === "\n") { zeile.push(feld); zeilen.push(zeile); zeile = []; feld = ""; }
    else feld += z;
  }
  if (feld || zeile.length) { zeile.push(feld); zeilen.push(zeile); }
  return zeilen.map((z) => z.map(ausZelle)).filter((z) => z.some((f) => f.trim()));
}

/* Ein Rechenweg trägt seine Antwort in den Schritten; ohne sie ginge er halb verloren. */
const rueckseite = (k) => (kartenArt(k) === "mehrschritt" ? [seitenFuer(k, "td").antwort, k.definition].filter((t, i, a) => t && a.indexOf(t) === i).join("\n") : k.definition);

/** Karten als CSV, tauglich für Tabellenkalkulation und für Quizlet selbst. */
export function alsCsv(karten) {
  return karten.map((k) => alsZelle(k.term) + "," + alsZelle(rueckseite(k))).join("\n");
}

/* ===================================================================== */
/*  Anki — Ein- und Ausfuhr                                              */
/* ===================================================================== */

/**
 * Karten im Anki-Textformat: Tabulator zwischen den Feldern, Kopfzeilen mit
 * Rautezeichen. Anki liest das ohne Umstände ein.
 *
 * Warum überhaupt: Zwei Jahre Wiederholungen dürfen nicht in einer selbst
 * gebauten App gefangen sein. Wer diese App eines Tages nicht mehr will, soll
 * seinen Bestand mitnehmen können.
 */
export function alsAnkiText(karten, { stapelName = "Anchor" } = {}) {
  /* Die Datei gilt als HTML: „a < b“ verschwände sonst als unbekannte Auszeichnung.
     Ein Feld mit Anführungszeichen oder Raute vorn steht in Anführungszeichen,
     sonst läse Anki es als Feldgrenze oder überginge die Zeile. */
  const sauber = (t) => {
    const feld = String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\t/g, " ").replace(/\r?\n/g, "<br>");
    return /^#|"/.test(feld) ? '"' + feld.replace(/"/g, '""') + '"' : feld;
  };
  const kopf = [
    "#separator:tab",
    "#html:true",
    "#deck:" + stapelName,
    "#columns:Vorderseite\tRückseite\tHinweis\tMarkierung",
  ];
  const zeilen = karten.map((k) => [
    sauber(k.term), sauber(rueckseite(k)), sauber(k.hint),
    k.starred ? "markiert" : "",
  ].join("\t"));
  return [...kopf, ...zeilen].join("\n");
}

/**
 * Vollständige Ausfuhr als CSV — mit dem Lernstand, nicht nur mit dem Text.
 * Diese Datei ist die eigentliche Versicherung gegen das Eingesperrtsein.
 */
export function alsCsvMitPlan(karten, zustaende = {}, { stapelVon, fachVon } = {}) {
  const kopf = ["kennung", "richtung", "vorderseite", "rueckseite", "hinweis",
    "stapel", "fach", "herkunft", "faellig", "stabilitaet", "schwierigkeit",
    "wiederholungen", "rueckfaelle", "zustand"];
  const zeilen = [];
  const jeKarte = new Map();
  for (const z of Object.values(zustaende)) {
    if (!jeKarte.has(z.cardId)) jeKarte.set(z.cardId, []);
    jeKarte.get(z.cardId).push(z);
  }
  for (const k of karten) {
    const stapel = stapelVon ? stapelVon(k.setId) : null;
    const fach = fachVon && stapel?.subjectId ? fachVon(stapel.subjectId) : null;
    const liste = jeKarte.get(k.id) || [null];
    for (const z of liste) {
      zeilen.push([
        k.id, z?.richtung || "td", k.term, rueckseite(k), k.hint || "",
        stapel?.title || "", fach?.name || "", k.created_by || "selbst",
        z?.due ? new Date(z.due).toISOString() : "",
        z?.stability ?? "", z?.difficulty ?? "", z?.reps ?? 0, z?.lapses ?? 0,
        z?.state ?? 0,
      ].map(alsZelle).join(","));
    }
  }
  return [kopf.map(alsZelle).join(","), ...zeilen].join("\n");
}

/* Die Felder einer Zeile. In Anführungszeichen steht eines nur, wenn sie das ganze Feld umschließen. */
function ankiZeilen(text, trenner) {
  const zeilen = [];
  let zeile = [], i = 0;
  const ende = (j) => j >= text.length || text[j] === "\n" || text.startsWith(trenner, j);
  while (i <= text.length) {
    let j = i, feld = null;
    if (text[i] === '"') {
      for (j = i + 1; j < text.length; j++) {
        if (text[j] !== '"') continue;
        if (text[j + 1] === '"') { j++; continue; }
        if (ende(j + 1)) { feld = text.slice(i + 1, j).replace(/""/g, '"'); j++; }
        break;
      }
    }
    if (feld === null) {
      j = i;
      while (!ende(j)) j++;
      feld = text.slice(i, j);
    }
    zeile.push(feld);
    if (j < text.length && text[j] !== "\n") { i = j + trenner.length; continue; }
    zeilen.push(zeile);
    zeile = [];
    i = j + 1;
  }
  return zeilen;
}

/**
 * Liest eine Anki-Textausfuhr.
 * Erkennt die Kopfzeilen mit Rautezeichen und das dort genannte Trennzeichen.
 */
export function ankiLesen(text) {
  const zeilen = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  let trenner = "\t";
  /* Nur die Zeilen mit einer Raute sind Angaben oder Anmerkungen; ein Feld, das mit einer beginnt, steht in Anführungszeichen. */
  const rest = zeilen.filter((zeile) => {
    if (!zeile.startsWith("#")) return true;
    const name = zeile.match(/^#separator:\s*(.+)$/i)?.[1].trim().toLowerCase();
    if (name) trenner = { tab: "\t", comma: ",", semicolon: ";", pipe: "|", colon: ":", space: " " }[name] || name;
    return false;
  });
  const entkleiden = (t) => String(t || "")
    .replace(/<br\s*\/?>|<\/(div|p|li)>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .trim();
  return ankiZeilen(rest.join("\n"), trenner).map((felder) => ({
    term: entkleiden(felder[0]),
    definition: entkleiden(felder[1]),
    hint: entkleiden(felder[2]),
    starred: /markiert|marked|starred/i.test(felder[3] || ""),
  })).filter((k) => k.term || k.definition);
}

/* ===================================================================== */
/*  Quizlet                                                              */
/* ===================================================================== */

/*
 * Ein Stapel aus Quizlet.
 *
 * Quizlet gibt unter „Exportieren" einen Textblock heraus, und zwar in der
 * Form, die dort gerade eingestellt ist: Tabulator oder Komma zwischen den
 * Seiten, neue Zeile oder Leerzeile zwischen den Karten. Wer das nicht weiss,
 * waehlt hier falsch und bekommt eine einzige Karte mit dem ganzen Text.
 *
 * Darum raet diese Funktion beides selbst: Sie probiert die ueblichen
 * Kombinationen durch und nimmt die, bei der die meisten Zeilen aufgehen.
 * Nebenbei fallen Kopfzeilen, Nummerierungen und doppelte Karten weg.
 *
 * Eine Adresse hilft nicht: Quizlet gibt seine Inhalte nicht an fremde Seiten
 * heraus. Kopieren (oder die heruntergeladene Datei) ist der einzige Weg —
 * aus „Exportieren“, mit dem Quizlet-Knopf (core/quizletknopf.js) oder durch
 * Markieren der Begriffsliste auf der Seite. Im letzten Fall stehen Vorder-
 * und Rückseite in abwechselnden Zeilen (`abwechselnd`).
 */

/* Die Überschrift über der Begriffsliste einer Quizlet-Seite. Steht sie im
   Text, wurde die Seite markiert und kopiert. */
export const SEITEN_KOPF = /^\s*(begriffe in diesem (lern)?set|terms in this set)\b.*$/i;

/** Steht da nur ein Link zu Quizlet statt der Karten? */
export function nurQuizletLink(text) {
  const s = String(text || "").trim();
  if (!/quizlet\.com\//i.test(s) || s.length > 400) return false;
  return s.split("\n").filter((z) => z.trim()).length <= 3 && !s.includes("\t");
}

/* Doppelte fallen weg, Felder werden gesäubert — für jede Lesart gleich. */
export function aufbereiten(rohPaare) {
  const gesehen = new Set();
  /* „1. la casa, 2. el perro“ ist eine Nummerierung, „1. Weltkrieg“ gehört
     zur Frage: Weg darf die Zahl nur, wenn alle Zeilen der Reihe nach zählen. */
  const nummern = rohPaare.map((p) => Number(String(p.term || "").match(NUMMER)?.[1]));
  const nummeriert = nummern.length > 1 && nummern.every((n, i) => n === nummern[0] + i);
  const paare = [];
  let doppelte = 0;
  for (const paar of rohPaare) {
    const term = saeubereFeld(nummeriert ? String(paar.term).replace(NUMMER, "") : paar.term);
    const definition = saeubereFeld(paar.definition);
    if (!term && !definition) continue;
    const schluessel = term.toLowerCase() + "\u0001" + definition.toLowerCase();
    if (gesehen.has(schluessel)) { doppelte += 1; continue; }
    gesehen.add(schluessel);
    paare.push({ term, definition });
  }
  return { paare, doppelte };
}

/*
 * Vorder- und Rückseite in abwechselnden Zeilen: so, wie die Begriffsliste
 * aus der Quizlet-Seite kommt, wenn man sie markiert und kopiert. Leere
 * Zeilen und die Überschrift der Liste zählen nicht. Eine Zeile am Ende
 * ohne Partner wird gemeldet.
 */
function abwechselndLesen(text) {
  /* Beim Markieren der Quizlet-Seite kommt manches doppelt mit (ein Text für
     den Bildschirmleser neben dem sichtbaren). Steht eine Zeile zweimal
     hintereinander, zählt sie einmal. */
  const zeilen = text.split("\n").map((z) => z.trim()).filter((z) => z && !SEITEN_KOPF.test(z))
    .filter((z, i, alle) => i === 0 || z !== alle[i - 1]);
  const roh = [];
  for (let i = 0; i + 1 < zeilen.length; i += 2) roh.push({ term: zeilen[i], definition: zeilen[i + 1] });
  const { paare, doppelte } = aufbereiten(roh);
  return {
    paare, doppelte, spalte: "abwechselnd", zeile: "zeile",
    uebrig: zeilen.length % 2 ? [saeubereFeld(zeilen[zeilen.length - 1])] : [],
  };
}

const KOPFZEILE = /^\s*(begriff|term|vorderseite|front|frage)\s*[\t;,|-]+\s*(definition|erkl\u00e4rung|erklaerung|r\u00fcckseite|rueckseite|back|antwort)\s*$/i;

/** Nummerierung am Zeilenanfang: „1. ", „12) " */
const NUMMER = /^\s*(\d{1,3})\s*[.)]\s+/;

function saeubereFeld(text) {
  let s = String(text || "").trim();
  // Anfuehrungszeichen, wie CSV sie um Felder legt
  if (/^".*"$/s.test(s)) s = s.slice(1, -1).replace(/""/g, '"');
  return s.replace(/\s*\n\s*/g, " ").replace(/[ \t]{2,}/g, " ").trim();
}

export function quizletLesen(text, { abwechselnd = false } = {}) {
  const roh = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
  /* Ein Link ist keine Karte. Vorher wurde er am Doppelpunkt geteilt und
     ergab eine Karte „https“ mit dem Rest der Adresse als Rückseite. */
  if (!roh || nurQuizletLink(roh)) return { paare: [], uebrig: [], spalte: "tab", zeile: "zeile", doppelte: 0 };
  if (abwechselnd) return abwechselndLesen(roh);

  // Eine Kopfzeile wie „Begriff — Definition" gehoert nicht in die Karten.
  const zeilen = roh.split("\n");
  const ohneKopf = KOPFZEILE.test(zeilen[0]) ? zeilen.slice(1).join("\n") : roh;

  /*
   * Bewertung: Jedes erkannte Paar zaehlt, jede uebrige Zeile zaehlt doppelt
   * dagegen. Ein Trennzeichen, das nur die Haelfte der Zeilen trifft, ist
   * schlechter als keins — dann bleibt lieber alles ungeteilt stehen, und man
   * sieht es in der Durchsicht.
   */
  const kandidaten = [];

  /*
   * Die Leerzeile kommt nur in Frage, wenn es ueberhaupt eine gibt.
   * Sonst gewinnt sie jeden Vergleich: Ohne Leerzeile ist der ganze Text ein
   * Stueck, das erste Trennzeichen darin ergibt genau ein Paar und keine
   * uebrige Zeile — eine einzige Karte mit der ganzen Vokabelliste als
   * Rueckseite, und nach der Bewertung waere das die beste Lesart.
   */
  const zeilenArten = /\n\s*\n/.test(ohneKopf) ? ["zeile", "leerzeile"] : ["zeile"];

  for (const zeile of zeilenArten) {
    for (const spalte of ["tab", "strich", "semikolon", "komma", "doppelpunkt", "gleich"]) {
      const e = zerlege(ohneKopf, { spalte, zeile });
      const halbe = e.paare.filter((pp) => !pp.term || !pp.definition).length;
      kandidaten.push({
        spalte, zeile, ...e,
        punkte: e.paare.length - halbe - 2 * e.uebrig.length,
      });
    }
  }

  /*
   * Bei Komma als Trenner legt Quizlet Anfuehrungszeichen um Felder, die
   * selbst ein Komma enthalten. Nach dem ersten Komma zu teilen zerschneidet
   * dann mitten im Feld, darum hier das vollwertige CSV-Lesen als eigene
   * Lesart.
   */
  if (/"/.test(ohneKopf) && /[,;\t]/.test(ohneKopf)) {
    const reihen = csvLesen(ohneKopf).filter((r) => r.length >= 2);
    const paare = reihen.map((r) => ({ term: r[0], definition: r.slice(1).join(", ") }));
    kandidaten.push({
      spalte: "komma", zeile: "zeile", paare, uebrig: [],
      punkte: paare.length + 1,        // knapp vor dem einfachen Teilen
    });
  }

  kandidaten.sort((a, b) => b.punkte - a.punkte);
  let beste = kandidaten[0];

  /*
   * Geht nichts auf, wird nach Zeilen berichtet, nicht nach Bloecken: „drei
   * Zeilen ohne Rueckseite" sagt, was zu tun ist; ein einziger Klumpen nicht.
   */
  if (!beste.paare.length)
    beste = kandidaten.find((k) => k.zeile === "zeile" && k.spalte === "tab") || beste;

  /* Von der Quizlet-Seite kopiert: Dort stehen die Seiten in abwechselnden
     Zeilen. Ein Gedankenstrich in einem Begriff ergäbe sonst ein paar
     zufällige Paare und verdrängte die richtige Lesart. */
  if (roh.split("\n").some((z) => SEITEN_KOPF.test(z))) {
    const zeilenweise = abwechselndLesen(roh);
    if (zeilenweise.paare.length > beste.paare.length) return zeilenweise;
  }

  const { paare, doppelte } = aufbereiten(beste.paare);

  return {
    paare,
    uebrig: beste.uebrig.map(saeubereFeld).filter(Boolean),
    spalte: beste.spalte,
    zeile: beste.zeile,
    doppelte,
  };
}
