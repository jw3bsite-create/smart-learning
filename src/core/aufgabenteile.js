/*
 * Was gefragt ist und was gesucht: eine Aufgabe des Abrufens in Frageseite
 * und Lösung zerlegt, je nach Kartenart und Richtung. Die Übungsmodi nehmen
 * stattdessen kartenseiten.js — sie kennen nur zwei Seiten.
 */

import { clozeTeile, kartenArt, schritteVon } from "./model.js";

export function aufgabeTeile(karte, richtung) {
  const art = kartenArt(karte);
  /* Ein Rechenweg wird Schritt für Schritt abgefragt, bewertet nur einmal. */
  if (art === "mehrschritt") {
    const schritte = schritteVon(karte);
    return { art, schritte, frage: karte.term, frageBild: karte.termImage,
      loesung: schritte.map((s) => s.antwort).join("\n") };
  }
  if (art === "cloze" && richtung.startsWith("c")) {
    const luecke = Number(richtung.slice(1)) || 1;
    const stuecke = clozeTeile(karte.term);
    return { art, stuecke, luecke, frageBild: karte.termImage,
      loesung: stuecke.find((s) => s.art === "luecke" && s.nummer === luecke)?.text || "",
      zusatz: karte.definition };
  }
  return richtung === "dt"
    ? { art, frage: karte.definition, frageBild: karte.defImage, loesung: karte.term, loesungBild: karte.termImage }
    : { art, frage: karte.term, frageBild: karte.termImage, loesung: karte.definition, loesungBild: karte.defImage };
}

/** Die Frage als schlichter Text, etwa für Listen; Lücken als Striche. */
export function frageText(teile) {
  if (!teile) return "";
  if (!teile.stuecke) return teile.frage || "";
  return teile.stuecke.map((s) => (s.art === "luecke" && s.nummer === teile.luecke ? "…" : s.text)).join("");
}
