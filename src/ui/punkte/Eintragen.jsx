/*
 * Punkte eintragen oder eine Leistung ändern: Fach, Art, Zahl. Beim
 * Ändern kommen Name, eigenes Gewicht und Punkte mit Komma dazu.
 */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { PUNKTE_MAX, fachPunkte, leistungsName, sorteBenannt } from "../../core/noten.js";
import { artVonLeistung, benannte, eintragsArten } from "../../core/punkteseite.js";
import { Dialog, Knopf, Pillen } from "../basis.jsx";
import ZahlFeld from "../ZahlFeld.jsx";

/** Die Zahlen als Tasten, vier in einer Reihe. */
export function Zahlen({ bis = PUNKTE_MAX, wert, setzen, name }) {
  return (
    <div className="zahlentasten" role="group" aria-label={name}>
      {Array.from({ length: bis + 1 }, (_, i) => (
        <button key={i} type="button" aria-pressed={wert === i} onClick={() => setzen(i)}>{i}</button>
      ))}
    </div>
  );
}

/** Klassenarbeit, Test, Mündlich, Praktisch und was es im Fach sonst gibt. */
export function Arten({ arten, wert, setzen }) {
  const { notenfaecher, notenfachAendern } = useDaten();
  const [benennen, setBenennen] = useState(null);
  const namenlos = (id) => arten.find((a) => a.id === id)?.ohneNamen;
  const speichern = async (name) => {
    for (const { id, sorten } of sorteBenannt(notenfaecher, benennen, name)) await notenfachAendern(id, { sorten });
    setBenennen(null);
    setzen(benennen);
  };
  return (
    <>
      {/* Eine namenlose zeigt sich nie als gewählt: Nur so öffnet auch ein Tipp auf die geltende das Benennen. */}
      <Pillen className="punkte-arten" label="Art" wahl={arten.map((a) => ({ wert: a.id, name: a.name }))} wert={namenlos(wert) ? null : wert}
        setzen={(id) => (namenlos(id) ? setBenennen(id) : setzen(id))} />
      {benennen && <NameBlatt titel="Wie heißt diese Art?" text="Punkte und Gewicht bleiben, wie sie sind." ja="Speichern" aufFertig={speichern} aufSchliessen={() => setBenennen(null)} />}
    </>
  );
}

/** Eine Art benennen; ohne Namen geht es nicht weiter. */
export function NameBlatt({ titel, text = "", ja, aufFertig, aufSchliessen }) {
  const [name, setName] = useState("");
  const los = () => { if (name.trim()) aufFertig(name.trim()); };
  return (
    <Dialog titel={titel} aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" disabled={!name.trim()} onClick={los}>{ja}</Knopf>}>
      <input className="feld" autoFocus value={name} placeholder="etwa GFS" aria-label="Name der Art" enterKeyHint="done"
        onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") los(); }} />
      {text && <p className="neben oben-12">{text}</p>}
    </Dialog>
  );
}

export default function Eintragen({ faecher, fachId, leistung = null, beginn = null, aufSchliessen, melden }) {
  const { leistungAnlegen, leistungAendern, leistungLoeschen, leistungZurueck } = useDaten();
  const [id, setId] = useState(fachId);
  const fach = faecher.find((f) => f.id === id) || faecher[0];
  const eigene = leistung ? artVonLeistung(fach, leistung) : null;
  const arten = eintragsArten(fach);
  if (eigene?.id === "eigen") arten.push(eigene);
  const [art, setArt] = useState(eigene?.id || beginn?.eintrag.id || benannte(arten)[0]?.id);
  const [zahl, setZahl] = useState(leistung ? leistung.punkte ?? null : beginn?.punkte ?? null);
  const [genauer, setGenauer] = useState(false);
  const [was, setWas] = useState(leistung?.was || ""), [gewicht, setGewicht] = useState(leistung && !leistung.sorte ? leistung.gewicht ?? 1 : null);
  const eintrag = arten.find((a) => a.id === art) || arten[0];
  /* Ein eigenes Gewicht löst die Leistung aus ihrer Sorte; der Name bleibt. */
  const eigenes = gewicht !== null && (!eintrag.sorte || gewicht !== eintrag.gewicht);
  const angaben = { art: eintrag.art, sorte: eigenes ? null : eintrag.sorte, gewicht: eigenes ? gewicht : eintrag.gewicht, punkte: zahl,
    was: was.trim() || (eigenes && eintrag.sorte ? leistungsName(fach, leistung) : "") };

  const jetzt = fachPunkte(fach);
  const neu = { ...(leistung || { id: "neu" }), ...angaben };
  const danach = { ...fach, leistungen: leistung ? fach.leistungen.map((l) => (l.id === leistung.id ? neu : l)) : [...(fach.leistungen || []), neu] };
  const auf = fachPunkte(danach).punkte;
  const folge = jetzt.vonHand !== null ? "Zeugnis " + jetzt.punkte : zahl === null ? (jetzt.punkte === null ? "noch nichts" : "steht bei " + jetzt.punkte)
    : jetzt.punkte === null ? "steht dann bei " + auf : auf === jetzt.punkte ? "bleibt bei " + auf : "von " + jetzt.punkte + " auf " + auf;

  const speichern = async () => {
    aufSchliessen();
    if (leistung) { await leistungAendern(fach.id, leistung.id, angaben); return; }
    const l = await leistungAnlegen(fach.id, angaben);
    melden?.(fach.fach + ", " + leistungsName(danach, neu) + (zahl === null ? "" : ": " + String(zahl).replace(".", ",")), { zurueck: () => leistungLoeschen(fach.id, l.id) });
  };
  const loeschen = async () => {
    const stelle = fach.leistungen.findIndex((l) => l.id === leistung.id), name = leistungsName(fach, leistung);
    aufSchliessen();
    await leistungLoeschen(fach.id, leistung.id);
    melden?.(name + " gelöscht", { zurueck: () => leistungZurueck(fach.id, leistung, stelle) });
  };
  const fachWaehlen = (neu) => {
    const arten2 = eintragsArten(faecher.find((f) => f.id === neu));
    setId(neu);
    setArt((a) => (arten2.some((x) => x.id === a) ? a : benannte(arten2)[0].id));
  };
  return (
    <Dialog titel={fach.fach || "Ohne Namen"} rechts={<span aria-live="polite">{folge}</span>} aufSchliessen={aufSchliessen} klasse="punkte-blatt"
      fuss={<Knopf art="voll breit" disabled={zahl === null && !leistung} onClick={speichern}>{leistung ? "Speichern" : "Eintragen"}</Knopf>}>
      {leistung && <p className="neben punkte-folge">{leistungsName(fach, leistung)}</p>}
      {!leistung && faecher.length > 1 && (
        <Pillen art="marken" label="Fach" wahl={faecher.map((f) => ({ wert: f.id, name: f.fach || "Ohne Namen" }))} wert={fach.id} setzen={fachWaehlen} />
      )}
      <Arten arten={arten} wert={eintrag.id} setzen={(a) => { setArt(a); setGewicht(null); }} />
      <Zahlen wert={zahl} setzen={(n) => setZahl(n === zahl ? null : n)} name="Punkte" />
      {genauer && (
        <div className="punkte-genauer">
          <label className="beschriftung">Name
            <input className="feld" value={was} placeholder={leistungsName(fach, { ...leistung, was: "" })} onChange={(e) => setWas(e.target.value)} /></label>
          <div>
            <label className="beschriftung">Punkte<ZahlFeld wert={zahl} min={0} max={PUNKTE_MAX} leerErlaubt placeholder="offen" aufAendern={setZahl} /></label>
            <label className="beschriftung">Gewicht<ZahlFeld wert={gewicht ?? eintrag.gewicht} min={0} aufAendern={setGewicht} /></label>
          </div>
        </div>
      )}
      {leistung && (
        <div className="punkte-mehr">
          {genauer ? <span /> : <button type="button" className="textknopf ruhig" onClick={() => setGenauer(true)}>Name und Gewicht</button>}
          <button type="button" className="textknopf warnt" onClick={loeschen}>Löschen</button>
        </div>
      )}
    </Dialog>
  );
}
