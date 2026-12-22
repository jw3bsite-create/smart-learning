/* Passwort ändern (bisheriges bekannt) oder nach dem Link aus der Mail neu setzen. */

import React, { useState } from "react";
import * as wolke from "../../core/cloud.js";
import { Dialog, Knopf } from "../basis.jsx";
import { Auskunft, SchalterZeile } from "./teile.jsx";

export default function Passwortblatt({ art, kennung, fertig, aufSchliessen }) {
  const [bisher, setBisher] = useState("");
  const [neu, setNeu] = useState("");
  const [wieder, setWieder] = useState("");
  const [andere, setAndere] = useState(false);
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const aendern = art === "aendern";

  const speichern = async (e) => {
    e.preventDefault();
    const mangel = wolke.passwortPruefen(neu, wieder) || (aendern && !bisher && "Es fehlt das bisherige Passwort.");
    if (mangel) { setFehler(mangel); return; }
    setLaeuft(true); setFehler("");
    try {
      if (aendern) await wolke.passwortAendern({ kennung, bisher, neu, andereAbmelden: andere });
      else await wolke.passwortSetzen(neu, { andereAbmelden: andere });
      fertig(andere ? "Passwort geändert. Deine anderen Geräte sind spätestens nach einer Stunde abgemeldet." : "Passwort geändert. Deine anderen Geräte bleiben angemeldet.");
    } catch (f) { setFehler(f.message); } finally { setLaeuft(false); }
  };
  const feld = (name, wert, setzen, vorschlag) => (
    <label className="beschriftung unten-16">{name}
      <input className="feld oben-8" type="password" autoComplete={vorschlag} value={wert} onChange={(e) => setzen(e.target.value)} /></label>);

  return (
    <Dialog titel={aendern ? "Passwort ändern" : "Neues Passwort"} aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" type="submit" form="passwortblatt" disabled={laeuft}>{laeuft ? "Speichert …" : "Speichern"}</Knopf>}>
      <form id="passwortblatt" onSubmit={speichern}>
        {/* Damit Passwortmanager wissen, zu welchem Konto das neue gehört. */}
        <input type="email" autoComplete="username" value={kennung || ""} readOnly hidden />
        {aendern && feld("Bisheriges Passwort", bisher, setBisher, "current-password")}
        {feld("Neues Passwort", neu, setNeu, "new-password")}
        {feld("Noch einmal", wieder, setWieder, "new-password")}
        <SchalterZeile name="Andere Geräte abmelden" unter="wenn jemand dein Passwort kennen könnte" an={andere} setzen={setAndere} />
        {fehler && <Auskunft gut={false}>{fehler}</Auskunft>}
      </form>
    </Dialog>
  );
}
