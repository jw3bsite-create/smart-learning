/*
 * Die Karten eines Stapels als Liste: Tippen klappt die Antwort auf, links
 * hängt die eigene Linie der Karte. In der eigenen Reihenfolge lassen sich
 * Karten und Sektionen ziehen (gedrückt halten, mit der Maus sofort).
 *
 * `zeigen` gibt es nur am PC: Dort steht die Antwort gleich daneben, und die
 * Maus auf einer Zeile zeigt die Karte oben in den Linien. Der Stern rechts
 * markiert; die rechte Maustaste öffnet dasselbe Menü wie die drei Punkte.
 */

import React, { useMemo, useRef, useState } from "react";
import { fachStil } from "../../core/aussehen.js";
import { folgeVon, abschnittKennung } from "../../core/abschnitte.js";
import { anfangDavon, ERST_ZEIGEN, AM_PC_ZEIGEN } from "../../core/stapelseite.js";
import { kartenArt, schritteVon } from "../../core/model.js";
import { klausurenVon } from "../../core/klausuren.js";
import { tagUndMonat } from "../faecher/Klausuren.jsx";
import { useZiehen } from "../ziehen.js";
import { useGleiten } from "../gleiten.js";
import { useDaten } from "../../core/store.jsx";
import Formel, { Vorderseite } from "../Formel.jsx";
import { AntwortText } from "../Frage.jsx";
import { Bild, Menue, MenuePunkt, Symbol, SymbolKnopf, useRechtsklick } from "../basis.jsx";

/** Was hinter der Frage steht: Antwort, Schritte, Bild, Hinweis. */
export function Antwort({ karte, ohneText = false }) {
  const schritte = schritteVon(karte);
  return (
    <div className="kz-antwort">
      {karte.termImage && <Bild kennung={karte.termImage} aufgedeckt />}
      {schritte.length > 0 && <ol>{schritte.map((s, i) => (
        <li key={i}>{s.frage && <span className="neben"><Formel text={s.frage} /></span>}<span className="frage"><Formel text={s.antwort} /></span></li>))}</ol>}
      {!ohneText && <AntwortText text={karte.definition} art={kartenArt(karte)} frage={karte.term} />}
      {karte.defImage && <Bild kennung={karte.defImage} aufgedeckt />}
      {karte.hint && <p className="neben">Hinweis: <Formel text={karte.hint} /></p>}
    </div>
  );
}

const Karte = React.memo(function Karte({ karte, lot, offen, geht, bis, zieh, griff, waehlt, gewaehlt, aufTipp, tun, zeigen }) {
  const [war, setWar] = useState(false);
  if (offen && !war) setWar(true);
  const schritte = zeigen && !karte.definition ? schritteVon(karte).length : 0;
  const hoehe = lot ? 6 + Math.round(lot.laenge * 34) : null;
  const punkte = (
    <>
      <MenuePunkt symbol="stern" onClick={() => tun("stern", karte)}>{karte.starred ? "Markierung entfernen" : "Markieren"}</MenuePunkt>
      {karte.zweck === "klausur" ? <MenuePunkt symbol="ziel" onClick={() => tun("abi", karte)}>Fürs Abi behalten</MenuePunkt>
        : <MenuePunkt symbol="kalender" onClick={() => tun("kurz", karte)}>Nur bis zur Klausur</MenuePunkt>}
      <MenuePunkt symbol="laut" onClick={() => tun("vorlesen", karte)}>Vorlesen</MenuePunkt>
      <MenuePunkt symbol="muell" gefahr onClick={() => tun("loeschen", karte)}>Löschen</MenuePunkt>
    </>);
  const [rechtsklick, menue] = useRechtsklick(waehlt ? null : punkte);
  return (
    <div {...zieh} {...rechtsklick} className={"karte-zeile" + (geht ? " geht" : "") + (zieh?.className ? " " + zieh.className : "")} onMouseEnter={zeigen ? () => zeigen(karte.id) : undefined} id={"karte-" + karte.id}>
      <div className="kz-huelle">
        <button type="button" className={"kz-frage" + (offen ? " offen" : "")} onClick={aufTipp}
          {...(waehlt ? { role: "checkbox", "aria-checked": gewaehlt } : { "aria-expanded": offen })} {...griff}>
          {waehlt ? <span className={"kz-wahl" + (gewaehlt ? " an" : "")}>{gewaehlt && <Symbol name="haken" groesse={15} strokeWidth={2.6} />}</span>
            : hoehe !== null && <span className={"kz-lot" + (lot.tage === 0 ? " heute" : "")} style={{ transform: `translateY(${hoehe}px)` }} aria-hidden="true" />}
          <span className="kz-text"><Vorderseite karte={karte} ersatz={karte.termImage ? "" : "Ohne Frage"} /></span>
          {karte.termImage && !offen && <Bild kennung={karte.termImage} klasse="kz-kleinbild" />}
          {waehlt && karte.starred && <Symbol name="stern" groesse={16} fuell className="kz-stern" />}
          {zeigen && <span className="kz-daneben">{karte.definition ? <Formel text={karte.definition} />
            : schritte ? (schritte === 1 ? "Ein Schritt" : schritte + " Schritte") : karte.defImage ? <Bild kennung={karte.defImage} klasse="kz-kleinbild" /> : null}</span>}
        </button>
        {!waehlt && (
          <button type="button" className={"symbolknopf kz-markieren" + (karte.starred ? " an" : "")} aria-pressed={Boolean(karte.starred)} aria-label="Markieren"
            title={karte.starred ? "Markierung entfernen" : "Markieren"} onClick={() => tun("stern", karte)}><Symbol name="stern" groesse={20} fuell={Boolean(karte.starred)} /></button>)}
        {!waehlt && (
          <div className={"kz-auf" + (offen ? " offen" : "")} inert={!offen}>
            <div>{(offen || war) && (
              <>
                <Antwort karte={karte} ohneText={Boolean(zeigen)} />
                {bis && <p className="neben kz-bis">{bis}</p>}
                <div className="kz-tun">
                  <button type="button" onClick={() => tun("bearbeiten", karte)}>Bearbeiten</button>
                  <button type="button" onClick={() => tun("heraus", karte)}>Kommt nicht dran</button>
                  <Menue titel="Karte" knopf={<SymbolKnopf symbol="mehr" titel="Mehr zur Karte" />}>{punkte}</Menue>
                </div>
              </>)}</div>
          </div>)}
      </div>
      {menue}
    </div>
  );
});

function Kartenliste({ stapel, folge, lote, fach, offen, setOffen, geht, auswahl, alle, setAlle, tun, abschnittUeben, zeigen = null }) {
  const { kartenGliedern } = useDaten();
  const liste = useRef(null);
  useGleiten(liste, offen + "|" + geht);
  const waehlt = Boolean(auswahl);
  const erst = zeigen ? AM_PC_ZEIGEN : ERST_ZEIGEN;
  const gezeigt = alle || waehlt ? folge.eintraege : anfangDavon(folge.eintraege, erst);
  const ziehbar = folge.gegliedert && !waehlt;
  const kennungen = folgeVon(gezeigt);
  /* Verdeckte Karten behalten ihren Platz hinter den gezeigten. */
  const rest = folgeVon(folge.eintraege.slice(gezeigt.length));
  const { zeile, anfassen } = useZiehen({ kennungen, abstand: 0, aufOrdnen: (neu) => kartenGliedern(stapel.id, [...neu, ...rest]) });
  const mehr = folge.karten.length > erst && !waehlt;
  const klausuren = useMemo(() => new Map(klausurenVon(fach).map((k) => [k.id, "Nur bis zur Klausur" + (k.datum ? " am " + tagUndMonat(k.datum) : "")])), [fach]);
  return (
    <div ref={liste} className="kartenliste fach" style={fachStil(fach?.farbe)}>
      {gezeigt.map((e, i) => {
        if (e.art === "abschnitt") {
          const zahl = folge.karten.filter((k) => k.abschnitt === e.abschnitt.id).length;
          const kennung = abschnittKennung(e.abschnitt.id), zug = ziehbar ? zeile(kennung, i) : {};
          return (
            <div key={kennung} {...zug} {...(ziehbar ? anfassen(kennung) : {})} className={"karten-abschnitt" + (zug.className ? " " + zug.className : "")}>
              <h3>{e.abschnitt.titel || "Ohne Titel"}</h3>
              {zahl > 0 && !waehlt && <button type="button" className="textknopf" aria-label={"„" + (e.abschnitt.titel || "Sektion") + "“ üben"} onClick={() => abschnittUeben(e.abschnitt)}>Üben</button>}
            </div>);
        }
        const k = e.karte;
        return (
          <Karte key={k.id} karte={k} lot={lote.get(k.id)} bis={k.zweck === "klausur" ? klausuren.get(k.zweckKlausur) : null} offen={offen === k.id} geht={geht === k.id}
            zieh={ziehbar ? zeile(k.id, i) : undefined} griff={ziehbar ? anfassen(k.id) : undefined}
            waehlt={waehlt} gewaehlt={waehlt && auswahl.has(k.id)} tun={tun} zeigen={zeigen}
            aufTipp={() => (waehlt ? tun("waehlen", k) : setOffen(offen === k.id ? null : k.id))} />);
      })}
      {mehr && <button type="button" className="textknopf mehr-zeigen" onClick={() => setAlle(!alle)}>
        {alle ? "Weniger zeigen" : "Alle " + folge.karten.length + " Karten zeigen"}</button>}
    </div>
  );
}

export default React.memo(Kartenliste);
