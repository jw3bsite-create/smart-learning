/*
 * Fortschritt am PC: Groß stehen nur Lernzeit und „Was sitzt“. Alles andere
 * ist eine Kachel oder Zeile mit einem Wert und öffnet sich im Blatt, mit
 * denselben Abschnitten wie am Telefon (Regel 292).
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { MINDESTTAG, straehne } from "../../core/straehne.js";
import { einschaetzung, stapelStaende, zuletztGeuebt } from "../../core/rueckblick.js";
import { dauerText, monatsBeginn, summe } from "../../core/lernzeit.js";
import { eigenleistung } from "../../core/generator.js";
import { punkteText } from "../../core/noten.js";
import { anzahl, datumKurz } from "../../core/util.js";
import { gehe } from "../wege.js";
import { Dialog, Zeile } from "../basis.jsx";
import Seite from "../Seite.jsx";
import BeispielRest from "../BeispielRest.jsx";
import { Lernzeit, ZeitJeFach } from "./Lernzeit.jsx";
import { Herkunft, JeStapel, Reihe, Uebungen, WasSitzt } from "./Abschnitte.jsx";

const Kachel = ({ name, wert, unter, onClick }) => (
  <button type="button" className="stand-karte rueck-kachel" onClick={onClick}>
    <strong>{name}</strong><span className="rueck-wert">{wert}</span><span className="neben">{unter}</span>
  </button>
);

export default function FortschrittAmPC({ bloecke, punkte }) {
  const { karten, zustaende, stapelVon, fachVon, reviews, einstellungen, stapel, kartenNachStapel, sitzungen } = useDaten();
  const [blatt, setBlatt] = useState(null);
  const reihe = useMemo(() => straehne(reviews, { mindest: Number(einstellungen.mindesttagAbrufe) || MINDESTTAG }), [reviews, einstellungen.mindesttagAbrufe]);
  const treffer = useMemo(() => einschaetzung(reviews).treffer, [reviews]);
  const staende = useMemo(() => stapelStaende(stapel, kartenNachStapel, zustaende), [stapel, kartenNachStapel, zustaende]);
  const letzte = useMemo(() => zuletztGeuebt(sitzungen, { stapelVon, fachVon })[0], [sitzungen, stapelVon, fachVon]);
  const eigen = useMemo(() => eigenleistung(karten), [karten]);
  const monat = useMemo(() => summe(bloecke || [], monatsBeginn(Date.now())).lernen, [bloecke]);
  const ganz = staende.filter((s) => s.fest === s.gesamt).length;
  const BLAETTER = {
    reihe: ["In Folge", () => <Reihe />], fach: ["Zeit je Fach", () => <ZeitJeFach bloecke={bloecke} />], stapel: ["Stapel", () => <JeStapel alle />],
    geuebt: ["Zuletzt geübt", () => <Uebungen alle />], herkunft: ["Woher deine Karten kommen", () => <Herkunft />],
  };
  return (
    <Seite titel="Fortschritt" zurueck="/mehr" gross className="rueckblick rueck-pc">
      <div className="rueck-paar">
        <div>{bloecke && <Lernzeit bloecke={bloecke} vorgabe="woche" />}</div>
        <WasSitzt />
      </div>
      <h2>Mehr dazu</h2>
      <div className="rueck-kacheln">
        <Kachel name="In Folge" wert={anzahl(reihe.laenge, "Tag", "Tage")} onClick={() => setBlatt("reihe")}
          unter={reihe.heuteGeschafft ? "heute geschafft" : reihe.heuteGehalten ? "heute gehalten" : "heute noch offen"} />
        <Kachel name="Zeit je Fach" wert={bloecke ? dauerText(monat) : " "} unter="in diesem Monat" onClick={() => setBlatt("fach")} />
        {staende.length > 0 && <Kachel name="Stapel" wert={ganz + " von " + staende.length} unter={ganz === 1 ? "sitzt ganz fest" : "sitzen ganz fest"} onClick={() => setBlatt("stapel")} />}
        <Kachel name="Einschätzung" wert={treffer === null ? "–" : Math.round(treffer * 100) + " %"} unter="so oft stimmt „sicher“" onClick={() => gehe("/kalibrierung")} />
        {punkte && <Kachel name="Punkte" wert={punkteText(punkte.punkte)} unter="Schnitt über alles" onClick={() => gehe("/punkte")} />}
      </div>
      <div className="rueck-zeilen">
        {letzte && <Zeile name="Zuletzt geübt" unter={letzte.name + ", " + datumKurz(letzte.zeit)} pfeil onClick={() => setBlatt("geuebt")} />}
        <Zeile name="Auswertung" unter="was dir beim Lernen hilft" pfeil onClick={() => gehe("/auswertung")} />
        {(eigen.ki_uebernommen > 0 || eigen.ki_vorderseite > 0) && <Zeile name="Woher deine Karten kommen" unter={eigen.selbst + " selbst geschrieben"} pfeil onClick={() => setBlatt("herkunft")} />}
        <BeispielRest />
      </div>
      {blatt && <Dialog titel={BLAETTER[blatt][0]} aufSchliessen={() => setBlatt(null)}><div className="rueckblick rueck-blatt">{BLAETTER[blatt][1]()}</div></Dialog>}
    </Seite>
  );
}
