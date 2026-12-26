/*
 * Eine Karte im Editor: Frage und Antwort als Felder ohne Rahmen. Werkzeuge
 * zeigt nur die Karte, in der gerade geschrieben wird; ihre Zeile ist überall
 * gleich hoch, damit beim Wechsel nichts springt.
 *
 * `aktiv` ist null oder die Seite, in der zuletzt geschrieben wurde. `tun` und
 * `aendern` sind fest, die Karte zeichnet also nur, wenn sie sich ändert.
 */

import React, { useRef, useState } from "react";
import { hatFormel, formelStellen, ersetzeFormel } from "../../core/formel.js";
import { kartenArt, KARTENARTEN } from "../../core/model.js";
import { feldTexte, hatFreieAntwort, kernpunktDazu } from "../../core/bearbeiten.js";
import { maskenFuer } from "../../core/masken.js";
import { dateiAusEreignis } from "../../core/media.js";
import { Bild, Menue, MenuePunkt, Symbol, SymbolKnopf, useRechtsklick } from "../basis.jsx";
import Formel from "../Formel.jsx";
import FrageFehlt from "../FrageFehlt.jsx";
import FormelEditor from "../FormelEditor.jsx";
import WachsFeld from "../WachsFeld.jsx";
import Zeichenleiste from "../Zeichenleiste.jsx";
import Luecken from "./Luecken.jsx";
import { useKartentexte } from "./kartentexte.js";

const BILD = { vorn: "termImage", hinten: "defImage" };
const ORIGINAL = { vorn: "termImageOriginal", hinten: "defImageOriginal" };
const SEITE = { vorn: "Frage", hinten: "Antwort" };

/** Ein Bild auf der Karte; ein Tipp darauf bietet an, was damit geht. */
function KartenBild({ karte, seite, tun }) {
  const kennung = karte[BILD[seite]];
  if (!kennung) return null;
  const masken = maskenFuer(karte, kennung).length;
  return (
    <div className="bk-bild">
      <Menue titel={"Bild zur " + SEITE[seite]} ausrichtung="links"
        knopf={<button type="button" aria-label={"Bild zur " + SEITE[seite]}><Bild kennung={kennung} klasse="" /></button>}>
        <MenuePunkt symbol="raster" onClick={() => tun("masken", karte.id, seite)}>{masken ? "Bildmasken (" + masken + ") …" : "Stellen verdecken …"}</MenuePunkt>
        <MenuePunkt symbol="bild" onClick={() => tun("bild", karte.id, seite)}>Anderes Bild</MenuePunkt>
        {karte[ORIGINAL[seite]] && <MenuePunkt symbol="zurueckSetzen" onClick={() => tun("original", karte.id, seite)}>Bild vor dem Verpixeln</MenuePunkt>}
        <MenuePunkt symbol="muell" gefahr onClick={() => tun("bildWeg", karte.id, seite)}>Bild entfernen</MenuePunkt>
      </Menue>
    </div>
  );
}

function Karte({ karte, nummer, aktiv, zeichen, aendern, tun }) {
  const [texte, tippe, sichern] = useKartentexte(karte, aendern);
  const [mit, setMit] = useState({ hint: false, pflicht: false });
  const [formel, setFormel] = useState(null);      // { feld, index }
  const vorn = useRef(null), hinten = useRef(null), hinweis = useRef(null), pflicht = useRef(null);
  const art = kartenArt(karte);
  const frei = hatFreieAntwort(karte);
  const platz = feldTexte(karte);
  /* Rückseite heißt beim Rechenweg: ein Schritt je Zeile. */
  const FELD = { vorn: "term", hinten: art === "mehrschritt" ? "schritte" : "definition" };

  /* Nach dem Schließen des Blatts; vorher nähme es den Fokus wieder mit. */
  const danach = (feld) => setTimeout(() => { const f = feld.current; f?.focus(); f?.setSelectionRange(f.value.length, f.value.length); }, 0);
  const zeigen = (feld, verweis) => { setMit((m) => ({ ...m, [feld]: true })); danach(verweis); };

  const seite = (welche, verweis) => {
    const feld = FELD[welche], text = texte[feld];
    return (
      <div className="bk-seite">
        <WachsFeld ref={verweis} className="bk-feld" rows={1} data-karte={karte.id} data-seite={welche} value={text}
          aria-label={SEITE[welche] + ", Karte " + nummer} placeholder={platz[welche]}
          onFocus={() => tun("aktiv", karte.id, welche)} onChange={(e) => tippe(feld, e.target.value)} onBlur={sichern}
          onKeyDown={(e) => tun("taste", karte.id, welche, e)}
          onPaste={(e) => { const datei = dateiAusEreignis(e); if (datei) { e.preventDefault(); tun("datei", karte.id, welche, datei); } }}
          onDrop={(e) => { const datei = dateiAusEreignis(e); if (datei) { e.preventDefault(); tun("datei", karte.id, welche, datei); } }} />
        {hatFormel(text) && <div className="bk-vorschau"><Formel text={text} aufFormel={(index) => setFormel({ feld, index })} /></div>}
        {welche === "vorn" && art === "cloze" && aktiv && <Luecken text={text} feld={vorn} setzen={(neu) => tippe("term", neu, true)} />}
        <KartenBild karte={karte} seite={welche} tun={tun} />
        {/* Erst wenn eine Antwort dasteht: Beim Tippen der Frage ist jedes erste Wort noch ohne Frage. */}
        {welche === "vorn" && aktiv && texte.definition.trim() && <FrageFehlt karte={{ ...karte, term: text, definition: texte.definition }} />}
      </div>
    );
  };
  const zusatz = (feld, name, platzhalter, verweis) => (texte[feld] || mit[feld]) && (
    <label className="bk-zusatz"><span>{name}</span>
      <WachsFeld ref={verweis} className="bk-feld" rows={1} value={texte[feld]} placeholder={platzhalter} onChange={(e) => tippe(feld, e.target.value)} onBlur={sichern} /></label>);

  const stelle = formel && formelStellen(texte[formel.feld])[formel.index];
  const formelSetzen = (latex) => { tippe(formel.feld, ersetzeFormel(texte[formel.feld], stelle, latex), true); setFormel(null); };

  /* Hinter den drei Punkten und unter der rechten Maustaste dasselbe. */
  const punkte = (
    <>
      {!texte.hint && <MenuePunkt symbol="frage" onClick={() => zeigen("hint", hinweis)}>Hinweis</MenuePunkt>}
      {frei && <MenuePunkt symbol="haken" onClick={() => { tippe("definition", kernpunktDazu(texte.definition), true); danach(hinten); }}>Kernpunkt zum Abhaken</MenuePunkt>}
      {frei && !texte.pflicht && <MenuePunkt symbol="ziel" onClick={() => zeigen("pflicht", pflicht)}>Pflichtbegriffe</MenuePunkt>}
      <MenuePunkt symbol="mikro" onClick={() => tun("ton", karte.id)}>Selbst sprechen …</MenuePunkt>
      <MenuePunkt symbol="buch" onClick={() => tun("art", karte.id)}>Kartenart …</MenuePunkt>
      <MenuePunkt symbol="stern" onClick={() => tun("stern", karte.id)}>{karte.starred ? "Markierung entfernen" : "Markieren"}</MenuePunkt>
      <hr />
      <MenuePunkt symbol="plus" onClick={() => tun("davor", karte.id)}>Karte davor</MenuePunkt>
      <MenuePunkt symbol="hoch" onClick={() => tun("rueck", karte.id, -1)}>Nach oben</MenuePunkt>
      <MenuePunkt symbol="runter" onClick={() => tun("rueck", karte.id, 1)}>Nach unten</MenuePunkt>
      <MenuePunkt symbol="muell" gefahr onClick={() => tun("loeschen", karte.id)}>Löschen</MenuePunkt>
    </>);
  const [rechtsklick, menue] = useRechtsklick(punkte);

  return (
    <div className={"bk" + (aktiv ? " aktiv" : "")} {...rechtsklick} onClick={(e) => { if (!aktiv && !e.target.closest("textarea, input, button")) tun("aktiv", karte.id, "vorn"); }}
      onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); tun("darunter", karte.id); } }}>
      <div className="bk-kopf">
        <span className="bk-nummer">{nummer}</span>
        {karte.starred && <Symbol name="stern" groesse={16} fuell aria-label="Markiert" />}
        <span className="dehnen">{art !== "frei" && KARTENARTEN[art]}</span>
        {aktiv && (
          <>
            <SymbolKnopf symbol="bild" titel={"Bild zur " + SEITE[aktiv]} onClick={() => tun("bild", karte.id, aktiv)} />
            <SymbolKnopf symbol="sigma" titel="Zeichen und Formeln" aria-pressed={zeichen} onMouseDown={(e) => e.preventDefault()} onClick={() => tun("zeichen")} />
            <Menue titel="Darunter einfügen" knopf={<SymbolKnopf symbol="plus" titel="Darunter einfügen" />}>
              <MenuePunkt symbol="papier" onClick={() => tun("darunter", karte.id)}>Karte</MenuePunkt>
              <MenuePunkt symbol="balken" onClick={() => tun("sektion", karte.id)}>Sektion</MenuePunkt>
            </Menue>
            <Menue titel={"Karte " + nummer} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zur Karte" />}>{punkte}</Menue>
          </>)}
      </div>
      <div className="bk-seiten">{seite("vorn", vorn)}{seite("hinten", hinten)}</div>
      {art === "aufgabe" && (
        <div className="bk-aufgabe">
          <input className="feld klein" placeholder="Operator, etwa Erörtern Sie" aria-label="Operator" value={texte.operator} onChange={(e) => tippe("operator", e.target.value)} onBlur={sichern} />
          <input className="feld klein" inputMode="numeric" placeholder="Minuten" aria-label="Minuten" value={texte.minuten} onChange={(e) => tippe("minuten", e.target.value)} onBlur={sichern} />
        </div>)}
      {zusatz("hint", "Hinweis", "Erscheint nur auf Wunsch", hinweis)}
      {zusatz("pflicht", "Pflichtbegriffe", "Mit Komma getrennt", pflicht)}
      {aktiv && zeichen && <Zeichenleiste feld={aktiv === "vorn" ? vorn : hinten} />}
      {stelle && (
        <FormelEditor titel="Formel ändern" anfang={stelle.inhalt} aufAbbrechen={() => setFormel(null)} aufEntfernen={() => formelSetzen("")} aufFertig={formelSetzen} />)}
      {menue}
    </div>
  );
}

export default React.memo(Karte);
