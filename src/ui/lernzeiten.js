/* Die Zeitblöcke aus der Ablage, neu gelesen, sobald sich etwas ändert; null, solange geladen wird. */

import { useEffect, useState } from "react";
import { LERNZEIT_EREIGNIS } from "../core/lernzeit.js";
import { useDaten } from "../core/store.jsx";

export function useLernzeiten() {
  const { lernzeitLesen } = useDaten();
  const [bloecke, setBloecke] = useState(null);
  useEffect(() => {
    let aus = false;
    const laden = () => lernzeitLesen().then((b) => { if (!aus) setBloecke(b); }).catch(() => { if (!aus) setBloecke([]); });
    laden();
    window.addEventListener(LERNZEIT_EREIGNIS, laden);
    return () => { aus = true; window.removeEventListener(LERNZEIT_EREIGNIS, laden); };
  }, [lernzeitLesen]);
  return bloecke;
}
