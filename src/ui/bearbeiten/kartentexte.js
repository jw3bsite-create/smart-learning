/*
 * Die Texte einer Karte beim Bearbeiten.
 *
 * Getippt wird in eigenen Zustandsfeldern; in den Bestand geht es gesammelt
 * nach einer halben Sekunde Ruhe, beim Verlassen des Feldes, beim Wegschieben
 * der App und beim Verlassen der Seite. Was von außen kommt (Abgleich,
 * Einlesen), überschreibt nie, was gerade getippt wird.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { schritteAlsText, textAlsSchritte } from "../../core/schritte.js";
import { echteAenderung } from "../../core/bearbeiten.js";
import { useStets } from "../bedienung.js";

const RUHE_MS = 500;

const alsText = (karte) => ({
  term: karte.term || "", definition: karte.definition || "", hint: karte.hint || "", pflicht: karte.pflicht || "",
  schritte: schritteAlsText(karte.schritte), operator: karte.operator || "", minuten: karte.minuten ? String(karte.minuten) : "",
});
const alsWert = (feld, text, karte) => (feld === "schritte" ? textAlsSchritte(text, karte.schritte)
  : feld === "minuten" ? Number(text.replace(/\D/g, "")) || null : feld === "operator" ? text.trim() : text);

export function useKartentexte(karte, aendern) {
  const [texte, setTexte] = useState(() => alsText(karte));
  const offen = useRef({});
  const uhr = useRef(null);
  const stand = useRef(karte);
  stand.current = karte;

  const abschicken = useStets(() => {
    clearTimeout(uhr.current);
    const echt = echteAenderung(karte, offen.current);
    offen.current = {};
    if (echt) aendern(karte.id, echt);
  });

  /** Ein Feld ändern; `gleich` speichert ohne zu warten. */
  const tippe = useCallback((feld, text, gleich = false) => {
    setTexte((alt) => ({ ...alt, [feld]: text }));
    offen.current = { ...offen.current, [feld]: alsWert(feld, text, stand.current) };
    clearTimeout(uhr.current);
    if (gleich) abschicken(); else uhr.current = setTimeout(abschicken, RUHE_MS);
  }, [abschicken]);

  useEffect(() => {
    const verdeckt = () => { if (document.visibilityState === "hidden") abschicken(); };
    window.addEventListener("pagehide", abschicken);
    document.addEventListener("visibilitychange", verdeckt);
    return () => {
      window.removeEventListener("pagehide", abschicken);
      document.removeEventListener("visibilitychange", verdeckt);
      abschicken();
    };
  }, [abschicken]);

  useEffect(() => {
    const neu = alsText(karte), wartet = offen.current;
    setTexte((alt) => {
      const anders = Object.keys(neu).filter((f) => !(f in wartet) && neu[f] !== alt[f]
        /* Heißt beides dasselbe, bleibt das Getippte: Sonst verschwände eine
           eben angefangene leere Zeile, sobald gespeichert ist. */
        && JSON.stringify(alsWert(f, alt[f], karte)) !== JSON.stringify(alsWert(f, neu[f], karte)));
      return anders.length ? { ...alt, ...Object.fromEntries(anders.map((f) => [f, neu[f]])) } : alt;
    });
  }, [karte]);

  return [texte, tippe, abschicken];
}
