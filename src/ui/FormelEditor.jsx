/*
 * Der Formel-Editor.
 *
 * Getrennte Felder für Zähler und Nenner waren unhandlich: π in einen Bruch
 * zu setzen hieß, erst im einen Formular den Bruch zu bauen und dann im
 * anderen das Zeichen hineinzubekommen. Hier sieht man die Formel beim
 * Tippen so, wie sie auf der Karte erscheinen wird, tippt mit dem Finger in
 * Zähler oder Nenner und setzt jedes Zeichen genau dorthin.
 *
 * Unter der Haube arbeitet MathLive. Es wird erst geladen, wenn der Editor
 * aufgeht — der Rest der App bleibt so schlank wie vorher.
 *
 * Tastatur: `/` macht einen Bruch, `^` eine Hochzahl, `_` eine Tiefzahl,
 * `pi` wird zu π. Mit den Pfeiltasten wandert man zwischen den Feldern.
 * Auf Telefon und iPad erscheint eine eigene Mathematik-Tastatur.
 */

import React, { useEffect, useRef, useState } from "react";
import { editorZuKatex } from "../core/formel.js";
import { FORMEL_BAUSTEINE, FORMEL_ZEICHEN } from "../core/zeichen.js";
import { Dialog, Knopf, useMerker } from "./basis.jsx";
import { useBreit } from "./bedienung.js";
import Formel from "./Formel.jsx";
import { ZeichenTasten } from "./Zeichenleiste.jsx";

let geladen = null;

/* MathLive nur einmal laden und einstellen. Die Schriften bringt die
   Formelanzeige schon mit (KaTeX); MathLive erkennt sie und lädt nichts
   nach — so geht der Editor auch ohne Netz. Töne gibt es keine. */
function laden() {
  if (!geladen) {
    geladen = import("mathlive").then((m) => {
      m.MathfieldElement.fontsDirectory = null;
      m.MathfieldElement.soundsDirectory = null;
      return m;
    });
    /* Ohne Netz gescheitert: Beim nächsten Öffnen noch einmal versuchen. */
    geladen.catch(() => { geladen = null; });
  }
  return geladen;
}

export default function FormelEditor({ anfang = "", titel = "Formel", aufFertig, aufAbbrechen, aufEntfernen }) {
  const halter = useRef(null);
  const feld = useRef(null);
  const [bereit, setBereit] = useState(false);
  const [fehler, setFehler] = useState("");
  const [leer, setLeer] = useState(!anfang);
  const [gruppe, setGruppe] = useMerker("formelGruppe", FORMEL_ZEICHEN[0].gruppe);
  const jetzt = FORMEL_ZEICHEN.find((g) => g.gruppe === gruppe) || FORMEL_ZEICHEN[0];
  const breit = useBreit();

  useEffect(() => {
    let aus = false;
    laden().then((m) => {
      if (aus || !halter.current) return;
      const mf = new m.MathfieldElement();
      mf.className = "formel-feld";
      /* Erst einhängen, dann füllen: Seit MathLive 0.110 richtet sich das
         Element beim Einhängen ein, und ein Wert davor lief ins Leere
         („Cannot read properties of undefined"). */
      halter.current.appendChild(mf);
      mf.value = anfang;
      mf.mathVirtualKeyboardPolicy = "auto";
      mf.addEventListener("input", () => setLeer(!mf.getValue("latex").trim()));
      feld.current = mf;
      setBereit(true);
      setTimeout(() => mf.focus(), 50);
    }).catch((e) => setFehler("Der Formel-Editor ließ sich nicht laden: " + (e?.message || e)));
    return () => {
      aus = true;
      try { window.mathVirtualKeyboard?.hide(); } catch (e) { /* egal */ }
      feld.current?.remove();
      feld.current = null;
    };
  }, []);

  /* Knöpfe dürfen dem Formelfeld den Fokus nicht nehmen, sonst wüsste es
     nicht mehr, wo die Schreibmarke stand. */
  const halten = (e) => e.preventDefault();

  const setzen = (latex) => {
    const mf = feld.current;
    if (!mf) return;
    mf.insert(latex, { selectionMode: "placeholder", focus: true, format: "latex" });
    setLeer(!mf.getValue("latex").trim());
  };

  const fertig = () => {
    const mf = feld.current;
    if (!mf) return;
    aufFertig(editorZuKatex(mf.getValue("latex-expanded")));
  };

  return (
    <Dialog titel={titel} oben weit klasse="formel-dialog" aufSchliessen={aufAbbrechen}
      fuss={<>
        {aufEntfernen ? <Knopf art="gefahr" onClick={aufEntfernen}>Entfernen</Knopf> : <Knopf onClick={aufAbbrechen}>Abbrechen</Knopf>}
        <Knopf art="voll" disabled={!bereit || leer} onClick={fertig}>{anfang ? "Übernehmen" : "Einfügen"}</Knopf>
      </>}>
      <div ref={halter} className="formel-halter">{!bereit && !fehler && <p className="neben">Der Editor lädt …</p>}</div>
      {fehler && <p className="warnt">{fehler}</p>}
      <div onMouseDown={halten} onPointerDown={halten}>
        <div className="formel-bausteine">
          {FORMEL_BAUSTEINE.map(([name, latex, bild]) => (
            <button key={name} type="button" aria-label={name} title={name} onClick={() => setzen(latex)}><Formel text={"$" + bild + "$"} /></button>))}
        </div>
        <div className="zeichen-gruppen">
          {FORMEL_ZEICHEN.map((g) => (
            <button key={g.gruppe} type="button" className="zeichen-gruppe" aria-pressed={g === jetzt} onClick={() => setGruppe(g.gruppe)}>{g.gruppe}</button>))}
        </div>
        <ZeichenTasten zeichen={jetzt.zeichen} setzen={setzen} />
      </div>
      {breit && <p className="neben unten-16">Schneller mit der Tastatur: / macht einen Bruch, ^ eine Hochzahl, _ eine Tiefzahl, pi wird zu π.</p>}
    </Dialog>
  );
}
