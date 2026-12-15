/*
 * Auswertung (#/auswertung, 3.12.2026): zwei Fragen an die eigene Historie.
 *
 * 1. Wirken die Maßnahmen der Recherche? (core/wirkung.js)
 * 2. Passt der Planer zu mir? (core/optimierer.js)
 *
 * Beides liest nur. Übernommen wird ein angepasster Planer erst auf
 * ausdrücklichen Knopfdruck, und er lässt sich jederzeit zurücknehmen.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { zurueck as zurueckNach } from "../App.jsx";
import { Knopf, ZurueckKnopf } from "./basis.jsx";
import { bestaetigen } from "./Rueckfragen.jsx";
import { wirkungAuswerten, URTEIL_TEXT, MINDESTENS } from "../core/wirkung.js";
import { optimieren, ergebnisInWorten, MINDEST_WIEDERHOLUNGEN, folgenAusReviews, wiederholungen } from "../core/optimierer.js";
import { datumKurz } from "../core/util.js";

const prozent = (x) => (x === null || x === undefined ? "—" : Math.round(x * 100) + " %");
const komma = (x, n = 1) => (x === null || x === undefined ? "—" : x.toFixed(n).replace(".", ","));

/* Ein Urteil als Marke, damit es nicht mit den Zahlen in eine Zeile fließt. */
const URTEIL_MARKE = { besser: "gruen", schlechter: "rot", gleich: "gelb", "zu-wenig": "" };

/* Eine Seite des Vergleichs: groß der Anteil, klein woraus er stammt. */
function Wert({ titel, haupt, neben }) {
  return (
    <div className="wirk-wert">
      <div className="klein matt">{titel}</div>
      <div className="wirk-zahl mono">{haupt}</div>
      {neben && <div className="klein blass">{neben}</div>}
    </div>
  );
}

function Zeile({ z }) {
  const seite = (q) => (q && q.n ? { haupt: prozent(q.anteil), neben: q.k + " von " + q.n } : { haupt: "—", neben: "noch keine" });
  return (
    <div className="wirk-zeile">
      <div className="wirk-kopf">
        <span className="dehnen">{z.name}</span>
        <span className={"marke " + (URTEIL_MARKE[z.urteil] || "")}>{URTEIL_TEXT[z.urteil]}</span>
      </div>
      <div className="wirk-paar">
        <Wert titel="mit" {...seite(z.mit)} />
        <Wert titel="ohne" {...seite(z.ohne)} />
      </div>
    </div>
  );
}

/* Echte Abrufe je Tag: dieselbe Gestalt wie die Quoten darüber. */
function Tageslast({ titel = "Echte Abrufe je Tag", mit, ohne }) {
  const seite = (t) => (t && t.schnitt !== null && t.schnitt !== undefined
    ? { haupt: komma(t.schnitt), neben: "Schwankung " + komma(t.schwankung, 2) }
    : { haupt: "—", neben: "noch keine" });
  return (
    <div className="wirk-zeile">
      <div className="wirk-kopf"><span className="dehnen">{titel}</span></div>
      <div className="wirk-paar">
        <Wert titel="mit" {...seite(mit)} />
        <Wert titel="ohne" {...seite(ohne)} />
      </div>
    </div>
  );
}

function Wirkung() {
  const { reviews, einstellungen } = useDaten();
  const a = useMemo(() => wirkungAuswerten(reviews, einstellungen), [reviews, einstellungen]);

  return (
    <section className="unten-32">
      <h2 className="unten-4">Wirken die Maßnahmen?</h2>
      <p className="klein matt erklaerung oben-0 unten-16">
        Verglichen werden echte Abrufe, in denen eine Maßnahme galt, mit denen ohne sie. Ein Urteil
        gibt es ab {MINDESTENS} Antworten je Seite; „wirkt“ heißt, die Bereiche, in denen die wahren
        Werte mit 95 % liegen, überschneiden sich nicht. Das ist ein Vorher-Nachher-Vergleich: Klausurzeit
        und reifende Karten ändern die Zahlen mit.
      </p>

      <div className="zahl-kachel unten-16">
        <h3 className="unten-8">Alle Maßnahmen zusammen</h3>
        {a.gesamt.zeilen.map((z) => <Zeile key={z.name} z={z} />)}
        <Tageslast mit={a.gesamt.tag.mit} ohne={a.gesamt.tag.ohne} />
      </div>

      {a.massnahmen.map((m) => (
        <div key={m.id} className="zahl-kachel unten-12">
          <div className="wirk-titel unten-8">
            <h3>{m.titel}</h3>
            <span className="klein blass">{m.seit ? "seit " + datumKurz(m.seit) : "aus"}</span>
          </div>
          {m.zeilen.map((z) => <Zeile key={z.name} z={z} />)}
          {m.zusatz?.kernpunkte && (
            <div className="klein unten-8">
              <span className="matt">Vorbelegung: </span>
              {m.zusatz.kernpunkte.n
                ? `${m.zusatz.kernpunkte.gleich} stehen gelassen, ${m.zusatz.kernpunkte.hoeher} höher, ${m.zusatz.kernpunkte.tiefer} tiefer gewählt`
                : "noch keine Karte mit Kernpunkten abgerufen"}
            </div>
          )}
          {m.zusatz?.bruecke && (
            <div className="klein unten-8">
              <span className="matt">Brücke: </span>
              {m.zusatz.bruecke.angeboten} angeboten, {m.zusatz.bruecke.angenommen} angenommen
            </div>
          )}
          {m.zusatz?.tag && (
            <Tageslast titel="Tageslast" mit={m.zusatz.tag.mit} ohne={m.zusatz.tag.ohne} />
          )}
          {m.hinweis && <p className="klein matt erklaerung oben-4" style={{ marginBottom: 0 }}>{m.hinweis}</p>}
        </div>
      ))}
    </section>
  );
}

function Planer() {
  const { reviews, einstellungen, setzeEinstellung } = useDaten();
  const [laeuft, setLaeuft] = useState(false);
  const [anteil, setAnteil] = useState(0);
  const [ergebnis, setErgebnis] = useState(null);
  const vorhanden = useMemo(() => wiederholungen(folgenAusReviews(reviews)), [reviews]);
  const eigen = einstellungen.planerParameter;

  const rechnen = async () => {
    setLaeuft(true); setAnteil(0); setErgebnis(null);
    try {
      setErgebnis(await optimieren(reviews, { fortschritt: setAnteil }));
    } finally {
      setLaeuft(false);
    }
  };

  const uebernehmen = async () => {
    const ok = await bestaetigen({
      titel: "Angepassten Planer übernehmen?",
      text: "Ab der nächsten Bewertung plant Anchor jede Karte mit deinen Parametern. Bisherige Termine bleiben, bis die Karte wieder drankommt. Zurück zu den Vorgaben geht jederzeit.",
      ja: "Übernehmen",
    });
    if (!ok) return;
    await setzeEinstellung("planerParameter", {
      w: ergebnis.w, seit: Date.now(), wiederholungen: ergebnis.wiederholungen,
      verlustVorher: ergebnis.vorher.pruefen.verlust, verlustNachher: ergebnis.nachher.pruefen.verlust,
    });
    setErgebnis(null);
  };

  const zuruecksetzen = async () => {
    const ok = await bestaetigen({
      titel: "Zurück zu den Vorgaben?",
      text: "Anchor plant dann wieder mit den allgemeinen Parametern von FSRS.",
      ja: "Zurücksetzen",
    });
    if (ok) await setzeEinstellung("planerParameter", null);
  };

  return (
    <section className="unten-32">
      <h2 className="unten-4">Passt der Planer zu dir?</h2>
      <p className="klein matt erklaerung oben-0 unten-16">
        FSRS rechnet mit Vorgaben aus Millionen fremder Wiederholungen. Aus deinen eigenen lässt sich
        ablesen, wie schnell du vergisst. Gerechnet wird an vier Fünfteln deiner Abfragen, geprüft am
        Rest. Nur wenn es dort besser vorhersagt, wird es empfohlen.
      </p>

      <div className="zahl-kachel">
        <div className="klein unten-8">
          <span className="matt">Es plant gerade: </span>
          {eigen ? <>dein angepasster Planer, seit {datumKurz(eigen.seit)}</> : "die Vorgabe von FSRS"}
        </div>
        <div className="klein unten-12">
          <span className="matt">Wiederholungen an späteren Tagen: </span>
          <span className="mono">{vorhanden}</span>
          {vorhanden < MINDEST_WIEDERHOLUNGEN && <span className="blass"> von {MINDEST_WIEDERHOLUNGEN} nötigen</span>}
        </div>

        {laeuft && (
          <div className="unten-12">
            <div className="balken" style={{ height: 8 }}><span style={{ width: Math.round(anteil * 100) + "%" }} /></div>
            <div className="klein matt oben-4">Rechne … das dauert einige Sekunden.</div>
          </div>
        )}

        {ergebnis && (
          <div className="unten-12">
            <p className="oben-0">{ergebnisInWorten(ergebnis)}</p>
            {ergebnis.genug && (
              <div className="klein mono matt">
                Vorhersagefehler an der Prüfmenge ({ergebnis.nachher.pruefen.n}):
                {" "}{komma(ergebnis.vorher.pruefen.rmse * 100)} % → {komma(ergebnis.nachher.pruefen.rmse * 100)} %
              </div>
            )}
          </div>
        )}

        <div className="reihe umbruch" style={{ gap: "var(--a-2)" }}>
          <Knopf art={ergebnis?.empfohlen ? "" : "voll"} disabled={laeuft || vorhanden < MINDEST_WIEDERHOLUNGEN}
            onClick={rechnen}>{ergebnis ? "Noch einmal rechnen" : "Anpassen ausrechnen"}</Knopf>
          {ergebnis?.empfohlen && <Knopf art="voll" onClick={uebernehmen}>Übernehmen</Knopf>}
          {eigen && <Knopf onClick={zuruecksetzen}>Zurück zu den Vorgaben</Knopf>}
        </div>
      </div>
    </section>
  );
}

export default function Auswertung() {
  return (
    <div className="mitte" style={{ maxWidth: 820 }}>
      <div className="kopfzeile"><ZurueckKnopf onClick={() => zurueckNach("/start")} /><h1>Auswertung</h1></div>
      <Wirkung />
      <Planer />
    </div>
  );
}
