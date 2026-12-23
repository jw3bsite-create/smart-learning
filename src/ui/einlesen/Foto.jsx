/*
 * Karten aus Fotos einer Vokabelliste oder eines Blatts. Erkannt wird auf
 * diesem Gerät (core/ocr.js); beim ersten Mal wird die Sprache geladen.
 */

import React, { useEffect, useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { dateiPruefen, fehlerSatz } from "../../core/grenzen.js";
import { ausText, erkenne, OCR_SPRACHEN, zuKarten } from "../../core/ocr.js";
import { Knopf, Pillen, WahlBlatt } from "../basis.jsx";
import { Auskunft } from "../einstellungen/teile.jsx";
import Einleseblatt, { ablegen, DateiKnopf } from "./Blatt.jsx";

const SPRACHEN = OCR_SPRACHEN.map(([wert, name]) => ({ wert, name }));
const AUFTEILEN = [{ wert: "spalten", name: "Zwei Spalten" }, { wert: "zeichen", name: "Trennzeichen" }, { wert: "wechselnd", name: "Abwechselnd" }];

export default function Foto({ neu, aufAnlegen, aufSchliessen }) {
  const { einstellungen, setzeEinstellung } = useDaten();
  const [bilder, setBilder] = useState([]);
  const [adressen, setAdressen] = useState([]);
  const [lauf, setLauf] = useState(null);            // { anteil, text }
  const [fehler, setFehler] = useState("");
  const [erkannt, setErkannt] = useState(null);      // { text, zeilen }
  const [roh, setRoh] = useState(null);              // von Hand geänderter Text
  const [rohOffen, setRohOffen] = useState(false);
  const [art, setArt] = useState("spalten");
  const [spracheOffen, setSpracheOffen] = useState(false);
  const sprache = einstellungen.ocrSprache || "deu+eng";

  useEffect(() => {
    const neue = bilder.map((b) => URL.createObjectURL(b));
    setAdressen(neue);
    return () => neue.forEach((u) => URL.revokeObjectURL(u));
  }, [bilder]);

  const paare = useMemo(() => (!erkannt ? null
    : roh !== null ? ausText(roh, art === "wechselnd" ? "wechselnd" : "zeichen") : zuKarten(erkannt, art)), [erkannt, roh, art]);

  const lesen = async () => {
    setFehler(""); setLauf({ anteil: 0, text: "" });
    try {
      const alles = { text: "", zeilen: [] };
      for (let i = 0; i < bilder.length; i++) {
        const welches = bilder.length > 1 ? "Foto " + (i + 1) + " von " + bilder.length : "Foto wird gelesen";
        setLauf({ anteil: i / bilder.length, text: welches });
        const e = await erkenne(dateiPruefen(bilder[i]), sprache, (a) => setLauf({ anteil: (i + a) / bilder.length, text: welches }));
        alles.text += (alles.text ? "\n" : "") + e.text;
        alles.zeilen.push(...e.zeilen);
      }
      setRoh(null); setErkannt(alles);
      if (!alles.text.trim()) { setErkannt(null); setFehler("Auf dem Foto ist kein Text zu erkennen. Fotografier das Blatt gerade und bei gutem Licht."); }
    } catch (e) {
      setFehler(fehlerSatz(e, "Das Foto ließ sich nicht lesen. Beim ersten Mal lädt Anchor dafür die Sprache und braucht eine Verbindung."));
    } finally { setLauf(null); }
  };

  return (
    <Einleseblatt titel="Aus einem Foto" woher="foto" neu={neu} aufAnlegen={aufAnlegen} aufSchliessen={aufSchliessen}
      gelesen={paare} aufZurueck={() => setErkannt(null)}
      satz="Gedrucktes gelingt gut, Handschrift nur mäßig. Schau genau hin."
      lesen={(
        <div className="unten-12">
          <Pillen label="Aufteilen" wahl={AUFTEILEN} wert={art} setzen={setArt} />
          <button type="button" className="textknopf" aria-expanded={rohOffen} onClick={() => setRohOffen(!rohOffen)}>Erkannter Text</button>
          {rohOffen && <textarea className="feld einlese-feld" aria-label="Erkannter Text" value={roh ?? erkannt?.text ?? ""} onChange={(e) => setRoh(e.target.value)} />}
        </div>)}
      fuss={bilder.length ? <Knopf art="voll" disabled={Boolean(lauf)} onClick={lesen}>{lauf ? "Wird gelesen …" : (bilder.length === 1 ? "Foto lesen" : bilder.length + " Fotos lesen")}</Knopf>
        : <DateiKnopf art="voll" annahme="image/*" mehrere aufWahl={setBilder}>Foto wählen</DateiKnopf>}>
      <div {...ablegen((f) => setBilder([f]))}>
        <p className="neben unten-16">Eine Vokabelliste oder ein Blatt mit Fragen und Antworten. Gelesen wird auf diesem Gerät.</p>
        {adressen.length > 0 && <div className="einlese-fotos">{adressen.map((u) => <img key={u} src={u} alt="" />)}</div>}
        {lauf ? (
          <div className="oben-16" role="status">
            <div className="lesebalken"><span style={{ transform: `translateX(${Math.round(lauf.anteil * 100) - 100}%)` }} /></div>
            <p className="neben oben-12">{lauf.text}</p>
          </div>) : (
          <div className="blatt-zeilen">
            <button type="button" onClick={() => setSpracheOffen(true)}><span className="dehnen">Sprache</span><span className="neben">{SPRACHEN.find((s) => s.wert === sprache)?.name}</span></button>
            {bilder.length > 0 && <DateiKnopf art="leer ruhig" annahme="image/*" mehrere aufWahl={setBilder}>Andere Fotos</DateiKnopf>}
          </div>)}
        <Auskunft gut={false}>{fehler}</Auskunft>
      </div>
      {spracheOffen && <WahlBlatt titel="Sprache auf dem Blatt" wahl={SPRACHEN} wert={sprache} setzen={(w) => setzeEinstellung("ocrSprache", w)} aufSchliessen={() => setSpracheOffen(false)} />}
    </Einleseblatt>
  );
}
