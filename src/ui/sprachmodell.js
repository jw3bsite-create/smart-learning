/*
 * Lässt sich hier ein Sprachmodell fragen? null, solange noch nachgesehen
 * wird. Ein Modell auf dem eigenen Rechner (LM Studio) ist die Vorgabe, am
 * Telefon antwortet unter dieser Adresse aber nie jemand.
 */

import { useEffect, useState } from "react";
import { eingerichtet, zugangLesen } from "../core/ki.js";

const AUF_DIESEM_GERAET = /^https?:\/\/(localhost|127\.)/;
const istTelefon = () => window.matchMedia("(pointer: coarse)").matches;

export function useSprachmodell() {
  const [da, setDa] = useState(null);
  useEffect(() => {
    let weg = false;
    zugangLesen().then((z) => { if (!weg) setDa(eingerichtet(z) && !(AUF_DIESEM_GERAET.test(z.adresse) && istTelefon())); });
    return () => { weg = true; };
  }, []);
  return da;
}
