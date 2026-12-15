/*
 * Der Kalibrierungsbildschirm.
 *
 * Eine einzige Frage, sechs Wege sie zu beantworten: Stimmt dein Gefühl?
 *
 * Die Zahl, auf die es ankommt, steht oben — wie oft „sicher" tatsächlich
 * richtig war. Wer hier bei 60 % steht, lernt nicht zu wenig, sondern glaubt
 * zu früh, fertig zu sein. Das ist der teuerste Fehler beim Lernen, und er ist
 * ohne Messung unsichtbar.
 */

import { ZurueckKnopf } from "./basis.jsx";
import { zurueck as zurueckNach } from "../App.jsx";
import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { kalibrierung, kalibrierungJeFach, nachReihenfolge } from "../core/kalibrierung.js";
import { KONFIDENZ_NAMEN } from "../core/fsrs.js";
import { gehe } from "../App.jsx";
import { Knopf, Leer } from "./basis.jsx";

const STUFEN_FARBE = { 1: "var(--gruen)", 2: "var(--gelb)", 3: "var(--rot)" };

function Streifenbalken({ anteil, farbe, beschriftung }) {
  return (
    <div className="unten-16">
      <div className="reihe klein unten-4">
        <span className="dehnen">{beschriftung}</span>
        <span className="mono">{anteil === null ? "—" : Math.round(anteil * 100) + " %"}</span>
      </div>
      <div className="balken" style={{ height: 10 }}>
        <span style={{ width: (anteil === null ? 0 : anteil * 100) + "%", background: farbe }} />
      </div>
    </div>
  );
}

export default function Kalibrierung() {
  const { reviews: alle, faecher } = useDaten();
  /* Einschätzung nach dem Antworten (M2) und davor getrennt — nie gemischt. */
  const getrennt = useMemo(() => nachReihenfolge(alle), [alle]);
  const neueDa = getrennt.danach.some((r) => r.konfidenz && r.flag === "normal");
  const alteDa = getrennt.davor.some((r) => r.konfidenz && r.flag === "normal");
  const [teil, setTeil] = useState(null);
  const gewaehlt = teil || (neueDa ? "danach" : "davor");
  const reviews = gewaehlt === "danach" ? getrennt.danach : getrennt.davor;

  const gesamt = useMemo(() => kalibrierung(reviews), [reviews]);
  const jeFach = useMemo(() => kalibrierungJeFach(reviews), [reviews]);

  /* Über alle Antworten: Übung trägt keine Maßnahmen, sie fiele sonst im
     Reiter „Nach dem Antworten“ immer auf 0. */
  const unecht = useMemo(
    () => alle.filter((r) => r.flag === "implausible").length, [alle]);
  const geuebt = useMemo(
    () => alle.filter((r) => r.flag === "practice").length, [alle]);

  /* Entwicklung: die letzten dreißig Tage gegen alles davor. */
  const entwicklung = useMemo(() => {
    const grenze = Date.now() - 30 * 86400000;
    return {
      jung: kalibrierung(reviews.filter((r) => r.zeit >= grenze)),
      alt: kalibrierung(reviews.filter((r) => r.zeit < grenze)),
    };
  }, [reviews]);

  if (!gesamt.gesamt) {
    return (
      <div className="mitte">
        <div className="kopfzeile"><ZurueckKnopf onClick={() => zurueckNach("/start")} /><h1>Kalibrierung</h1></div>
        <Leer symbol="auge" titel="Noch nichts zu messen"
          text="Nach ein paar Abrufen steht hier, ob dein Gefühl stimmt.">
          <Knopf art="voll" symbol="blitz" onClick={() => gehe("/abrufen")}>Abrufen</Knopf>
        </Leer>
      </div>
    );
  }

  const treffer = gesamt.ueberschaetzung === null ? null : 1 - gesamt.ueberschaetzung;

  return (
    <div className="mitte" style={{ maxWidth: 820 }}>
      <div className="kopfzeile"><ZurueckKnopf onClick={() => zurueckNach("/start")} /><h1>Kalibrierung</h1></div>

      {neueDa && alteDa && (
        <div className="unten-16">
          <div className="reihe" style={{ gap: "var(--a-2)", flexWrap: "wrap" }} role="radiogroup" aria-label="Welche Einschätzungen">
            {[["danach", "Nach dem Antworten"], ["davor", "Vor dem Antworten"]].map(([wert, name]) => (
              <Knopf key={wert} art={"klein" + (gewaehlt === wert ? " voll" : "")} role="radio"
                aria-checked={gewaehlt === wert} onClick={() => setTeil(wert)}>{name}</Knopf>
            ))}
          </div>
          <p className="klein matt oben-4 erklaerung">
            Seit der Umstellung schätzt du nach dem Antworten ein. Das misst etwas anderes als die
            Vorhersage davor, darum stehen beide getrennt.
          </p>
        </div>
      )}

      <div className="zahl-kachel" style={{ marginBottom: "var(--a-5)", textAlign: "center", padding: "var(--a-5)" }}>
        <div className="klein matt">Wenn du „sicher" sagst, stimmt es</div>
        <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-zahl)", lineHeight: 1.1,
          color: treffer === null ? undefined
            : treffer >= 0.9 ? "var(--gruen)" : treffer >= 0.75 ? "var(--gelb)" : "var(--rot)" }}>
          {treffer === null ? "—" : Math.round(treffer * 100) + " %"}
        </div>
        <p className="matt" style={{ maxWidth: 460, margin: "var(--a-2) auto 0" }}>
          {treffer === null ? "Noch keine Einschätzungen."
            : treffer >= 0.9
              ? "Dein Gefühl ist verlässlich. Du darfst dir glauben."
              : treffer >= 0.75
                ? "Brauchbar, aber du bist etwas zu zuversichtlich. Sieh dir an, in welchem Fach."
                : "Du hältst dich für sicherer, als du bist. Das ist der teuerste Fehler beim Lernen, und der Grund, warum Wiederlesen sich gut anfühlt und wenig bringt."}
        </p>
      </div>

      <h3 className="unten-12">Wie oft du gewusst hast, was du gesagt hast</h3>
      <div className="zahl-kachel unten-24">
        {[1, 2, 3].map((s) => (
          <Streifenbalken key={s} anteil={gesamt.stufen[s].quote} farbe={STUFEN_FARBE[s]}
            beschriftung={`„${KONFIDENZ_NAMEN[s]}": ${gesamt.stufen[s].gewusst} von ${gesamt.stufen[s].anzahl} gewusst`} />
        ))}
        <p className="klein matt oben-4">
          Ideal wäre eine fallende Treppe: oben hoch, unten niedrig. Liegen die
          drei Balken dicht beieinander, sagt deine Einschätzung nichts aus,
          dann rate weniger und horch genauer hin, ehe du aufdeckst.
        </p>
      </div>

      {faecher.length > 0 && (
        <>
          <h3 className="unten-12">Nach Fach</h3>
          <div style={{ display: "grid", gap: "var(--a-2)", marginBottom: "var(--a-5)" }}>
            {faecher.map((f) => {
              const k = jeFach[f.id];
              if (!k || !k.stufen[1].anzahl) return null;
              const t = 1 - k.ueberschaetzung;
              return (
                <div key={f.id} className="karten-zeile" style={{ padding: "var(--a-3) var(--a-4)" }}>
                  <div className="seite reihe" style={{ gap: "var(--a-2)" }}>
                    <span style={{ width: 10, height: 10, borderRadius: "var(--r-1)",
                      background: f.farbe || "var(--akzent)", display: "block" }} />
                    <span>{f.name}</span>
                  </div>
                  <div className="seite">
                    <div className="balken" style={{ height: 8 }}>
                      <span style={{ width: t * 100 + "%",
                        background: t >= 0.9 ? "var(--gruen)" : t >= 0.75 ? "var(--gelb)" : "var(--rot)" }} />
                    </div>
                  </div>
                  <div className="klein mono">
                    {Math.round(t * 100)} %
                    <span className="blass"> ({k.stufen[1].anzahl})</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {entwicklung.alt.stufen[1].anzahl > 5 && entwicklung.jung.stufen[1].anzahl > 5 && (
        <>
          <h3 className="unten-12">Entwicklung</h3>
          <div className="zahl-kachel unten-24">
            <Streifenbalken anteil={1 - entwicklung.alt.ueberschaetzung} farbe="var(--rand)"
              beschriftung="früher" />
            <Streifenbalken anteil={1 - entwicklung.jung.ueberschaetzung} farbe="var(--akzent-rand)"
              beschriftung="letzte 30 Tage" />
          </div>
        </>
      )}

      <h3 className="unten-12">Sauberkeit der Daten</h3>
      <div className="zahl-kachel">
        <div className="reihe umbruch" style={{ gap: "var(--a-5)" }}>
          <div>
            <div className="klein matt">Gewertete Abrufe</div>
            <div className="zahl">{gesamt.gesamt}</div>
          </div>
          <div>
            <div className="klein matt">Nur geübt</div>
            <div className="zahl">{geuebt}</div>
            <div className="klein blass">aus den Übungsmodi</div>
          </div>
          <div>
            <div className="klein matt">Durchgeklickt</div>
            <div className="zahl" style={{ color: unecht ? "var(--gelb)" : undefined }}>{unecht}</div>
            <div className="klein blass">zu schnell, um echt zu sein</div>
          </div>
        </div>
        <p className="klein matt oben-12">
          Zu schnell beantwortete Karten werden festgehalten, zählen aber weder
          für den Plan noch für die Strähne. Sie schaden nicht, sie zeigen nur,
          wann eine Sitzung eigentlich keine war.
        </p>
      </div>

      <div className="oben-24">
        <Knopf onClick={() => gehe("/auswertung")}>Wirken die Maßnahmen? Passt der Planer?</Knopf>
      </div>
    </div>
  );
}
