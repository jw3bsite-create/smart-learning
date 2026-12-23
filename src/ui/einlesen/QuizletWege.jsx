/* Die Wege aus Quizlet heraus, Schritt für Schritt. Zuerst steht da, was zu dem
   Gerät passt, an dem man sitzt. */

import React, { useState } from "react";
import { Pillen } from "../basis.jsx";
import KnopfAnleitung from "../quizlet/Quizletknopf.jsx";

const WEGE = [
  { wert: "datei", name: "Datei" }, { wert: "knopf", name: "Knopf" },
  { wert: "export", name: "Export" }, { wert: "markieren", name: "Markieren" },
];
const AM_TELEFON = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);

/* Das Webarchiv vor der PDF: Darin steckt die Seite selbst, Anchor liest die
   Karten daraus wie der Quizlet-Knopf. */
const DATEI = {
  handy: ["Am iPhone", <>
    <li>Den Stapel in <strong>Safari</strong> öffnen, nicht in der Quizlet-App. Aus der App kommt nur der Link; dort Teilen, <strong>Link kopieren</strong> und in Safari einsetzen.</li>
    <li>Bis zur Liste aller Begriffe scrollen und <strong>Mehr anzeigen</strong> antippen, bis alle da sind.</li>
    <li>Teilen, oben auf <strong>Optionen</strong>, <strong>Webarchiv</strong> wählen, Fertig. Fehlt es, geht auch PDF.</li>
    <li><strong>In Dateien sichern</strong>, dann hier <strong>Datei wählen</strong>.</li></>],
  pc: ["Am Rechner", <>
    <li>Den Stapel im Browser öffnen und bis zur Liste aller Begriffe scrollen.</li>
    <li><strong>Strg und P</strong>, als Drucker <strong>Als PDF speichern</strong>.</li>
    <li>Hier <strong>Datei wählen</strong> oder sie in dieses Fenster ziehen.</li></>],
};

function Datei() {
  const [beide, setBeide] = useState(false);
  const [eins, zwei] = AM_TELEFON ? [DATEI.handy, DATEI.pc] : [DATEI.pc, DATEI.handy];
  return (
    <>
      <p className="neben">Geht bei jedem Stapel, auch ohne Quizlet Plus.</p>
      <ol className="anleitung">{eins[1]}</ol>
      {beide ? <><h3 className="oben-16 unten-8">{zwei[0]}</h3><ol className="anleitung">{zwei[1]}</ol></>
        : <button type="button" className="textknopf" onClick={() => setBeide(true)}>{zwei[0]}</button>}
    </>
  );
}

export default function QuizletWege({ weg, setWeg }) {
  return (
    <>
      <Pillen label="Weg" className="unten-16 einlese-wege" wahl={WEGE} wert={weg} setzen={setWeg} />
      <div className="unten-16">
        {weg === "datei" && <Datei />}
        {weg === "knopf" && <KnopfAnleitung />}
        {weg === "export" && (
          <>
            <p className="neben">Nur für eigene Stapel und nur auf der Webseite, nicht in der App.</p>
            <ol className="anleitung">
              <li>Den Stapel bei Quizlet im Browser öffnen.</li>
              <li>Auf die drei Punkte tippen und <strong>Exportieren</strong> wählen.</li>
              <li><strong>Text kopieren</strong>, dann hier <strong>Einfügen</strong>.</li>
            </ol>
          </>)}
        {weg === "markieren" && (
          <>
            <p className="neben">Geht immer, ist aber Handarbeit.</p>
            <ol className="anleitung">
              <li>Den Stapel bei Quizlet im Browser öffnen und zur Liste aller Begriffe scrollen.</li>
              <li>Von der Überschrift <strong>Begriffe in diesem Set</strong> bis zum letzten Begriff markieren und kopieren.</li>
              <li>Hier <strong>Einfügen</strong>.</li>
            </ol>
          </>)}
      </div>
    </>
  );
}
