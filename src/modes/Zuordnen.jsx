/*
 * Zuordnen: sechs Paare, gemischt, auf Zeit. Ein Fehlgriff kostet eine
 * Sekunde. Die beste Zeit je Stapel bleibt im Gerät.
 */

import React, { useEffect, useRef, useState } from "react";
import { seitenFuer, verschiedeneKarten } from "../core/kartenseiten.js";
import { mische, zeitGenau } from "../core/util.js";
import { Bild, useMerker } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import { Passend } from "../ui/Frage.jsx";
import UebenEnde from "../ui/ueben/Ende.jsx";
import Uebung, { NichtsZuUeben, NurMarkierte, Start } from "../ui/ueben/Rahmen.jsx";
import { useBrauchbar, useModus } from "./gemeinsam.js";

const NAME = "Zuordnen";
const PAARE = 6;
const STRAFE_MS = 1000;

/** Die Uhr schreibt sich selbst weiter, ohne die Plättchen neu zu zeichnen. */
function Uhr({ seit, strafe }) {
  const el = useRef(null);
  useEffect(() => {
    let bild = 0;
    const schritt = () => { if (el.current) el.current.textContent = zeitGenau(Date.now() - seit + strafe); bild = requestAnimationFrame(schritt); };
    schritt();
    return () => cancelAnimationFrame(bild);
  }, [seit, strafe]);
  return <span ref={el} className="ueben-stand" />;
}

export default function Zuordnen({ setId, aufSchliessen }) {
  const { derStapel, karten, sitzungMerken, antwortVerbuchen } = useModus(setId);
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const [plaettchen, setPlaettchen] = useState(null);
  const [gewaehlt, setGewaehlt] = useState(null);
  const [daneben, setDaneben] = useState(null);
  const [erledigt, setErledigt] = useState([]);
  const [seit, setSeit] = useState(0);
  const [strafe, setStrafe] = useState(0);
  const [zeit, setZeit] = useState(null);
  const [bestzeit, setBestzeit] = useMerker("bestzeit:" + setId, null);
  const [bestVorher, setBestVorher] = useState(null);
  const zucken = useRef(0);
  useEffect(() => () => clearTimeout(zucken.current), []);

  const brauchbare = useBrauchbar(karten, nurMarkierte);

  const beginnen = () => {
    setPlaettchen(mische(verschiedeneKarten(brauchbare, PAARE).flatMap((karte) => [
      { id: karte.id + ":a", karte, text: seitenFuer(karte, "td").frage, bild: karte.termImage },
      { id: karte.id + ":b", karte, text: seitenFuer(karte, "td").antwort, bild: karte.defImage },
    ])));
    setErledigt([]); setGewaehlt(null); setDaneben(null); setStrafe(0); setZeit(null);
    setBestVorher(bestzeit); setSeit(Date.now());
  };

  const anklicken = (p) => {
    if (daneben || erledigt.includes(p.karte.id)) return;
    if (!gewaehlt || gewaehlt.id === p.id) { setGewaehlt(gewaehlt ? null : p); return; }
    setGewaehlt(null);
    if (gewaehlt.karte.id !== p.karte.id) {
      setStrafe((s) => s + STRAFE_MS);
      setDaneben([gewaehlt.id, p.id]);
      zucken.current = setTimeout(() => setDaneben(null), 380);
      return;
    }
    const neu = [...erledigt, p.karte.id];
    setErledigt(neu);
    antwortVerbuchen(p.karte, "td", 2);
    if (neu.length * 2 < plaettchen.length) return;
    const gebraucht = Date.now() - seit + strafe;
    setZeit(gebraucht);
    if (bestzeit === null || gebraucht < bestzeit) setBestzeit(gebraucht);
    sitzungMerken({ setId, modus: "zuordnen", gesamt: neu.length, richtig: neu.length, dauer: gebraucht });
  };

  if (!plaettchen) {
    if (brauchbare.length < 4 && !nurMarkierte) {
      return <NichtsZuUeben uebung={NAME} setId={setId} titel="Zu wenige Karten." text="Hier braucht es mindestens vier Karten." aufSchliessen={aufSchliessen} />;
    }
    return (
      <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt">
        <Start titel={NAME} worum={derStapel.title} los={beginnen} gesperrt={brauchbare.length < 4} losText={brauchbare.length < 4 ? "Zu wenig markiert" : "Los"}
          text={"Tipp an, was zusammengehört. Jeder Fehlgriff kostet eine Sekunde." + (bestzeit !== null ? " Deine Bestzeit: " + zeitGenau(bestzeit) + "." : "")}>
          <NurMarkierte an={nurMarkierte} setzen={setNurMarkierte} />
        </Start>
      </Uebung>
    );
  }

  if (zeit !== null) {
    const fehler = strafe / STRAFE_MS;
    return (
      <UebenEnde uebung={NAME} titel={zeitGenau(zeit)} karten={erledigt.map((id) => ({ id, stand: "gut" }))} aufSchliessen={aufSchliessen}
        satz={(bestVorher === null || zeit < bestVorher ? "Deine neue Bestzeit." : "Deine Bestzeit bleibt " + zeitGenau(bestVorher) + ".")
          + (fehler ? " " + (fehler === 1 ? "Eine Sekunde" : fehler + " Sekunden") + " für Fehlgriffe." : "")}
        haupt={{ name: "Noch einmal", tun: beginnen }} />
    );
  }

  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} className="zuordnen" rechts={<Uhr seit={seit} strafe={strafe} />}>
      <main className="plaettchen-feld">
        {plaettchen.map((p) => {
          const weg = erledigt.includes(p.karte.id);
          return (
            <button key={p.id} type="button" disabled={weg} aria-pressed={gewaehlt?.id === p.id} onClick={() => anklicken(p)}
              className={"plaettchen" + (weg ? " weg" : daneben?.includes(p.id) ? " daneben" : "")}>
              <Passend gross={20} klein={16}>
                {p.bild && <Bild kennung={p.bild} klasse="auswahl-bild" />}
                <Formel text={p.text} />
              </Passend>
            </button>
          );
        })}
      </main>
    </Uebung>
  );
}
