/*
 * Papierkorb: Gelöschtes bleibt sechzig Tage und lässt sich zurückholen;
 * die Linie zeigt, wie viel Zeit bleibt. Danach räumt der Speicher es beim
 * Start selbst weg.
 *
 * Stapel und Ordner lassen sich ansehen, ein Stapel auch ausprobieren: Die
 * Probe rechnet wie immer, speichert aber nichts (ui/KorbLauf.jsx).
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { stapelImKorb, ordnerImKorb, korbListe } from "../core/papierkorb.js";
import { fachStil } from "../core/aussehen.js";
import { modiFuer } from "../modes/modi.js";

import { useGleiten } from "./gleiten.js";
import { zurueck as zurueckNach, gehe, ersetze } from "./wege.js";
import { bestaetigen } from "./Rueckfragen.jsx";
import { useKurzmeldung } from "./Kurzmeldung.jsx";
import { Dialog, Knopf, Leer, Liste, SymbolKnopf, Zeile } from "./basis.jsx";
import Formel, { Vorderseite } from "./Formel.jsx";
import { Antwort } from "./stapel/Kartenliste.jsx";
import Seite from "./Seite.jsx";

const ERST = 60;                     // so viele Zeilen zuerst, der Rest auf Tipp
const kartenText = (n) => (n === 0 ? "keine Karten" : n === 1 ? "eine Karte" : n + " Karten");

/** Was zurückkommt und wie man es nennt. */
const kurz = (name) => (name.length > 30 ? name.slice(0, 28).trimEnd() + "…" : name);

export default function Papierkorb({ art = null, kennung = null }) {
  const { papierkorbLesen, ordner, stapel, karten, faecher, stapelVon, fachVon } = useDaten();
  const [inhalt, setInhalt] = useState(null);
  /* Neu gelesen, sobald etwas hineinkommt oder zurückgeht. */
  useEffect(() => { let da = true; papierkorbLesen().then((x) => da && setInhalt(x)); return () => { da = false; }; }, [ordner, stapel, karten]);
  const liste = useMemo(() => (inhalt ? korbListe(inhalt, {
    woher: (setId) => { const s = stapelVon(setId); return s ? fachVon(s.subjectId)?.name || s.title || "" : null; } }) : null), [inhalt, faecher]);

  if (!inhalt) return <Seite titel="Papierkorb" zurueck={() => zurueckNach("/mehr")} />;
  if (art === "stapel") return <StapelAnsicht key={kennung} inhalt={inhalt} liste={liste} kennung={kennung} />;
  if (art === "ordner") return <OrdnerAnsicht inhalt={inhalt} kennung={kennung} />;
  return <Uebersicht liste={liste} neuLesen={() => papierkorbLesen().then(setInhalt)} />;
}

const KorbZeile = React.memo(function KorbZeile({ z, farbe, offen, fragt, geht, tun }) {
  const [war, setWar] = useState(false);
  if (offen && !war) setWar(true);
  return (
    <div className={"karte-zeile korb-zeile fach" + (geht ? " geht" : "")} style={fachStil(farbe)}>
      <div className="kz-huelle">
        <button type="button" className="korb-knopf" aria-expanded={offen} onClick={() => tun("oeffnen", z)}>
          <i className={"korb-linie" + (z.tage < 10 ? " bald" : "")} style={{ "--h": 8 + Math.round((z.tage / 60) * 50) + "px" }} aria-hidden="true" />
          <strong>{z.karte ? <Vorderseite karte={z.karte} ersatz={z.karte.termImage ? "Bild" : "Ohne Frage"} /> : <Formel text={z.name} />}</strong>
          <span>{z.was}</span>
        </button>
        <div className={"kz-auf" + (offen ? " offen" : "")} inert={offen ? undefined : ""}>
          <div>{(offen || war) && (
            <>
              {z.karte && <Antwort karte={z.karte} />}
              <div className="korb-tun">
                <Knopf art="voll" onClick={() => tun("zurueck", z)}>Zurückholen</Knopf>
                <Knopf className={fragt ? "fest" : ""} onClick={() => tun("loeschen", z)}><span aria-live="polite">{fragt ? "Wirklich löschen?" : "Löschen"}</span></Knopf>
                {!z.karte && !fragt && <SymbolKnopf symbol="auge" titel="Ansehen" groesse={24} onClick={() => gehe("/papierkorb/" + z.art + "/" + z.id)} />}
              </div>
            </>)}</div>
        </div>
      </div>
    </div>
  );
});

function Uebersicht({ liste, neuLesen }) {
  const { wiederherstellen, zurueckInKorb, endgueltigLoeschen, stapelVon, fachVon } = useDaten();
  const [offen, setOffen] = useState(null);
  const [fragt, setFragt] = useState(null);
  const [geht, setGeht] = useState(null);
  const [alle, setAlle] = useState(false);
  const [melden, meldung] = useKurzmeldung();
  const zeilen = useRef(null);
  useGleiten(zeilen, offen + "|" + geht);

  const tun = (was, z) => {
    if (was === "oeffnen") { setOffen(offen === z.id ? null : z.id); setFragt(null); return; }
    if (was === "loeschen" && fragt !== z.id) { setFragt(z.id); return; }
    setGeht(z.id); setOffen(null); setFragt(null);
    /* Die Zeile klappt erst zu, dann ist sie weg. */
    setTimeout(async () => {
      if (was === "loeschen") await endgueltigLoeschen(z.art, z.id);
      else {
        const teil = await wiederherstellen(z.art, z.id);
        melden(z.karte ? "Die Karte ist zurück" : kurz(z.name) + " ist zurück", { zurueck: () => zurueckInKorb(teil) });
      }
      await neuLesen();
      setGeht(null);
    }, 380);
  };
  const leeren = async () => {
    if (!(await bestaetigen({ titel: "Papierkorb leeren?", ja: "Alles löschen", gefahr: true, text: "Danach lässt sich nichts davon zurückholen." }))) return;
    await endgueltigLoeschen("alles");
    await neuLesen();
  };
  const farbe = (z) => fachVon(z.karte ? stapelVon(z.karte.setId)?.subjectId : z.subjectId)?.farbe;

  return (
    <Seite titel="Papierkorb" zurueck={() => zurueckNach("/mehr")}>
      {liste.length === 0 ? <Leer titel="Nichts gelöscht" text="Was du löschst, bleibt 60 Tage hier und lässt sich zurückholen." /> : (
        <>
          <p className="neben korb-satz">Alles bleibt 60 Tage hier. Je kürzer die Linie, desto weniger Zeit ist übrig.</p>
          <div ref={zeilen}>{(alle ? liste : liste.slice(0, ERST)).map((z) => (
            <KorbZeile key={z.id} z={z} farbe={farbe(z)} offen={offen === z.id} fragt={fragt === z.id} geht={geht === z.id} tun={tun} />))}</div>
          {liste.length > ERST && !alle && <button type="button" className="textknopf mehr-zeigen" onClick={() => setAlle(true)}>Alle {liste.length} zeigen</button>}
          <button type="button" className="textknopf ruhig korb-leeren" onClick={leeren}>Papierkorb leeren</button>
        </>
      )}
      {meldung}
    </Seite>
  );
}

function Verschwunden() {
  return (
    <Seite titel="Papierkorb" zurueck={() => zurueckNach("/papierkorb")}>
      <Leer titel="Nicht mehr im Papierkorb" text="Es wurde zurückgeholt oder endgültig gelöscht.">
        <Knopf onClick={() => ersetze("/papierkorb")}>Zum Papierkorb</Knopf>
      </Leer>
    </Seite>
  );
}

function OrdnerAnsicht({ inhalt, kennung }) {
  const { wiederherstellen } = useDaten();
  const o = ordnerImKorb(inhalt, kennung);
  if (!o) return <Verschwunden />;
  const zurueckholen = async () => { await wiederherstellen("ordner", kennung); ersetze("/ordner/" + kennung); };
  return (
    <Seite titel={o.ordner.name || "Ordner"} zurueck={() => zurueckNach("/papierkorb")}>
      <p className="neben korb-satz">Dieser Ordner liegt im Papierkorb.</p>
      <div className="korb-knoepfe"><Knopf art="voll breit" onClick={zurueckholen}>Zurückholen</Knopf></div>
      {!o.unterordner.length && !o.stapel.length ? <p className="neben">Er war leer.</p> : (
        <Liste>
          {o.unterordner.map((u) => <Zeile key={u.id} name={u.name || "Ordner"} wert="Ordner" pfeil onClick={() => gehe("/papierkorb/ordner/" + u.id)} />)}
          {o.stapel.map((s) => <Zeile key={s.id} name={s.title || "Ohne Titel"} wert={kartenText(stapelImKorb(inhalt, s.id).karten.length)} pfeil onClick={() => gehe("/papierkorb/stapel/" + s.id)} />)}
        </Liste>)}
    </Seite>
  );
}

/* Der Stapel, wie er war — ohne Bearbeiten. */
function StapelAnsicht({ inhalt, liste, kennung }) {
  const { wiederherstellen, fachVon } = useDaten();
  const gefunden = useMemo(() => stapelImKorb(inhalt, kennung), [inhalt, kennung]);
  const [probe, setProbe] = useState(false);
  const [offen, setOffen] = useState(null);
  const [alle, setAlle] = useState(false);
  const zeilen = useRef(null);
  useGleiten(zeilen, offen);
  if (!gefunden) return <Verschwunden />;
  const { stapel, karten } = gefunden, fach = fachVon(stapel.subjectId);
  const eintrag = liste.find((z) => z.id === kennung);
  const zurueckholen = async () => { await wiederherstellen("stapel", kennung); ersetze("/stapel/" + kennung); };
  const wege = [...(fach ? [["Abrufen", "abrufen"]] : []), ...modiFuer(karten).filter((m) => !["thema", "aufgaben"].includes(m.id)).map((m) => [m.name, m.id])];
  return (
    <Seite titel={stapel.title || "Ohne Titel"} zurueck={() => zurueckNach("/papierkorb")} className="fach">
      <p className="neben korb-satz">{eintrag ? eintrag.was.replace(/^Stapel/, "Im Papierkorb") : "Im Papierkorb, " + kartenText(karten.length)}</p>
      <div className="korb-knoepfe">
        <Knopf art="voll breit" onClick={zurueckholen}>Zurückholen</Knopf>
        {karten.length > 0 && <Knopf art="breit" onClick={() => setProbe(true)}>Nur ausprobieren</Knopf>}
      </div>
      <div ref={zeilen} className="fach korb-karten" style={fachStil(fach?.farbe)}>
        {(alle ? karten : karten.slice(0, ERST)).map((k) => (
          <div key={k.id} className="karte-zeile korb-zeile">
            <div className="kz-huelle">
              <button type="button" className="kz-frage" aria-expanded={offen === k.id} onClick={() => setOffen(offen === k.id ? null : k.id)}>
                <span className="kz-text"><Vorderseite karte={k} ersatz={k.termImage ? "Bild" : "Ohne Frage"} /></span>
              </button>
              <div className={"kz-auf" + (offen === k.id ? " offen" : "")} inert={offen === k.id ? undefined : ""}><div>{offen === k.id && <Antwort karte={k} />}</div></div>
            </div>
          </div>))}
        {karten.length > ERST && !alle && <button type="button" className="textknopf mehr-zeigen" onClick={() => setAlle(true)}>Alle {karten.length} Karten zeigen</button>}
      </div>
      {probe && (
        <Dialog titel="Nur ausprobieren" aufSchliessen={() => setProbe(false)}>
          <p className="neben ueben-satz">Nichts davon wird gespeichert: kein Lernstand, keine Statistik.</p>
          <div className="ueben-wege">
            {wege.map(([name, ziel]) => <button key={ziel} type="button" onClick={() => { setProbe(false); gehe("/papierkorb/stapel/" + kennung + "/" + ziel); }}>{name}</button>)}
          </div>
        </Dialog>)}
    </Seite>
  );
}
