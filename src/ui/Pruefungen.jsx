/* Prüfungen auf Zeit: die Liste und eine neue. Geschrieben wird in modes/Pruefung.jsx. */

import React, { useState } from "react";
import { pruefungsStand } from "../core/model.js";
import { kriterienAus, phaseVon } from "../core/pruefung.js";
import { useDaten } from "../core/store.jsx";
import { datumKurz } from "../core/util.js";
import { Dialog, Knopf, Leer, SymbolKnopf, Zeile } from "./basis.jsx";
import { SchalterZeile, ZahlZeile } from "./einstellungen/teile.jsx";
import Fachwahl from "./Fachwahl.jsx";
import Seite from "./Seite.jsx";
import WachsFeld from "./WachsFeld.jsx";
import { gehe, zurueck } from "./wege.js";

function lage(p) {
  const s = pruefungsStand(p);
  return { davor: "Noch nicht begonnen", laeuft: "Läuft", danach: s.gesamt ? s.ja + " von " + s.gesamt : "Abgegeben" }[phaseVon(p)];
}

/** `vorgabe`: { title, subjectId } eines Stapels oder Fachs, `zurueckNach` dessen Seite. */
export default function Pruefungen({ vorgabe = null, zurueckNach = "/mehr" }) {
  const { pruefungen, fachVon } = useDaten();
  const [neu, setNeu] = useState(Boolean(vorgabe));
  const liste = [...pruefungen].sort((a, b) => b.zeit - a.zeit);
  return (
    <Seite titel="Prüfungen" zurueck={() => zurueck(zurueckNach)} rechts={<SymbolKnopf symbol="plus" titel="Neue Prüfung" onClick={() => setNeu(true)} />}>
      {liste.length === 0 ? (
        <Leer titel="Wie in der echten" text="Nimm eine alte Klausuraufgabe und schreib sie auf Zeit, ohne Hilfe. Ausgewertet wird erst nach der Abgabe.">
          <Knopf art="voll breit" onClick={() => setNeu(true)}>Neue Prüfung</Knopf>
        </Leer>
      ) : liste.map((p) => (
        <Zeile key={p.id} name={p.titel} unter={[fachVon(p.subjectId)?.name, p.minuten ? p.minuten + " Minuten" : "", datumKurz(p.zeit)].filter(Boolean).join(", ")} wert={lage(p)} onClick={() => gehe("/pruefung/" + p.id)} />
      ))}
      {neu && <NeuePruefung vorgabe={vorgabe} aufSchliessen={() => (vorgabe ? zurueck(zurueckNach) : setNeu(false))} />}
    </Seite>
  );
}

function NeuePruefung({ vorgabe, aufSchliessen }) {
  const { pruefungAnlegen } = useDaten();
  const [a, setA] = useState({ titel: vorgabe?.title || "", subjectId: vorgabe?.subjectId || null, aufgabe: "", kriterien: "", minuten: 0, hilfsmittelfrei: false });
  const feld = (name) => ({ value: a[name], onChange: (e) => setA({ ...a, [name]: e.target.value }) });
  const anlegen = async () => {
    const p = await pruefungAnlegen({ ...a, titel: a.titel.trim(), aufgabe: a.aufgabe.trim(), kriterien: kriterienAus(a.kriterien) });
    if (p?.id) gehe("/pruefung/" + p.id);
  };
  return (
    <Dialog weit titel="Neue Prüfung" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" disabled={!a.titel.trim()} onClick={anlegen}>Anlegen</Knopf>}>
      <label className="beschriftet"><span className="beschriftung">Titel</span><input className="feld" autoFocus={!a.titel} placeholder="Zum Beispiel Analysis, Wahlteil 2019" {...feld("titel")} /></label>
      <label className="beschriftet"><span className="beschriftung">Aufgabe</span><WachsFeld placeholder="Der Wortlaut der Aufgabe" {...feld("aufgabe")} /></label>
      <label className="beschriftet"><span className="beschriftung">Was darin stehen soll, je Zeile ein Punkt</span><WachsFeld placeholder={"Ableitung richtig gebildet\nRandwerte geprüft"} {...feld("kriterien")} /></label>
      <Fachwahl wert={a.subjectId} setzen={(subjectId) => setA({ ...a, subjectId })} />
      <ZahlZeile name="Minuten" unter="Leer heißt ohne Zeit" wert={a.minuten} setzen={(minuten) => setA({ ...a, minuten })} bis={360} />
      <SchalterZeile name="Ohne Hilfsmittel" an={a.hilfsmittelfrei} setzen={(hilfsmittelfrei) => setA({ ...a, hilfsmittelfrei })} />
    </Dialog>
  );
}
