/* Einschätzung: ob es stimmt, wenn du „sicher“ sagst, und wie lange du behältst. */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { einschaetzung, gefuehlText } from "../../core/rueckblick.js";
import { gehe } from "../wege.js";
import { useBreit } from "../bedienung.js";
import { FachPunkt, Knopf, Leer, Zeile } from "../basis.jsx";
import Seite from "../Seite.jsx";
import EinschaetzungAmPC from "./EinschaetzungAmPC.jsx";
import { Behalten, Entwicklung, Gezaehlt, JeEinschaetzung, Teil, prozent } from "./Gefuehl.jsx";

export default function Einschaetzung() {
  const { reviews, faecher } = useDaten();
  const [wahl, setWahl] = useState(null);
  const amPC = useBreit();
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
  if (amPC) return <EinschaetzungAmPC e={e} faecher={faecher} setWahl={setWahl} />;
  return (
    <Seite titel="Einschätzung" zurueck="/mehr" gross className="rueckblick spalten">
      <div className="spalte-links">
        <section>
          <Teil e={e} setWahl={setWahl} />
          <h2 className="nur-vorlesen">Wie oft du es wusstest</h2>
          <p className="rueck-zahl">{e.treffer === null ? "–" : prozent(e.treffer)}</p>
          <p>{e.treffer === null ? "" : "So oft stimmt es, wenn du „sicher“ sagst. "}{gefuehlText(e.treffer)}</p>
          <JeEinschaetzung e={e} />
        </section>
        <Entwicklung e={e} />
      </div>
      <div className="spalte-rechts">
        {jeFach.length > 0 && (
          <section>
            <h2>Je Fach</h2>
            {jeFach.map(({ f, k }) => <Zeile key={f.id} vorn={<FachPunkt farbe={f.farbe} />} name={f.name} unter={k.sicher + "-mal sicher"} wert={prozent(k.treffer)} onClick={() => gehe("/fach/" + f.id)} />)}
          </section>)}
        <Behalten />
        <Gezaehlt e={e} />
      </div>
    </Seite>
  );
}
