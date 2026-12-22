/*
 * Einstellungen › Erinnerung: wann Anchor an fällige Karten erinnert, und die
 * drei Wege, auf denen das auch bei geschlossener App geht.
 */

import React, { useEffect, useRef, useState } from "react";
import * as erinnerung from "../../core/erinnerung.js";
import * as push from "../../core/push.js";
import * as kurzbefehl from "../../core/kurzbefehl.js";
import { WOCHE, HOECHSTENS_JE_TAG, naechsteUhrzeit, zeitplanOrdnen } from "../../core/pushplan.js";
import Kalenderausfuhr from "../faecher/Kalenderausfuhr.jsx";
import { Dialog, Knopf, SymbolKnopf, Zeile } from "../basis.jsx";
import Kurzbefehl from "./Kurzbefehl.jsx";
import Push from "./Push.jsx";
import { Auskunft, SchalterZeile, Teil } from "./teile.jsx";

/* Ein Wochentag auf dem Blatt: seine Uhrzeiten, dazu das Übertragen. */
function Tagblatt({ tag, name, plan, setzen, aufSchliessen }) {
  const zeiten = plan[tag];
  const neu = (liste) => setzen({ ...plan, [tag]: liste });
  const auf = (tage) => { setzen({ ...plan, ...Object.fromEntries(tage.map((w) => [w, [...zeiten]])) }); aufSchliessen(); };
  return (
    <Dialog titel={name} aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      {!zeiten.length && <p className="neben unten-16">An diesem Tag erinnert Anchor nicht.</p>}
      {zeiten.map((u, i) => (
        <div key={i} className="uhrzeit">
          <input type="time" className="feld" value={u} aria-label={(i + 1) + ". Uhrzeit"}
            onChange={(ev) => ev.target.value && neu(zeiten.map((x, j) => (j === i ? ev.target.value : x)))} />
          <SymbolKnopf symbol="kreuz" titel="Uhrzeit entfernen" onClick={() => neu(zeiten.filter((_, j) => j !== i))} />
        </div>))}
      <div className="blatt-zeilen oben-8">
        {zeiten.length < HOECHSTENS_JE_TAG && <button type="button" onClick={() => neu([...zeiten, naechsteUhrzeit(zeiten)])}>Uhrzeit hinzufügen</button>}
        <button type="button" onClick={() => auf([1, 2, 3, 4, 5])}>Für Montag bis Freitag übernehmen</button>
        <button type="button" onClick={() => auf([0, 1, 2, 3, 4, 5, 6])}>Für alle Tage übernehmen</button>
      </div>
    </Dialog>
  );
}

export default function Erinnerung() {
  const [e, setE] = useState(null);
  const [blatt, setBlatt] = useState(null);
  const [erlaubnis, setErlaubnis] = useState(erinnerung.erlaubnisStand());
  const [probe, setProbe] = useState(null);
  const [adresse, setAdresse] = useState("");
  const takt = useRef(null);

  /* Geordnet wird beim Öffnen, nicht beim Tippen: Sonst spränge eine Uhrzeit
     mitten im Ändern an eine andere Stelle. */
  useEffect(() => {
    erinnerung.einstellungLesen().then((x) => setE({ ...x, zeitplan: zeitplanOrdnen(x.zeitplan, x.stunde) }));
    kurzbefehl.adresseLesen().then(setAdresse).catch(() => {});
  }, []);
  if (!e) return null;

  const aendern = (teil) => { const neu = { ...e, ...teil }; setE(neu); return erinnerung.einstellungSchreiben(neu); };
  const anschalten = async (an) => {
    if (an && erlaubnis !== "granted") {
      const antwort = await erinnerung.erlaubnisHolen();
      setErlaubnis(antwort);
      if (antwort !== "granted") return;
    }
    /* Wer die Erinnerung abschaltet, will auch keine Push-Nachricht mehr. */
    if (!an && e.push) await push.geraetAbmelden().catch(() => {});
    aendern(an ? { an } : { an, push: false });
  };
  /* Beim Absender erst eintragen, wenn das Tippen eine Weile ruht. */
  const planSetzen = (zeitplan) => {
    aendern({ zeitplan });
    if (!e.push) return;
    clearTimeout(takt.current);
    takt.current = setTimeout(() => push.zeitplanSetzen(zeitplan, e.stunde).catch(() => {}), 800);
  };
  const probieren = async () => {
    setProbe(null);
    try {
      const r = await erinnerung.probe();
      setErlaubnis(erinnerung.erlaubnisStand());
      if (r === "gezeigt") setProbe({ gut: true, text: "Gesendet. Kam nichts an, sieh in den Mitteilungen des Geräts nach, ob sie für Anchor erlaubt sind." });
    } catch (f) { setProbe({ gut: false, text: "Ging nicht: " + (f?.message || f) }); }
  };
  const geht = erlaubnis !== "geht nicht";

  return (
    <>
      <SchalterZeile name="An fällige Karten erinnern" unter="Nur wenn etwas fällig ist." an={e.an} disabled={!geht} setzen={anschalten} />
      {erlaubnis === "denied" && <Auskunft gut={false}>Der Browser hat Mitteilungen für Anchor abgelehnt. Das lässt sich nur in seinen eigenen Einstellungen ändern.</Auskunft>}
      {!geht && <Auskunft gut={false}>{erinnerung.istApple() && !erinnerung.alsAppGeoeffnet()
        ? "Auf dem iPhone gibt es Mitteilungen nur, wenn du Anchor vom Home-Bildschirm öffnest."
        : "Dieser Browser kennt keine Mitteilungen."}</Auskunft>}
      {e.an && WOCHE.map(([tag, , name]) => (
        <Zeile key={tag} name={name} wert={e.zeitplan[tag].join(", ") || "keine"} onClick={() => setBlatt([tag, name])} />))}
      {geht && <Zeile name="Probe senden" onClick={probieren} />}
      {probe && <Auskunft gut={probe.gut} className="unten-16">{probe.text}</Auskunft>}
      <Teil titel="Auch wenn Anchor zu ist" hilfe="erinnerung" text="Von allein kann eine geschlossene App sich nicht melden. Diese drei Wege können es.">
        <Zeile name="Kurzbefehle am iPhone" unter="auf die Minute genau" wert={adresse ? "eingerichtet" : ""} onClick={() => setBlatt("kurz")} />
        <Zeile name="Termine im Kalender" unter="für Klausuren und jeden Tag" onClick={() => setBlatt("kalender")} />
        <Zeile name="Push-Nachricht" unter="kommt oft Stunden zu spät" wert={e.push ? "an" : ""} onClick={() => setBlatt("push")} />
      </Teil>
      {Array.isArray(blatt) && <Tagblatt tag={blatt[0]} name={blatt[1]} plan={e.zeitplan} setzen={planSetzen} aufSchliessen={() => setBlatt(null)} />}
      {blatt === "kurz" && <Kurzbefehl adresse={adresse} setAdresse={setAdresse} aufSchliessen={() => setBlatt(null)} />}
      {blatt === "kalender" && <Kalenderausfuhr aufSchliessen={() => setBlatt(null)} />}
      {blatt === "push" && <Push e={e} setzeHier={(an) => aendern({ push: an })} aufSchliessen={() => setBlatt(null)} />}
    </>
  );
}
