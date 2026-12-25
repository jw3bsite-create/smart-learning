/* Einschätzung: ob es stimmt, wenn du „sicher“ sagst, und wie lange du behältst. */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { BEHALTEN_AB, abstandName, behalten, behaltenText, einschaetzung, gefuehlText } from "../../core/rueckblick.js";
import { gehe } from "../wege.js";
import { FachPunkt, HilfeLink, Knopf, Leer, Pillen, Zeile } from "../basis.jsx";
import Seite from "../Seite.jsx";
import Faeden from "../Faeden.jsx";

const STUFEN = ["Sicher", "Unsicher", "Keine\nAhnung"];
const prozent = (x) => Math.round(x * 100) + " %";

function Behalten() {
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

export default function Einschaetzung() {
  const { reviews, faecher } = useDaten();
  const [wahl, setWahl] = useState(null);
  const e = useMemo(() => einschaetzung(reviews, { wahl }), [reviews, wahl]);
  const jeFach = faecher.map((f) => ({ f, k: e.jeFach.find((x) => x.id === f.id) })).filter((x) => x.k);

  if (!e.gesamt) {
    return (
      <Seite titel="Einschätzung" zurueck="/mehr" gross className="rueckblick">
        <Leer titel="Noch nichts zu messen" text="Beim Abrufen sagst du, wie sicher du dir bist. Nach ein paar Karten siehst du hier, ob dein Gefühl stimmt.">
          <Knopf art="voll breit" onClick={() => gehe("/abrufen")}>Abrufen</Knopf>
        </Leer>
      </Seite>
    );
  }
  return (
    <Seite titel="Einschätzung" zurueck="/mehr" gross className="rueckblick spalten">
      <div className="spalte-links">
        <section>
          {e.beide && <Pillen label="Welche Einschätzungen" wert={e.teil} setzen={setWahl} wahl={[{ wert: "danach", name: "Nach dem Antworten" }, { wert: "davor", name: "Davor" }]} />}
          <h2 className="nur-vorlesen">Wie oft du es wusstest</h2>
          <p className="rueck-zahl">{e.treffer === null ? "–" : prozent(e.treffer)}</p>
          <p>{e.treffer === null ? "" : "So oft stimmt es, wenn du „sicher“ sagst. "}{gefuehlText(e.treffer)}</p>
          <Faeden label="Gewusst je Einschätzung" werte={STUFEN.map((name, i) => ({ name, anteil: e.stufen[i + 1].quote, stark: i === 0 }))} />
          <p className="neben oben-16">Gut ist, wenn Sicher tief hängt und Keine Ahnung kaum. <HilfeLink frage="einschaetzung" titel="Was die Einschätzung misst" /></p>
        </section>
        {e.entwicklung && (
          <section>
            <h2>Wie es sich entwickelt</h2>
            <Zeile name="Letzte 30 Tage" wert={prozent(e.entwicklung.jetzt)} />
            <Zeile name="Davor" wert={prozent(e.entwicklung.frueher)} />
          </section>)}
      </div>
      <div className="spalte-rechts">
        {jeFach.length > 0 && (
          <section>
            <h2>Je Fach</h2>
            {jeFach.map(({ f, k }) => <Zeile key={f.id} vorn={<FachPunkt farbe={f.farbe} />} name={f.name} unter={k.sicher + "-mal sicher"} wert={prozent(k.treffer)} onClick={() => gehe("/fach/" + f.id)} />)}
          </section>)}
        <Behalten />
        <section>
          <h2>Was gezählt wird</h2>
          <Zeile name="Abrufe mit Einschätzung" wert={e.gesamt} />
          <Zeile name="Nur geübt" unter="ohne Wirkung auf den Plan" wert={e.geuebt} />
          <Zeile name="Durchgeklickt" unter="zu schnell, um gelesen zu sein" wert={e.durchgeklickt} />
        </section>
      </div>
    </Seite>
  );
}
