/* Was alle Übungen brauchen: der Stapel, seine übbaren Karten und ein paar Worte dazu. */

import { useContext, useEffect, useMemo } from "react";
import { istUebbar } from "../core/kartenseiten.js";
import { istRelevant } from "../core/model.js";
import { schweig } from "../core/speech.js";
import { useDaten } from "../core/store.jsx";
import { UebungsBereich } from "../ui/ueben/bereich.js";
import { stapelGeoeffnet } from "../ui/zuletzt.js";

/** Fehlt der Stapel (alter Verweis, gelöscht), steht dieser da statt eines Absturzes. */
const LEERER_STAPEL = {
  id: null, title: "", description: "", termLabel: "Vorderseite",
  defLabel: "Rückseite", termLang: "de", defLang: "de", richtungen: ["td"],
};

/** Stapel und Karten einer Übung, bei einem gewählten Abschnitt nur dessen Karten. */
export function useModus(setId) {
  const daten = useDaten();
  const bereich = useContext(UebungsBereich);
  const gefunden = daten.stapel.find((s) => s.id === setId);
  const alle = daten.kartenVon(setId);
  const karten = useMemo(() => (bereich ? alle.filter((k) => k.abschnitt === bereich.id) : alle), [alle, bereich]);
  useEffect(() => () => schweig(), []);
  /* Eine Übung ist ein bewusst geöffneter Stapel, der Probelauf aus dem Papierkorb nicht. */
  useEffect(() => { if (gefunden && !daten.probe) stapelGeoeffnet(setId); }, [setId]);
  return { ...daten, derStapel: gefunden || LEERER_STAPEL, stapelFehlt: !gefunden, karten };
}

/**
 * Karten, die sich üben lassen. Geprüft wird die übersetzte Karte: Ein
 * Rechenweg hat keine Rückseite im alten Sinn, sehr wohl aber eine Antwort.
 */
export function useBrauchbar(karten, nurMarkierte = false) {
  return useMemo(() => karten.filter((k) => (!nurMarkierte || k.starred) && istRelevant(k) && istUebbar(k)), [karten, nurMarkierte]);
}

/** Welche Seite gefragt wird, für WahlZeile und WahlBlatt. */
export const RICHTUNGEN = (derStapel, beide = "Beide Seiten") => {
  const vorn = derStapel?.termLabel || "Vorderseite", hinten = derStapel?.defLabel || "Rückseite";
  return [{ wert: "td", name: vorn }, { wert: "dt", name: hinten }, { wert: "beide", name: beide }];
};

/** Was über der Frage steht: die gesuchte Seite. */
export const gesucht = (derStapel, richtung) => (richtung === "dt" ? derStapel?.termLabel || "Vorderseite" : derStapel?.defLabel || "Rückseite") + " gesucht";

export const kartenZahl = (n) => (n === 1 ? "Eine Karte" : n + " Karten");
