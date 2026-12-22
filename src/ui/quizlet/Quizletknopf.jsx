/*
 * Der Quizlet-Knopf (core/quizletknopf.js): ein Lesezeichen, das auf der Seite
 * eines Quizlet-Stapels die Karten einsammelt. Hier steht, wie man es anlegt.
 */

import React, { useEffect, useRef, useState } from "react";
import { knopfAdresse } from "../../core/quizletknopf.js";

/* Die Adresse von Anchor selbst, für „Anchor öffnen“ im Knopf. */
const adresse = () => knopfAdresse(window.location.origin + window.location.pathname);

/* React lässt `javascript:`-Adressen im JSX nicht durch; sie wird darum nach
   dem Zeichnen gesetzt. */
function ZumZiehen() {
  const ziel = useRef(null);
  useEffect(() => { ziel.current?.setAttribute("href", adresse()); }, []);
  return <a ref={ziel} className="knopf klein weiss" draggable="true" onClick={(e) => e.preventDefault()} title="In die Favoritenleiste ziehen">Nach Anchor</a>;
}

export default function KnopfAnleitung() {
  const [kopiert, setKopiert] = useState("");
  const amTelefon = window.matchMedia?.("(pointer: coarse)").matches;
  const kopieren = async () => {
    try { await navigator.clipboard.writeText(adresse()); setKopiert("Code kopiert"); } catch { setKopiert("Kopieren ging nicht"); }
  };
  const pc = (
    <>
      <h3 className="oben-24 unten-8">Am Rechner</h3>
      <ol className="anleitung">
        <li>Die Favoritenleiste einblenden, in Edge mit Strg, Umschalt und B.</li>
        <li>Diesen Knopf mit der Maus in die Leiste ziehen: <ZumZiehen /></li>
        <li>Den Stapel bei Quizlet im Browser öffnen, in der Leiste auf <strong>Nach Anchor</strong> klicken, dann auf <strong>In Anchor übernehmen</strong>.</li>
      </ol>
    </>);
  const handy = (
    <>
      <h3 className="oben-24 unten-8">Am iPhone in Safari</h3>
      <ol className="anleitung">
        <li><button type="button" className="textknopf" onClick={kopieren}>{kopiert || "Code des Knopfs kopieren"}</button></li>
        <li>Irgendeine Seite als Lesezeichen sichern (Teilen, Lesezeichen hinzufügen) und es <strong>Nach Anchor</strong> nennen.</li>
        <li>Lesezeichen öffnen, Bearbeiten, das Lesezeichen antippen, die Adresse löschen und den Code einsetzen.</li>
        <li>Den Stapel in Safari öffnen, nicht in der Quizlet-App. Oben in die Adresszeile <strong>Nach Anchor</strong> tippen, den Vorschlag antippen und <strong>Kopieren</strong> wählen. In Anchor dann <strong>Einfügen</strong>.</li>
      </ol>
    </>);
  return (
    <>
      <p className="neben">Einmal eingerichtet, holt der Knopf jeden Quizlet-Stapel mit einem Klick.</p>
      {amTelefon ? <>{handy}{pc}</> : <>{pc}{handy}</>}
    </>
  );
}
