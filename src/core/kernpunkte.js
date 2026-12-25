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

/*
 * Im Zweifel bleibt der Text, wie er ist: Eine falsch erkannte Liste sperrt
 * „Leicht“, und ein weggelassener Strich war vielleicht ein Minus.
 */

const PUNKT = /^\s*•\s*(.*)$/;
const STRICH = /^\s*[-–*]\s+(\S.*)$/;

/** So lang darf eine Zeile höchstens sein, damit mehrere untereinander eine Liste sind. */
const KURZ = 60;
const AB_ZEILEN = 3;
/** Ab dieser Länge bricht eine Zeile eher am Rand um, als dass sie zu Ende ist. */
const VOLLE_ZEILE = 30;

const woerter = (z) => z.match(/[\p{L}\p{N}]+/gu) || [];
const kleinBeginnt = (z) => /^\p{Ll}(?!\p{Lu})/u.test(z);          // „pH“ und „mRNA“ nicht
/* Nummerierte Zeilen und Pfeile sind ein Weg, keine Aufzählung; „-“ vorn ist ein Minus, eine Endung oder ein Gespräch. */
const NUMMER = /^(\(?(\d+|[a-zA-Z])[.)]\s|[→⇒=<>|\-–—−*†‡~¿¡])/;
/* Endet eine Zeile so, geht der Satz in der nächsten weiter. */
const LAEUFT_WEITER = /([,;:–…(-]|\s(und|oder|sowie|als|wie|dass|weil|wenn|der|die|das|dem|den|des|ein|eine|einen|einem|einer|von|vom|zu|zum|zur|in|im|am|an|auf|aus|bei|mit|für|durch|um|nach|über|unter|ist|sind|wird|werden))$/i;
/* Beginnt eine Zeile so, führt sie die davor fort. */
const FUEHRT_FORT = /^(und|oder|sowie|als|wie|dass|weil|wenn|der|die|das|dem|den|des|ein|eine|einen|einem|einer|von|vom|zu|zum|zur|in|im|am|an|auf|aus|bei|mit|für|durch|um|nach|über|unter|so)\s/;
const CODE = /[{}]|\(\)|;\s*$|==|=>|<\/?[a-z][^>]*>|^(def|if|elif|else|for|while|return|import|print|public|private|int|let|const|var|SELECT|FROM|WHERE|INSERT|UPDATE|JOIN)\b/;
const PSEUDOCODE = /^(wenn|falls|dann|sonst|solange|wiederhole|für jede[nsr]?|eingabe|ausgabe|einlesen|lies|setze|gib|ende|zähle)\s/i;
/* Ein ganzer Satz ist eine Antwort, kein Stichwort: Er beginnt mit einem Fürwort oder hat eines dieser Verben. */
const FUERWORT = /^(er|sie|es|wir|ihr|ich|man|du|yo|tú|él|ella|ellos|ellas|nosotros|nosotras|vosotros|usted|ustedes|i|you|he|she|it|we|they|je|tu|il|elle|on|nous|vous|ils|elles)\s/i;
const VERBEN = new Set(["ist", "sind", "war", "waren", "wird", "werden", "wurde", "wurden", "hat", "haben", "hatte", "hatten", "kann", "können", "muss", "müssen", "soll", "sollen", "darf", "dürfen", "gibt", "is", "are", "was", "were", "es", "son"]);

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

/* „hablo, hablas, habla“: lauter einzelne Wörter mit demselben Anfang. */
const gebeugt = (zeilen) => zeilen.every((z) => woerter(z).length === 1) && new Set(zeilen.map((z) => z.toLowerCase().slice(0, 3))).size === 1;
/* „Anna: … Ben: … Anna: …“ ist ein Gespräch, „Anode: Oxidation“ nicht. */
function gespraech(zeilen) {
  const wer = zeilen.map((z) => z.slice(0, z.indexOf(":") + 1)).filter(Boolean);
  return new Set(wer).size < wer.length;
}

/** Mehrere kurze Zeilen untereinander, von denen keine in die nächste läuft. */
function sindKurzeZeilen(zeilen) {
  if (zeilen.length < AB_ZEILEN || zeilen.some((z) => z.length > KURZ)) return false;
  if (zeilen.some((z) => NUMMER.test(z) || CODE.test(z) || PSEUDOCODE.test(z) || z.includes("$$") || /[=<>≤≥→←↔⇌]/.test(z) || rechnung(z) || /[.!?:]$/.test(z))) return false;
  if (zeilen.some((z) => FUERWORT.test(z) || (woerter(z).length > 2 && woerter(z).some((w) => VERBEN.has(w))))) return false;
  if (zeilen.filter((z) => istMathe(ohneFormeln(z))).length * 2 >= zeilen.length) return false;
  if (zeilen.slice(0, -1).some((z) => LAEUFT_WEITER.test(z))) return false;
  if (!zeilen.every(kleinBeginnt) && zeilen.some((z) => FUEHRT_FORT.test(z))) return false;
  if (zeilen.some((z) => (z.match(/[„«]/g) || []).length !== (z.match(/[“”»]/g) || []).length)) return false;
  return !gebeugt(zeilen) && !gespraech(zeilen) && !reimtSich(zeilen);
}

/*
 * Ohne Zeichen davor sehen Verse, Übersetzungen und Stichpunkte gleich aus.
 * Darum entscheidet, ob die Frage (oder die Überschrift in der Lösung) nach
 * Mehrerem fragt.
 */
const MEHRZAHL = "eigenschaften|merkmale|kennzeichen|vorteile|nachteile|vor- und nachteile|ursachen|gründe|folgen|auswirkungen|wirkungen|beispiele|arten|typen|formen|sorten|bestandteile|teile|elemente|stoffe|ziele|aufgaben|funktionen|"
  + "bedingungen|voraussetzungen|maßnahmen|kriterien|grundsätze|prinzipien|faktoren|gewalten|organe|länder|staaten|argumente|unterschiede|gemeinsamkeiten|stilmittel|motive|themen|werke|epochen|vertreter|"
  + "phasen|stufen|schritte|stationen|ebenen|bereiche|rechte|pflichten|mittel|methoden|möglichkeiten|gefahren|risiken|chancen|probleme|lösungen|regeln|gesetze|begriffe|punkte|aspekte";
const NACH_MEHREREM = new RegExp("(^|[^\\p{L}])(welche|nenn(e|en)?|zähle?|liste|woraus|was (sind|waren|gehört|gehören|zählt|zählen|spricht|umfasst|beeinflusst)|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)(?!\\p{L})|(" + MEHRZAHL + ")(?!\\p{L})", "iu");
const NACH_WORTLAUT = new RegExp("(^|[^\\p{L}])(vers(e|en|es)?|strophen?|\\p{L}*gedichts?|(vers)?zeilen?|haikus?|sonette?|balladen?|lied(er|es|text)?|(zitat|zitier|reim|konjug|dekli|zeitform|beug|übersetz|programm|befehl|struktogramm|monoton)\\p{L}*|wortlaut|heißt|bedeutet|code|pseudocode|\\p{L}*gleichung(en)?)(?!\\p{L})", "iu");
const fragtNachMehrerem = (text) => { const t = String(text || "").slice(0, 400); return NACH_MEHREREM.test(t) && !NACH_WORTLAUT.test(t); };

/*
 * Kann der Strich vor dieser Zeile etwas anderes sein als ein
 * Aufzählungszeichen? Ein Minus steht vor Zahl, Formel, Variable oder
 * Funktion, auch vor einer römischen Oxidationszahl, ein Gedankenstrich im Gespräch und im Einschub.
 */
const FUNKTION = /^(sin|cos|tan|cot|ln|lg|log|exp|sqrt|lim|arcsin|arccos|arctan)(?!\p{L})/iu, ROEMISCH = /^[IVX]+(?![\p{L}.])/u;
function strichFraglich(text, art) {
  const t = art === "aufgabe" ? text.replace(/^\(\s*\d[^)]{0,12}\)\s*/, "") : text;
  return !/^[„“"'»«]?\p{L}{2}/u.test(t) || FUNKTION.test(t) || ROEMISCH.test(t) || /[=<>≤≥≈→⇌]/.test(t) || rechnung(t)
    || (!/^pH\s/.test(t) && (istMathe(t) || woerter(t).every((w) => w.length <= 2))) || /[?!]$|\s[-–]$|^[¿¡]/.test(t);
}

const ueberschrift = (z, davor) => /:$/.test(z) || (/^\p{Lu}/u.test(z) && woerter(z).length <= 3 && davor.length < VOLLE_ZEILE && !LAEUFT_WEITER.test(davor));

/** Welche Zeilen Strichpunkte sind ("punkt") und welche den Punkt davor weiterführen ("weiter"): Map Zeile → Art. */
function strichZeilen(zeilen, art) {
  const texte = zeilen.map((z) => z.match(STRICH)?.[1].trim() ?? null);
  const stellen = texte.flatMap((t, i) => (t === null ? [] : [i]));
  if (!stellen.length || stellen.some((i) => strichFraglich(texte[i], art))) return new Map();
  const davor = zeilen.slice(0, stellen[0]).filter((z) => z.trim()).at(-1)?.trim() || "", angekuendigt = /[:?]$/.test(davor) || PUNKT.test(davor);
  /* Ein einzelner Strich braucht eine Ankündigung, sonst ist es „– Goethe“ unter einem Zitat; unter einer Rechnung geht sie weiter. */
  if (!angekuendigt && (stellen.length === 1 || istMathe(davor))) return new Map();
  const aus = new Map(stellen.map((i) => [i, "punkt"])), letzte = stellen.at(-1);
  let offen = null;                                  // Text des Punktes, der noch weitergehen könnte
  for (let i = stellen[0]; i < zeilen.length; i += 1) {
    const z = zeilen[i].trim();
    if (texte[i] !== null) offen = texte[i];
    else if (!z || PUNKT.test(z)) offen = null;
    else if (offen !== null && !ueberschrift(z, offen) && (i < letzte || (kleinBeginnt(z) && offen.length >= VOLLE_ZEILE))) { aus.set(i, "weiter"); offen = z; }
    else offen = null;
  }
  return aus;
}

const zuletztGegliedert = new Map();

/**
 * Wie ein Kartentext zu zeigen ist: [{ absatz }] und [{ liste: [Zeile …] }], in der
 * Reihenfolge des Textes. Gespeichert wird davon nichts, der Text bleibt, wie er ist.
 *
 * Eine Liste sind Zeilen mit „•“, Zeilen mit „- “, „– “ oder „* “, wenn der Strich
 * nichts anderes bedeuten kann, und drei oder mehr kurze Zeilen untereinander, wenn
 * `frage`, die andere Seite der Karte, nach Mehrerem fragt. Rechenwege und
 * Lückentexte (`art`) kennen nur „•“, ebenso ein Erwartungshorizont, in dem es
 * „•“ gibt: Dort zählt jede Zeile Punkte.
 */
export function gliederung(text, art = "frei", frage = null) {
  const s = String(text || ""), mehreres = s.includes("\n") && fragtNachMehrerem(frage);
  const schluessel = art + "|" + mehreres + "|" + s;
  const schon = zuletztGegliedert.get(schluessel);
  if (schon) return schon;
  const aus = gliedern(s, art, mehreres);
  if (zuletztGegliedert.size > 500) zuletztGegliedert.clear();
  zuletztGegliedert.set(schluessel, aus);
  return aus;
}

function gliedern(s, art, mehreres) {
  const zeilen = s.split(/\r?\n/);
  const nurPunkte = art === "mehrschritt" || art === "cloze" || (art === "aufgabe" && zeilen.some((z) => PUNKT.test(z)));
  const striche = nurPunkte || s.includes("$$") || s.includes("```") ? new Map() : strichZeilen(zeilen, art);
  const teile = [];
  const absatz = (z) => { if (teile.at(-1)?.absatz === undefined) teile.push({ absatz: z }); else teile.at(-1).absatz += "\n" + z; };
  const listenzeile = (z) => { if (z) { if (teile.at(-1)?.liste) teile.at(-1).liste.push(z); else teile.push({ liste: [z] }); } };
  const anhaengen = (z, mit) => { const { liste } = teile.at(-1); liste.push(liste.pop() + mit + z); };
  zeilen.forEach((z, i) => {
    const m = z.match(PUNKT) || (striche.get(i) === "punkt" ? z.match(STRICH) : null);
    if (m) listenzeile(m[1].trim());
    /* Eingerückt unter einer Listenzeile gehört zu ihr. */
    else if (/^\s+\S/.test(z) && teile.at(-1)?.liste) anhaengen(z.trim(), "\n");
    else if (striche.get(i) === "weiter") anhaengen(z.trim(), teile.at(-1).liste.at(-1).endsWith("-") ? "\n" : " ");
    else if (z.trim() || !teile.at(-1)?.liste) absatz(z);
  });
  const fertig = teile.map((t) => (t.liste ? t : { absatz: t.absatz.trimEnd().replace(/^\s*\n/, "") })).filter((t) => t.liste || t.absatz.trim());
  if (nurPunkte || fertig.some((t) => t.liste) || !fertig.length) return fertig.length === 1 && !fertig[0].liste ? [{ absatz: s }] : fertig;
  const [kopf, ...rest] = s.trim().split(/\r?\n/);
  const mitKopf = /[:?]$/.test(kopf.trimEnd());
  if (!mehreres && !(mitKopf && fragtNachMehrerem(kopf))) return [{ absatz: s }];
  const kurze = (mitKopf ? rest.join("\n").trim().split("\n") : [kopf, ...rest]).map((z) => z.trim());
  /* Leerzeilen stehen zwischen allen oder zwischen keinen, sonst sind es Absätze. */
  const gefuellt = kurze.filter(Boolean), leer = kurze.length - gefuellt.length;
  if ((!leer || leer === gefuellt.length - 1) && sindKurzeZeilen(gefuellt))
    return mitKopf ? [{ absatz: kopf.trim() }, { liste: gefuellt }] : [{ liste: gefuellt }];
  return [{ absatz: s }];
}

/** Die Listenzeilen einer Rückseite, ohne das Zeichen davor. Sie werden beim Abrufen abgehakt. */
export const kernpunkte = (text, art, frage) => gliederung(text, art, frage).flatMap((t) => t.liste || []);

/** Was sonst noch auf der Rückseite steht. */
export const ohneKernpunkte = (text, art, frage) => gliederung(text, art, frage).filter((t) => t.absatz !== undefined).map((t) => t.absatz).join("\n").trim();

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
