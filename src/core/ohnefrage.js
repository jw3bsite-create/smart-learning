/*
 * Eine Vorderseite aus ein, zwei Wörtern („Osmose“) sagt nicht, was man dazu
 * wissen soll: Beim Abrufen gälte dann jede Antwort. Die Regel meldet lieber
 * einmal zu wenig, ein falscher Hinweis unter jeder zweiten Karte würde
 * überlesen.
 */

import { kartenArt } from "./model.js";

export const HINWEIS_OHNE_FRAGE = "Was genau sollst du dazu wissen?";

const HOECHSTENS_WOERTER = 2;
/** Eine kürzere Antwort ist fast immer die eine, die gemeint sein kann: Übersetzung, Name, Zahl. */
const ANTWORT_AB_WOERTERN = 4;

const FREMDSPRACHE = /\b(englisch|spanisch|franz(ö|oe)sisch|latein|italienisch|russisch|griechisch|chinesisch|japanisch|t(ü|ue)rkisch|portugiesisch|polnisch|arabisch|english|español|français|vokabeln?|vocab\w*|fremdsprache\w*)(?!\p{L})/iu;
const FRAGEWORT = /^(was|wer|wen|wem|wessen|wie|wo|woher|wohin|wann|warum|wieso|weshalb|wozu|womit|wodurch|welche[rsnm]?)$/i;
/* Aufforderungen: „Nenne“, „Nennen“ (Sie), „Nenn“. */
const VERB = /^(nenn|erkl(ä|ae)r|erl(ä|ae)uter|beschreib|berechn|bestimm|definier|begr(ü|ue)nd|vergleich|skizzier|zeichn|z(ä|ae)hl|ordn|gib|gebt?|leit|l(ö|oe)s|(ü|ue)bersetz|er(ö|oe)rter|analysier|interpretier|charakterisier|beurteil|bewert|diskutier|unterscheid|formulier|stell|zeig|beweis|untersuch|wandl|vereinfach|erg(ä|ae)nz|k(ü|ue)rz|bild|leg|fass|entwickl|such|find|rechn|schreib|notier)(e|en|n|t)?$/i;
/* Diese Wörter sagen schon, was gefragt ist: „Hauptstadt Australien“, „Formel Kreisfläche“. */
const SAGT_WAS = /^(definition|formel|bedeutung|hauptstadt|beispiele?|merkmale?|aufgaben?|funktion|ursachen?|folgen?|gr(ü|ue)nde?|vorteile?|nachteile?|unterschiede?|jahr|datum|einheit|symbol|formelzeichen|plural|synonyme?|gegenteil|abk(ü|ue)rzung|autor(in)?|erfinder(in)?|ableitung|stammfunktion|wert|phasen|schritte|arten|teile|bestandteile|eigenschaften|kennzeichen|ziele?|wirkung|entstehung|ablauf|aufbau)$/i;

const woerter = (text) => String(text || "").trim().split(/\s+/).filter(Boolean);

/** Fehlt der Vorderseite die Frage? `stapel` und `fach` sagen, ob es um eine Fremdsprache geht. */
export function ohneFrage(karte, stapel = null, fach = null) {
  const vorn = String(karte?.term || "").trim();
  if (!vorn || kartenArt(karte) !== "frei" || karte.termImage || karte.defImage) return false;
  if (/[?$=+<>^\\\d{}…:]|\.\.\./.test(vorn)) return false;
  const teile = woerter(vorn);
  if (teile.length > HOECHSTENS_WOERTER || teile.some((w) => FRAGEWORT.test(w))) return false;
  if (VERB.test(teile[0]) || SAGT_WAS.test(teile[0])) return false;
  const antwort = woerter(karte.definition);
  if (antwort.length && antwort.length < ANTWORT_AB_WOERTERN) return false;
  if ((stapel?.richtungen || []).includes("dt") || stapel?.fachBeide) return false;
  const fremd = (sprache) => Boolean(sprache) && !String(sprache).startsWith("de");
  return !fremd(stapel?.termLang) && !fremd(stapel?.defLang) && ![fach?.name, stapel?.title].some((name) => FREMDSPRACHE.test(name || ""));
}
