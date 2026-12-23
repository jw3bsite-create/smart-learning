/*
 * Auswertung: ob die Lernregeln bei dir wirken (core/wirkung.js) und ob der
 * Planer zu dir passt (core/optimierer.js).
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { MINDESTENS, URTEIL_TEXT, wirkungAuswerten } from "../../core/wirkung.js";
import { MINDEST_WIEDERHOLUNGEN, ergebnisInWorten, folgenAusReviews, optimieren, wiederholungen } from "../../core/optimierer.js";
import { datumKurz } from "../../core/util.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, HilfeLink, Knopf, Zeile } from "../basis.jsx";
import Seite from "../Seite.jsx";

const prozent = (x) => Math.round(x * 100) + " %";
const komma = (x, n = 1) => x.toFixed(n).replace(".", ",");
const gross = (text) => text[0].toUpperCase() + text.slice(1);

/* Ein Vergleich: links mit der Regel, rechts ohne sie. */
function Vergleich({ titel, urteil, mit, ohne }) {
  return (
    <div className="wirkung">
      <h3>{titel}</h3>
      {[["Mit", mit], ["Ohne", ohne]].map(([name, w]) => (
        <div key={name}><span className="neben">{name}</span><br /><strong>{w?.haupt ?? "–"}</strong><br /><span className="neben">{w?.neben ?? "noch keine"}</span></div>))}
      {urteil && <p>{gross(URTEIL_TEXT[urteil])}.</p>}
    </div>
  );
}
const quote = (q) => (q?.n ? { haupt: prozent(q.anteil), neben: q.k + " von " + q.n } : null);
const last = (t) => (t && t.schnitt !== null && t.schnitt !== undefined
  ? { haupt: komma(t.schnitt), neben: "Schwankung " + (t.schwankung === null || t.schwankung === undefined ? "–" : komma(t.schwankung, 2)) } : null);
const Quoten = ({ zeilen }) => zeilen.map((z) => <Vergleich key={z.name} titel={z.name} urteil={z.urteil} mit={quote(z.mit)} ohne={quote(z.ohne)} />);

function Regel({ m, aufSchliessen }) {
  const { kernpunkte, bruecke, tag } = m.zusatz || {};
  return (
    <Dialog titel={m.titel} aufSchliessen={aufSchliessen}>
      <p className="neben unten-24">{m.seit ? "Gilt seit " + datumKurz(m.seit) + "." : "Ausgeschaltet."}</p>
      <Quoten zeilen={m.zeilen} />
      {tag && <Vergleich titel="Abrufe je Tag" mit={last(tag.mit)} ohne={last(tag.ohne)} />}
      {kernpunkte && <p className="unten-16">{kernpunkte.n
        ? "Den Vorschlag aus den Kernpunkten hast du " + kernpunkte.gleich + "-mal stehen gelassen, " + kernpunkte.hoeher + "-mal höher und " + kernpunkte.tiefer + "-mal tiefer bewertet."
        : "Du hast noch keine Karte mit Kernpunkten abgerufen."}</p>}
      {bruecke && <p className="unten-16">Die Brücke wurde {bruecke.angeboten}-mal angeboten, angenommen hast du sie {bruecke.angenommen}-mal.</p>}
      {m.hinweis && <p className="neben">{m.hinweis}</p>}
    </Dialog>
  );
}

/* Kurz in der Liste: das erste Urteil, sonst nur, ob die Regel gilt. */
const kurz = (m) => (!m.seit ? "aus" : m.zeilen.length ? URTEIL_TEXT[m.zeilen[0].urteil] : "seit " + datumKurz(m.seit));

function Wirkung() {
  const { reviews, einstellungen } = useDaten();
  const a = useMemo(() => wirkungAuswerten(reviews, einstellungen), [reviews, einstellungen]);
  const [offen, setOffen] = useState(null);
  return (
    <section>
      <h2>Was dir hilft</h2>
      <p className="neben unten-24">Deine Abrufe mit den Lernregeln und ohne sie. Ein Urteil gibt es ab {MINDESTENS} Antworten je Seite. <HilfeLink frage="auswertung" titel="Wie verglichen wird" /></p>
      {a.gesamt.n.mit + a.gesamt.n.ohne > 0 ? (
        <>
          <Quoten zeilen={a.gesamt.zeilen} />
          <Vergleich titel="Abrufe je Tag" mit={last(a.gesamt.tag.mit)} ohne={last(a.gesamt.tag.ohne)} />
        </>
      ) : <p className="unten-24">Noch keine Abrufe.</p>}
      {a.massnahmen.map((m) => <Zeile key={m.id} name={m.titel} unter={kurz(m)} onClick={() => setOffen(m)} />)}
      {offen && <Regel m={offen} aufSchliessen={() => setOffen(null)} />}
    </section>
  );
}

function Planer() {
  const { reviews, einstellungen, setzeEinstellung } = useDaten();
  const [anteil, setAnteil] = useState(null);
  const [ergebnis, setErgebnis] = useState(null);
  const vorhanden = useMemo(() => wiederholungen(folgenAusReviews(reviews)), [reviews]);
  const eigen = einstellungen.planerParameter, laeuft = anteil !== null, reicht = vorhanden >= MINDEST_WIEDERHOLUNGEN;

  const rechnen = async () => {
    setAnteil(0); setErgebnis(null);
    try { setErgebnis(await optimieren(reviews, { fortschritt: setAnteil })); } finally { setAnteil(null); }
  };
  const uebernehmen = async () => {
    if (!await bestaetigen({ titel: "Angepassten Planer übernehmen?", ja: "Übernehmen",
      text: "Ab der nächsten Bewertung plant Anchor jede Karte nach deinem Vergessen. Bisherige Termine bleiben, bis die Karte wieder drankommt. Zurück geht jederzeit." })) return;
    await setzeEinstellung("planerParameter", {
      w: ergebnis.w, seit: Date.now(), wiederholungen: ergebnis.wiederholungen,
      verlustVorher: ergebnis.vorher.pruefen.verlust, verlustNachher: ergebnis.nachher.pruefen.verlust,
    });
    setErgebnis(null);
  };
  const zuruecksetzen = async () => {
    if (await bestaetigen({ titel: "Zurück zu den Vorgaben?", text: "Anchor plant dann wieder mit den allgemeinen Werten.", ja: "Zurücksetzen" })) await setzeEinstellung("planerParameter", null);
  };
  return (
    <section>
      <h2>Ob der Planer zu dir passt</h2>
      <p className="neben unten-16">Er rechnet mit Werten aus Millionen fremder Wiederholungen. Aus deinen eigenen lässt sich ablesen, wie schnell du vergisst. <HilfeLink frage="planer" titel="Wie der Planer angepasst wird" /></p>
      <Zeile name="Es plant" wert={eigen ? "angepasst seit " + datumKurz(eigen.seit) : "die Vorgabe"} />
      <Zeile name="Wiederholungen" unter="an späteren Tagen" wert={reicht ? vorhanden : vorhanden + " von " + MINDEST_WIEDERHOLUNGEN} />
      {laeuft && (
        <div className="oben-24" role="status">
          <span className="zielbalken" style={{ display: "block" }}><span style={{ width: Math.round(anteil * 100) + "%" }} /></span>
          <p className="neben oben-12">Rechnet, das dauert einige Sekunden.</p>
        </div>)}
      {ergebnis && (
        <div className="oben-24" role="status">
          <p>{ergebnisInWorten(ergebnis)}</p>
          {ergebnis.genug && <p className="neben oben-8">Fehler der Vorhersage an {ergebnis.nachher.pruefen.n} Abfragen, die nicht mitrechneten: vorher {komma(ergebnis.vorher.pruefen.rmse * 100)} %, nachher {komma(ergebnis.nachher.pruefen.rmse * 100)} %.</p>}
        </div>)}
      <div className="stapel-knoepfe oben-24">
        {ergebnis?.empfohlen && <Knopf art="voll breit" onClick={uebernehmen}>Übernehmen</Knopf>}
        <Knopf art="breit" disabled={laeuft || !reicht} onClick={rechnen}>{ergebnis ? "Noch einmal rechnen" : "Planer anpassen"}</Knopf>
        {eigen && <Knopf art="leer breit" onClick={zuruecksetzen}>Zurück zu den Vorgaben</Knopf>}
      </div>
    </section>
  );
}

export default function Auswertung() {
  return (
    <Seite titel="Auswertung" zurueck="/statistik" gross className="rueckblick spalten">
      <div className="spalte-links"><Wirkung /></div>
      <div className="spalte-rechts"><Planer /></div>
    </Seite>
  );
}
