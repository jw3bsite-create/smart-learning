/*
 * Was über allem steht: Speichern misslungen, Speicher blockiert, neue
 * Fassung da — und die Seite für ein Laden, das scheitert.
 *
 * Eine Karte über der Leiste. In einer Runde steht sie oben, damit sie nicht
 * auf den Antworten liegt; „neue Fassung“ wartet dort, bis die Runde zu Ende
 * ist. Weggetippt, steht sie weiter unter „Mehr“ (ui/Mehr.jsx).
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { notsicherungHerunterladen } from "../core/notsicherung.js";
import { beobachteUpdate, updateAnwenden } from "../core/aktualisierung.js";
import { stoerungsText } from "../core/stoerung.js";
import { Knopf } from "./basis.jsx";

const sichern = () => notsicherungHerunterladen().catch(() => {});
const neuLaden = () => window.location.reload();

/** Wartet eine neue Fassung? */
export function useNeueFassung() {
  const [da, setDa] = useState(false);
  useEffect(() => beobachteUpdate(() => setDa(true)), []);
  return da;
}

/** Die Seite, wenn der Speicher sich nicht öffnen lässt. */
export function Ladefehler({ text }) {
  return (
    <main className="mitte notfall">
      <h1 className="seite-titel">Anchor kommt gerade nicht an deine Karten</h1>
      <p className="neben">Sie liegen weiter auf diesem Gerät, nur antwortet der Speicher des Browsers nicht. Oft hilft es, andere Fenster mit Anchor zu schließen und neu zu laden.</p>
      <p className="auskunft schlecht">{text}</p>
      <div className="notfall-knoepfe">
        <Knopf art="voll breit" onClick={neuLaden}>Neu laden</Knopf>
        <Knopf art="breit" onClick={sichern}>Notsicherung versuchen</Knopf>
      </div>
    </main>
  );
}

function Hinweis({ titel, text, fehler = false, oben, children }) {
  return (
    <div className={"hinweis" + (oben ? " oben" : "")} role={fehler ? "alert" : "status"}>
      <p><strong className={fehler ? "warnt" : undefined}>{titel}</strong> {text}</p>
      <div className="hinweis-knoepfe">{children}</div>
    </div>
  );
}

/** Höchstens eine Meldung, die dringendste. `inRunde`: Es gibt gerade keine Leiste. */
export function Hinweise({ inRunde = false }) {
  const { speicherfehler, dbHinweis, speicherfehlerVergessen } = useDaten();
  const neueFassung = useNeueFassung();
  const [spaeter, setSpaeter] = useState(false);
  const [stoerung, setStoerung] = useState(null);
  useEffect(() => {
    const auffangen = (e) => {
      const text = stoerungsText(e.reason);
      if (text) setStoerung(text);
    };
    window.addEventListener("unhandledrejection", auffangen);
    return () => window.removeEventListener("unhandledrejection", auffangen);
  }, []);

  if (dbHinweis === "neueFassung") {
    return (
      <Hinweis oben={inRunde} titel="In einem anderen Fenster läuft schon die neue Fassung." text="Lade neu, damit beide dasselbe speichern.">
        <Knopf art="klein voll" onClick={neuLaden}>Neu laden</Knopf>
      </Hinweis>);
  }
  if (dbHinweis === "blockiert") {
    return (
      <Hinweis oben={inRunde} titel="Anchor ist noch in einem anderen Fenster offen." text="Schließ es, dann geht es hier weiter.">
        <Knopf art="klein voll" onClick={neuLaden}>Neu laden</Knopf>
      </Hinweis>);
  }
  if (speicherfehler) {
    return (
      <Hinweis oben={inRunde} fehler titel="Speichern hat nicht geklappt." text={speicherfehler.text + " Deine letzte Änderung ist vielleicht nicht gesichert."}>
        <Knopf art="klein" onClick={sichern}>Notsicherung</Knopf>
        <Knopf art="klein leer" onClick={speicherfehlerVergessen}>Ausblenden</Knopf>
      </Hinweis>);
  }
  if (stoerung) {
    return (
      <Hinweis oben={inRunde} fehler titel="Das hat nicht geklappt." text={stoerung}>
        <Knopf art="klein leer" onClick={() => setStoerung(null)}>Ausblenden</Knopf>
      </Hinweis>);
  }
  if (neueFassung && !spaeter && !inRunde) {
    return (
      <Hinweis titel="Eine neue Fassung von Anchor ist da.">
        <Knopf art="klein voll" onClick={updateAnwenden}>Neu laden</Knopf>
        <Knopf art="klein leer" onClick={() => setSpaeter(true)}>Später</Knopf>
      </Hinweis>);
  }
  return null;
}
