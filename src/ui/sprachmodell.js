/*
 * Lässt sich hier ein Sprachmodell fragen? null, solange noch nachgesehen
 * wird. Ein Modell auf dem eigenen Rechner (LM Studio) ist die Vorgabe, am
 * Telefon antwortet unter dieser Adresse aber nie jemand.
 */

import { useEffect, useState } from "react";
import { eingerichtet, erreichbar, zugangLesen } from "../core/ki.js";
import { modellOrt, ohneModell } from "../core/modellort.js";

const NOCHMAL_MS = 20000;
const ortHier = (zugang) => !eingerichtet(zugang) ? "aus" : modellOrt(zugang, { telefon: window.matchMedia("(pointer: coarse)").matches, sicher: window.location.protocol === "https:" });

export function useSprachmodell() {
  const [da, setDa] = useState(null);
  useEffect(() => {
    let weg = false;
    zugangLesen().then((z) => { if (!weg) setDa(ortHier(z) === "fragen"); });
    return () => { weg = true; };
  }, []);
  return da;
}

/**
 * Wie `useSprachmodell`, fragt aber wirklich nach: { lage, satz, nachsehen }.
 * `lage`: null | "aus" | "nie" | "weg" | "da". Antwortet es nicht, wird
 * weiter nachgesehen, solange die Seite zu sehen ist.
 */
export function useModellDa() {
  const [stand, setStand] = useState({ lage: null, satz: "" });
  const [runde, setRunde] = useState(0);
  useEffect(() => {
    let weg = false, uhr = null;
    const nachsehen = async () => {
      clearTimeout(uhr);
      if (document.visibilityState !== "visible") return;
      const zugang = await zugangLesen(), ort = ortHier(zugang);
      const lage = ort !== "fragen" ? ort : (await erreichbar(zugang)).gut ? "da" : "weg";
      if (weg) return;
      setStand({ lage, satz: ohneModell(zugang, lage) });
      clearTimeout(uhr);
      if (lage === "weg") uhr = setTimeout(nachsehen, NOCHMAL_MS);
    };
    nachsehen();
    document.addEventListener("visibilitychange", nachsehen);
    return () => { weg = true; clearTimeout(uhr); document.removeEventListener("visibilitychange", nachsehen); };
  }, [runde]);
  return { ...stand, nachsehen: () => setRunde((n) => n + 1) };
}
