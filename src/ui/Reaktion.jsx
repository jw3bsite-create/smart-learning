/*
 * Reaktionsgleichung des Tages (core/reaktionen.js, 01.12.2026).
 *
 * Vor jedem Teilchen ein freies Feld für die Zahl; bei manchen Aufgaben
 * fehlt ein Produkt und wird selbst eingetragen. Geprüft wird an der
 * Atom- und Ladungsbilanz. Steht auf der Startseite (nur mit einem Fach
 * Chemie) und im Fach Chemie.
 *
 * Verbucht nichts: Die Aufgabe ist keine Karte. Was heute gelöst wurde,
 * merkt sich das Gerät bis zum nächsten Lerntag.
 */

import React, { useMemo, useState } from "react";
import {
  aufgabeDesTages, anzeigeTeile, koeffizientenLesen, pruefeGleichung, gleicheFormel,
} from "../core/reaktionen.js";
import { tagesSchluessel } from "../core/util.js";
import { Knopf, Sinnbild, Symbol } from "./basis.jsx";
import { ANTWORTFELD } from "./bedienung.js";

const SPEICHER = "kk:reaktion";

function geloestHeute() {
  try {
    const roh = JSON.parse(localStorage.getItem(SPEICHER) || "null");
    return roh && roh.tag === tagesSchluessel() ? roh.ids || [] : [];
  } catch { return []; }
}

function alsGeloestMerken(id) {
  try {
    const ids = [...new Set([...geloestHeute(), id])];
    localStorage.setItem(SPEICHER, JSON.stringify({ tag: tagesSchluessel(), ids }));
  } catch { /* privates Fenster: dann eben nicht gemerkt */ }
}

/** Formel mit tiefen Indizes und hoher Ladung. */
export function FormelChemie({ formel }) {
  return (
    <span className="chemie-formel">
      {anzeigeTeile(formel).map((t, i) =>
        t.art === "tief" ? <sub key={i}>{t.text}</sub>
          : t.art === "hoch" ? <sup key={i}>{t.text}</sup>
            : <React.Fragment key={i}>{t.text}</React.Fragment>)}
    </span>
  );
}

export default function ReaktionDesTages() {
  const [versatz, setVersatz] = useState(0);
  const aufgabe = useMemo(() => aufgabeDesTages(Date.now(), versatz), [versatz]);
  const anzahl = aufgabe.links.length + aufgabe.rechts.length;
  const fehltStelle = aufgabe.fehlt === undefined ? -1 : aufgabe.links.length + aufgabe.fehlt;

  const [zahlen, setZahlen] = useState(() => Array(anzahl).fill(""));
  const [formel, setFormel] = useState("");
  const [ergebnis, setErgebnis] = useState(null);
  const [versuche, setVersuche] = useState(0);
  const [loesungZeigen, setLoesungZeigen] = useState(false);
  const [geloest, setGeloest] = useState(() => geloestHeute());

  const fertig = geloest.includes(aufgabe.id);

  const neu = (schritt) => {
    const naechste = aufgabeDesTages(Date.now(), versatz + schritt);
    setVersatz((v) => v + schritt);
    setZahlen(Array(naechste.links.length + naechste.rechts.length).fill(""));
    setFormel(""); setErgebnis(null); setVersuche(0); setLoesungZeigen(false);
  };

  const pruefen = () => {
    const koeff = koeffizientenLesen(zahlen);
    if (koeff.some((k) => k === null)) {
      setErgebnis({ status: "zahl" });
      return;
    }
    if (fehltStelle >= 0 && !gleicheFormel(formel, aufgabe.rechts[aufgabe.fehlt])) {
      setErgebnis({ status: "formel" });
      setVersuche((n) => n + 1);
      return;
    }
    const e = pruefeGleichung(aufgabe.links, aufgabe.rechts, koeff);
    setErgebnis(e);
    if (e.status === "ausgeglichen") {
      alsGeloestMerken(aufgabe.id);
      setGeloest(geloestHeute());
    } else setVersuche((n) => n + 1);
  };

  const zahlSetzen = (i, wert) => {
    setZahlen((alt) => alt.map((x, j) => (j === i ? wert.replace(/\D/g, "").slice(0, 2) : x)));
    setErgebnis(null);
  };
  const enter = (e) => { if (e.key === "Enter") { e.preventDefault(); pruefen(); } };

  const teilchen = (f, i) => (
    <span className="reaktion-teil" key={i}>
      <input className="feld reaktion-zahl" inputMode="numeric" aria-label={"Zahl vor " + (i === fehltStelle ? "dem fehlenden Teilchen" : f)}
        value={loesungZeigen ? String(aufgabe.loesung[i]) : zahlen[i]} readOnly={loesungZeigen}
        onChange={(e) => zahlSetzen(i, e.target.value)} onKeyDown={enter} {...ANTWORTFELD} />
      {i === fehltStelle && !loesungZeigen ? (
        <input className="feld reaktion-formel" placeholder="?" aria-label="Fehlendes Teilchen"
          value={formel} onChange={(e) => { setFormel(e.target.value); setErgebnis(null); }}
          onKeyDown={enter} {...ANTWORTFELD} />
      ) : <FormelChemie formel={f} />}
    </span>
  );

  const seite = (liste, ab) => liste.flatMap((f, j) => [
    j > 0 ? <span key={"p" + j} className="reaktion-plus" aria-hidden="true">+</span> : null,
    teilchen(f, ab + j),
  ]);

  const falscheBilanz = ergebnis?.bilanz?.filter((b) => b.links !== b.rechts) || [];

  return (
    <div className="kachel reaktion">
      <div className="reihe" style={{ gap: 10 }}>
        <Sinnbild name="schreiben" ton="gruen" />
        <strong className="dehnen">{versatz === 0 ? "Reaktionsgleichung des Tages" : "Noch eine Gleichung"}</strong>
        {fertig && <span className="marke gruen"><Symbol name="haken" groesse={12} /> gelöst</span>}
      </div>
      <p className="klein matt oben-4 unten-8 erklaerung">
        {fehltStelle >= 0 ? "Ergänze das fehlende Teilchen und gleiche aus." : "Gleiche aus."}
        {" "}Leeres Feld zählt als 1.
      </p>

      <div className="reaktion-gleichung">
        {seite(aufgabe.links, 0)}
        <span className="reaktion-pfeil" aria-label="ergibt">→</span>
        {seite(aufgabe.rechts, aufgabe.links.length)}
      </div>

      {ergebnis && (
        <div className={"klein oben-8 reaktion-urteil " + (ergebnis.status === "ausgeglichen" ? "gut"
          : ergebnis.status === "kuerzbar" ? "halb" : "schlecht")} role="status">
          {ergebnis.status === "ausgeglichen" && "Ausgeglichen."}
          {ergebnis.status === "kuerzbar" && "Ausgeglichen, aber noch nicht die kleinsten Zahlen."}
          {ergebnis.status === "zahl" && "Nur ganze Zahlen ab 1 (oder leer für 1)."}
          {ergebnis.status === "formel" && "Das fehlende Teilchen stimmt noch nicht."}
          {ergebnis.status === "unlesbar" && "Die Gleichung lässt sich nicht lesen."}
          {ergebnis.status === "ungleich" && (
            <>Noch nicht ausgeglichen
              {falscheBilanz.length > 0 && ": " + falscheBilanz.map((b) =>
                b.element + " links " + b.links + ", rechts " + b.rechts).join(" · ")}
              {ergebnis.ladung.links !== ergebnis.ladung.rechts
                && " · Ladung links " + ergebnis.ladung.links + ", rechts " + ergebnis.ladung.rechts}
            </>
          )}
        </div>
      )}

      <div className="reihe oben-12" style={{ gap: 8, flexWrap: "wrap" }}>
        {!loesungZeigen && !(ergebnis?.status === "ausgeglichen") && (
          <Knopf art="voll klein" onClick={pruefen}>Prüfen</Knopf>
        )}
        {/* Die Lösung erst nach zwei Versuchen: Erst grübeln, dann nachsehen. */}
        {!loesungZeigen && versuche >= 2 && ergebnis?.status !== "ausgeglichen" && (
          <Knopf art="klein" onClick={() => setLoesungZeigen(true)}>Lösung zeigen</Knopf>
        )}
        {(fertig || loesungZeigen) && (
          <Knopf art="klein" symbol="weiter" onClick={() => neu(1)}>Noch eine</Knopf>
        )}
      </div>
    </div>
  );
}
