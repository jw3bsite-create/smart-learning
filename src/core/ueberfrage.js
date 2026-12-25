/*
 * Woher eine Karte kommt, klein über der Frage: Fach und Stapel. Es darf nichts
 * verraten: Steht der Stapelname oder ein Wort daraus in der Lösung, bleibt nur
 * das Fach, und trifft es auch das, gar nichts.
 */

import { normalisiere } from "./text.js";

const AB_BUCHSTABEN = 5;
const glatt = (text) => normalisiere(text, { ohneKlammern: false, ohneArtikel: false });
/* „Zelle“ steckt auch in „Zellkern“, „romantisch“ in „Romantik“. */
const stamm = (wort) => { const ohne = wort.replace(/(en|e)$/, ""); return wort.length <= AB_BUCHSTABEN + 1 && ohne.length >= 4 ? ohne : wort.slice(0, Math.max(AB_BUCHSTABEN, wort.length - 2)); };

/* Stehen in jedem zweiten Stapelnamen und jeder zweiten Lösung, auch groß am Satzanfang. */
const ALLERWELT = new Set(("der die das den dem des ein eine und oder aber es er sie wir ihr ich du man ist sind war hat im in am an auf aus bei mit von vom zu zum zur für nach über um ab vor bis als so wie was wer wen wem wo wann nur nicht kein auch alle "
  + "alles sich dass ohne sehr mehr teil the of and to el la los las un una y de en es").split(" "));
const teile = (text) => String(text || "").match(/[\p{L}\p{N}]+/gu) || [];
const gross = (w) => /^\p{Lu}/u.test(w);

/** Kurze Eigennamen und Zahlen, die für sich schon die Antwort sind: „Kant“, „RNA“, „1848“. */
function eigenes(name, loesung) {
  const da = new Map(teile(loesung).map((w) => [w.toLowerCase(), w]));
  return teile(name).some((w) => {
    if (/^\d+$/.test(w)) return w.length >= 3 && da.has(w);
    const k = w.toLowerCase(), dort = da.get(k) || (k.length >= 3 && da.get(k + "s"));
    return Boolean(dort) && w.length >= 2 && !ALLERWELT.has(k) && (gross(dort) || gross(w));
  });
}

/** Verrät `name` etwas von der Lösung? Zahlen und Namen als ganzes Wort, längere Wörter auch gebeugt und in Zusammensetzungen. */
export function verraet(name, loesung) {
  const n = glatt(name), l = glatt(loesung);
  if (!n || !l) return false;
  if ((" " + l + " ").includes(" " + n + " ") || (" " + n + " ").includes(" " + l + " ")) return true;
  if (eigenes(name, loesung)) return true;
  const woerter = n.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= AB_BUCHSTABEN);
  return woerter.some((w) => l.includes(stamm(w)));
}

/** { fach, stapel } zum Zeigen, was etwas verriete, fehlt; null, wenn nichts bleibt. */
export function herkunft({ fach, stapel, loesung }) {
  const f = fach && !verraet(fach, loesung) ? fach : null, s = stapel?.trim() && !verraet(stapel, loesung) ? stapel.trim() : null;
  return f || s ? { fach: f, stapel: s } : null;
}

/** Kommen die Karten aus mehr als einem Stapel? */
export const ausMehreren = (karten) => new Set(karten.map((k) => k.setId)).size > 1;
