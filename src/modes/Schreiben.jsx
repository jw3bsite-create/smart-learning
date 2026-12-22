/*
 * Schreiben: die Antwort tippen. Geprüft wird nachsichtig (core/text.js), und
 * was falsch war, kommt am Ende noch einmal.
 */

import React, { useState } from "react";
import { inRichtung } from "../core/uebungsreihe.js";
import { mische } from "../core/util.js";
import { useReihe } from "../ui/ueben/reihe.js";
import UebenEnde, { aufAnhieb, dieFalschen } from "../ui/ueben/Ende.jsx";
import Uebung, { NichtsZuUeben, Noch, NurMarkierte, Start, WahlZeile } from "../ui/ueben/Rahmen.jsx";
import Schreibfrage from "../ui/ueben/Schreibfrage.jsx";
import { gesucht, kartenZahl, RICHTUNGEN, useBrauchbar, useModus } from "./gemeinsam.jsx";

const NAME = "Schreiben";
const KUERZEL = [[["Enter"], "Prüfen, dann weiter"]];
const GUETE = { richtig: 2, fast: 1, falsch: 0 };

export default function Schreiben({ setId, aufSchliessen }) {
  const { derStapel, karten, antwortVerbuchen, antwortZuruecknehmen, sitzungMerken } = useModus(setId);
  const [richtung, setRichtung] = useState("td");
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const brauchbare = useBrauchbar(karten, nurMarkierte);
  const r = useReihe({
    wieder: true,
    verbuchen: (a, richtig, status) => antwortVerbuchen(a.karte, a.richtung, GUETE[status]),
    zuruecknehmen: antwortZuruecknehmen,
    amEnde: (b) => sitzungMerken({ setId, modus: "schreiben", gesamt: b.versuche, richtig: b.treffer }),
  });
  const rahmen = { titel: NAME, aufSchliessen, kuerzel: KUERZEL };
  const beginnen = (liste = brauchbare) => r.beginnen(inRichtung(mische(liste), richtung));

  if (!r.laeuft) {
    if (!brauchbare.length && !nurMarkierte) return <NichtsZuUeben uebung={NAME} setId={setId} aufSchliessen={aufSchliessen} />;
    return (
      <Uebung {...rahmen} art="blatt">
        <Start titel={NAME} worum={derStapel.title} text="Du tippst jede Antwort. Was falsch war, kommt am Ende noch einmal."
          gesperrt={!brauchbare.length} los={() => beginnen()} losText={brauchbare.length ? kartenZahl(brauchbare.length) + " schreiben" : "Nichts markiert"}>
          <WahlZeile name="Gefragt wird" wahl={RICHTUNGEN(derStapel)} wert={richtung} setzen={setRichtung} />
          <NurMarkierte an={nurMarkierte} setzen={setNurMarkierte} />
        </Start>
      </Uebung>
    );
  }
  const b = r.bilanz;
  if (r.fertig) {
    const falsche = karten.filter((k) => b.falsch.includes(k.id));
    return <UebenEnde uebung={NAME} satz={aufAnhieb(b)} karten={b.karten} aufSchliessen={aufSchliessen}
      haupt={dieFalschen(falsche.length, () => beginnen(falsche))} zweit={{ name: "Alle noch einmal", tun: () => beginnen() }} />;
  }
  const a = r.aufgabe;
  return (
    <Schreibfrage rahmen={{ ...rahmen, balken: b.balken, rechts: <Noch zahl={b.noch} /> }} wo={a.schluessel} karte={a.karte} richtung={a.richtung}
      derStapel={derStapel} lage={a.wiederholung ? "Noch einmal" : gesucht(derStapel, a.richtung)} mitAnfang
      werten={r.werten} weiter={r.weiter} dochRichtig={r.dochRichtig} />
  );
}
