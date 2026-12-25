/* Einstellungen › Lernen: Rundengröße, Mengen am Tag, Nachsicht beim Prüfen. */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { MASSNAHMEN, aktiv } from "../../core/massnahmen.js";
import { TAGESPORTION } from "../../core/flow.js";
import { MENGEN, VORGABE_MENGE } from "../../core/rundenwahl.js";
import { chemieFach } from "../../core/ordnen.js";
import { STUFEN } from "../../core/reaktionen.js";
import { reaktionenPrompt } from "../../core/reaktionenPrompt.js";
import { Dialog, Knopf, Zeile, useMerker } from "../basis.jsx";
import { dosisSatz, dosisVorschlag } from "../../core/neuedosis.js";
import { gehe } from "../wege.js";
import { useNeueDosis, vorschlagErledigt, vorschlagWegtippen } from "../vorschlaege.js";
import { ReglerWahl, SchalterZeile, Teil, Wahl, ZahlZeile, kopieren } from "./teile.jsx";

const ANTWORTEN = [
  ["tippfehlerErlauben", "Tippfehler verzeihen", "ein falscher Buchstabe zählt als fast richtig"],
  ["ohneArtikel", "Artikel übergehen", "„das Haus“ gilt wie „Haus“"],
  ["zeichenEgal", "Betonungszeichen übergehen", "„café“ gilt wie „cafe“"],
  ["satzzeichenEgal", "Satzzeichen übergehen"],
];

/* Mehr Aufgaben entstehen nicht in der App: Der Text geht an ein Sprachmodell
   deiner Wahl, was herauskommt, wird im Anchor-Chat geprüft und übernommen. */
function MehrAufgaben({ stufe, aufSchliessen }) {
  const [themen, setThemen] = useState("");
  const [lage, setLage] = useState(null);
  const text = reaktionenPrompt({ stufe, themen });
  return (
    <Dialog titel="Mehr Gleichungen" aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" onClick={async () => setLage((await kopieren(text)) ? "kopiert" : "zeigen")}>
        {lage === "kopiert" ? "Kopiert" : "Auftrag kopieren"}</Knopf>}>
      <p className="neben unten-16">Setz den Auftrag in ein Sprachmodell ein. Die Datei, die herauskommt, schickst du in den Anchor-Chat, dort wird jede Gleichung geprüft.</p>
      <label className="beschriftung" htmlFor="reaktion-themen">Gerade im Unterricht</label>
      <input id="reaktion-themen" className="feld" value={themen} placeholder="Redoxreihe, Elektrolyse"
        onChange={(e) => { setThemen(e.target.value); setLage(null); }} />
      {lage === "zeigen" && <textarea className="feld oben-16" readOnly rows={8} value={text} aria-label="Der Auftrag" onFocus={(e) => e.target.select()} />}
    </Dialog>
  );
}

/* Neue Karten am Tag. Kommt man vom Vorschlag der Startseite, steht der Wert
   zum Bestätigen da; ohne den Tipp auf den Knopf bleibt alles, wie es ist,
   auch wenn man zum Ansehen eine andere Zahl ins Feld tippt. */
function NeueKarten({ vorschlagen, setzen }) {
  const angaben = useNeueDosis();
  const [gefragt, setGefragt] = useState(vorschlagen);
  const vorschlag = gefragt ? dosisVorschlag(angaben) : null;
  return (
    <>
      <ZahlZeile key={vorschlag ? "ansehen" : "gilt"} nurAnsehen={Boolean(vorschlag)} name="Neue Karten am Tag" unter="in allen Fächern zusammen" leer="frei" wert={angaben.limit} setzen={setzen}
        folge={(limit) => dosisSatz({ ...angaben, limit })} />
      {vorschlag && (
        <div className="einst-vorschlag" role="group" aria-label="Vorschlag">
          <p>{vorschlag.satz}</p>
          {vorschlag.klausur && <p className="neben">{vorschlag.klausur.reicht
            ? "Der Stoff für die nächste Klausur in " + vorschlag.klausur.fach.name + " ist dann vorher dran gewesen."
            : "Vor der nächsten Klausur in " + vorschlag.klausur.fach.name + " schaffst du so nicht mehr alles Neue."}</p>}
          {/* Das Feld behält den Cursor, bis der Tipp gilt: Sonst rückte der Knopf unter dem Finger weg. */}
          <div onMouseDown={(ev) => ev.preventDefault()}>
            <Knopf art="klein" onClick={() => { vorschlagErledigt("neuedosis"); setzen(vorschlag.wert); }}>Übernehmen</Knopf>
            <Knopf art="klein leer" onClick={() => { vorschlagWegtippen("neuedosis"); setGefragt(false); }}>So lassen</Knopf>
          </div>
        </div>)}
    </>
  );
}

export default function Lernen({ stelle = null }) {
  const { einstellungen: e, setzeEinstellung, faecher } = useDaten();
  const [menge, setMenge] = useMerker("abrufGroesse", VORGABE_MENGE);
  const [mehr, setMehr] = useState(false);
  const setzen = (k) => (w) => setzeEinstellung(k, w);
  const regelnAn = MASSNAHMEN.filter((m) => aktiv(e, m.id)).length;
  const stufe = e.reaktionStufe || "alle";
  return (
    <>
      <Wahl titel="Karten je Runde" wert={menge} setzen={setMenge}
        wahl={MENGEN.map((m) => ({ wert: m.id, name: Number.isFinite(m.zahl) ? String(m.zahl) : "Alle von heute" }))} />
      <NeueKarten vorschlagen={stelle === "neu"} setzen={setzen("neuGesamtProTag")} />
      {aktiv(e, "f7") && <ZahlZeile name="Karten bei Rückstau" unter="solange ein Fach weit zurückliegt" leer={TAGESPORTION}
        wert={e.tagesportion} setzen={setzen("tagesportion")} />}
      <ZahlZeile name="Ein Tag zählt ab" unter="so vielen abgerufenen Karten" von={1} bis={15} wert={e.mindesttagAbrufe ?? 5} setzen={setzen("mindesttagAbrufe")} />
      <Zeile name="Lernregeln" wert={regelnAn === MASSNAHMEN.length ? "alle an" : regelnAn + " von " + MASSNAHMEN.length + " an"}
        onClick={() => gehe("/einstellungen/regeln")} />
      <Wahl titel="Schutz vor Doppeltipp" text="So lange zählt ein Tipp nicht, nachdem neue Knöpfe erschienen sind."
        wert={e.tippSchutz || "normal"} setzen={setzen("tippSchutz")}
        wahl={[{ wert: "aus", name: "Aus" }, { wert: "kurz", name: "Kurz" }, { wert: "normal", name: "Normal" }, { wert: "lang", name: "Lang" }]} />
      <Teil titel="Übungen" text="Gilt für Lernen, Schreiben, Test und Meteor. Buchstabieren prüft immer streng.">
        {ANTWORTEN.map(([k, name, unter]) => <SchalterZeile key={k} name={name} unter={unter} an={e[k]} setzen={setzen(k)} />)}
        <ReglerWahl titel="Karten je Übungsrunde" text={String(e.rundenGroesse)} von={4} bis={20} wert={e.rundenGroesse} setzen={setzen("rundenGroesse")} />
      </Teil>
      {chemieFach(faecher) && (
        <Teil titel="Gleichung des Tages">
          <SchalterZeile name="Auf der Startseite zeigen" an={e.reaktionAufStart !== false} setzen={setzen("reaktionAufStart")} />
          <Wahl titel="Schwierigkeit" wert={stufe} setzen={setzen("reaktionStufe")} wahl={STUFEN.map((s) => ({ wert: s.id, name: s.name }))} />
          <Zeile name="Mehr Gleichungen" onClick={() => setMehr(true)} />
        </Teil>)}
      {mehr && <MehrAufgaben stufe={stufe} aufSchliessen={() => setMehr(false)} />}
    </>
  );
}
