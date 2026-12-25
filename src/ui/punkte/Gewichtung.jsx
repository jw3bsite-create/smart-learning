/*
 * Die Gewichtung am Balken: ein Teil je Art, dazwischen Griffe. Solange man
 * zieht, meldet der Balken nur (`entwurf`), damit dahinter alles mitläuft;
 * geschrieben wird beim Loslassen.
 */

import React, { useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { ART_IDS, ARTEN, faecherIm, gewichteAusVerhaeltnis, hatEigeneGewichte, neueSorte, leistungsName, sortenVon, verhaeltnisAus } from "../../core/noten.js";
import { fuerAlleFaecher, gewichteAus, mitSortenPaar, schieben, sortenPaar, teileVon } from "../../core/punkteseite.js";
import { Dialog, Knopf, Pillen, SymbolKnopf } from "../basis.jsx";
import ZahlFeld from "../ZahlFeld.jsx";
import { NameBlatt } from "./Eintragen.jsx";

const VORLAGEN = [[null, "Alle gleich"], [60, "60 : 40"], [200 / 3, "2 : 1"], [75, "3 : 1"]];

export function GewichtBalken({ arten, prozente, setzen, fertig }) {
  const zug = useRef(null), feld = useRef(null);
  const los = () => { if (zug.current?.neu) fertig(zug.current.neu); zug.current = null; };
  return (
    <div className="gewicht-balken" ref={feld}>
      {arten.map((a, i) => (
        <span key={a} className={"gewicht-teil" + (prozente[i] < 27 ? " eng" : "") + (prozente[i] < 15 ? " winzig" : "")} style={{ flexGrow: prozente[i] }}>
          <b>{Math.round(prozente[i])} %</b><span>{ARTEN[a].name}</span>
        </span>
      ))}
      {arten.slice(0, -1).map((a, i) => (
        <button key={a} type="button" role="slider" className="gewicht-griff" style={{ left: prozente.slice(0, i + 1).reduce((x, y) => x + y, 0) + "%" }}
          aria-label={ARTEN[a].name + " gegen " + ARTEN[arten[i + 1]].name} aria-valuemin={10} aria-valuemax={90} aria-valuenow={Math.round(prozente[i])} aria-valuetext={Math.round(prozente[i]) + " Prozent " + ARTEN[a].name}
          onPointerDown={(e) => { zug.current = { x: e.clientX, alt: prozente, breite: feld.current.getBoundingClientRect().width, neu: null }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* losgelassen */ } }}
          onPointerMove={(e) => { const z = zug.current; if (!z) return; z.neu = schieben(z.alt, i, ((e.clientX - z.x) / z.breite) * 100); setzen(z.neu); }}
          onPointerUp={los} onPointerCancel={los}
          onKeyDown={(e) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); fertig(schieben(prozente, i, d)); } }} />
      ))}
    </div>
  );
}

export function Vorlagen({ wert, setzen, zusatz = null }) {
  return (
    <div className="gewicht-vorlagen">
      {zusatz}
      {VORLAGEN.map(([p, name]) => (
        <button key={name} type="button" className="marke-wahl" aria-pressed={p === null ? Math.abs(wert - 50) < 0.5 : wert !== null && Math.abs(wert - p) < 0.5}
          onClick={() => setzen(p === null ? 50 : p)}>{name}</button>
      ))}
    </div>
  );
}

/** „So zählt Chemie“. `entwurf` läuft dahinter mit, ohne zu schreiben. */
export default function Gewichtung({ notenfach, gezeigt, entwurf, aufSchliessen, melden }) {
  const { notenfaecher, einstellungen, notenfachAendern, setzeEinstellung } = useDaten();
  const { arten, prozente } = teileVon(gezeigt), paar = sortenPaar(notenfach), eigen = hatEigeneGewichte(notenfach);
  const setzen = async (artGewicht) => { entwurf(artGewicht); await notenfachAendern(notenfach.id, { artGewicht, artGewichtEigen: true }); entwurf(null); };
  const wieAlle = () => notenfachAendern(notenfach.id, { artGewicht: { schriftlich: 1, muendlich: 1, praktisch: 1 }, artGewichtEigen: false });
  const alle = async () => {
    const vorher = einstellungen.notenVerhaeltnis ?? null;
    const { verhaeltnis, aenderungen } = fuerAlleFaecher(notenfach, faecherIm(notenfaecher, notenfach.halbjahr));
    aufSchliessen();
    if (verhaeltnis !== undefined) await setzeEinstellung("notenVerhaeltnis", verhaeltnis);
    for (const a of aenderungen) await notenfachAendern(a.id, a.aenderung);
    melden("Zählt jetzt in allen Fächern so", { zurueck: async () => {
      if (verhaeltnis !== undefined) await setzeEinstellung("notenVerhaeltnis", vorher);
      for (const a of aenderungen) await notenfachAendern(a.id, a.vorher);
    } });
  };
  const ueblich = paar?.eins.name === "Klassenarbeit" && paar.zwei.name === "Test";
  return (
    <Dialog titel={"So zählt " + (notenfach.fach || "das Fach")} rechts="" klasse="klar punkte-blatt" aufSchliessen={aufSchliessen}
      fuss={<><Knopf onClick={alle}>Für alle Fächer</Knopf><Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf></>}>
      <GewichtBalken arten={arten} prozente={prozente} setzen={(p) => entwurf(gewichteAus(arten, p, notenfach.artGewicht))} fertig={(p) => setzen(gewichteAus(arten, p, notenfach.artGewicht))} />
      <Vorlagen wert={verhaeltnisAus(gezeigt.artGewicht)} setzen={(p) => setzen(gewichteAusVerhaeltnis(p))}
        zusatz={eigen && einstellungen.notenVerhaeltnis != null ? <button type="button" className="marke-wahl" onClick={wieAlle}>Wie alle Fächer</button> : null} />
      {paar && (
        <>
          <p className="gewicht-frage">{ueblich ? "Ein Test gegen eine Klassenarbeit" : (paar.zwei.name || "Ohne Namen") + " gegen " + (paar.eins.name || "Ohne Namen")}</p>
          <Pillen label="Gewicht" className="gewicht-paar" wahl={[[0.25, "¼"], [0.5, "½"], [0.75, "¾"], [1, "genauso viel"]].map(([wert, name]) => ({ wert, name }))}
            wert={paar.verhaeltnis} setzen={(v) => notenfachAendern(notenfach.id, { sorten: mitSortenPaar(notenfach, v) })} />
        </>
      )}
    </Dialog>
  );
}

/**
 * Sorten (Klassenarbeit, Test, GFS) mit ihren Gewichten und die Gewichte der
 * Arten als Zahl. Eine gelöschte Sorte lässt ihren Leistungen Namen und Gewicht.
 */
export function Sorten({ notenfach, aufSchliessen }) {
  const { notenfaecher, notenfachAendern } = useDaten();
  const [verteilt, setVerteilt] = useState(false), [neueArt, setNeueArt] = useState(null);
  const sorten = sortenVon(notenfach), andere = faecherIm(notenfaecher, notenfach.halbjahr).filter((f) => f.id !== notenfach.id);
  const setzen = (neu) => notenfachAendern(notenfach.id, { sorten: neu });
  const aendern = (sid, a) => setzen(sorten.map((x) => (x.id === sid ? { ...x, ...a } : x)));
  const loeschen = (weg) => notenfachAendern(notenfach.id, {
    sorten: sorten.filter((x) => x.id !== weg.id),
    leistungen: (notenfach.leistungen || []).map((l) => (l.sorte === weg.id ? { ...l, sorte: null, gewicht: weg.gewicht, was: leistungsName(notenfach, l), geaendert: Date.now() } : l)),
  });
  return (
    <Dialog titel="Sorten und Gewichte" aufSchliessen={aufSchliessen} klasse="punkte-blatt"
      fuss={<>{andere.length > 0 && <Knopf disabled={verteilt} onClick={async () => { for (const f of andere) await notenfachAendern(f.id, { sorten: sorten.map((x) => ({ ...x })) }); setVerteilt(true); }}>{verteilt ? "Übernommen" : "Für alle Fächer"}</Knopf>}
        <Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf></>}>
      <p className="neben erklaerung">Klassenarbeit 1 und Test 0,5 heißt: Zwei Tests zählen so viel wie eine Klassenarbeit. Erst wird je Art gemittelt, dann zählen die Arten nach ihrem Gewicht zusammen.</p>
      {ART_IDS.map((art) => (
        <section key={art} className="sorten-art">
          <div className="sorten-zeile kopfzeile">
            <h3>{ARTEN[art].name}</h3>
            <ZahlFeld wert={Math.round((notenfach.artGewicht?.[art] ?? 1) * 100) / 100} min={0} aria-label={"Gewicht " + ARTEN[art].name}
              aufAendern={(g) => notenfachAendern(notenfach.id, { artGewicht: { ...notenfach.artGewicht, [art]: g }, artGewichtEigen: true })} />
            <SymbolKnopf symbol="plus" titel={"Sorte für " + ARTEN[art].name} onClick={() => setNeueArt(art)} />
          </div>
          {sorten.filter((x) => x.art === art).map((x) => (
            <div key={x.id} className="sorten-zeile">
              <SortenName name={x.name} setzen={(name) => aendern(x.id, { name })} />
              <ZahlFeld wert={x.gewicht} min={0} aria-label={"Gewicht " + (x.name || "der Sorte")} aufAendern={(g) => aendern(x.id, { gewicht: g })} />
              <SymbolKnopf symbol="muell" titel={"Sorte " + (x.name || "ohne Namen") + " entfernen"} onClick={() => loeschen(x)} />
            </div>
          ))}
        </section>
      ))}
      {neueArt && <NameBlatt titel={"Neue Sorte, " + ARTEN[neueArt].name.toLowerCase()} ja="Anlegen" aufSchliessen={() => setNeueArt(null)}
        aufFertig={(name) => { setzen([...sorten, neueSorte({ art: neueArt, name })]); setNeueArt(null); }} />}
    </Dialog>
  );
}

/** Der Name einer Sorte. Leer gespeichert wird er nie: Ist das Feld leer, gilt wieder der Name von vor dem Tippen. */
function SortenName({ name, setzen }) {
  const [text, setText] = useState(name), vorher = useRef(name);
  return <input className="feld" value={text} placeholder="etwa GFS" aria-label="Name der Sorte" onFocus={() => { vorher.current = name; }}
    onBlur={() => { if (!text.trim()) setText(vorher.current); }}
    onChange={(e) => { setText(e.target.value); setzen(e.target.value.trim() ? e.target.value : vorher.current); }} />;
}
