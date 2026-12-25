/* Was in den Übungen gleich ist: Frage, Feld, Auswahl, Lösung, eigenes Urteil. */

import React, { useEffect, useRef, useState } from "react";
import { hatFormel } from "../../core/formel.js";
import { useDaten } from "../../core/store.jsx";
import { sprich } from "../../core/speech.js";
import { ANTWORTFELD, useBreit } from "../bedienung.js";
import { Bild, Knopf, MenuePunkt, SymbolKnopf, useMerker, useTastatur } from "../basis.jsx";
import Formel from "../Formel.jsx";
import { AntwortText, FrageInhalt, LANGE_ANTWORT, langeFrage, Passend } from "../Frage.jsx";
import Antworten from "../Antworten.jsx";
import Zeichenleiste from "../Zeichenleiste.jsx";
import { UrteilZeichen } from "./Rahmen.jsx";

/** Die Frage in ihrem Platz. `auf`: Sie steht klein über der Lösung. */
export function Frage({ seiten, lage, herkunft = null, auf = false, children }) {
  const breit = useBreit();
  return (
    <Passend className={"abruf-frage" + (seiten.frageBild ? " bild" : "")} gross={breit ? 46 : auf ? 24 : 40} klein={auf ? 17 : 20} lang={langeFrage(breit, auf)}>
      {!auf && herkunft}
      {lage && !auf && <span className="neben abruf-lage">{lage}</span>}
      <FrageInhalt ganz teile={seiten} aufgedeckt={false} bild={{ vergroessern: true }} />
      {children}
    </Passend>
  );
}

/**
 * Die Lösung darunter: Urteil, die eigene Antwort, die richtige.
 * `urteil`: { gut, text } oder null, wenn der Mensch noch entscheidet; ohne
 * `gut` steht nur der Text da, ohne Haken oder Kreuz.
 */
export function Loesung({ urteil, eingabe, text, art, frage, bild, pflicht, children }) {
  const breit = useBreit();
  return (
    <Passend className="abruf-loesung" gross={breit ? 32 : 30} klein={19} lang={LANGE_ANTWORT}>
      {urteil && <p role="status" className={"ueben-urteil" + (urteil.gut === undefined ? " still" : urteil.gut ? "" : " falsch")}>{urteil.gut !== undefined && <UrteilZeichen gut={urteil.gut} />}{urteil.text}</p>}
      {eingabe && <p className="abruf-getippt neben">Deine Antwort: <Formel text={eingabe} /></p>}
      <AntwortText text={text} art={art} frage={frage} />
      {bild && <Bild kennung={bild} aufgedeckt vergroessern />}
      <Pflicht pflicht={pflicht} />
      {children}
    </Passend>
  );
}

/** Was bei Pflichtbegriffen genannt war und was fehlte. */
export function Pflicht({ pflicht }) {
  if (!pflicht) return null;
  return (
    <p className="abruf-zusatz">
      {pflicht.genannt.length > 0 && <span className="neben">Genannt: {pflicht.genannt.join(", ")}. </span>}
      {pflicht.fehlt.length > 0 && <span className="fehlt">Es fehlt: {pflicht.fehlt.join(", ")}.</span>}
    </p>
  );
}

/** Pflichtbegriffe gelten, wenn die Rückseite gefragt ist. */
export const pflichtFuer = (karte, richtung) => (richtung === "dt" ? null : karte?.pflicht || null);

/** Das Antwortfeld mit den Zeichen und Formeln daneben. */
export function AntwortFeld({ feld, wert, setzen, platzhalter = "Deine Antwort", name = "Deine Antwort", ohneZeichen = false }) {
  const [zeichen, setZeichen] = useMerker("abrufZeichen", false);
  return (
    <>
      <div className="abruf-feld">
        {hatFormel(wert) && <p className="abruf-vorschau"><Formel text={wert} /></p>}
        <input ref={feld} className="feld" value={wert} onChange={(e) => setzen(e.target.value)} {...ANTWORTFELD} aria-label={name} placeholder={platzhalter} />
        {!ohneZeichen && (
          <SymbolKnopf symbol="sigma" titel="Zeichen und Formeln" aria-pressed={zeichen}
            onMouseDown={(e) => e.preventDefault()} onClick={() => setZeichen(!zeichen)} />)}
      </div>
      {zeichen && !ohneZeichen && <Zeichenleiste feld={feld} />}
    </>
  );
}

/**
 * Antworten zum Wählen. `wahl`: [{ id, text, bild, richtig }]; `gezeigt` erst
 * nach der Antwort, dann stehen Haken und Kreuz an den Zeilen.
 */
export function Auswahl({ wahl, gewaehlt, gezeigt, waehlen, name = "Antworten", mitZiffern = true }) {
  const breit = useBreit();
  return (
    <div className={"auswahl" + (wahl.length === 2 ? " zwei" : "")} role="group" aria-label={name}>
      {wahl.map((m, i) => {
        const an = gewaehlt === m.id;
        const stand = gezeigt ? (m.richtig ? " richtig" : an ? " falsch" : " rest") : "";
        return (
          <button key={String(m.id)} type="button" className={"auswahl-zeile" + stand} aria-pressed={an} disabled={gezeigt} onClick={() => waehlen(m)}>
            <span className="dehnen"><Formel text={m.text} />{m.bild && <Bild kennung={m.bild} klasse="auswahl-bild" />}</span>
            {stand === " richtig" || stand === " falsch" ? <UrteilZeichen gut={m.richtig} /> : mitZiffern && breit && !gezeigt && <kbd aria-hidden="true">{i + 1}</kbd>}
          </button>
        );
      })}
    </div>
  );
}

/*
 * Lange Antworten bewertet der Mensch (core/text.js, `urteilen`). Enter heißt
 * „Gewusst“, aber erst nach einer kurzen Pause: Wer mit Enter abschickt und
 * gleich noch einmal drückt, hat die Lösung nicht gelesen.
 */
export const SELBST_ENTER_PAUSE = 500;

export function SelbstUrteil({ aufGewusst, aufNicht, mitEnter = true }) {
  const seit = useRef(Date.now());
  const fertig = useRef(false);
  const einmal = (fn) => () => { if (!fertig.current) { fertig.current = true; fn(); } };
  const gewusst = einmal(aufGewusst), nicht = einmal(aufNicht);
  useTastatur({
    Enter: { auchBeimTippen: true, fn: () => { if (Date.now() - seit.current >= SELBST_ENTER_PAUSE) gewusst(); } },
    1: nicht, 2: gewusst,
  }, mitEnter);
  return (
    <>
      <p className="ueben-frage-dazu">Stimmt das Wesentliche?</p>
      <Antworten label="Stimmt das Wesentliche?" waehlen={(wert) => (wert === "gewusst" ? gewusst() : nicht())}
        wahl={[{ wert: "nicht", inhalt: "Nicht gewusst" }, { wert: "gewusst", inhalt: "Gewusst" }]} />
    </>
  );
}

/** Der Hinweis einer Karte, erst auf Wunsch: Sonst liest man ihn mit, ehe man es selbst versucht hat. */
export function Hinweis({ text, wo }) {
  const [offen, setOffen] = useState(false);
  useEffect(() => { setOffen(false); }, [wo, text]);
  if (!text) return null;
  return offen ? <p className="abruf-hinweis"><Formel text={text} /></p>
    : <button type="button" className="textknopf" onClick={(e) => { e.stopPropagation(); setOffen(true); }}>Hinweis zeigen</button>;
}

/** Vorlesen und Markieren im Menü einer Übung. `seiten` und `sprachen` aus core/kartenseiten.js. */
export function KartenPunkte({ karte, seiten, sprachen, auf }) {
  const { karten, karteAendern, einstellungen } = useDaten();
  if (!karte) return null;
  /* Der Stern liest die Karte, wie sie jetzt im Bestand steht, nicht die Kopie in der Runde. */
  const markiert = Boolean((karten.find((k) => k.id === karte.id) || karte).starred);
  return (
    <>
      {seiten.frage && <MenuePunkt symbol="laut" onClick={() => sprich(seiten.frage, sprachen.frage, einstellungen.sprechTempo)}>Frage vorlesen</MenuePunkt>}
      {auf && seiten.antwort && <MenuePunkt symbol="laut" onClick={() => sprich(seiten.antwort, sprachen.antwort, einstellungen.sprechTempo)}>Lösung vorlesen</MenuePunkt>}
      <MenuePunkt symbol="stern" onClick={() => karteAendern(karte.id, { starred: !markiert })}>{markiert ? "Markierung entfernen" : "Markieren"}</MenuePunkt>
    </>
  );
}

/** Der Knopf nach der Antwort, darunter Platz für einen leisen Weg. */
export const Weiter = ({ tun, leise, name = "Weiter" }) => (
  <>
    <Knopf art="voll breit" onClick={tun}>{name}</Knopf>
    {leise}
  </>
);
