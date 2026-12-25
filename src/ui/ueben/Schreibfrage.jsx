/*
 * Eine Frage, die man schreibt: Feld, prüfen, Lösung, weiter. Für Schreiben,
 * Lernen, Fragen und Vorab. Aufgebaut wie das Abrufen: Die Frage rückt nach
 * oben, darunter steht die Lösung.
 *
 * Geprüft wird nach core/text.js; bei langen Antworten urteilt der Mensch.
 * Das letzte Wort hat er immer: „War doch richtig“.
 */

import React, { useEffect, useRef, useState } from "react";
import { hatFormel } from "../../core/formel.js";
import { seitenFuer, sprachenFuer } from "../../core/kartenseiten.js";
import { useDaten } from "../../core/store.jsx";
import { schablone, urteilen } from "../../core/text.js";
import { useTippSchutz } from "../bedienung.js";
import { Knopf, useTastatur } from "../basis.jsx";
import Uebung from "./Rahmen.jsx";
import { AntwortFeld, Frage, Hinweis, KartenPunkte, Loesung, pflichtFuer, SelbstUrteil } from "./Teile.jsx";

const URTEIL = { richtig: "Richtig", fast: "Fast richtig, sieh dir die Schreibung an", falsch: "Leider nicht" };
/** So lange zählt ein zweites Enter nicht als „Weiter“. */
const ENTER_PAUSE = 350;

/**
 * `werten(richtig, status)` sobald feststeht, ob gewusst; `weiter()` zur
 * nächsten; `dochRichtig()` nach einem falschen Urteil.
 * `pruefen(eingabe, loesung)` ersetzt die übliche Prüfung.
 * `frist`: Zeit in ms, danach gilt, was dasteht. `mild`: Falsches steht ohne
 * Kreuz da (Vorab, dort zählt nichts).
 */
export default function Schreibfrage({ rahmen, wo, karte, richtung, derStapel, lage, herkunft = null, werten, weiter, dochRichtig, pruefen: eigene,
  mitAnfang = false, frist = null, platzhalter, weissNicht = "Weiß ich nicht", mild = false }) {
  const { einstellungen } = useDaten();
  const feld = useRef(null);
  /* Der Stand gilt nur für die Frage, zu der er gehört. */
  const [roh, setRoh] = useState(null);
  const s = roh?.wo === wo ? roh : { wo, eingabe: "", urteil: null, anfang: false };
  const setze = (neu) => setRoh((alt) => ({ ...(alt?.wo === wo ? alt : s), ...neu }));
  const { eingabe, urteil } = s;
  const seiten = seitenFuer(karte, richtung);
  const sprachen = sprachenFuer(derStapel, richtung);
  const getippt = eingabe.trim();
  const seit = useRef(0);
  const schutz = useTippSchutz(wo + (urteil ? "auf" : ""));

  useEffect(() => { if (!urteil) feld.current?.focus(); }, [wo, Boolean(urteil)]);

  const aufloesen = (u) => {
    seit.current = Date.now();
    setze({ urteil: u });
    if (u.status !== "selbst") werten(u.status !== "falsch", u.status);
  };
  const pruefen = () => {
    if (urteil) return;
    aufloesen(!getippt ? { status: "falsch", leer: true }
      : eigene ? eigene(eingabe, seiten.antwort)
        : urteilen(eingabe, seiten.antwort, { ...einstellungen, pflicht: pflichtFuer(karte, richtung) }));
  };
  const selbst = (richtig) => { werten(richtig, richtig ? "richtig" : "falsch"); weiter(); };

  const ablauf = useRef(null);
  ablauf.current = pruefen;
  useEffect(() => {
    if (!frist || urteil) return undefined;
    const t = setTimeout(() => ablauf.current(), frist);
    return () => clearTimeout(t);
  }, [wo, frist, Boolean(urteil)]);

  useTastatur({
    Enter: { auchBeimTippen: true, fn: (e) => {
      if (!urteil) pruefen();
      else if (urteil.status !== "selbst" && !e.repeat && Date.now() - seit.current >= ENTER_PAUSE) weiter();
    } },
  });

  const wenn = (fn) => (e) => { if (schutz.gilt(e)) fn(); };
  return (
    <Uebung {...rahmen} art={urteil ? "auf" : "schreibt"}
      menue={<>{rahmen.menue}<KartenPunkte karte={karte} seiten={seiten} sprachen={sprachen} auf={Boolean(urteil)} /></>}>
      {frist && !urteil && <div className="ueben-uhr" aria-hidden="true"><i key={wo} style={{ animationDuration: frist + "ms" }} /></div>}
      <main key={wo} className="abruf-mitte">
        <Frage seiten={seiten} lage={lage} herkunft={herkunft} auf={Boolean(urteil)} />
        {urteil && (
          <Loesung text={seiten.antwort} art={seiten.art} frage={seiten.frage} bild={seiten.antwortBild} pflicht={urteil.pflicht}
            eingabe={getippt && urteil.status !== "richtig" ? eingabe : null}
            urteil={urteil.status === "selbst" ? null
              : urteil.status === "falsch" && (urteil.leer || mild) ? { text: "So heißt es" }
                : { gut: urteil.status !== "falsch", text: URTEIL[urteil.status] }} />
        )}
        {!urteil && (
          <div className="abruf-rand">
            {s.anfang && <p className="abruf-hinweis">{schablone(seiten.antwort)}</p>}
            <div className="ueben-hilfen">
              <Hinweis text={karte.hint} wo={wo} />
              {mitAnfang && !s.anfang && seiten.antwort && !hatFormel(seiten.antwort) && (
                <button type="button" className="textknopf" onClick={() => { setze({ anfang: true }); feld.current?.focus(); }}>Anfangsbuchstaben</button>)}
            </div>
          </div>
        )}
      </main>
      <footer className="abruf-unten">
        {!urteil ? (
          <>
            <AntwortFeld feld={feld} wert={eingabe} setzen={(t) => setze({ eingabe: t })} platzhalter={platzhalter} />
            <Knopf art={getippt ? "voll breit" : "leer breit"} onClick={wenn(pruefen)}>{getippt ? "Prüfen" : weissNicht}</Knopf>
          </>
        ) : urteil.status === "selbst" ? <SelbstUrteil key={wo} aufGewusst={() => selbst(true)} aufNicht={() => selbst(false)} />
          : (
            <>
              <Knopf art="voll breit" onClick={wenn(weiter)}>Weiter</Knopf>
              {dochRichtig && urteil.status === "falsch" && getippt && <button type="button" className="abruf-leise" onClick={wenn(dochRichtig)}>War doch richtig</button>}
            </>
          )}
      </footer>
    </Uebung>
  );
}
