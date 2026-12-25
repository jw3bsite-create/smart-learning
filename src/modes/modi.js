/*
 * Die Übungsmodi: Name, Zeichen und ein Satz, was sie tun. Eigene Datei,
 * damit jeder Modus nachschlagen kann, ohne die ganze App einzubinden.
 */

import { kernpunkte } from "../core/kernpunkte.js";
import { kartenArt } from "../core/model.js";

export const MODI = [
  { id: "karten", name: "Karteikarten", symbol: "stapel",
    text: "Durchblättern und umdrehen, mit Vorlesen und Selbsteinschätzung." },
  { id: "lernen", name: "Lernen", symbol: "ziel",
    text: "Erst erkennen, dann schreiben, in Runden, bis jede Karte sitzt." },
  { id: "schreiben", name: "Schreiben", symbol: "schreiben",
    text: "Antwort tippen. Verzeiht Tippfehler, nicht aber Unwissen." },
  { id: "buchstabieren", name: "Buchstabieren", symbol: "buchstaben",
    text: "Anhören und schreiben, für Vokabeln und Rechtschreibung." },
  { id: "test", name: "Test", symbol: "papier",
    text: "Klassenarbeit im Kleinen: gemischte Aufgaben, Note am Ende." },
  { id: "zuordnen", name: "Zuordnen", symbol: "raster",
    text: "Paare finden, auf Zeit. Die Bestzeit wird festgehalten." },
  { id: "meteor", name: "Meteor", symbol: "rakete",
    text: "Begriffe fallen, du tippst die Antwort. Wird schneller." },
  /* M6 (1.12.2026): ein Thema zusammenhängend aus dem Gedächtnis, dann die
     Kernpunkte des Stapels abhaken. Ohne Wirkung auf den Plan. */
  { id: "thema", name: "Thema abrufen", symbol: "buch", nurMitKernpunkten: true,
    text: "Nur der Titel steht da: alles aufschreiben oder sagen, was dazugehört, dann die Kernpunkte abhaken." },
  /* M9 (1.12.2026): Prüfungsaufgaben mit Zeit und Erwartungshorizont. */
  { id: "aufgaben", name: "Aufgaben", symbol: "papier", nurMitAufgaben: true,
    text: "Prüfungsaufgabe mit Operator und Zeitvorgabe, auf Papier bearbeiten, dann den Erwartungshorizont abhaken." },
];

/** Welche Modi ein Stapel zeigt: „Thema abrufen“ nur mit Kernpunkten, „Aufgaben“ nur mit Aufgaben. */
export function modiFuer(karten) {
  const lebende = (karten || []).filter((k) => k && !k.deleted);
  const mitAufgaben = lebende.some((k) => k.art === "aufgabe");
  const mitKernpunkten = lebende.some((k) => !["aufgabe", "mehrschritt"].includes(k.art) && kernpunkte(k.definition, kartenArt(k), k.term).length > 0);
  return MODI.filter((m) => (!m.nurMitAufgaben || mitAufgaben) && (!m.nurMitKernpunkten || mitKernpunkten));
}

/** Der Eintrag zu einem Namen, wie er im Kopf eines Modus steht. */
export function modusNachName(name) {
  return MODI.find((m) => m.name === name) || null;
}
