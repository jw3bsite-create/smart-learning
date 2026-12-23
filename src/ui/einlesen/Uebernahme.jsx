/*
 * Hierher führt „In Anchor übernehmen“ aus dem Quizlet-Knopf: Die Karten
 * stehen im Weg, sie werden durchgesehen und kommen in einen neuen oder in
 * einen vorhandenen Stapel.
 */

import React, { useEffect, useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { mitInhalt } from "../../core/einlesen.js";
import { uebergabeLesen } from "../../core/quizletknopf.js";
import { anzahl } from "../../core/util.js";
import { ersetze } from "../wege.js";
import { Knopf, Leer, WahlBlatt } from "../basis.jsx";
import Seite from "../Seite.jsx";
import { Paare, usePaare } from "./Blatt.jsx";

export default function Uebernahme({ daten }) {
  const { stapel, stapelAnlegen, kartenAnlegenViele } = useDaten();
  const [gelesen] = useState(() => uebergabeLesen(daten));
  const [paare, tun] = usePaare(gelesen?.paare || null);
  const [name, setName] = useState(gelesen?.titel || "Aus Quizlet");
  const [ziel, setZiel] = useState(null);
  const [wahl, setWahl] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const vorhandene = useMemo(() => stapel.map((s) => ({ wert: s.id, name: s.title || "Ohne Titel" })).sort((a, b) => a.name.localeCompare(b.name, "de")), [stapel]);

  /* Die Karten nicht in der Adresse stehen lassen: Ein Neuladen legte sie
     sonst ein zweites Mal vor. */
  useEffect(() => { if (gelesen) window.history.replaceState(null, "", "#/quizlet"); }, [gelesen]);

  if (!gelesen) return <Seite titel="Aus Quizlet"><Leer titel="Keine Karten angekommen" text="Hier landen Karten, die du mit dem Quizlet-Knopf holst." /></Seite>;

  const brauchbar = mitInhalt(paare);
  const uebernehmen = async () => {
    setLaeuft(true);
    try {
      const id = ziel || (await stapelAnlegen(name.trim() || "Aus Quizlet")).id;
      await kartenAnlegenViele(id, brauchbar, { woher: "quizlet" });
      ersetze("/stapel/" + id);
    } finally { setLaeuft(false); }
  };
  return (
    <Seite titel="Aus Quizlet" ueberschrift="Stimmt alles?">
      {!ziel && <input className="feld" value={name} aria-label="Name des Stapels" placeholder="Name des Stapels" onChange={(e) => setName(e.target.value)} />}
      <div className="blatt-zeilen">
        <button type="button" onClick={() => setWahl(true)}><span className="dehnen">Wohin</span><span className="neben">{ziel ? vorhandene.find((s) => s.wert === ziel)?.name : "Neuer Stapel"}</span></button>
      </div>
      <Paare paare={paare} tun={tun} />
      <div className="einlese-unten"><Knopf art="voll gross breit" disabled={!brauchbar.length || laeuft} onClick={uebernehmen}>{anzahl(brauchbar.length, "Karte anlegen", "Karten anlegen")}</Knopf></div>
      {wahl && <WahlBlatt titel="Wohin damit?" wahl={[{ wert: null, name: "Neuer Stapel" }, ...vorhandene]} wert={ziel} setzen={setZiel} aufSchliessen={() => setWahl(false)} />}
    </Seite>
  );
}
