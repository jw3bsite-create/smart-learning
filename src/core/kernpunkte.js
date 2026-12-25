/*
 * Kernpunkt-Abgleich vor der Selbstbewertung (M1, Recherche 1.12.2026).
 *
 * FSRS lernt aus den eigenen Bewertungen. Ein zu großzügiges „Gut“ streckt
 * die Abstände, ohne dass man es merkt. Eine Musterlösung, in einzelne
 * Kernpunkte zerlegt, macht das Urteil deutlich genauer: Man hakt ab, was
 * man hatte, statt die Lösung im Ganzen „ungefähr“ wiederzuerkennen.
 *
 * Kernpunkte sind die Listenzeilen der Rückseite (`gliederung`). Karten ohne
 * Liste (Vokabeln, Kurzfakten) bleiben genau wie bisher.
 *
 * Aus dem Abhaken folgt eine Note, sie wird aber nur neben der gewählten
 * gespeichert (Regel 120). Zu sehen ist sie nicht: Eine hervorgehobene
 * Antwort wäre schon ein Vorschlag (Regel 256).
 */

import { NOTEN } from "./fsrs.js";
import { istMathe } from "./text.js";

/* ------------------------------ Die Gliederung ----------------------------- */

const PUNKT = /^\s*•\s*(.*)$/;
const STRICH = /^\s*[-–*]\s+(\S.*)$/;

/** So lang darf eine Zeile höchstens sein, damit mehrere untereinander eine Liste sind. */
const KURZ = 60;
const AB_ZEILEN = 3;

const woerter = (z) => z.match(/[\p{L}\p{N}]+/gu) || [];
const kleinBeginnt = (z) => /^\p{Ll}(?!\p{Lu})/u.test(z);          // „pH“ und „mRNA“ nicht
/* Nummerierte Zeilen und Pfeile sind ein Weg, keine Aufzählung. */
const NUMMER = /^(\(?(\d+|[a-zA-Z])[.)]\s|[→⇒=<>|])/;
/* Endet eine Zeile so, geht der Satz in der nächsten weiter. */
const LAEUFT_WEITER = /([,;:–…(-]|\s(und|oder|sowie|als|wie|dass|weil|wenn|der|die|das|dem|den|des|ein|eine|einen|einem|einer|von|vom|zu|zum|zur|in|im|am|an|auf|aus|bei|mit|für|durch|um|nach|über|unter|ist|sind|wird|werden))$/i;
const CODE = /[{}]|\(\)|;\s*$|==|=>|<\/?[a-z][^>]*>|^(def|if|elif|else|for|while|return|import|print|public|private|int|let|const|var|SELECT|FROM|WHERE|INSERT|UPDATE|JOIN)\b/;

/* Reimen sich in vier und mehr Zeilen zwei Zeilenenden, ist es ein Gedicht. Gleiche Nachsilben sind kein Reim. */
const NACHSILBE = /(ungs?|ungen|heit|keit|heiten|keiten|ions?|ionen|ismus|schaft|schaften|ment|mente|lich|isch|tät|ieren)$/;
function reimtSich(zeilen) {
  if (zeilen.length < 4 || zeilen.some((z) => woerter(z).length < 3)) return false;
  const enden = zeilen.slice(0, 4).map((z) => woerter(z).at(-1).toLowerCase());
  const laut = enden.map((w) => (NACHSILBE.test(w) ? null : /[aeiouyäöü]+[^aeiouyäöü]+(e[^aeiouyäöü]*)?$/.exec(w)?.[0]));
  return laut.some((x, i) => x && laut.indexOf(x) < i && enden.indexOf(enden[i]) === i);
}

/* „pH 7“ und „Radius $r$“ sind keine Rechnung, „2x + 3“ und „$x^2$“ schon. */
const ohneFormeln = (z) => z.replace(/\$[^$]*\$/g, " 1+1 ");
const rechnung = (z) => istMathe(ohneFormeln(z)) && /[+*/^·×÷√∫∑∏±]/.test(ohneFormeln(z));

/** Mehrere kurze Zeilen untereinander, von denen keine in die nächste läuft. Im Zweifel nein. */
function sindKurzeZeilen(zeilen) {
  if (zeilen.length < AB_ZEILEN) return false;
  if (zeilen.some((z) => z.length > KURZ || NUMMER.test(z) || CODE.test(z) || z.includes("$$") || z.includes("=") || rechnung(z) || /[?:]$/.test(z))) return false;
  if (zeilen.filter((z) => istMathe(ohneFormeln(z))).length * 2 >= zeilen.length) return false;
  if (zeilen.slice(0, -1).some((z) => LAEUFT_WEITER.test(z))) return false;
  /* Ein Punkt am Ende trägt jede Zeile oder keine, sonst ist es ein Satz in Zeilen. */
  const mitPunkt = zeilen.filter((z) => /[.!]$/.test(z)).length;
  if (mitPunkt && mitPunkt < zeilen.length) return false;
  const klein = zeilen.filter(kleinBeginnt).length;
  if (klein && klein < zeilen.length && zeilen.some((z) => woerter(z).length > 1)) return false;
  if (zeilen.some((z) => (z.match(/[„«]/g) || []).length !== (z.match(/[“”»]/g) || []).length)) return false;
  return !reimtSich(zeilen);
}

const NAME = /^((\p{Lu}[\p{L}.-]*|von|van|de|der|zu)[ ,]*)+(\d{4}.*)?$/u;

/* Welche Striche am Zeilenanfang eine Aufzählung sind: nicht das Minus einer Rechnung, nicht „– Goethe“ unter einem Zitat. */
function strichZeilen(zeilen) {
  const listenzeilen = new Set();
  let davor = "", davorMinus = false;
  zeilen.forEach((z, i) => {
    const text = z.match(STRICH)?.[1].trim();
    if (!z.trim()) return;
    const minus = Boolean(text) && !text.includes("$") && istMathe(text)
      && (davorMinus || (davor && !davor.endsWith(":") && !STRICH.test(davor) && !PUNKT.test(davor) && istMathe(davor)));
    if (text && !minus) listenzeilen.add(i);
    davor = z.trim(); davorMinus = minus;
  });
  if (listenzeilen.size === 1) {
    const [i] = listenzeilen, text = zeilen[i].match(STRICH)[1].trim();
    const vorher = zeilen.slice(0, i).filter((z) => z.trim()).at(-1)?.trim();
    if (istMathe(text) || (vorher && !/[:?]$/.test(vorher) && !PUNKT.test(vorher) && (woerter(text).length <= 3 || NAME.test(text)))) return new Set();
  }
  return listenzeilen;
}

const zuletztGegliedert = new Map();

/**
 * Wie ein Kartentext zu zeigen ist: [{ absatz }] und [{ liste: [Zeile …] }], in der
 * Reihenfolge des Textes. Gespeichert wird davon nichts, der Text bleibt, wie er ist.
 *
 * Eine Liste sind Zeilen mit „•“, mit „- “, „– “ oder „* “ am Anfang und drei oder
 * mehr kurze Zeilen untereinander. Rechenwege und Lückentexte (`art`) kennen nur „•“,
 * ebenso ein Erwartungshorizont, in dem es „•“ gibt: Dort zählt jede Zeile Punkte.
 */
export function gliederung(text, art = "frei") {
  const s = String(text || "");
  const schluessel = art + "|" + s;
  const schon = zuletztGegliedert.get(schluessel);
  if (schon) return schon;
  const aus = gliedern(s, art);
  if (zuletztGegliedert.size > 500) zuletztGegliedert.clear();
  zuletztGegliedert.set(schluessel, aus);
  return aus;
}

function gliedern(s, art) {
  const zeilen = s.split(/\r?\n/);
  const nurPunkte = art === "mehrschritt" || art === "cloze" || (art === "aufgabe" && zeilen.some((z) => PUNKT.test(z)));
  const striche = nurPunkte || s.includes("$$") || s.includes("```") ? new Set() : strichZeilen(zeilen);
  const teile = [];
  const absatz = (z) => { if (teile.at(-1)?.absatz === undefined) teile.push({ absatz: z }); else teile.at(-1).absatz += "\n" + z; };
  const listenzeile = (z) => { if (z) { if (teile.at(-1)?.liste) teile.at(-1).liste.push(z); else teile.push({ liste: [z] }); } };
  zeilen.forEach((z, i) => {
    const m = z.match(PUNKT) || (striche.has(i) ? z.match(STRICH) : null);
    if (m) listenzeile(m[1].trim());
    /* Eingerückt unter einer Listenzeile gehört zu ihr. */
    else if (/^\s+\S/.test(z) && teile.at(-1)?.liste) teile.at(-1).liste.push(teile.at(-1).liste.pop() + "\n" + z.trim());
    else if (z.trim() || !teile.at(-1)?.liste) absatz(z);
  });
  const fertig = teile.map((t) => (t.liste ? t : { absatz: t.absatz.replace(/^\s*\n|\s+$/g, "") })).filter((t) => t.liste || t.absatz.trim());
  if (nurPunkte || fertig.some((t) => t.liste) || !fertig.length) return fertig.length === 1 && !fertig[0].liste ? [{ absatz: s }] : fertig;
  const [kopf, ...rest] = s.trim().split(/\r?\n/);
  const mitKopf = /[:?]\s*$/.test(kopf);
  const kurze = (mitKopf ? rest.join("\n").trim().split("\n") : [kopf, ...rest]).map((z) => z.trim());
  /* Leerzeilen stehen zwischen allen oder zwischen keinen, sonst sind es Absätze. */
  const gefuellt = kurze.filter(Boolean), leer = kurze.length - gefuellt.length;
  if ((!leer || leer === gefuellt.length - 1) && sindKurzeZeilen(gefuellt))
    return mitKopf ? [{ absatz: kopf.trim() }, { liste: gefuellt }] : [{ liste: gefuellt }];
  return [{ absatz: s }];
}

/** Die Listenzeilen einer Rückseite, ohne das Zeichen davor. Sie werden beim Abrufen abgehakt. */
export const kernpunkte = (text, art) => gliederung(text, art).flatMap((t) => t.liste || []);

/** Was sonst noch auf der Rückseite steht. */
export const ohneKernpunkte = (text, art) => gliederung(text, art).filter((t) => t.absatz !== undefined).map((t) => t.absatz).join("\n").trim();

/**
 * Die Note, die aus dem Abhaken folgt: alle abgehakt = Gut, mindestens die Hälfte =
 * Schwer, weniger = Nochmal. Ohne Kernpunkte: keine (null).
 */
export function vorbelegung(anzahl, abgehakt) {
  if (!anzahl) return null;
  if (abgehakt >= anzahl) return NOTEN.GUT;
  if (abgehakt * 2 >= anzahl) return NOTEN.SCHWER;
  return NOTEN.NOCHMAL;
}

/**
 * Warum „Leicht“ gerade nicht geht, oder null. Es heißt sofort und mühelos
 * gewusst: Das stimmt nicht, solange ein Punkt fehlt, und mit Hinweis nie.
 */
export function ohneLeicht(anzahl, abgehakt, mitHinweis = false) {
  if (mitHinweis) return "Nicht mit Hinweis";
  return abgehakt < anzahl ? "Erst wenn alle Punkte sitzen" : null;
}

/** Was je Bewertung gespeichert wird (`reviews.kernpunkte`). */
export function kernpunktDaten(anzahl, abgehakt, bewertung) {
  if (!anzahl) return null;
  return { anzahl, abgehakt, vorbelegt: vorbelegung(anzahl, abgehakt), gewaehlt: bewertung };
}
