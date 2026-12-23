/*
 * Stapeldateien einlesen: wählen, hineinziehen oder den Text einfügen, ansehen,
 * anlegen. Mehrere auf einmal gehen auch; jeder Stapel hat Namen und Fach für
 * sich. Bis „anlegen“ ist nichts gespeichert, und eine Datei mit Fehlern legt
 * gar nichts an.
 */

import React, { useMemo, useState } from "react";
import { stapelNameAus } from "../../core/dateitext.js";
import { useDaten } from "../../core/store.jsx";
import { id as neueKennung } from "../../core/model.js";
import { abschnitteAusNamen } from "../../core/abschnitte.js";
import { artenSatz, passendesFach, stapeldateiLesen } from "../../core/stapeldatei.js";
import { fehlerSatz } from "../../core/grenzen.js";
import { anzahl } from "../../core/util.js";
import { gehe } from "../wege.js";
import { Dialog, Knopf, SymbolKnopf, WahlBlatt } from "../basis.jsx";
import { Auskunft } from "../einstellungen/teile.jsx";
import { freieFarbe } from "../Farbwahl.jsx";
import Formel, { Vorderseite } from "../Formel.jsx";
import { abgelegtes, dateienLesen } from "./ablage.js";
import { DateiKnopf } from "./Blatt.jsx";

const NEU = "__neu__";
const GEZEIGT = 6;
const ANNAHME = ".json,application/json,.csv,text/csv,.tsv,.txt,text/plain";

const Fehlerliste = ({ fehler, dateiname }) => (
  <Auskunft gut={false}>
    {dateiname ? dateiname + " wird nicht angelegt." : "Das ist kein Stapel."}
    <ul className="einlese-fehler">{fehler.slice(0, 6).map((f, i) => <li key={i}>{f}</li>)}</ul>
    {fehler.length > 6 && "Und " + (fehler.length - 6) + " weitere."}
  </Auskunft>
);

/* Die ersten Karten: genug, um zu sehen, ob es die richtige Datei ist. */
function Vorschau({ karten }) {
  return (
    <>
      <ol className="paare">
        {karten.slice(0, GEZEIGT).map((k, i) => (
          <li key={i} className="paar">
            <span className="paar-nummer">{i + 1}</span>
            <div className="paar-seiten">
              <div className="paar-text"><Vorderseite karte={k} /></div>
              <div className="paar-text">{k.art === "mehrschritt"
                ? k.schritte.map((s, j) => <div key={j}>{s.frage && s.frage + " "}<Formel text={s.antwort} /></div>) : <Formel text={k.definition || ""} />}</div>
            </div>
          </li>))}
      </ol>
      {karten.length > GEZEIGT && <p className="neben">Und {anzahl(karten.length - GEZEIGT, "weitere Karte", "weitere Karten")}.</p>}
    </>
  );
}

let zaehler = 0;
const eintrag = ({ inhalt, dateiname = "" }) => ({ key: ++zaehler, dateiname, ...stapeldateiLesen(inhalt, { dateiname }), titel: null, fachWahl: null });

export default function Stapeldatei({ fachId = null, ordnerId = null, anfang = null, aufSchliessen }) {
  const { faecher, fachAnlegen, stapelAnlegen, stapelAendern, kartenAnlegenViele } = useDaten();
  const [eintraege, setEintraege] = useState(() => (anfang?.inhalt ? [eintrag(anfang)] : []));
  const [text, setText] = useState("");
  const [ueber, setUeber] = useState(false);
  const [offen, setOffen] = useState(null);          // Schlüssel des Eintrags mit offener Vorschau
  const [fachFuer, setFachFuer] = useState(null);
  const [laeuft, setLaeuft] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const probe = useMemo(() => (text.trim() ? stapeldateiLesen(text) : null), [text]);

  /* Das Fach der Seite, von der man kommt, sonst das gleichnamige aus der
     Datei; gibt es das nicht, ein neues dieses Namens. */
  const alle = eintraege.map((e) => ({ ...e, name: e.titel ?? e.stapel?.titel ?? "",
    fach: e.fachWahl ?? (fachId || (e.stapel?.fach ? passendesFach(e.stapel.fach, faecher)?.id || NEU : "")) }));
  const gut = alle.filter((e) => e.stapel);
  const einzeln = alle.length === 1;
  const karten = gut.reduce((n, e) => n + e.stapel.karten.length, 0);

  const dazu = (liste) => {
    setHinweis(liste.length ? "" : "Darin war kein Stapel. Anchor liest .json, .csv, .tsv und .txt.");
    setEintraege((alt) => [...alt, ...liste.map(eintrag)]);
  };
  const nimm = async (liste) => {
    try { dazu(await liste); } catch (e) { setHinweis(fehlerSatz(e, "Das ließ sich nicht lesen.")); }
  };
  const tippen = (t) => { if (t.trim() && stapeldateiLesen(t).stapel) { dazu([{ inhalt: t }]); setText(""); } else setText(t); };
  const aendern = (key, was) => setEintraege((liste) => liste.map((e) => (e.key === key ? { ...e, ...was } : e)));
  const fachName = (e) => (e.fach === NEU ? e.stapel.fach + " (neu)" : faecher.find((f) => f.id === e.fach)?.name || "Ohne Fach");

  const anlegen = async () => {
    setLaeuft(true);
    try {
      const neueFaecher = new Map();                  // Name → Fach: jedes neue nur einmal, mit eigener Farbe
      const angelegt = [];
      for (const e of gut) {
        let subjectId = e.fach || null;
        if (e.fach === NEU) {
          if (!neueFaecher.has(e.stapel.fach)) neueFaecher.set(e.stapel.fach, await fachAnlegen(e.stapel.fach, freieFarbe([...faecher, ...neueFaecher.values()])));
          subjectId = neueFaecher.get(e.stapel.fach).id;
        }
        const s = await stapelAnlegen(e.name.trim() || e.stapel.titel, ordnerId);
        const { abschnitte, idVon } = abschnitteAusNamen(e.stapel.karten.map((k) => k.abschnitt), () => neueKennung("a"));
        await stapelAendern(s.id, { ...(subjectId ? { subjectId } : {}), ...(e.stapel.beschreibung ? { description: e.stapel.beschreibung } : {}), ...(abschnitte.length ? { abschnitte } : {}) });
        await kartenAnlegenViele(s.id, e.stapel.karten.map((k) => ({ ...k, abschnitt: idVon(k.abschnitt) })), { woher: e.dateiname ? stapelNameAus(e.dateiname) : "" });
        angelegt.push({ id: s.id, subjectId });
      }
      aufSchliessen();
      const ein = new Set(angelegt.map((a) => a.subjectId));
      gehe(angelegt.length === 1 ? "/stapel/" + angelegt[0].id : ein.size === 1 && angelegt[0].subjectId ? "/fach/" + angelegt[0].subjectId : "/");
    } finally { setLaeuft(false); }
  };

  const waehlen = <DateiKnopf art={alle.length ? "" : "voll"} annahme={ANNAHME} mehrere aufWahl={(fs) => nimm(dateienLesen(fs))}>{alle.length ? "Weitere" : "Datei wählen"}</DateiKnopf>;
  return (
    <Dialog weit titel={gut.length ? "Stimmt alles?" : "Stapeldatei"} aufSchliessen={aufSchliessen} klasse="einlesen"
      fuss={<>{waehlen}{alle.length > 0 && <Knopf art="voll" disabled={!gut.length || laeuft} onClick={anlegen}>
        {gut.length > 1 ? gut.length + " Stapel anlegen" : "Stapel anlegen"}</Knopf>}</>}>
      <div className={"einlese-ablage" + (ueber ? " darueber" : "")}
        onDragOver={(e) => { e.preventDefault(); setUeber(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setUeber(false); }}
        onDrop={(e) => { e.preventDefault(); setUeber(false); nimm(abgelegtes(e.dataTransfer)); }}>
        {!alle.length && (
          <>
            <p className="neben unten-16">Ein ganzer Stapel als Datei, von jemandem mit Anchor oder aus dem Chat. Tabellen (.csv) gehen auch, und mehrere Dateien auf einmal.</p>
            <textarea className="feld einlese-feld" value={text} spellCheck={false} aria-label="Text der Stapeldatei" placeholder="Oder den Text hier einfügen" onChange={(e) => tippen(e.target.value)} />
            {probe && !probe.stapel && <Fehlerliste fehler={probe.fehler} />}
          </>)}
        <Auskunft gut={false}>{hinweis}</Auskunft>
        {gut.length > 1 && <p className="neben unten-8">{gut.length} Stapel mit zusammen {anzahl(karten, "Karte", "Karten")}.</p>}
        {alle.map((e) => (!e.stapel ? (
          <div key={e.key} className="einlese-eintrag"><Fehlerliste fehler={e.fehler} dateiname={e.dateiname || "Der Text"} /></div>
        ) : (
          <div key={e.key} className="einlese-eintrag">
            <div className="reihe">
              <input className="feld dehnen" value={e.name} placeholder="Name des Stapels" aria-label="Name des Stapels" onChange={(ev) => aendern(e.key, { titel: ev.target.value })} />
              {!einzeln && <SymbolKnopf symbol="kreuz" titel={e.name + " weglassen"} onClick={() => setEintraege((l) => l.filter((x) => x.key !== e.key))} />}
            </div>
            <div className="blatt-zeilen">
              <button type="button" onClick={() => setFachFuer(e.key)}><span className="dehnen">Fach</span><span className="neben">{fachName(e)}</span></button>
            </div>
            <p className="neben unten-12">{artenSatz(e.stapel.karten)}.</p>
            {e.hinweise.length > 0 && <Auskunft gut={false} className="oben-8 unten-8">{e.hinweise.map((h, i) => <div key={i}>{h}</div>)}</Auskunft>}
            {einzeln || offen === e.key ? <Vorschau karten={e.stapel.karten} />
              : <button type="button" className="textknopf" onClick={() => setOffen(e.key)}>Ansehen</button>}
          </div>)))}
      </div>
      {fachFuer !== null && (() => {
        const e = alle.find((x) => x.key === fachFuer);
        const neues = e.stapel.fach && !passendesFach(e.stapel.fach, faecher);
        return (
          <WahlBlatt titel="In welches Fach?" wert={e.fach} aufSchliessen={() => setFachFuer(null)} setzen={(w) => aendern(e.key, { fachWahl: w })}
            wahl={[...(neues ? [{ wert: NEU, name: e.stapel.fach + " neu anlegen" }] : []), ...faecher.map((f) => ({ wert: f.id, name: f.name })), { wert: "", name: "Ohne Fach" }]} />);
      })()}
    </Dialog>
  );
}
