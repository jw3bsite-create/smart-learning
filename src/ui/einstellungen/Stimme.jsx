/*
 * Einstellungen › Stimme: je Sprache die beste Stimme dieses Geräts oder eine
 * eigene Wahl. Ein Tipp auf eine Stimme wählt sie und lässt sie sprechen.
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import {
  stimmen, beiStimmen, sprich, stimmenFuer, stimmeFuer, gewaehlt, waehle, kennungVon, guete, stimmenName,
  GUETE_NAMEN, PROBE, SPRACHEN, sprachAusgabeDa,
} from "../../core/speech.js";
import { istApple } from "../../core/erinnerung.js";
import { Dialog, HakenZeile, Zeile } from "../basis.jsx";
import { Auskunft, ReglerWahl, SchalterZeile } from "./teile.jsx";

const istEdge = () => /Edg\//.test(navigator.userAgent);

/* Gibt es nur eine einfache Stimme: wie man gratis an eine bessere kommt. */
function Rat({ kurz, name }) {
  if (istApple()) return <>Eine bessere Stimme lädst du gratis in den iPhone-Einstellungen: Bedienungshilfen, Gesprochene Inhalte, Stimmen, {name}. Nimm eine mit „Erweitert“ oder „Premium“, zum Beispiel {kurz === "es" ? "Jorge" : "Markus"}, und öffne Anchor neu.</>;
  if (istEdge()) return <>Edge hat natürliche Stimmen, sie brauchen Internet. Bist du verbunden, erscheinen sie nach dem Neuladen.</>;
  return <>Dieser Browser hat hier keine gute Stimme. In Microsoft Edge gibt es gratis natürliche.</>;
}

function Stimmblatt({ kurz, name, liste, tempo, geaendert, aufSchliessen }) {
  const alle = stimmenFuer(kurz, liste), eigene = gewaehlt(kurz);
  const wert = alle.some((x) => kennungVon(x) === eigene) ? eigene : null;
  const nehmen = (kennung) => { waehle(kurz, kennung); geaendert(); sprich(PROBE[kurz] || PROBE.de, kurz, tempo); };
  return (
    <Dialog titel={name} aufSchliessen={aufSchliessen}>
      {(!alle[0] || guete(alle[0]) === "einfach") && <Auskunft className="unten-16"><Rat kurz={kurz} name={name} /></Auskunft>}
      <div className="blatt-zeilen">
        {alle.length > 0 && <HakenZeile name="Automatisch" unter={"die beste, " + stimmenName(alle[0])} an={!wert} tun={() => nehmen(null)} />}
        {alle.map((x) => (
          <HakenZeile key={kennungVon(x)} name={stimmenName(x)} an={kennungVon(x) === wert} tun={() => nehmen(kennungVon(x))}
            unter={GUETE_NAMEN[guete(x)] + (x.localService === false ? ", braucht Netz" : "")} />))}
      </div>
    </Dialog>
  );
}

export default function Stimme() {
  const { einstellungen: e, setzeEinstellung, stapel } = useDaten();
  const [liste, setListe] = useState(stimmen());
  const [offen, setOffen] = useState(null);
  const [wartet, setWartet] = useState(true);               // Browser melden ihre Stimmen verspätet
  useEffect(() => beiStimmen((l) => setListe([...l])), []);
  useEffect(() => { const t = setTimeout(() => setWartet(false), 2000); return () => clearTimeout(t); }, []);
  /* Deutsch und Spanisch immer, dazu jede Sprache, die ein Stapel nutzt. */
  const benutzt = new Set(["de", "es", ...stapel.flatMap((s) => [s.termLang, s.defLang]).filter(Boolean).map((l) => String(l).slice(0, 2))]);
  const tempo = Number(e.sprechTempo);
  return (
    <>
      <SchalterZeile name="Karteikarten vorlesen" unter="von allein, sobald eine Seite erscheint" an={e.vorlesenAutomatisch} setzen={(w) => setzeEinstellung("vorlesenAutomatisch", w)} />
      <SchalterZeile name="Eigene Aufnahme abspielen" unter="von allein, sobald die Lösung offen ist" an={e.eigeneStimmeAutomatisch} setzen={(w) => setzeEinstellung("eigeneStimmeAutomatisch", w)} />
      {!sprachAusgabeDa() ? <Auskunft gut={false}>Dieser Browser kann nicht vorlesen.</Auskunft>
        : SPRACHEN.filter(([k]) => benutzt.has(k)).map(([kurz, name]) => {
          const s = stimmeFuer(kurz, liste);
          return <Zeile key={kurz} name={name} wert={s ? stimmenName(s) : liste.length || !wartet ? "keine Stimme" : ""} onClick={() => setOffen([kurz, name])} />;
        })}
      <ReglerWahl titel="Tempo" text={tempo.toFixed(1).replace(".", ",") + "-fach"} von={0.6} bis={1.6} schritt={0.1} wert={tempo}
        links="langsam" rechts="schnell" setzen={(w) => setzeEinstellung("sprechTempo", w)} />
      {offen && <Stimmblatt kurz={offen[0]} name={offen[1]} liste={liste} tempo={tempo} geaendert={() => setListe([...liste])} aufSchliessen={() => setOffen(null)} />}
    </>
  );
}
