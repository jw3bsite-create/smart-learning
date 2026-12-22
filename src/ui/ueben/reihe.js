/*
 * Verbindet eine Reihe von Fragen (core/uebungsreihe.js) mit dem Bestand.
 *
 * `verbuchen(aufgabe, richtig, status)` hält eine Antwort fest,
 * `zuruecknehmen(verbucht)` nimmt sie zurück: Bei „War doch richtig“ fällt die
 * falsche Antwort ganz weg, sonst stünde sie weiter im Fehlerheft.
 * `amEnde(bilanz)` einmal, wenn alle durch sind.
 */

import { useEffect, useRef, useState } from "react";
import { aufgabeJetzt, bilanz, dochRichtig, ohneKarte, reiheBeginnen, werten, weiter } from "../../core/uebungsreihe.js";

export function useReihe({ verbuchen, zuruecknehmen, amEnde, wieder = false }) {
  const [reihe, setReihe] = useState(null);
  const verbucht = useRef(null);
  const ende = useRef(null);
  ende.current = amEnde;
  const aufgabe = aufgabeJetzt(reihe);
  const fertig = Boolean(reihe?.fertig);
  useEffect(() => { if (fertig) ende.current?.(bilanz(reihe)); }, [fertig]);
  return {
    aufgabe, fertig, laeuft: Boolean(reihe), aufgaben: reihe?.aufgaben || [], bilanz: reihe ? bilanz(reihe) : null,
    beginnen: (aufgaben) => setReihe(reiheBeginnen(aufgaben, { wieder })),
    verlassen: () => setReihe(null),
    werten: (richtig, status = richtig ? "richtig" : "falsch") => {
      verbucht.current = verbuchen(aufgabe, richtig, status);
      setReihe((r) => werten(r, richtig));
    },
    weiter: () => setReihe((r) => weiter(r)),
    ohneKarte: (id) => setReihe((r) => ohneKarte(r, id)),
    dochRichtig: async () => {
      const falsch = verbucht.current;
      setReihe((r) => weiter(dochRichtig(r)));
      const v = await falsch;
      if (v) await zuruecknehmen(v);
      await verbuchen(aufgabe, true, "richtig");
    },
  };
}
