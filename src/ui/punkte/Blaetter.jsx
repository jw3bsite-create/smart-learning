/* Die Blätter der Punkte-Seite: Ziele, Gewichtung für alle, Anzeige, Fächer. */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import {
  ABI_MAX, HALBJAHRE, HALBJAHR_IDS, PUNKTE_ANZEIGEN, PUNKTE_MAX, abiNote, abiPunkteFuer, alsNote, faecherIm, gewichteAusVerhaeltnis, halbjahrZiel, punkteFuerNote, punkteText,
} from "../../core/noten.js";
import { aehnlichesFach } from "../../core/fachnamen.js";
import { AehnlichesFach } from "../faecher/Zusammenlegen.jsx";
import { Dialog, HakenZeile, Knopf, Regler, Zeile } from "../basis.jsx";
import ZahlFeld from "../ZahlFeld.jsx";
import { GewichtBalken, Vorlagen } from "./Gewichtung.jsx";

const imSatz = (h) => (h === "abi" ? "fürs Abi" : "für " + h);

/** Ein Ziel setzen: Punkte oder Note, das andere rechnet sich mit. */
export function ZielBlatt({ art, aufSchliessen }) {
  const { notenfaecher, einstellungen, setzeEinstellung } = useDaten();
  const ziele = einstellungen.ziele || {}, abi = art === "abi", eigenes = ziele[art] ?? null;
  const ausAbi = abi ? null : halbjahrZiel(notenfaecher, art, { abi: ziele.abi }).wert;
  const [punkte, setPunkte] = useState(eigenes ?? (abi ? 700 : Math.min(PUNKTE_MAX, ausAbi ?? 12)));
  const speichern = (wert) => { setzeEinstellung("ziele", { ...ziele, [art]: wert }); aufSchliessen(); };
  const note = abi ? abiNote(punkte) : alsNote(punkte), rund = abi ? Math.round(punkte) : Math.round(punkte * 10) / 10;
  return (
    <Dialog titel={"Ziel " + imSatz(art)} aufSchliessen={aufSchliessen}
      fuss={<>{eigenes !== null && <Knopf onClick={() => speichern(null)}>{abi || ausAbi === null ? "Kein Ziel" : "Aus dem Abi-Ziel"}</Knopf>}
        <Knopf art="voll" onClick={() => speichern(punkte)}>Speichern</Knopf></>}>
      <div className="ziel-felder">
        <label className="beschriftung">{abi ? "Punkte von 900" : "Punkte im Schnitt"}<ZahlFeld wert={rund} min={0} max={abi ? ABI_MAX : PUNKTE_MAX} aufAendern={(p) => setPunkte(abi ? Math.round(p) : p)} /></label>
        <label className="beschriftung">Note<ZahlFeld wert={note === null ? null : Math.round(note * 10) / 10} min={1} max={6} aufAendern={(n) => setPunkte(abi ? abiPunkteFuer(n) : punkteFuerNote(n))} /></label>
      </div>
      <Regler wert={rund} setzen={setPunkte} von={abi ? 300 : 5} bis={abi ? ABI_MAX : PUNKTE_MAX} schritt={abi ? 5 : 0.1} name="Punkte" text={rund + " Punkte"} />
      <p className="neben">{abi ? "Die Ziele der Halbjahre richten sich danach. Die Note ist umgerechnet, ein Richtwert."
        : "Gemeint ist der Schnitt aller Fächer." + (ausAbi === null ? "" : " Aus deinem Abi-Ziel ergibt sich " + (ausAbi > PUNKTE_MAX ? "mehr als 15." : punkteText(ausAbi) + "."))}</p>
    </Dialog>
  );
}

/** Alle Ziele auf einen Blick; ein Tipp ändert eines. */
export function Ziele({ aufSchliessen }) {
  const { notenfaecher, einstellungen } = useDaten();
  const ziele = einstellungen.ziele || {};
  const [offen, setOffen] = useState(null);
  if (offen) return <ZielBlatt art={offen} aufSchliessen={() => setOffen(null)} />;
  return (
    <Dialog titel="Ziele" aufSchliessen={aufSchliessen}>
      <Zeile name="Abi" wert={ziele.abi ? ziele.abi + " Punkte" : "kein Ziel"} pfeil onClick={() => setOffen("abi")} />
      {HALBJAHR_IDS.map((h) => {
        const z = halbjahrZiel(notenfaecher, h, ziele);
        return <Zeile key={h} name={h} unter={z.wert === null ? "" : z.automatisch ? "aus dem Abi-Ziel" : "eigenes Ziel"}
          wert={z.wert === null ? "kein Ziel" : z.wert > PUNKTE_MAX ? "über 15" : punkteText(z.wert)} pfeil onClick={() => setOffen(h)} />;
      })}
    </Dialog>
  );
}

/** Schriftlich zu mündlich, für jedes Fach ohne eigene Gewichtung. */
export function GewichtungAlle({ aufSchliessen }) {
  const { einstellungen, setzeEinstellung } = useDaten();
  const jetzt = einstellungen.notenVerhaeltnis ?? null;
  const [zug, setZug] = useState(null);
  const p = zug ?? jetzt ?? 50;
  const setzen = (x) => { setZug(null); setzeEinstellung("notenVerhaeltnis", x === null || Math.abs(x - 50) < 0.01 ? null : x); };
  return (
    <Dialog titel="So zählen alle Fächer" rechts="" aufSchliessen={aufSchliessen} klasse="punkte-blatt" fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      <GewichtBalken arten={["schriftlich", "muendlich"]} prozente={[p, 100 - p]} setzen={(x) => setZug(x[0])} fertig={(x) => setzen(x[0])} />
      <Vorlagen wert={p} setzen={setzen} />
      <label className="beschriftung gewicht-frage">Schriftlich in Prozent
        <ZahlFeld wert={Math.round(p)} min={0} max={100} aufAendern={setzen} /></label>
      <p className="neben">Praktisch zählt {gewichteAusVerhaeltnis(p).muendlich === 0 ? "dann ebenfalls nicht mit" : "so viel wie mündlich"}. Fächer mit eigener Gewichtung bleiben, wie sie sind.</p>
    </Dialog>
  );
}

const ANZEIGE = { beide: ["Gerundet, genau daneben", "wie auf dem Zeugnis, der Schnitt steht daneben"], gerundet: ["Nur gerundet", "wie auf dem Zeugnis, ab ,5 aufgerundet"], genau: ["Nur genau", "der Schnitt mit Komma"] };
export function Anzeige({ aufSchliessen }) {
  const { einstellungen, setzeEinstellung } = useDaten();
  const jetzt = einstellungen.punkteAnzeige || "beide";
  return (
    <Dialog titel="Gerundet oder genau" aufSchliessen={aufSchliessen}>
      <div className="blatt-zeilen">
        {PUNKTE_ANZEIGEN.map((a) => <HakenZeile key={a.id} name={ANZEIGE[a.id][0]} unter={ANZEIGE[a.id][1]} an={jetzt === a.id} tun={() => { setzeEinstellung("punkteAnzeige", a.id); aufSchliessen(); }} />)}
      </div>
      <p className="neben oben-12">Abi und Ziele rechnen immer mit den gerundeten Punkten, denn so zählt es.</p>
    </Dialog>
  );
}

/** Aus einem Vorschlag samt Sorten und Gewichten, aber ohne Punkte. */
export const ausVorlage = (halbjahr, v) => ({ halbjahr, fach: v.fach, subjectId: v.subjectId, sorten: v.sorten, artGewicht: v.artGewicht, artGewichtEigen: v.artGewichtEigen ?? null, kurz: v.kurz, eingeklammert: v.eingeklammert });

export function FachAnlegen({ halbjahr, vorschlaege, aufFertig, aufSchliessen }) {
  const { notenfachAnlegen, faecher, notenfaecher } = useDaten();
  const [name, setName] = useState(""), [frage, setFrage] = useState(null);
  const anlegen = async (was) => {
    const sauber = was.trim();
    if (!sauber) return;
    const gleich = (x) => (x || "").trim().toLowerCase() === sauber.toLowerCase();
    const vorlage = vorschlaege.find((v) => gleich(v.fach));
    const n = await notenfachAnlegen(vorlage ? ausVorlage(halbjahr, vorlage) : { halbjahr, fach: sauber, subjectId: faecher.find((f) => gleich(f.name))?.id || null });
    aufFertig(n.id);
  };
  /* Hier schon da: Dann geht es dorthin. Nur anderswo: Dann heißt es hier wie dort. */
  const pruefen = (was) => {
    const alsFach = (n) => ({ id: n.id, name: n.fach, kurz: n.kurz }), hier = aehnlichesFach(was, faecherIm(notenfaecher, halbjahr).map(alsFach));
    const dort = hier || vorschlaege.some((v) => v.fach.trim().toLowerCase() === was.trim().toLowerCase()) ? null : aehnlichesFach(was, vorschlaege.map(alsFach));
    if (!was.trim() || !(hier || dort)) return anlegen(was);
    setFrage({ was, da: (hier || dort).name, nehmen: () => (hier ? aufFertig(hier.id) : anlegen(dort.name)) });
    return undefined;
  };
  if (frage) return <AehnlichesFach name={frage.was} da={frage.da} nehmen={frage.nehmen} trotzdem={() => anlegen(frage.was)} aufSchliessen={() => setFrage(null)} />;
  return (
    <Dialog titel={"Fach in " + halbjahr} aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" disabled={!name.trim()} onClick={() => pruefen(name)}>Fach anlegen</Knopf>}>
      <input className="feld" autoFocus value={name} placeholder="Name des Fachs" aria-label="Name des Fachs" enterKeyHint="done" onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") pruefen(name); }} />
      {vorschlaege.length > 0 && <div className="marken umbruch oben-16">{vorschlaege.map((v) => <button key={v.fach} type="button" className="marke-wahl" onClick={() => pruefen(v.fach)}>{v.fach}</button>)}</div>}
    </Dialog>
  );
}

/**
 * Fächer ankreuzen und übernehmen. Vorgewählt sind die aus einem Halbjahr; was
 * hier schon unter ähnlichem Namen steht (`aehnlich`), nie. `aufFertig` bekommt
 * die Vorlagen, eingetragen wird in Uebersicht.jsx.
 */
export function FaecherUebernehmen({ halbjahr, vorschlaege, titel = "Fächer übernehmen", aufFertig, aufSchliessen }) {
  const ausHalbjahr = vorschlaege.filter((v) => v.herkunft !== "lernfach");
  const [wahl, setWahl] = useState(() => new Set((ausHalbjahr.length ? ausHalbjahr : vorschlaege).filter((v) => !v.aehnlich).map((v) => v.fach)));
  const um = (f) => setWahl((alt) => { const neu = new Set(alt); if (!neu.delete(f)) neu.add(f); return neu; });
  const alle = wahl.size === vorschlaege.length;
  return (
    <Dialog titel={titel} aufSchliessen={aufSchliessen}
      fuss={<><Knopf onClick={() => setWahl(new Set(alle ? [] : vorschlaege.map((v) => v.fach)))}>{alle ? "Keins" : "Alle"}</Knopf>
        <Knopf art="voll" disabled={!wahl.size} onClick={() => aufFertig(vorschlaege.filter((v) => wahl.has(v.fach)))}>{wahl.size === 1 ? "Ein Fach" : wahl.size + " Fächer"} übernehmen</Knopf></>}>
      <p className="neben unten-8">Nach {halbjahr}, mit Sorten und Gewichten, ohne Punkte.</p>
      <div className="blatt-zeilen">
        {vorschlaege.map((v) => <HakenZeile key={v.fach} name={v.fach} unter={v.aehnlich ? "vielleicht dasselbe wie " + v.aehnlich + ", das hier schon steht" : v.herkunft === "lernfach" ? "aus deinen Fächern" : "aus " + (HALBJAHRE.find((h) => h.id === v.herkunft)?.id || v.herkunft) + (v.eingeklammert ? ", eingeklammert" : "")} an={wahl.has(v.fach)} tun={() => um(v.fach)} />)}
      </div>
    </Dialog>
  );
}
