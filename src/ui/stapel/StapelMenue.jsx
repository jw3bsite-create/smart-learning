/* Die drei Punkte der Stapelseite: ordnen, ruhen, sichern, wegwerfen. */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { ruht } from "../../core/model.js";
import { mische } from "../../core/util.js";
import { alsCsv, alsAnkiText, alsCsvMitPlan } from "../../core/importer.js";
import { alsStapeldatei } from "../../core/stapeldatei.js";
import { herunterladen } from "../../core/datei.js";
import { ALPHABETISCH } from "../../core/stapelseite.js";
import { gehe, erstellenOeffnen } from "../wege.js";
import { useOhneListe } from "../bedienung.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Menue, MenuePunkt, SymbolKnopf } from "../basis.jsx";
import { VerschiebenDialog, stapelWegwerfen } from "./Aktionen.jsx";
import { AngabenDialog, RuhenDialog, ZusammenDialog } from "./Dialoge.jsx";

const BLAETTER = { angaben: AngabenDialog, ruhen: RuhenDialog, zusammen: ZusammenDialog, verschieben: VerschiebenDialog };

function SichernBlatt({ stapel, karten, aufSchliessen }) {
  const { zustaende, stapelVon, fachVon } = useDaten();
  const name = (stapel.title || "stapel").replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "stapel";
  const als = (endung, inhalt, art) => () => { herunterladen(name + endung, inhalt(), art); aufSchliessen(); };
  return (
    <Dialog titel="Sichern als" aufSchliessen={aufSchliessen}>
      <div className="blatt-zeilen">
        <MenuePunkt onClick={als(".json", () => alsStapeldatei(stapel, karten, fachVon(stapel.subjectId)), "application/json")}>Stapeldatei, zum Weitergeben</MenuePunkt>
        <MenuePunkt onClick={als(".csv", () => alsCsv(karten), "text/csv")}>Tabelle (CSV)</MenuePunkt>
        <MenuePunkt onClick={als("-lernstand.csv", () => alsCsvMitPlan(karten, zustaende, { stapelVon, fachVon }), "text/csv")}>Tabelle mit Lernstand</MenuePunkt>
        <MenuePunkt onClick={als("-anki.txt", () => alsAnkiText(karten, { stapelName: stapel.title }))}>Für Anki</MenuePunkt>
      </div>
    </Dialog>
  );
}

export default function StapelMenue({ stapel, karten, folge, setFolge, auswaehlen, drucken, aufWeg, amPC = false, markierte = 0, nurMarkierte = false, setNurMarkierte }) {
  const { stapelAendern, stapelLoeschen, stapelVervielfaeltigen, kartenOrdnen, seitenTauschen, zustandZuruecksetzen } = useDaten();
  const [blatt, setBlatt] = useState(null);
  const [ohneListe, listeUm] = useOhneListe();
  const Blatt = blatt === "sichern" ? SichernBlatt : BLAETTER[blatt];
  const auf = (b) => () => setBlatt(b);
  const zuruecksetzen = async () => {
    if (await bestaetigen({ titel: "Von vorn beginnen?", ja: "Zurücksetzen", gefahr: true,
      text: "Alle Karten dieses Stapels gelten wieder als neu, ihre Termine sind weg. Die Karten selbst bleiben." })) zustandZuruecksetzen(stapel.id);
  };
  return (
    <>
      <Menue titel={stapel.title || "Ohne Titel"} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zum Stapel" groesse={26} />}>
        {amPC && <MenuePunkt symbol="plus" onClick={() => erstellenOeffnen()}>Karten hinzufügen</MenuePunkt>}
        <MenuePunkt symbol="stift" onClick={() => gehe("/stapel/" + stapel.id + "/bearbeiten")}>Karten bearbeiten</MenuePunkt>
        <MenuePunkt symbol="regler" onClick={auf("angaben")}>Name, Fach und Sprachen</MenuePunkt>
        <MenuePunkt symbol="ordner" onClick={auf("verschieben")}>Verschieben</MenuePunkt>
        {stapel.subjectId && (ruht(stapel)
          ? <MenuePunkt symbol="uhr" onClick={() => stapelAendern(stapel.id, { ruht: null })}>Zurück ins Abrufen holen</MenuePunkt>
          : <MenuePunkt symbol="uhr" onClick={auf("ruhen")}>Im Abrufen ruhen lassen</MenuePunkt>)}
        {karten.length > 0 && (
          <>
            <hr />
            <MenuePunkt symbol="haken" onClick={auswaehlen}>Mehrere Karten auswählen</MenuePunkt>
            {/* Am Telefon stehen diese beiden über der Liste. */}
            {amPC && <MenuePunkt symbol="sortieren" onClick={() => setFolge(folge === "schwach" ? "eigen" : "schwach")}>{folge === "schwach" ? "Der Reihe nach zeigen" : "Schwächste zuerst zeigen"}</MenuePunkt>}
            {amPC && (markierte > 0 || nurMarkierte) && <MenuePunkt symbol="stern" onClick={() => setNurMarkierte(!nurMarkierte)}>{nurMarkierte ? "Alle Karten zeigen" : "Nur markierte zeigen"}</MenuePunkt>}
            <MenuePunkt symbol="buchstaben" onClick={() => setFolge(folge === ALPHABETISCH ? "eigen" : ALPHABETISCH)}>{folge === ALPHABETISCH ? "Der Reihe nach zeigen" : "Nach Alphabet zeigen"}</MenuePunkt>
            <MenuePunkt symbol="mischen" onClick={() => kartenOrdnen(mische(karten).map((k) => k.id))}>Reihenfolge mischen</MenuePunkt>
            <MenuePunkt symbol="tauschen" onClick={() => seitenTauschen(stapel.id)}>Frage und Antwort tauschen</MenuePunkt>
          </>)}
        <hr />
        {amPC && <MenuePunkt symbol="vollbild" title="Taste F" onClick={listeUm}>{ohneListe ? "Liste wieder zeigen" : "Liste ausblenden"}</MenuePunkt>}
        <MenuePunkt symbol="hinauf" onClick={auf("zusammen")}>Andere Stapel hierher holen</MenuePunkt>
        <MenuePunkt symbol="stapel" onClick={async () => { const k = await stapelVervielfaeltigen(stapel.id); if (k) gehe("/stapel/" + k.id); }}>Kopie anlegen</MenuePunkt>
        {karten.length > 0 && <MenuePunkt symbol="herunter" onClick={auf("sichern")}>Sichern als Datei</MenuePunkt>}
        {karten.length > 0 && <MenuePunkt symbol="drucken" onClick={drucken}>Drucken</MenuePunkt>}
        <hr />
        {karten.length > 0 && <MenuePunkt symbol="zurueckSetzen" onClick={zuruecksetzen}>Von vorn beginnen</MenuePunkt>}
        <MenuePunkt symbol="muell" gefahr onClick={async () => { if (await stapelWegwerfen(stapel, stapelLoeschen)) aufWeg(); }}>In den Papierkorb</MenuePunkt>
      </Menue>
      {Blatt && <Blatt stapel={stapel} karten={karten} aufSchliessen={() => setBlatt(null)} />}
    </>
  );
}
