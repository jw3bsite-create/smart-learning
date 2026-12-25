/*
 * Das Fehlerheft: zuerst, was man für sicher hielt, dann Stillgelegtes mit
 * dem Rat, es aufzuteilen, dann der Rest (core/fehler.js). Tippen klappt die
 * Lösung auf. Geübt wird von hier als Übung — die Termine bleiben beim Plan.
 */

import React, { useMemo, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { heftLage, heftListe, ausHeftNehmen, ZEITRAEUME } from "../core/fehler.js";
import { fachStil } from "../core/aussehen.js";
import { seitenFuer } from "../core/kartenseiten.js";
import { anzahl, datumKurz } from "../core/util.js";
import { gehe, zurueck } from "./wege.js";
import { useGleiten } from "./gleiten.js";
import { useKurzmeldung } from "./Kurzmeldung.jsx";
import { Bild, Knopf, Leer, Pillen, SymbolKnopf, WahlBlatt, useMerker } from "./basis.jsx";
import Formel, { Vorderseite } from "./Formel.jsx";
import { AntwortText } from "./Frage.jsx";
import Seite from "./Seite.jsx";

const ERST = 40;                     // so viele Zeilen je Teil, der Rest auf Tipp

const Zeile = React.memo(function Zeile({ e, karte, stapel, farbe, offen, geht, aufTipp, tun }) {
  const [war, setWar] = useState(false);
  if (offen && !war) setWar(true);
  const s = seitenFuer(karte, e.richtung);
  const haengt = e.rueckfaelle !== undefined;
  return (
    <div className={"karte-zeile heft-zeile fach" + (geht ? " geht" : "")} style={fachStil(farbe)}>
      <div className="kz-huelle">
        <button type="button" className={"kz-frage" + (offen ? " offen" : "")} aria-expanded={offen} onClick={() => aufTipp(e.schluessel)}>
          <i aria-hidden="true" />
          <span className="kz-text">{haengt || !s.frage ? <Vorderseite karte={karte} ersatz={s.frageBild ? "Bild" : "Ohne Frage"} /> : <Formel text={s.frage} />}</span>
        </button>
        <div className={"kz-auf" + (offen ? " offen" : "")} inert={!offen}>
          <div>{(offen || war) && (
            <>
              <div className="kz-antwort">
                {s.frageBild && <Bild kennung={s.frageBild} aufgedeckt />}
                <AntwortText text={s.antwort} art={s.art} frage={s.frage} />
                {s.antwortBild && <Bild kennung={s.antwortBild} />}
                <p className="neben">{haengt ? anzahl(e.rueckfaelle, "Rückfall", "Rückfälle")
                  : e.fehler === 1 ? "Einmal falsch" + (e.ueberschaetzt ? ", obwohl du sicher warst" : "") + ", " + datumKurz(e.zuletzt)
                    : e.fehler + "-mal falsch" + (e.ueberschaetzt ? ", " + (e.ueberschaetzt === 1 ? "einmal" : e.ueberschaetzt + "-mal") + " warst du sicher" : "") + ", zuletzt " + datumKurz(e.zuletzt)}
                {stapel && <>, aus <button type="button" className="heft-stapel" onClick={() => gehe("/stapel/" + stapel.id)}>{stapel.title || "Ohne Titel"}</button></>}</p>
              </div>
              <div className="kz-tun">
                {stapel && <button type="button" onClick={() => gehe("/stapel/" + stapel.id + "/bearbeiten/" + karte.id)}>Umschreiben</button>}
                {haengt ? <button type="button" onClick={() => tun("frei", e)}>Unverändert freigeben</button>
                  : <button type="button" onClick={() => tun("weg", e)}>Aus dem Heft nehmen</button>}
              </div>
            </>)}</div>
        </div>
      </div>
    </div>
  );
});

function Teil({ titel, text = null, liste, bauen }) {
  const [alle, setAlle] = useState(false);
  if (!liste.length) return null;
  return (
    <section className="heft-teil" data-gleitet="">
      <h2>{titel}</h2>
      {text && <p className="neben">{text}</p>}
      {(alle ? liste : liste.slice(0, ERST)).map(bauen)}
      {liste.length > ERST && !alle && <button type="button" className="textknopf mehr-zeigen" onClick={() => setAlle(true)}>Alle {liste.length} zeigen</button>}
    </section>
  );
}

export default function Fehlerheft({ fachId = null }) {
  const { reviews, karten, faecher, stapelVon, fachVon, zustaende, karteEntsperren, einstellungen, setzeEinstellung } = useDaten();
  const [gemerkt, setZeitraum] = useMerker("heftZeitraum", "gestern");
  const zeitraum = ZEITRAEUME[gemerkt] ? gemerkt : "gestern";
  const [fach, setFach] = useState(fachId);
  const [blatt, setBlatt] = useState(false);
  const [offen, setOffen] = useState(null);
  const [geht, setGeht] = useState(null);
  const [melden, meldung] = useKurzmeldung();
  const weg = einstellungen.heftWeg || null;
  /* Zwei kurz nacheinander herausgenommen: Die zweite muss die erste schon kennen. */
  const zuletztWeg = useRef(weg);
  zuletztWeg.current = weg;
  const teile = useRef(null);
  useGleiten(teile, offen + "|" + geht);

  const lage = useMemo(() => heftLage({ reviews, karten, zustaende, stapelVon, zeitraum, weg, fach }),
    [reviews, karten, zustaende, stapelVon, zeitraum, weg, fach]);
  const nachId = useMemo(() => new Map(karten.map((k) => [k.id, k])), [karten]);
  const leer = !lage.sicher.length && !lage.haengend.length && !lage.sonst.length;
  const auchFrueher = useMemo(() => leer && zeitraum !== "alles" && heftListe(reviews, { karten, weg, fach }).length > 0,
    [leer, zeitraum, reviews, karten, weg, fach]);
  const dasFach = fach ? fachVon(fach) : null;

  /* Die Zeile klappt erst zu, dann verschwindet sie aus der Liste. */
  const tun = (was, e) => {
    setGeht(e.schluessel); setOffen(null);
    setTimeout(async () => {
      setGeht(null);
      if (was === "frei") { await karteEntsperren(e.cardId); melden("Die Karte kommt wieder dran"); return; }
      const davor = zuletztWeg.current;
      setzeEinstellung("heftWeg", ausHeftNehmen(davor, e.schluessel, karten));
      melden("Aus dem Heft, bis sie wieder falsch ist", { zurueck: () => setzeEinstellung("heftWeg", davor || {}) });
    }, 380);
  };
  const bauen = (e) => {
    const stapel = stapelVon(e.setId);
    return <Zeile key={e.schluessel} e={e} karte={nachId.get(e.cardId)} stapel={stapel} farbe={fachVon(stapel?.subjectId)?.farbe}
      offen={offen === e.schluessel} geht={geht === e.schluessel} aufTipp={(s) => setOffen(offen === s ? null : s)} tun={tun} />;
  };

  return (
    <Seite titel="Fehlerheft" zurueck={() => zurueck("/mehr")} className="heft"
      rechts={faecher.length > 1 && <SymbolKnopf symbol="regler" titel="Nur ein Fach" groesse={26} className={fach ? "farbe" : ""} onClick={() => setBlatt(true)} />}>
      <Pillen label="Zeitraum" className="knopfbreit" wahl={Object.entries(ZEITRAEUME).map(([wert, name]) => ({ wert, name }))} wert={zeitraum} setzen={(z) => { setZeitraum(z); setOffen(null); }} />
      {lage.ueben.length > 0 && (
        <div className="knopfbreit oben-12"><Knopf art="voll breit" onClick={() => gehe("/fragen/fehler/" + (fach || "alle") + "/" + zeitraum)}>
          {lage.ueben.length} noch mal üben
        </Knopf></div>
      )}
      {dasFach && <p className="heft-fach">Nur {dasFach.name}<button type="button" className="textknopf" onClick={() => setFach(null)}>Alle Fächer</button></p>}
      {leer ? (
        <Leer titel={zeitraum === "gestern" ? "Von gestern ist nichts offen" : "Nichts im Heft"}
          text={zeitraum === "gestern" ? "Was du beim Abrufen nicht weißt, steht hier am nächsten Tag." : "Was du beim Abrufen nicht weißt, sammelt sich hier."}>
          {auchFrueher ? <Knopf onClick={() => setZeitraum("alles")}>Alle Fehler ansehen</Knopf> : <Knopf onClick={() => gehe("/abrufen/alle")}>Abrufen</Knopf>}
        </Leer>
      ) : (
        <div ref={teile}>
          <Teil key={"s" + zeitraum + fach} titel="Da warst du dir sicher" liste={lage.sicher} bauen={bauen} />
          <Teil key={"h" + fach} titel="Bleibt nicht hängen" text="Diese Karten pausieren, bis du sie änderst. Oft steckt zu viel in einer." liste={lage.haengend} bauen={bauen} />
          <Teil key={"a" + zeitraum + fach} titel={lage.sicher.length || lage.haengend.length ? "Auch falsch" : "Falsch"} liste={lage.sonst} bauen={bauen} />
        </div>
      )}
      {blatt && <WahlBlatt titel="Fach" wahl={[{ wert: null, name: "Alle Fächer" }, ...faecher.map((f) => ({ wert: f.id, name: f.name }))]}
        wert={fach} setzen={setFach} aufSchliessen={() => setBlatt(false)} />}
      {meldung}
    </Seite>
  );
}
