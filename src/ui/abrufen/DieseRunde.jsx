/*
 * Alle Bewertungen einer Runde. Jede lässt sich ändern, solange die Karte in
 * ihr danach nicht noch einmal drankam: Sie wird zur selben Zeit neu verbucht.
 * Die Reihenfolge der Runde bleibt.
 */

import React, { useState } from "react";
import { NOTEN, NOTEN_NAMEN } from "../../core/fsrs.js";
import { ohneLeicht } from "../../core/kernpunkte.js";
import { kalibrierung, kalibrierungInWorten } from "../../core/kalibrierung.js";
import { ersterVersuch, zusammenfassung } from "../../core/wiedervorlage.js";
import Formel from "../Formel.jsx";
import { Dialog, Knopf, Pillen } from "../basis.jsx";

const grossAnfang = (t) => t.charAt(0).toUpperCase() + t.slice(1).replace(/\.$/, "");

export default function DieseRunde({ r, aufSchliessen, bearbeiten = null }) {
  const { lauf } = r;
  const [offen, setOffen] = useState(null);
  /* Bei welcher Zeile gerade nach „Leicht“ gefragt wurde, obwohl es nicht geht. */
  const [gefragt, setGefragt] = useState(null);
  const erste = lauf.ergebnisse.filter(ersterVersuch);
  const gewusst = erste.filter((e) => e.note >= NOTEN.GUT).length;
  const gefuehl = kalibrierung(erste.map((e) => ({ flag: e.zuSchnell ? "implausible" : "normal", konfidenz: e.konfidenz, bewertung: e.note })));
  const problem = lauf.wv ? zusammenfassung(lauf.wv, (s) => s).problem.map((s) => lauf.aufgaben.find((a) => a.schluessel === s)).filter(Boolean) : [];
  return (
    <Dialog titel="Diese Runde" aufSchliessen={aufSchliessen}>
      <p className="neben unten-16">{gewusst} von {erste.length} gleich gewusst.
        {lauf.fertig && gefuehl.gesamt > 0 && " " + grossAnfang(kalibrierungInWorten(gefuehl)) + "."}</p>
      {bearbeiten && problem.map((a) => (
        <div key={a.schluessel} className="listenzeile">
          <span className="dehnen"><span className="zeile-name"><Formel text={a.karte.term} /></span>
            <span className="zeile-unter">Viermal falsch. Umformulieren oder teilen hilft oft.</span></span>
          <Knopf art="klein" onClick={() => bearbeiten(a.karte)}>Bearbeiten</Knopf>
        </div>
      ))}
      {lauf.ergebnisse.map((e, i) => {
        const weil = e.verbucht && r.festWeil(e), fest = !e.verbucht || Boolean(weil);
        const keinLeicht = ohneLeicht(e.kernpunkte?.anzahl || 0, e.kernpunkte?.abgehakt || 0, e.mitHinweis);
        const setzen = (n) => { const geht = n !== NOTEN.LEICHT || !keinLeicht; setGefragt(geht ? null : i); if (geht) r.bewertungAendern(e, n); };
        const unter = [e.zuSchnell && "Zu schnell, zählt nicht.", weil].filter(Boolean).join(" ");
        return (
          <div key={i} className="runden-zeile">
            <button type="button" className="listenzeile" disabled={fest} aria-expanded={offen === i} onClick={() => { setGefragt(null); setOffen(offen === i ? null : i); }}>
              <span className="dehnen"><span className="zeile-name"><Formel text={e.frage || "Karte " + (i + 1)} /></span>
                {unter && <span className="zeile-unter">{unter}</span>}</span>
              <span className="zeile-wert">{NOTEN_NAMEN[e.note]}</span>
            </button>
            {offen === i && !fest && (
              <>
                <Pillen label="Bewertung ändern" className="unten-16" gesperrt={r.aendert} wert={e.note} setzen={setzen}
                  wahl={[1, 2, 3, 4].map((n) => ({ wert: n, name: NOTEN_NAMEN[n], blass: n === NOTEN.LEICHT && Boolean(keinLeicht) }))} />
                {gefragt === i && keinLeicht && <p className="neben unten-16" role="status">{keinLeicht}.</p>}
                {e.zuSchnell && <Knopf art="klein" className="unten-16" disabled={r.aendert} onClick={() => r.dochZaehlen(e.zeit)}>Doch zählen</Knopf>}
              </>
            )}
          </div>
        );
      })}
    </Dialog>
  );
}
