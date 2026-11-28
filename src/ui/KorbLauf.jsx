/*
 * Ein Modus mit einem Stapel aus dem Papierkorb — „Nein, trotzdem weiter“.
 *
 * Der Modus läuft auf einem eigenen Bestand im Arbeitsspeicher
 * (`ProbeSpeicher`, core/papierkorb.js): Er rechnet wie immer, speichert aber
 * nichts. Beim Verlassen ist alles davon weg.
 */

import React, { useEffect, useState } from "react";
import { useDaten, ProbeSpeicher } from "../core/store.jsx";
import { stapelImKorb, probeAnfang } from "../core/papierkorb.js";
import { ersetze } from "../App.jsx";
import { NurAnsehen, korb } from "./korbprobe.js";
import { Leer, Knopf } from "./basis.jsx";

export default function KorbLauf({ stapelId, children }) {
  const daten = useDaten();
  const [lauf, setLauf] = useState(null);        // { anfang, stapel } | "fehlt"

  /* Vor dem ersten Zeichnen des Modus: Er liest seine Merker sofort. */
  korb.stapel = stapelId;
  useEffect(() => {
    korb.stapel = stapelId;
    korb.erlaubt.add(stapelId);
    return () => { korb.stapel = null; };
  }, [stapelId]);

  useEffect(() => {
    let lebt = true;
    daten.papierkorbLesen().then((inhalt) => {
      if (!lebt) return;
      const gefunden = stapelImKorb(inhalt, stapelId);
      if (gefunden) setLauf({ anfang: probeAnfang(daten, gefunden), stapel: gefunden.stapel });
      /* Inzwischen zurückgeholt: dann zum richtigen Stapel. */
      else if (daten.stapel.some((s) => s.id === stapelId)) {
        korb.stapel = null;
        ersetze("/stapel/" + stapelId);
      } else setLauf("fehlt");
    });
    return () => { lebt = false; };
  }, [stapelId]);

  if (!lauf) return <div className="mitte"><div className="leerer-zustand">Einen Augenblick …</div></div>;
  if (lauf === "fehlt") {
    return (
      <div className="mitte">
        <Leer symbol="papierkorb" titel="Nicht mehr im Papierkorb" text="">
          <Knopf art="voll" onClick={() => ersetze("/papierkorb")}>Zum Papierkorb</Knopf>
        </Leer>
      </div>
    );
  }
  return (
    <NurAnsehen.Provider value={true}>
      <ProbeSpeicher anfang={lauf.anfang}>{children(lauf.stapel)}</ProbeSpeicher>
    </NurAnsehen.Provider>
  );
}
