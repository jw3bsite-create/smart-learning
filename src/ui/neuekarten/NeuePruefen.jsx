/*
 * Im Stapel: der Weg zu „Neue Karten prüfen“, und für eine lange Vokabelliste
 * eine Entscheidung für alle auf einmal. Entwürfen fehlt noch die Antwort, sie
 * sind darin nicht dabei.
 */

import React, { useState } from "react";
import { pruefenText, wofuerAenderung, wofuerVorher } from "../../core/neuekarten.js";
import { useDaten } from "../../core/store.jsx";
import { Dialog, HakenZeile, Knopf } from "../basis.jsx";
import { gehe } from "../wege.js";

export default function NeuePruefen({ setId, neue, zuerst, melden, bisWann }) {
  const { karten, kartenAendernViele } = useDaten();
  const [offen, setOffen] = useState(false);
  const fertige = neue.filter((e) => e.art === "karte").map((e) => e.id);
  const n = fertige.length;
  const alle = async (was, klausur = null) => {
    const vorher = new Map(karten.filter((k) => k.wartet).map((k) => [k.id, wofuerVorher(k)]));
    await kartenAendernViele(fertige, wofuerAenderung(was, klausur?.id));
    melden(n + (was === "weg" ? " Karten kommen nicht dran" : was === "abi" ? " Karten fürs Abi" : " Karten bis „" + (klausur.name || "Klausur") + "“"),
      { zurueck: () => kartenAendernViele(fertige, (k) => vorher.get(k.id)) });
  };
  const waehlen = (was) => () => { setOffen(false); if (was === "kurz") bisWann(setId, (k) => alle(was, k)); else alle(was); };
  return (
    <div className={"stapel-neu" + (zuerst ? " zuerst" : "")}>
      <Knopf art={zuerst ? "voll breit" : "gross breit"} onClick={() => gehe("/stapel/" + setId + "/neu")}>{pruefenText(neue.length)}</Knopf>
      {n > 1 && <button type="button" className="textknopf" onClick={() => setOffen(true)}>Alle auf einmal</button>}
      {offen && (
        <Dialog titel="Willst du das in einem Jahr noch wissen?" aufSchliessen={() => setOffen(false)}>
          <p className="neben unten-8">Gilt für alle {n} Karten, die noch warten.</p>
          <div className="blatt-zeilen">
            <HakenZeile name="Ja" unter="fürs Abi" tun={waehlen("abi")} />
            <HakenZeile name="Nur kurz" unter="bis zur Arbeit" tun={waehlen("kurz")} />
            <HakenZeile name="Nein" unter="weg damit, sie bleiben im Stapel gespeichert" tun={waehlen("weg")} />
          </div>
        </Dialog>)}
    </div>
  );
}
