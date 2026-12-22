/*
 * Punkte eintragen oder eine Leistung ändern: Fach, Art, Zahl. Beim
 * Ändern kommen Name, eigenes Gewicht und Punkte mit Komma dazu.
 */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { PUNKTE_MAX, fachPunkte, leistungsName } from "../../core/noten.js";
import { artVonLeistung, eintragsArten } from "../../core/punkteseite.js";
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
  return <Pillen className="punkte-arten" label="Art" wahl={arten.map((a) => ({ wert: a.id, name: a.name }))} wert={wert} setzen={setzen} />;
}

export default function Eintragen({ faecher, fachId, leistung = null, beginn = null, aufSchliessen, melden }) {
  const { leistungAnlegen, leistungAendern, leistungLoeschen, leistungZurueck } = useDaten();
  const [id, setId] = useState(fachId);
  const fach = faecher.find((f) => f.id === id) || faecher[0];
  const eigene = leistung ? artVonLeistung(fach, leistung) : null;
  const arten = eintragsArten(fach);
  if (eigene?.id === "eigen") arten.push(eigene);
  const [art, setArt] = useState(eigene?.id || beginn?.eintrag.id || arten[0]?.id);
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
  return (
    <Dialog titel={fach.fach || "Ohne Namen"} rechts={<span aria-live="polite">{folge}</span>} aufSchliessen={aufSchliessen} klasse="punkte-blatt"
      fuss={<Knopf art="voll breit" disabled={zahl === null && !leistung} onClick={speichern}>{leistung ? "Speichern" : "Eintragen"}</Knopf>}>
      {leistung && <p className="neben punkte-folge">{leistungsName(fach, leistung)}</p>}
      {!leistung && faecher.length > 1 && (
        <div className="marken" role="group" aria-label="Fach">
          {faecher.map((f) => <button key={f.id} type="button" className="marke-wahl" aria-pressed={f.id === fach.id} onClick={() => { setId(f.id); setArt((a) => (eintragsArten(f).some((x) => x.id === a) ? a : eintragsArten(f)[0].id)); }}>{f.fach || "Ohne Namen"}</button>)}
        </div>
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
