/*
 * Fortschritt: wie lange und wie oft du lernst und was davon sitzt. Gezählt
 * wird aus den Antworten selbst, nicht aus Sitzungen: Eine abgebrochene Runde
 * taucht dort nie auf. Was sich gerade lohnt, steht nur auf der Startseite.
 */

import React, { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { punkteText, uebersicht } from "../../core/noten.js";
import { gehe } from "../wege.js";
import { useBreit } from "../bedienung.js";
import { Knopf, Leer, Zeile } from "../basis.jsx";
import Seite from "../Seite.jsx";
import BeispielRest from "../BeispielRest.jsx";
import { useLernzeiten } from "../lernzeiten.js";
import { Lernzeit, ZeitJeFach } from "./Lernzeit.jsx";
import { Herkunft, JeStapel, Reihe, Uebungen, WasSitzt } from "./Abschnitte.jsx";
import FortschrittAmPC from "./FortschrittAmPC.jsx";

export default function Fortschritt() {
  const { karten, notenfaecher } = useDaten();
  const bloecke = useLernzeiten();
  const punkte = useMemo(() => uebersicht(notenfaecher).gesamt, [notenfaecher]);
  const zeitDa = Boolean(bloecke?.length), amPC = useBreit();
  /* Solange die Zeit noch lädt, steht schon der Rahmen: Sonst wechselte die Seite vor den Augen. */
  if (amPC && karten.length && (zeitDa || !bloecke)) return <FortschrittAmPC bloecke={bloecke} punkte={punkte} />;
  return (
    <Seite titel="Fortschritt" zurueck="/mehr" gross className="rueckblick spalten">
      <div className="spalte-links">
        {zeitDa && <><Lernzeit bloecke={bloecke} /><ZeitJeFach bloecke={bloecke} /></>}
        {!karten.length && (
          <Leer titel="Noch nichts gelernt" text="Leg einen Stapel an und ruf ihn ab. Danach siehst du hier, wie viel du lernst und was davon sitzt.">
            <Knopf art="voll breit" onClick={() => gehe("/stapel")}>Zu den Stapeln</Knopf>
          </Leer>)}
        {karten.length > 0 && <Reihe />}
      </div>
      <div className="spalte-rechts">
        {karten.length > 0 && <WasSitzt />}
        <section>
          <h2 className="nur-vorlesen">Weiter</h2>
          <div className="oben-32">
            {punkte && <Zeile name="Punkte" unter="Schnitt über alles" wert={punkteText(punkte.punkte)} onClick={() => gehe("/punkte")} />}
            <Zeile name="Einschätzung" unter="ob dein Gefühl stimmt" onClick={() => gehe("/kalibrierung")} />
            <Zeile name="Auswertung" unter="was dir beim Lernen hilft" onClick={() => gehe("/auswertung")} />
          </div>
        </section>
        {karten.length > 0 && <><JeStapel /><BeispielRest /><Uebungen /><Herkunft /></>}
      </div>
    </Seite>
  );
}
