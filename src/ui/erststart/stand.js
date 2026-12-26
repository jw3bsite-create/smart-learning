/*
 * Der Stand des ersten Starts (core/erststart.js) für das Gerüst: Was ist zu
 * zeigen? „Einführung noch einmal ansehen“ läuft über denselben Weg, aber mit
 * einem Stand nur im Kopf (`nurAnsehen`): Geschrieben wird dann nichts.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { alsAppGeoeffnet } from "../../core/erinnerung.js";
import { erststartLage } from "../../core/erststart.js";
import { useAbiFrage } from "../abitur.js";
import { useMerker } from "../basis.jsx";

const ANSEHEN = "anchor:einfuehrung";
export const einfuehrungAnsehen = () => window.dispatchEvent(new Event(ANSEHEN));

const da = (liste) => liste.some((x) => !x.deleted);

export function useErststart() {
  const { bereit, faecher, ordner, stapel, karten, sitzungen } = useDaten();
  const abi = useAbiFrage();
  const [stand, setStand] = useMerker("erststart", null);
  const [probe, setProbe] = useState(null);
  useEffect(() => {
    const auf = () => setProbe({ schritt: "willkommen" });
    window.addEventListener(ANSEHEN, auf);
    return () => window.removeEventListener(ANSEHEN, auf);
  }, []);
  const laeuft = useRef(false);
  const nurAnsehen = Boolean(probe);
  const lage = !bereit ? null : erststartLage(nurAnsehen ? { stand: probe }
    : { stand, abi, leer: ![faecher, ordner, stapel, karten, sitzungen].some(da), stapelDa: da(stapel), laeuft: laeuft.current, alsApp: alsAppGeoeffnet() });
  laeuft.current = lage === "einrichten";
  const setzen = useCallback((teil) => {
    const neu = (alt) => ({ ...(alt || { schritt: "willkommen" }), ...teil });
    if (nurAnsehen) setProbe((alt) => (teil.schritt === "fertig" ? null : neu(alt))); else setStand(neu);
  }, [nurAnsehen]);
  return { lage, stand: (nurAnsehen ? probe : stand) || { schritt: "willkommen" }, setzen, nurAnsehen };
}
