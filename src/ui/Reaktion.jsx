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
  aufgabeDesTages, anzeigeTeile, koeffizientenLesen, pruefeGleichung, gleicheFormel, hinweise, loesungsweg, namenZeigen,
  STUFEN, vorratFuer,
} from "../core/reaktionen.js";
import { useDaten } from "../core/store.jsx";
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

/*
 * Die Schwierigkeit (Wunsch des Nutzers, 3.12.2026) gilt je Gerät, steht in
 * den Einstellungen und wird hier gewählt. Ein Wechsel baut die Aufgabe neu
 * auf (`key`), sonst blieben Felder der vorigen Gleichung stehen.
 */
export default function ReaktionDesTages() {
  const { einstellungen, setzeEinstellung } = useDaten();
  const schwierigkeit = STUFEN.some((s) => s.id === einstellungen.reaktionStufe) ? einstellungen.reaktionStufe : "alle";
  return <Reaktion key={schwierigkeit} schwierigkeit={schwierigkeit} waehlen={(id) => setzeEinstellung("reaktionStufe", id)} />;
}

function Reaktion({ schwierigkeit, waehlen }) {
  const vorrat = useMemo(() => vorratFuer(schwierigkeit), [schwierigkeit]);
  const [versatz, setVersatz] = useState(0);
  const aufgabe = useMemo(() => aufgabeDesTages(Date.now(), versatz, vorrat), [versatz, vorrat]);
  const anzahl = aufgabe.links.length + aufgabe.rechts.length;
  const fehltStelle = aufgabe.fehlt === undefined ? -1 : aufgabe.links.length + aufgabe.fehlt;

  const [zahlen, setZahlen] = useState(() => Array(anzahl).fill(""));
  const [formel, setFormel] = useState("");
  const [ergebnis, setErgebnis] = useState(null);
  const [loesungZeigen, setLoesungZeigen] = useState(false);
  const [stufe, setStufe] = useState(0);              // wie viele Hinweise offen sind
  const tipps = useMemo(() => hinweise(aufgabe), [aufgabe]);
  const [geloest, setGeloest] = useState(() => geloestHeute());

  const fertig = geloest.includes(aufgabe.id);
  const namen = namenZeigen(aufgabe, fertig || loesungZeigen || ergebnis?.status === "ausgeglichen");

  const neu = (schritt) => {
    const naechste = aufgabeDesTages(Date.now(), versatz + schritt, vorrat);
    setVersatz((v) => v + schritt);
    setZahlen(Array(naechste.links.length + naechste.rechts.length).fill(""));
    setFormel(""); setErgebnis(null); setLoesungZeigen(false); setStufe(0);
  };

  const pruefen = () => {
    const koeff = koeffizientenLesen(zahlen);
    if (koeff.some((k) => k === null)) {
      setErgebnis({ status: "zahl" });
      return;
    }
    if (fehltStelle >= 0 && !gleicheFormel(formel, aufgabe.rechts[aufgabe.fehlt])) {
      setErgebnis({ status: "formel" });
      return;
    }
    const e = pruefeGleichung(aufgabe.links, aufgabe.rechts, koeff);
    setErgebnis(e);
    if (e.status === "ausgeglichen") {
      alsGeloestMerken(aufgabe.id);
      setGeloest(geloestHeute());
    }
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
      <div className="reihe" style={{ gap: "var(--a-3)" }}>
        <Sinnbild name="schreiben" ton="gruen" />
        <strong className="dehnen">{versatz === 0 ? "Reaktionsgleichung des Tages" : "Noch eine Gleichung"}</strong>
        {fertig && <span className="marke gruen"><Symbol name="haken" groesse={12} /> gelöst</span>}
      </div>
      <div className="reaktion-stufen oben-8" role="group" aria-label="Schwierigkeit">
        {STUFEN.map((s) => (
          <button key={s.id} type="button" aria-pressed={schwierigkeit === s.id}
            className={"knopf klein" + (schwierigkeit === s.id ? " voll" : "")}
            onClick={() => waehlen(s.id)}>{s.name}</button>
        ))}
      </div>
      <p className="klein matt oben-4 unten-8 erklaerung">
        {fehltStelle >= 0 ? "Ergänze das fehlende Teilchen und gleiche aus." : "Gleiche aus."}
        {" "}Leeres Feld zählt als 1.
      </p>

      {aufgabe.titel && <div className="reaktion-titel unten-4">{aufgabe.titel}</div>}
      <div className="reaktion-gleichung">
        {seite(aufgabe.links, 0)}
        <span className="reaktion-pfeil" aria-label="ergibt">→</span>
        {seite(aufgabe.rechts, aufgabe.links.length)}
      </div>
      {/* Was reagiert und was entsteht, in Worten (Wunsch des Nutzers,
          3.12.2026). Fehlt ein Teilchen, bleibt sein Name ein „?“, bis
          gelöst oder aufgegeben ist. */}
      {namen && (
        <div className="reaktion-namen klein matt oben-4">
          {namen.slice(0, aufgabe.links.length).map((n) => n ?? "?").join(" + ")}
          {" → "}
          {namen.slice(aufgabe.links.length).map((n) => n ?? "?").join(" + ")}
        </div>
      )}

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

      {/* Hinweise, einer nach dem anderen (Wunsch des Nutzers, 1.12.2026). */}
      {stufe > 0 && (
        <ol className="reaktion-hinweise klein oben-8">
          {tipps.slice(0, stufe).map((t, i) => <li key={i}>{t}</li>)}
        </ol>
      )}

      <div className="reihe oben-12" style={{ gap: "var(--a-2)", flexWrap: "wrap" }}>
        {!loesungZeigen && !(ergebnis?.status === "ausgeglichen") && (
          <Knopf art="voll klein" onClick={pruefen}>Prüfen</Knopf>
        )}
        {!loesungZeigen && ergebnis?.status !== "ausgeglichen" && stufe < tipps.length && (
          <Knopf art="klein" onClick={() => setStufe((n) => n + 1)}>
            Hinweis{stufe > 0 ? " " + (stufe + 1) + " von " + tipps.length : ""}</Knopf>
        )}
        {!loesungZeigen && ergebnis?.status !== "ausgeglichen" && (
          <Knopf art="klein leer" onClick={() => setLoesungZeigen(true)}>Ich komme nicht drauf</Knopf>
        )}
        {(fertig || loesungZeigen) && (
          <Knopf art="klein" symbol="weiter" onClick={() => neu(1)}>Noch eine</Knopf>
        )}
      </div>

      {/* Zum Ausklappen: wie man ausgleicht, und, sobald gelöst oder
          aufgegeben, der Lösungsweg dieser Gleichung je Element. */}
      <details className="reaktion-erklaerung oben-12" open={loesungZeigen || undefined}>
        <summary className="klein">Erklärung</summary>
        <ol className="klein oben-8">
          <li>Schreib auf, wie viele Atome jeder Sorte links und rechts stehen.</li>
          <li>Ändere nur die großen Zahlen vor den Teilchen. Die kleinen Zahlen gehören zur Formel; änderst du sie, wird ein anderer Stoff daraus.</li>
          <li>Fang mit dem Element an, das in den wenigsten Stoffen steckt, und gleiche Sauerstoff und Wasserstoff zuletzt aus.</li>
          <li>Geht es mit halben Zahlen auf, verdopple alles. Am Ende die kleinsten ganzen Zahlen nehmen.</li>
          <li>Bei Ionen muss auch die Summe der Ladungen links und rechts gleich sein.</li>
        </ol>
        {(fertig || loesungZeigen) && (
          <div className="oben-8">
            {aufgabe.erklaerung && <p className="klein unten-8">{aufgabe.erklaerung}</p>}
            <div className="klein matt unten-4">So geht diese Gleichung auf:</div>
            <table className="reaktion-weg klein">
              <tbody>
                {loesungsweg(aufgabe).map((z) => (
                  <tr key={z.element}>
                    <th>{z.element}</th>
                    <td>links {z.links}</td>
                    <td>rechts {z.rechts}</td>
                    <td className="mono">= {z.summe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}
