/* Die Teile von „Einschätzung“, am Telefon und am PC dieselben. */

import React, { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { BEHALTEN_AB, abstandName, behalten, behaltenText } from "../../core/rueckblick.js";
import { HilfeLink, Pillen, Zeile } from "../basis.jsx";
import Faeden from "../Faeden.jsx";

const STUFEN = ["Sicher", "Unsicher", "Keine\nAhnung"];
export const prozent = (x) => Math.round(x * 100) + " %";

export const Teil = ({ e, setWahl }) => (e.beide
  ? <Pillen label="Welche Einschätzungen" wert={e.teil} setzen={setWahl} wahl={[{ wert: "danach", name: "Nach dem Antworten" }, { wert: "davor", name: "Davor" }]} /> : null);

/** `textOben`: am PC, damit die Linien neben „Was du behältst“ auf derselben Höhe beginnen. */
export function JeEinschaetzung({ e, textOben = false }) {
  const text = <p className={"neben" + (textOben ? "" : " oben-16")}>Gut ist, wenn Sicher tief hängt und Keine Ahnung kaum. <HilfeLink frage="einschaetzung" titel="Was die Einschätzung misst" /></p>;
  return (
    <>
      {textOben && text}
      <Faeden label="Gewusst je Einschätzung" werte={STUFEN.map((name, i) => ({ name, anteil: e.stufen[i + 1].quote, stark: i === 0 }))} />
      {!textOben && text}
    </>
  );
}

export const Entwicklung = ({ e }) => (e.entwicklung ? (
  <section>
    <h2>Wie es sich entwickelt</h2>
    <Zeile name="Letzte 30 Tage" wert={prozent(e.entwicklung.jetzt)} />
    <Zeile name="Davor" wert={prozent(e.entwicklung.frueher)} />
  </section>) : null);

export const Gezaehlt = ({ e }) => (
  <section>
    <h2>Was gezählt wird</h2>
    <Zeile name="Abrufe mit Einschätzung" wert={e.gesamt} />
    <Zeile name="Nur geübt" unter="ohne Wirkung auf den Plan" wert={e.geuebt} />
    <Zeile name="Durchgeklickt" unter="zu schnell, um gelesen zu sein" wert={e.durchgeklickt} />
  </section>
);

export function Behalten() {
  const { reviews } = useDaten();
  const kurve = useMemo(() => behalten(reviews), [reviews]);
  return (
    <section>
      <h2>Was du behältst</h2>
      <p className="neben">{behaltenText(kurve)} <HilfeLink frage="behalten" titel="Was du behältst" /></p>
      {kurve.length > 0 && (
        <>
          <Faeden label="Gewusst nach" klasse={kurve.length > 4 ? "viele" : ""}
            werte={kurve.map((k) => ({ name: abstandName(k.tage).kurz.replace(" ", "\n"), anteil: k.quote, unter: "aus " + k.gesamt.toLocaleString("de-DE") }))} />
          <p className="neben klein oben-16">Darunter steht, aus wie vielen Abfragen der Wert kommt. Abstände mit weniger als {BEHALTEN_AB} fehlen.</p>
        </>)}
    </section>
  );
}
