/*
 * Lernen, nach Art von Quizlet: in einer Sitzung, bis alles sitzt. Jede Karte
 * wird erst erkannt, dann geschrieben. Ablauf in ui/ueben/lernen.js.
 */

import React from "react";
import { seitenFuer, sprachenFuer } from "../core/kartenseiten.js";
import { GEMEISTERT } from "../core/lernsitzung.js";
import { MenuePunkt } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import { useLernen } from "../ui/ueben/lernen.js";
import UebenEnde from "../ui/ueben/Ende.jsx";
import Uebung, { MehrereZeile, NichtsZuUeben, Noch, NurMarkierte, Start, UrteilZeichen, WahlZeile } from "../ui/ueben/Rahmen.jsx";
import Schreibfrage from "../ui/ueben/Schreibfrage.jsx";
import Wahlfrage from "../ui/ueben/Wahlfrage.jsx";
import { gehe } from "../ui/wege.js";
import { gesucht, RICHTUNGEN } from "./gemeinsam.jsx";

const NAME = "Lernen";
const KUERZEL = [[["1", "2", "3", "4"], "Antwort wählen"], [["Enter"], "Prüfen, dann weiter"]];
const ARTEN = [{ wert: "auswahl", name: "Wählen" }, { wert: "wahrFalsch", name: "Stimmt das?" }, { wert: "schreiben", name: "Schreiben" }];
const STUECKE = 6;

/** Sechs Stücke: gemeistert zählt ganz, schon erkannt halb. */
const lernBalken = (s) => Array.from({ length: STUECKE }, (_, i) =>
  Math.max(0, Math.min(1, ((s.gemeistert + s.bekannt / 2) / (s.gesamt || 1)) * STUECKE - i)));

export default function Lernen({ setId, aufSchliessen }) {
  const l = useLernen(setId);
  const { stand, aufgabe, derStapel } = l;
  const rahmen = { titel: NAME, aufSchliessen, kuerzel: KUERZEL, balken: lernBalken(stand) };

  if (!l.brauchbare.length && !l.nurMarkierte) return <NichtsZuUeben uebung={NAME} setId={setId} aufSchliessen={aufSchliessen} />;

  if (l.phase === "start") {
    const begonnen = stand.gemeistert + stand.bekannt > 0;
    return (
      <Uebung {...rahmen} art="blatt" balken={begonnen ? rahmen.balken : null}>
        <Start titel={NAME} worum={derStapel.title} gesperrt={!l.brauchbare.length}
          text={stand.fertig ? "Hier sitzt schon alles. Du kannst von vorn beginnen."
            : begonnen ? stand.gemeistert + " von " + stand.gesamt + " Karten sitzen, " + stand.bekannt + " kennst du schon."
              : "Jede Karte erst erkennen, dann schreiben. In kleinen Runden, bis alle sitzen."}
          los={stand.fertig ? l.vonVorn : l.rundeStarten}
          losText={!l.brauchbare.length ? "Nichts markiert" : stand.fertig ? "Von vorn beginnen" : begonnen ? "Weiter lernen" : "Loslegen"}
          daneben={begonnen && !stand.fertig && <button type="button" className="abruf-leise" onClick={l.vonVorn}>Von vorn beginnen</button>}>
          <WahlZeile name="Gefragt wird" wahl={RICHTUNGEN(derStapel, "Zufällig je Karte")} wert={l.richtung} setzen={l.setRichtung} />
          <MehrereZeile name="Fragearten" wahl={ARTEN} werte={l.arten} setzen={l.setArten} />
          <NurMarkierte an={l.nurMarkierte} setzen={l.setNurMarkierte} />
        </Start>
      </Uebung>
    );
  }

  if (l.phase === "rundenende") {
    const gut = l.rundenKarten.filter((a) => l.ergebnis[a.karte.id]);
    return (
      <UebenEnde uebung={NAME} aufSchliessen={aufSchliessen} titel={stand.fertig ? "Alles sitzt." : "Runde geschafft."}
        satz={stand.fertig ? (stand.gesamt === 1 ? "Die Karte ist" : "Alle " + stand.gesamt + " Karten sind") + " erkannt und geschrieben. Prüf dich jetzt im Test."
          : stand.gemeistert ? stand.gemeistert + " von " + stand.gesamt + " Karten sitzen."
            : stand.bekannt ? stand.bekannt + " von " + stand.gesamt + " Karten kennst du schon." : "Noch sitzt keine. In der nächsten Runde geht es leichter."}
        karten={l.rundenKarten.map((a) => ({ id: a.karte.id, stand: !l.ergebnis[a.karte.id] ? "falsch" : (l.stufen[a.karte.id] || 0) >= GEMEISTERT ? "gut" : "muehe" }))}
        haupt={stand.fertig ? { name: "Testen", tun: () => gehe("/stapel/" + setId + "/test") } : { name: "Nächste Runde", tun: l.rundeStarten }}
        zweit={stand.fertig ? { name: "Von vorn beginnen", tun: l.vonVorn } : null}
        bruecke={{ modus: "lernen", gesamt: l.rundenKarten.length, richtig: gut.length, richtigIds: gut.map((a) => a.karte.id) }}>
        <div className="ueben-liste">
          {l.rundenKarten.map((a) => {
            const s = seitenFuer(a.karte, a.richtung);
            return (
              <div key={a.karte.id} className="ueben-karte">
                <span className={l.ergebnis[a.karte.id] ? "gut" : "falsch"}><UrteilZeichen gut={l.ergebnis[a.karte.id]} />
                  <span className="nur-vorlesen">{l.ergebnis[a.karte.id] ? "Gewusst" : "Nicht gewusst"}</span></span>
                <span><b><Formel text={s.frage} /></b><span className="neben"><Formel text={s.antwort} /></span></span>
              </div>
            );
          })}
        </div>
      </UebenEnde>
    );
  }

  if (!aufgabe) return null;
  const mitMenue = { ...rahmen, rechts: <Noch zahl={l.noch} />, menue: <MenuePunkt symbol="regler" onClick={l.optionen}>Fragen einstellen</MenuePunkt> };
  const noch = aufgabe.wiederholung ? "Noch einmal" : null;
  if (aufgabe.art === "schreiben") {
    return <Schreibfrage rahmen={mitMenue} wo={aufgabe.schluessel} karte={aufgabe.karte} richtung={aufgabe.richtung} derStapel={derStapel}
      lage={noch || gesucht(derStapel, aufgabe.richtung)} werten={(richtig, status) => l.verbuchen(richtig, status === "fast" ? 1 : richtig ? 2 : 0)}
      weiter={l.weiter} dochRichtig={l.dochRichtig} />;
  }
  return <Wahlfrage rahmen={mitMenue} wo={aufgabe.schluessel} karte={aufgabe.karte} seiten={l.seiten} sprachen={sprachenFuer(derStapel, aufgabe.richtung)}
    lage={noch} behauptung={l.behauptung} wahl={l.wahl} gewaehlt={l.gewaehlt} gezeigt={l.gewaehlt !== undefined}
    waehlen={l.waehlen} weissNicht={() => l.waehlen(null)} weiter={l.weiter} />;
}
