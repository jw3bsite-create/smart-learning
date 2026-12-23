/*
 * Fragen aus einer Vorlage vorschlagen lassen. Heraus kommen Entwürfe: die
 * Frage und die Stelle, auf die sie sich stützt. Die Antwort schreibt man
 * selbst; die vorgeschlagene bleibt bis dahin verborgen.
 *
 * Vor dem Senden steht da, wohin der Text geht, und auf Wunsch, was genau.
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import * as ki from "../../core/ki.js";
import { alsEntwuerfe, inHaeppchen, pruefeVorschlaege } from "../../core/generator.js";
import { DATEI_ANNAHME, textAusDatei } from "../../core/dateitext.js";
import { dateiPruefen } from "../../core/grenzen.js";
import { erkenne } from "../../core/ocr.js";
import { anzahl } from "../../core/util.js";
import { Dialog, HakenZeile, Knopf, Pillen } from "../basis.jsx";
import { Auskunft } from "../einstellungen/teile.jsx";
import { DateiKnopf } from "./Blatt.jsx";

const MENGEN = [5, 10, 20, 40].map((n) => ({ wert: n, name: String(n) }));
const HAPPEN = 3000;
/* So viel Platz braucht ein Vorschlag mit Antwort und Quelle; reicht er nicht, bricht das JSON mitten ab. */
const JE_VORSCHLAG = 600;

function WasHinausgeht({ vorschau, aufSchliessen }) {
  return (
    <Dialog weit titel="Das wird gesendet" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      <h3 className="unten-8">Dein Text</h3><p className="einlese-wortlaut">{vorschau.nutzerText}</p>
      <h3 className="oben-24 unten-8">Die Anweisung dazu</h3><p className="einlese-wortlaut neben">{vorschau.anweisung}</p>
    </Dialog>
  );
}

export default function Modell({ setId = null, anfang = "", name = "Neuer Stapel", holen, aufFertig, aufSchliessen }) {
  const { kartenVon, entwuerfeAnlegen, einstellungen } = useDaten();
  const [text, setText] = useState(anfang);
  const [menge, setMenge] = useState(10);
  const [zugang, setZugang] = useState(null);
  const [erreichbar, setErreichbar] = useState(null);
  const [lauf, setLauf] = useState("");
  const [fehler, setFehler] = useState("");
  const [bericht, setBericht] = useState(null);
  const [ohne, setOhne] = useState(() => new Set());
  const [offen, setOffen] = useState(null);          // "vorschau" | "gesiebt"

  useEffect(() => { ki.zugangLesen().then((z) => { setZugang(z); return ki.erreichbar(z).then(setErreichbar); }); }, []);

  const hier = zugang?.anbieter === "lmstudio";
  const happen = inHaeppchen(text, HAPPEN);
  const mitLauf = async (was, tun) => {
    setLauf(was); setFehler("");
    try { await tun(); } catch (e) { setFehler(String(e?.message || e)); } finally { setLauf(""); }
  };
  const dazu = (neuer) => setText((alt) => (alt.trim() ? alt.trim() + "\n\n" : "") + neuer);
  const lesen = (f) => mitLauf("Wird gelesen …", async () => {
    if (f.type.startsWith("image/")) { dazu((await erkenne(dateiPruefen(f), einstellungen.ocrSprache || "deu+eng")).text); return; }
    const e = await textAusDatei(f);
    if (e.hinweis || !e.text) throw new Error(e.hinweis || "In dieser Datei steht kein Text.");
    dazu(e.text);
  });
  const fragen = () => mitLauf("Das Sprachmodell liest …", async () => {
    const alle = [], jeHappen = Math.max(1, Math.ceil(menge / happen.length));
    for (let i = 0; i < happen.length; i++) {
      if (happen.length > 1) setLauf("Teil " + (i + 1) + " von " + happen.length);
      const teil = await ki.frageJson({ prompt: "kartengenerator", werte: { ANZAHL: jeHappen },
        nutzerText: happen[i], zweck: "Kartenvorschläge", hoechstensZeichen: Math.max(4000, jeHappen * JE_VORSCHLAG) });
      if (Array.isArray(teil)) alle.push(...teil);
    }
    setOhne(new Set()); setBericht(pruefeVorschlaege(alle, setId ? kartenVon(setId) : []));
  });
  const gewaehlt = (bericht?.brauchbar || []).filter((_, i) => !ohne.has(i));
  const nehmen = async () => {
    const s = await holen(name);
    await entwuerfeAnlegen(alsEntwuerfe(s.id, gewaehlt));
    aufFertig(s.id, "/stapel/" + s.id + "/neu");
  };

  if (bericht) {
    return (
      <Dialog weit titel={bericht.brauchbar.length ? "Welche nimmst du?" : "Nichts Brauchbares"} aufSchliessen={aufSchliessen} klasse="einlesen"
        fuss={<><Knopf onClick={() => setBericht(null)}>Zurück</Knopf>
          <Knopf art="voll" disabled={!gewaehlt.length} onClick={nehmen}>{anzahl(gewaehlt.length, "Frage übernehmen", "Fragen übernehmen")}</Knopf></>}>
        <p className="neben unten-8">{bericht.brauchbar.length ? "Die Antworten schreibst du danach selbst." : "Versuch es mit einem kürzeren, dichteren Abschnitt."}</p>
        <div className="blatt-zeilen einlese-auszuege">
          {bericht.brauchbar.map((v, i) => (
            <HakenZeile key={i} name={v.frage} unter={v.quelle} an={!ohne.has(i)}
              tun={() => setOhne((alt) => { const n = new Set(alt); if (!n.delete(i)) n.add(i); return n; })} />))}
        </div>
        {bericht.verworfen.length > 0 && (
          <>
            <button type="button" className="textknopf ruhig" aria-expanded={offen === "gesiebt"} onClick={() => setOffen(offen === "gesiebt" ? null : "gesiebt")}>{anzahl(bericht.verworfen.length, "Vorschlag", "Vorschläge")} aussortiert</button>
            {offen === "gesiebt" && <ul className="einlese-gesiebt">{bericht.verworfen.map((v, i) => <li key={i}>{v.vorschlag.frage || "Ohne Frage"}<span className="zeile-unter">{v.grund}</span></li>)}</ul>}
          </>)}
      </Dialog>);
  }
  return (
    <Dialog weit titel="Vorschläge vom Sprachmodell" aufSchliessen={aufSchliessen} klasse="einlesen"
      fuss={<Knopf art="voll" disabled={Boolean(lauf) || text.trim().length < 40} onClick={fragen}>{lauf || "Fragen vorschlagen"}</Knopf>}>
      <p className="neben unten-16">Aus einem Abschnitt deines Buchs oder deiner Notizen werden Fragen. Je kürzer der Text, desto genauer.</p>
      <textarea className="feld einlese-feld" value={text} placeholder="Text einfügen" aria-label="Vorlage" onChange={(e) => setText(e.target.value)} />
      <DateiKnopf art="leer ruhig" symbol="papier" annahme={DATEI_ANNAHME + ",image/*"} disabled={Boolean(lauf)} aufWahl={lesen}>Aus Datei oder Foto</DateiKnopf>
      <h3 className="oben-16 unten-8">Höchstens so viele Fragen</h3>
      <Pillen label="Höchstens so viele Fragen" wahl={MENGEN} wert={menge} setzen={setMenge} />
      {zugang && (
        <p className="neben oben-16">
          {hier ? "Läuft auf diesem Rechner, dein Text bleibt hier." : "Dein Text geht an " + (ki.ANBIETER[zugang.anbieter]?.name || "den Anbieter") + "."}
          {happen.length > 1 && " Er ist lang, das werden " + happen.length + " Aufrufe."}
          {!hier && text.trim() && <> <button type="button" className="textknopf" onClick={() => setOffen("vorschau")}>Genau ansehen</button></>}
        </p>)}
      <Auskunft gut={false}>{fehler || (erreichbar && !erreichbar.gut && erreichbar.text)}</Auskunft>
      {offen === "vorschau" && <WasHinausgeht vorschau={ki.vorschau({ prompt: "kartengenerator", werte: { ANZAHL: menge }, nutzerText: text })} aufSchliessen={() => setOffen(null)} />}
    </Dialog>
  );
}
