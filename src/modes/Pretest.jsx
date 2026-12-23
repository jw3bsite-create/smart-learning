/*
 * Vorab: fünf Fragen zu Stoff, den man noch nicht gelernt hat.
 *
 * Das klingt widersinnig und ist es nicht: Wer eine Frage zu sehen bekommt,
 * ehe er die Antwort kennt, behält die Antwort später besser, auch wenn er
 * beim Versuch danebenliegt. Der Effekt entsteht durch das Suchen, nicht
 * durch das Treffen.
 *
 * Deshalb wird hier nichts gewertet. Die Antworten tragen den Vermerk
 * `pretest` und bleiben aus jeder Auswertung heraus.
 */

import React, { useEffect, useState } from "react";
import { istUebbar } from "../core/kartenseiten.js";
import { istRelevant, richtungenFuer } from "../core/model.js";
import { useDaten } from "../core/store.jsx";
import { gleichwertig } from "../core/text.js";
import { ziehe } from "../core/util.js";
import UebenEnde from "../ui/ueben/Ende.jsx";
import { NichtsZuUeben, Noch } from "../ui/ueben/Rahmen.jsx";
import { useReihe } from "../ui/ueben/reihe.js";
import Schreibfrage from "../ui/ueben/Schreibfrage.jsx";
import { gehe } from "../ui/wege.js";

const NAME = "Vorab";
const WIE_VIELE = 5;

export default function Pretest({ setId, aufSchliessen }) {
  const { stapel, kartenVon, zustaende, abrufVerbuchen, fachDesStapels } = useDaten();
  const derStapel = stapel.find((s) => s.id === setId);
  const r = useReihe({
    verbuchen: (a, richtig) => abrufVerbuchen({ karte: a.karte, stapel: derStapel, richtung: a.richtung,
      bewertung: richtig ? 3 : 1, konfidenz: null, antwortzeit: 0, flag: "pretest", modus: "pretest", fach: fachDesStapels(setId) }),
  });
  const [karten] = useState(() => kartenVon(setId).filter((k) => istRelevant(k) && istUebbar(k)));
  /* Gefragt wird nur, was noch nie abgerufen wurde, sonst ist es kein Vorab. */
  useEffect(() => {
    if (!derStapel || karten.length < 2) return;
    const frische = karten.filter((k) => !richtungenFuer(k, derStapel).some((richtung) => zustaende[k.id + ":" + richtung]?.reps));
    r.beginnen(ziehe(frische.length ? frische : karten, WIE_VIELE)
      .map((karte) => ({ karte, richtung: richtungenFuer(karte, derStapel)[0] === "dt" ? "dt" : "td" })));
  }, []);

  if (!derStapel || karten.length < 2) {
    return <NichtsZuUeben uebung={NAME} setId={setId} titel="Zu wenige Karten." text="Für Fragen vorab braucht der Stapel mindestens zwei Karten."
      knopf={derStapel ? undefined : null} aufSchliessen={aufSchliessen} />;
  }
  if (!r.laeuft) return null;
  const b = r.bilanz;
  if (r.fertig) {
    return <UebenEnde uebung={NAME} titel="Vorbereitet." karten={b.karten} aufSchliessen={aufSchliessen}
      satz={(!b.aufAnhieb ? "Nichts getroffen, und genau so ist es gedacht. Der Stoff kommt dir gleich bekannter vor."
        : !b.falsch.length ? "Alles getroffen. Dann kennst du das Thema schon."
          : b.aufAnhieb + " von " + b.gesamt + " getroffen. Der Rest ist jetzt vorbereitet.") + " Gewertet wurde nichts."}
      haupt={derStapel.subjectId ? { name: "Jetzt richtig abrufen", tun: () => gehe("/abrufen/" + derStapel.subjectId + "/stapel/" + setId) } : null} />;
  }
  const a = r.aufgabe;
  return <Schreibfrage rahmen={{ titel: NAME, aufSchliessen, balken: b.balken, rechts: <Noch zahl={b.noch} /> }}
    wo={a.schluessel} karte={a.karte} richtung={a.richtung} derStapel={derStapel}
    lage="Rate ruhig, nichts davon zählt" platzhalter="Was könnte es sein?" weissNicht="Auflösen" mild
    pruefen={(eingabe, loesung) => ({ status: gleichwertig(eingabe, loesung) ? "richtig" : "falsch" })}
    werten={r.werten} weiter={r.weiter} />;
}
