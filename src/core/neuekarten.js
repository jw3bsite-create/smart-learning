/*
 * Neue Karten prüfen: Was eingelesen wurde (Text, Quizlet, Foto, Datei,
 * Stapeldatei) wartet, bis man entschieden hat, wofür man es braucht. Nur
 * selbst Getipptes kommt gleich dran. Entwürfe, denen noch die eigene Antwort
 * fehlt, stehen in derselben Reihe.
 *
 * Felder an der Karte:
 *   wartet         { seit, woher }, bis sie durchgesehen ist
 *   zweck          "abi" | "klausur", fehlt bei allem von früher
 *   zweckKlausur   Kennung der Klausur; nach deren Tag kommt die Karte nicht
 *                  mehr dran (mitAbgelaufenen in klausuren.js)
 * Aussortiert heißt `nichtRelevant`, wie bei „Kommt nicht dran“.
 */

import { kommendeKlausuren, stapelDerKlausur } from "./klausuren.js";
import { normalisiere } from "./text.js";

/** Was eine Entscheidung an der Karte ändert: "abi", "kurz" oder "weg". */
export function wofuerAenderung(was, klausurId = null) {
  if (was === "weg") return { wartet: null, nichtRelevant: true };
  return { wartet: null, nichtRelevant: false, zweck: was === "kurz" ? "klausur" : "abi", zweckKlausur: was === "kurz" ? klausurId : null };
}

/** Der Stand davor, für „Rückgängig“. */
export const wofuerVorher = (k) => ({ wartet: k.wartet || null, nichtRelevant: k.nichtRelevant === true, zweck: k.zweck || null, zweckKlausur: k.zweckKlausur || null });

/**
 * Was zu prüfen ist, in fester Folge: erst die fertigen Karten, wie sie
 * eingelesen wurden, dann die Entwürfe. `setId` null heißt alle Stapel.
 */
export function neueKarten({ karten = [], entwuerfe = [], stapel = [], setId = null }) {
  const da = new Set(stapel.filter((s) => !s.deleted && (!setId || s.id === setId)).map((s) => s.id));
  const warten = karten.filter((k) => k.wartet && !k.deleted && da.has(k.setId))
    .sort((a, b) => (a.wartet.seit || 0) - (b.wartet.seit || 0) || a.setId.localeCompare(b.setId) || a.order - b.order);
  const offen = entwuerfe.filter((e) => !e.deleted && da.has(e.setId))
    .sort((a, b) => a.setId.localeCompare(b.setId) || a.createdAt - b.createdAt);
  return [...warten.map((k) => ({ art: "karte", id: k.id, setId: k.setId })), ...offen.map((e) => ({ art: "entwurf", id: e.id, setId: e.setId }))];
}

/** „12 neue Karten prüfen“; Entwürfe zählen mit. */
export const pruefenText = (n) => (n === 1 ? "Eine neue Karte prüfen" : n + " neue Karten prüfen");

const WOHER = { quizlet: "Aus Quizlet", foto: "Von einem Foto", text: "Aus eingefügtem Text" };
/** „Aus: Arbeitsblatt Wahlrecht“. Gespeichert ist die Quelle, nicht der Satz. */
export function woherText(karte) {
  const w = String(karte?.wartet?.woher || "").trim();
  return !w ? "" : Object.hasOwn(WOHER, w) ? WOHER[w] : "Aus: " + w;
}

/**
 * Bis zu welcher Klausur? `passend` sind die kommenden, zu denen der Stapel
 * gehört; genau eine davon braucht keine Rückfrage.
 */
export function klausurenFuerStapel(derStapel, fach, stapel, ordner, zeit = Date.now()) {
  if (!fach) return { passend: [], andere: [] };
  const alle = kommendeKlausuren(fach, zeit);
  const passend = alle.filter((k) => stapelDerKlausur(k, fach, stapel, ordner).has(derStapel.id));
  return { passend, andere: alle.filter((k) => !passend.includes(k)) };
}

/**
 * Wer die Antwort eines Entwurfs geschrieben hat. Deckt sie sich mit dem
 * Vorschlag, ist es der Vorschlag, gleich wie sie ins Feld kam.
 */
export function entwurfHerkunft(entwurf, antwort) {
  if (entwurf.vorschlag && normalisiere(antwort) === normalisiere(entwurf.vorschlag)) return "ki_uebernommen";
  return entwurf.herkunft === "datei" ? "selbst" : "ki_vorderseite";
}

/** Der Satz am Ende: „8 Karten fürs Abi, 3 bis zur Klausur. Eine kommt nicht dran.“ */
export function pruefBilanz({ abi = 0, kurz = 0, weg = 0, offen = 0 }) {
  const karten = (n) => (n === 1 ? "Eine Karte" : n + " Karten");
  const saetze = [];
  if (abi && kurz) saetze.push(karten(abi) + " fürs Abi, " + (kurz === 1 ? "eine" : kurz) + " bis zur Klausur.");
  else if (abi) saetze.push(karten(abi) + " fürs Abi.");
  else if (kurz) saetze.push(karten(kurz) + " bis zur Klausur.");
  if (weg) saetze.push(abi || kurz ? (weg === 1 ? "Eine kommt" : weg + " kommen") + " nicht dran." : karten(weg) + (weg === 1 ? " kommt" : " kommen") + " nicht dran.");
  if (offen) saetze.push((offen === 1 ? "Eine wartet" : offen + " warten") + " noch auf deine Antwort.");
  return saetze.join(" ");
}
