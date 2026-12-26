/*
 * Anchor auf den Home-Bildschirm: eine Anleitung für den ersten Start, die
 * Einstellungen am Telefon und „Auch aufs Handy“ am PC. Das iPhone gibt der
 * App dort einen eigenen Speicher. Was in Safari angelegt wurde, taucht darin
 * nicht auf, und das muss vorher dastehen.
 */

import React, { useState } from "react";
import { alsAppGeoeffnet, istApple } from "../core/erinnerung.js";
import { useDaten } from "../core/store.jsx";
import { Knopf, Pillen } from "./basis.jsx";
import { installieren, useInstallLage } from "./installieren.js";
import { gehe } from "./wege.js";

export const HOME_TITEL = "Hol dir Anchor auf den Home-Bildschirm.";
const GERAETE = [{ wert: "iphone", name: "iPhone" }, { wert: "android", name: "Android" }];

const Teilen = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Quadrat mit Pfeil nach oben">
    <path d="M8 9H5.5V21H18.5V9H16M12 15V3M8.5 6.2L12 2.8L15.5 6.2" /></svg>);

const SCHRITTE = {
  iphone: [<><span>In Safari auf „Teilen“ tippen. Steht es nicht da, erst auf{"\u00a0"}„···“.</span><Teilen /></>,
    <span>„Zum Home-Bildschirm“ wählen, manchmal unter „Mehr“.</span>, <span>„Als Web-App öffnen“ anlassen, dann „Hinzufügen“.</span>],
  android: [<span>In Chrome auf „⋮“ tippen.</span>, <span>„Zum Startbildschirm hinzufügen“ wählen.</span>, <span>„Installieren“ tippen.</span>],
};

/** Eigene Karten kommen nicht von selbst mit. Beispiele zählen nicht. */
function Mitnehmen({ amPC }) {
  return (
    <div className="home-mitnehmen">
      <p>{amPC ? "Deine Karten kommen über die Cloud oder eine Sicherung mit aufs Handy." : "Nimm deine Karten mit, über die Cloud oder eine Sicherung. Richte das ein, bevor du weitermachst."}</p>
      <div><button type="button" className="textknopf" onClick={() => gehe("/einstellungen/cloud")}>Cloud einrichten</button>
        <button type="button" className="textknopf" onClick={() => gehe("/einstellungen/daten")}>Sicherung anlegen</button></div>
    </div>);
}

/** `amPC`: Das Telefon ist ein anderes Gerät, hier lässt sich nichts installieren. */
export default function HomeAnleitung({ amPC = false }) {
  const { karten } = useDaten(), lage = useInstallLage();
  const [geraet, setGeraet] = useState(istApple() || amPC ? "iphone" : "android");
  const [zugesagt, setZugesagt] = useState(false);
  const iphone = geraet === "iphone", eigene = karten.some((k) => !k.deleted && !k.beispiel);
  const da = !amPC && (zugesagt || lage === "app") && !alsAppGeoeffnet();
  if (da) return <div className="home-anleitung"><p role="status">Öffne Anchor jetzt über das neue Symbol.</p></div>;
  const zusatz = amPC ? "Öffne dazu am Handy " + window.location.host + window.location.pathname.replace(/\/$/, "") + ". Es fängt dort leer an."
    : iphone ? "Auf dem iPhone fängt sie leer an: Jahr und Fächer wählst du dort noch einmal." : "Was du eingerichtet hast, ist dort schon da.";
  return (
    <div className="home-anleitung">
      <p className="neben">Dann öffnet es sich wie eine App. {zusatz}</p>
      <Pillen label="Dein Handy" wahl={GERAETE} wert={geraet} setzen={setGeraet} />
      {eigene && (iphone || amPC) && <Mitnehmen amPC={amPC} />}
      {!iphone && !amPC && lage === "frage"
        ? <Knopf art="voll breit" className="oben-24" onClick={async () => setZugesagt(await installieren())}>Installieren</Knopf>
        : <><ol className="home-schritte">{SCHRITTE[geraet].map((s, i) => <li key={geraet + i}>{s}</li>)}</ol>
          <p className="neben home-danach">Öffne Anchor danach über das neue Symbol.</p></>}
    </div>
  );
}
