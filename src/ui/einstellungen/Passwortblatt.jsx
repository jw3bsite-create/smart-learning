/* Passwort ändern (bisheriges bekannt) oder nach dem Link aus der Mail neu setzen. */

import React, { useState } from "react";
import * as konto from "../../core/cloudkonto.js";
import { Dialog, Knopf } from "../basis.jsx";
import { Auskunft, CodeFeld, SchalterZeile } from "./teile.jsx";

export default function Passwortblatt({ art, kennung, mitCode, fertig, aufSchliessen }) {
  const [bisher, setBisher] = useState("");
  const [neu, setNeu] = useState("");
  const [wieder, setWieder] = useState("");
  const [andere, setAndere] = useState(false);
  const [code, setCode] = useState("");
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const aendern = art === "aendern";

  const speichern = async (e) => {
    e.preventDefault();
    const mangel = konto.passwortPruefen(neu, wieder, kennung) || (aendern && !bisher && "Es fehlt das bisherige Passwort.")
      || (mitCode && code.length !== 6 && "Es fehlt der Code aus deiner Code-App.");
    if (mangel) { setFehler(mangel); return; }
    setLaeuft(true); setFehler("");
    try {
      if (aendern) await konto.passwortAendern({ kennung, bisher, neu, andereAbmelden: andere, code });
      else await konto.passwortSetzen(neu, { andereAbmelden: andere, code });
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
        {mitCode && <CodeFeld wert={code} setzen={setCode} className="unten-16" />}
        <SchalterZeile name="Andere Geräte abmelden" unter="wenn jemand dein Passwort kennen könnte" an={andere} setzen={setAndere} />
        {fehler && <Auskunft gut={false}>{fehler}</Auskunft>}
      </form>
    </Dialog>
  );
}
