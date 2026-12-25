/*
 * Aussehen: Farben, Zeichen und Schrift. Jede Wahl gilt sofort, die kleine
 * Vorschau oben zeigt sie an der Startseite. Was daraus für Farben werden und
 * dass alles lesbar bleibt, rechnet core/aussehen.js.
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import * as wolke from "../../core/cloud.js";
import {
  AKZENTE, GRUENDE, SCHRIFTFARBEN, SCHRIFTSTUFEN, STANDARD_AUSSEHEN, aussehenAus, fachStil, istHell, istStandard,
} from "../../core/aussehen.js";
import { SCHRIFTEN, SCHRIFT_GRUPPEN, schriftenZurWahl, stapelVorhanden } from "../../core/schriften.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf, Pillen, Regler, Symbol, Zeile } from "../basis.jsx";
import Balken from "../Balken.jsx";
import Ankerliste from "../Ankerliste.jsx";
import { Strichliste } from "../Lerntage.jsx";
import { Woche } from "../Lote.jsx";
import Farbwahl, { Farbprobe } from "../Farbwahl.jsx";

const PROBEWOCHE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((name, i) => ({ name, an: i < 4 && i !== 2, heute: i === 3 }));
const PROBEREIHE = { tage: 12, heute: true, nummern: Array.from({ length: 12 }, (_, i) => i) };

const systemDunkel = () => !window.matchMedia?.("(prefers-color-scheme: light)").matches;

function Vorschau() {
  return (
    <div className="aussehen-vorschau" aria-hidden="true">
      <div>
        <span className="ziel-zeile"><span className="neben">Abi</span><span><strong>713</strong> <span className="neben">von 840</span></span></span>
        <Balken max={100} erreicht={13.2} verschenkt={2.6} hochgerechnet={79.2} className="oben-8" />
      </div>
      <p className="frage">Was ist eine Echokammer?</p>
      <div className="aussehen-faecher">
        {[["Mathe", "#5b8bff"], ["Chemie", "#3fbf7f"], ["Spanisch", "#f08a5b"]].map(([name, farbe]) => (
          <span key={name} className="fach" style={fachStil(farbe)}>{name}</span>))}
      </div>
    </div>
  );
}

/** Eine Reihe Farbkreise mit dem Namen der gewählten Farbe rechts. */
function Farben({ titel, wahl, wert, name, setzen, farbeVon }) {
  return (
    <>
      <div className="wahl-kopf"><h3>{titel}</h3><span className="neben">{name}</span></div>
      <div className="farbkreise" role="group" aria-label={titel}>
        {Object.entries(wahl).map(([k, w]) => (
          <button key={k} type="button" className="farbkreis" title={w.name} aria-label={w.name} aria-pressed={k === wert}
            onClick={() => setzen(k)}><span style={{ background: farbeVon(w) }} /></button>
        ))}
      </div>
    </>
  );
}

const Wahl = ({ titel, ...rest }) => (<><h3 className="wahl-kopf">{titel}</h3><Pillen label={titel} className="wahl-pillen" {...rest} /></>);

/** Andere Schriften für die Fragen: mitgelieferte und die dieses Geräts. */
function Schriftenblatt({ wert, setzen, aufSchliessen }) {
  const gruppen = schriftenZurWahl();
  return (
    <Dialog titel="Schrift der Fragen" aufSchliessen={aufSchliessen}>
      {Object.entries(SCHRIFT_GRUPPEN).map(([g, name]) => {
        const teil = (gruppen[g] || []).filter((s) => s.schluessel === wert || stapelVorhanden(s.stapel));
        return teil.length > 0 && (
          <div key={g} className="blatt-zeilen">
            <p className="neben oben-12">{name}</p>
            {teil.map((s) => (
              <button key={s.schluessel} type="button" aria-pressed={s.schluessel === wert} onClick={() => { setzen(s.schluessel); aufSchliessen(); }}>
                <span className="dehnen" style={{ fontFamily: s.stapel, fontWeight: 400 }}>{s.name}</span>
                {s.schluessel === wert && <Symbol name="haken" groesse={24} className="farbe" />}
              </button>
            ))}
          </div>);
      })}
    </Dialog>
  );
}

function FaecherFarben({ aufSchliessen }) {
  const { faecher, fachAendern } = useDaten();
  const [offen, setOffen] = useState(null);
  const f = faecher.find((x) => x.id === offen);
  if (f) {
    return (
      <Dialog titel={f.name} aufSchliessen={() => setOffen(null)}
        fuss={<Knopf art="voll" onClick={() => setOffen(null)}>Fertig</Knopf>}>
        <Farbprobe farbe={f.farbe} name={f.name} />
        <Farbwahl wert={f.farbe} setzen={(farbe) => fachAendern(f.id, { farbe })} />
      </Dialog>
    );
  }
  return (
    <Dialog titel="Farben der Fächer" aufSchliessen={aufSchliessen}>
      {faecher.length === 0 && <p className="neben">Du hast noch kein Fach.</p>}
      <div className="blatt-zeilen">
        {faecher.map((x) => (
          <button key={x.id} type="button" className="fach" style={fachStil(x.farbe)} onClick={() => setOffen(x.id)}>
            <span className="farbtupfer" /><span className="dehnen">{x.name}</span><Symbol name="weiter" groesse={18} />
          </button>
        ))}
      </div>
    </Dialog>
  );
}

/** Über die Cloud: auf dem einen Gerät ablegen, auf dem anderen übernehmen. */
function Uebertragen() {
  const { einstellungen, setzeEinstellungen } = useDaten();
  const [da, setDa] = useState(false);
  const [abgelegt, setAbgelegt] = useState(null);
  const [meldung, setMeldung] = useState("");
  const pruefen = async () => {
    try {
      if (!(await wolke.sitzung())) return;
      setDa(true);
      setAbgelegt(await wolke.aussehenHolen());
    } catch (f) { setMeldung(f.message); }
  };
  useEffect(() => { pruefen(); }, []);
  if (!da) return null;
  const ablegen = () => wolke.aussehenAblegen(einstellungen)
    .then(() => { setMeldung("Abgelegt. Auf dem anderen Gerät jetzt „Übernehmen“ wählen."); return pruefen(); })
    .catch((f) => setMeldung(f.message));
  const uebernehmen = async () => {
    const ja = await bestaetigen({ titel: "Aussehen übernehmen?", ja: "Übernehmen",
      text: "Farben und Schrift von „" + abgelegt.geraet + "“ ersetzen die auf diesem Gerät. Karten und Lernstand bleiben, wie sie sind." });
    if (ja) { await setzeEinstellungen(abgelegt.werte); setMeldung("Übernommen."); }
  };
  return (
    <>
      <h3 className="wahl-kopf">Auf ein anderes Gerät bringen</h3>
      <div className="knopf-paar knopfbreit">
        <Knopf art="gross" onClick={ablegen}>Ablegen</Knopf>
        <Knopf art="gross" disabled={!abgelegt} onClick={uebernehmen}>Übernehmen</Knopf>
      </div>
      <p className="neben klein oben-12 unten-24" role="status">{meldung || (abgelegt
        ? "Zuletzt abgelegt: " + abgelegt.geraet + ", " + new Date(abgelegt.zeit).toLocaleDateString("de-DE", { day: "numeric", month: "long" })
        : "Noch nichts abgelegt.")}</p>
    </>
  );
}

export default function Aussehen() {
  const { einstellungen, setzeEinstellungen } = useDaten();
  const a = aussehenAus(einstellungen);
  const hell = istHell(a, systemDunkel());
  const setzen = (k) => (w) => setzeEinstellungen({ [k]: w });
  const [blatt, setBlatt] = useState(null);
  const serifen = a.fragenschrift === "newsreader" ? true : a.fragenschrift === "hanken" ? false : null;
  return (
    <>
      <Vorschau />
      <Farben titel="Grundfarbe" wahl={GRUENDE} wert={hell ? null : a.grundfarbe} name={hell ? "nur im Dunkeln" : GRUENDE[a.grundfarbe].name}
        farbeVon={(w) => w.werte[0]} setzen={(k) => setzeEinstellungen({ grundfarbe: k, ...(hell ? { helligkeit: "dunkel" } : {}) })} />
      <Regler von={-10} bis={10} links="dunkler" rechts="heller" name="Grund dunkler oder heller" wert={a.grundRegler} setzen={setzen("grundRegler")} />
      <Farben titel="Akzent" wahl={AKZENTE} wert={a.akzentfarbe} name={AKZENTE[a.akzentfarbe].name}
        farbeVon={(w) => w.werte[hell ? 1 : 0]} setzen={setzen("akzentfarbe")} />
      <Regler von={-10} bis={10} links="zarter" rechts="kräftiger" name="Akzent zarter oder kräftiger" wert={a.akzentRegler} setzen={setzen("akzentRegler")} />
      <Wahl titel="Fächer" wert={a.fachflaechen} setzen={setzen("fachflaechen")}
        wahl={[{ wert: true, name: "Farbige Flächen" }, { wert: false, name: "Nur farbige Schrift" }]} />
      <Wahl titel="Zeichen für Abrufen" wert={a.abrufzeichen} setzen={setzen("abrufzeichen")}
        wahl={[{ wert: "anker", name: "Anker" }, { wert: "blitz", name: "Blitz" }]} />
      <Wahl titel="Lerntage" wert={a.lerntage} setzen={setzen("lerntage")}
        wahl={[{ wert: "striche", name: "Striche" }, { wert: "strichliste", name: "Strichliste" }, { wert: "haengend", name: "Mit Anker" }]} />
      <div className="lerntage-probe" aria-hidden="true">{a.lerntage === "haengend" ? <Ankerliste stand={PROBEREIHE} steht /> : a.lerntage === "strichliste" ? <Strichliste tage={12} /> : <Woche tage={PROBEWOCHE} />}</div>
      <Wahl titel="Hell oder dunkel" wert={a.helligkeit} setzen={setzen("helligkeit")}
        wahl={[{ wert: "dunkel", name: "Dunkel" }, { wert: "hell", name: "Hell" }, { wert: "auto", name: "Automatisch" }]} />
      <Wahl titel="Schrift der Fragen" wert={serifen} setzen={(w) => setzen("fragenschrift")(w ? "newsreader" : "hanken")}
        wahl={[{ wert: true, name: "Mit Serifen" }, { wert: false, name: "Ohne Serifen" }]} />
      <Wahl titel="Schriftgröße" wert={a.schriftstufe} setzen={setzen("schriftstufe")}
        wahl={Object.entries(SCHRIFTSTUFEN).map(([k, s]) => ({ wert: k, name: s.name }))} />
      <Farben titel="Schriftfarbe" wahl={SCHRIFTFARBEN} wert={a.schriftfarbe} name={SCHRIFTFARBEN[a.schriftfarbe].name}
        farbeVon={(w) => w.werte[hell ? 1 : 0]} setzen={setzen("schriftfarbe")} />
      <Zeile name="Farben der Fächer" wert="einzeln wählen" onClick={() => setBlatt("faecher")} />
      <Zeile name="Andere Schrift für Fragen" wert={serifen === null ? SCHRIFTEN[a.fragenschrift].name : ""} onClick={() => setBlatt("schrift")} />
      <label className="listenzeile schalter">Bewegungen
        <input type="checkbox" checked={!a.ruhig} onChange={(e) => setzen("ruhig")(!e.target.checked)} /></label>
      <label className="listenzeile schalter">Leiste aus Glas (am Handy)
        <input type="checkbox" checked={a.glasleiste} onChange={(e) => setzen("glasleiste")(e.target.checked)} /></label>
      <label className="listenzeile schalter">Erklärtexte zeigen
        <input type="checkbox" checked={a.erklaerungen} onChange={(e) => setzen("erklaerungen")(e.target.checked)} /></label>
      <Uebertragen />
      <div className="knopfbreit oben-24">
        <Knopf art="breit" disabled={istStandard(einstellungen)} onClick={() => setzeEinstellungen(STANDARD_AUSSEHEN)}>Zurück zum Standard</Knopf>
      </div>
      {blatt === "faecher" && <FaecherFarben aufSchliessen={() => setBlatt(null)} />}
      {blatt === "schrift" && <Schriftenblatt wert={a.fragenschrift} setzen={setzen("fragenschrift")} aufSchliessen={() => setBlatt(null)} />}
    </>
  );
}
