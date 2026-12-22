/*
 * Das Ende einer Runde: Jede Karte hängt als Linie da, wo sie vorher stand,
 * und sinkt dorthin, wo sie jetzt steht (core/rundenende.js).
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { rundenLinien, rundenSatz, tageKurz, LINIEN_HOECHSTENS } from "../../core/rundenende.js";
import { mengenFuer } from "../../core/rundenwahl.js";
import { lernwoche } from "../../core/startseite.js";
import { useDaten } from "../../core/store.jsx";
import { Woche } from "../Lote.jsx";
import { Mengen } from "../RundenBlatt.jsx";
import KarteBearbeiten from "../KarteBearbeiten.jsx";
import { Knopf, SymbolKnopf, useTastatur } from "../basis.jsx";
import DieseRunde from "./DieseRunde.jsx";
import Meldung from "./Meldung.jsx";
import WeiterMit from "./WeiterMit.jsx";

/** Erst danach gelten Tasten: Die letzte Bewertung kam oft selbst per Taste. */
const TASTEN_AB_MS = 700;
const SINKEN_AB_MS = 450;
/** Bis hierhin steht unter jeder Linie, wie lange die Karte hält. */
const BESCHRIFTET = 6;
/* Länge einer Linie, als Anteil der Fläche: nach den Maßen der Vorlage. */
const laenge = (tage) => 34 + 58 * Math.log2(1 + Math.max(0, tage));

export default function Ende({ r, aufSchliessen }) {
  const { zustaende, reviews, einstellungen } = useDaten();
  const { lauf, ausblick } = r;
  const alle = useMemo(() => rundenLinien(lauf.ergebnisse, zustaende), [lauf.ergebnisse, zustaende]);
  const linien = alle.length <= LINIEN_HOECHSTENS ? alle
    : Array.from({ length: LINIEN_HOECHSTENS }, (_, i) => alle[Math.floor((i * alle.length) / LINIEN_HOECHSTENS)]);
  const [gesunken, setGesunken] = useState(false);
  const seit = useRef(Date.now());
  useEffect(() => { const t = setTimeout(() => setGesunken(true), SINKEN_AB_MS); return () => clearTimeout(t); }, []);

  /* Der Strich von heute wächst erst jetzt, falls diese Runde ihn verdient hat. */
  const mindest = Number(einstellungen.mindesttagAbrufe) || undefined;
  const woche = useMemo(() => {
    const danach = lernwoche(reviews, { mindest });
    const davor = lernwoche(reviews.filter((x) => x.zeit < r.seit.current), { mindest });
    return gesunken ? danach : danach.map((t, i) => (t.heute ? davor[i] : t));
  }, [reviews, gesunken]);

  const [wahl, setWahl] = useState(false);
  const [fenster, setFenster] = useState(false);
  const [bearbeitet, setBearbeitet] = useState(null);
  const mengen = ausblick.offen ? mengenFuer(ausblick.offen) : [];
  const kannWeiter = !lauf.cram && !r.probe && (ausblick.offen > 0 || ausblick.neu > 0 || ausblick.vorziehen > 0);
  const weiter = () => (mengen.length === 1 ? r.nochEineRunde(mengen[0].id) : setWahl(true));
  const amEnde = (e) => !e.repeat && Date.now() - seit.current > TASTEN_AB_MS;
  useTastatur({
    Enter: { wenn: (e) => amEnde(e) && !wahl && !e.target?.closest?.("button"), fn: aufSchliessen },
    Escape: { wenn: amEnde, fn: () => (wahl ? setWahl(false) : aufSchliessen()) },
    z: r.rueckgaengig, Z: r.rueckgaengig,
    ...Object.fromEntries(mengen.map((m, i) => [String(i + 1), { wenn: (e) => amEnde(e) && wahl, fn: () => r.nochEineRunde(m.id) }])),
  });

  const uebung = r.uebungsRunde || lauf.ergebnisse.every((e) => e.flag !== "normal");
  const groesste = Math.max(446, ...linien.map((l) => laenge(Math.max(l.alt, l.neu))));
  const n = linien.length;
  const rand = n <= 5 ? 13.3 : 4.1;
  const einzeln = n <= BESCHRIFTET;
  return (
    <div className={"abruf-ende" + (gesunken ? " gesunken" : "")}>
      <div className={"fall" + (einzeln ? "" : " viele")} aria-hidden="true">
        {linien.map((l, i) => (
          <div key={l.schluessel} className="fall-linie" style={{
            left: (n === 1 ? 50 : rand + (i * (100 - 2 * rand)) / (n - 1)) + "%",
            "--h": laenge(gesunken ? l.neu : l.alt) / groesste, "--nach": i }}>
            <i /><b>{einzeln && <span>{tageKurz(l.neu)}</span>}</b>
          </div>
        ))}
      </div>
      <div className="fall-meldung"><Meldung r={r} umbauen={setBearbeitet} /></div>
      <SymbolKnopf symbol="mehr" titel="Diese Runde ansehen" onClick={() => setFenster(true)} />
      <main className="abruf-ende-text">
        <Woche tage={woche} />
        <h1>{uebung ? "Geschafft." : "Genug für heute."}</h1>
        <p>{wahl ? (ausblick.offen ? "Wie viele Karten noch?" : "Alles Fällige ist geschafft. Womit weiter?")
          : rundenSatz(alle, { offen: ausblick.offen, morgen: ausblick.morgen, uebung })}</p>
      </main>
      <footer className="abruf-unten">
        {wahl ? (
          <>
            {ausblick.offen ? <Mengen offen={ausblick.offen} waehlen={r.nochEineRunde} /> : <WeiterMit r={r} />}
            <button type="button" className="abruf-leise" onClick={() => setWahl(false)}>Doch nicht</button>
          </>
        ) : (
          <>
            <Knopf art="voll breit" onClick={aufSchliessen}>Fertig</Knopf>
            {kannWeiter && <button type="button" className="abruf-leise" onClick={weiter}>Noch eine Runde</button>}
          </>
        )}
      </footer>
      {fenster && <DieseRunde r={r} aufSchliessen={() => setFenster(false)} bearbeiten={(k) => { setFenster(false); setBearbeitet(k); }} />}
      {bearbeitet && <KarteBearbeiten karte={bearbeitet} aufSchliessen={() => setBearbeitet(null)} aufGespeichert={r.karteErneuert} />}
    </div>
  );
}
