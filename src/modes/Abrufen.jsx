/*
 * Abrufen: der Modus, der über Termine entscheidet.
 *
 *   Frage → im Kopf oder getippt antworten → einschätzen → Lösung → bewerten
 *
 * Eingeschätzt wird vor der Lösung: Nur so zeigt sich, ob man sich selbst
 * trauen kann. Die Note wählt immer der Mensch. Stimmt die getippte Antwort
 * genau, sagt die App das, mehr nicht (Regel 1).
 *
 * Was wann gilt, steht in core/abruflauf.js, der Anschluss an die Daten in
 * ui/abrufen/lauf.js. Hier wird nur gezeigt. Während einer Karte bewegt sich
 * nichts, was nicht sie selbst ist; die nächste Lösung kommt erst ins Bild,
 * wenn sie aufgedeckt wird.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { rundenOrt } from "../core/runde.js";
import { useAbruflauf } from "../ui/abrufen/lauf.js";
import Kopf from "../ui/abrufen/Kopf.jsx";
import Loesung from "../ui/abrufen/Loesung.jsx";
import { WegBisher } from "../ui/abrufen/Rechenweg.jsx";
import Unten from "../ui/abrufen/Unten.jsx";
import Meldung from "../ui/abrufen/Meldung.jsx";
import Ende from "../ui/abrufen/Ende.jsx";
import NichtsFaellig from "../ui/abrufen/NichtsFaellig.jsx";
import KarteBearbeiten from "../ui/KarteBearbeiten.jsx";
import { Passend, FrageInhalt, textStelle } from "../ui/Frage.jsx";
import Formel from "../ui/Formel.jsx";
import { useBreit } from "../ui/bedienung.js";
import { uebernehmen } from "../ui/uebergang.js";
import { useTastatur } from "../ui/basis.jsx";

export default function Abrufen({ aufSchliessen, ...orte }) {
  /* Ein anderer Ort ist eine andere Runde, eine neue Startkarte auch. Dass
     sie aus der Adresse verschwindet, ist keine (ui/abrufen/lauf.js). */
  const { basis } = rundenOrt({ ...orte, bruecke: orte.brueckeSchluessel, ganz: orte.ganzerStapel });
  const start = orte.startSchluessel || null;
  const runde = useRef({ basis, start, nr: 0 });
  if (runde.current.basis !== basis || (start && start !== runde.current.start)) runde.current = { basis, start, nr: runde.current.nr + 1 };
  runde.current.start = start;
  return <Runde key={runde.current.nr} orte={orte} aufSchliessen={aufSchliessen} />;
}

function Runde({ orte, aufSchliessen }) {
  const r = useAbruflauf(orte);
  if (!r.aufgabe && !r.lauf.ergebnisse.length) return <NichtsFaellig r={r} aufSchliessen={aufSchliessen} />;
  if (r.lauf.fertig) return <Ende r={r} aufSchliessen={aufSchliessen} />;
  return <Karte r={r} aufSchliessen={aufSchliessen} />;
}

/* Warum diese Karte gerade kommt, wenn es nicht der Plan ist. */
function lage(r) {
  if (r.lauf.cram) return "Endspurt, ändert keine Termine";
  if (r.probe) return "Probe, nichts wird gespeichert";
  if (r.aufgabe.wiederholung) return r.aufgabe.grund === "langsam" ? "Zur Festigung" : "Noch einmal";
  if (r.lauf.zusatz === "vorziehen" || r.aufgabe.vorgezogen) return "Vorgezogen, zählt als Übung";
  return null;
}

/* So klein wird die Frage beim Aufdecken, nie unter lesbare 17 Punkte. */
const KLEINER = 0.56, KLEINSTE = 17;

function Karte({ r, aufSchliessen }) {
  const { lauf, aufgabe, teile, wo, rechenweg } = r;
  const breit = useBreit();
  const auf = lauf.phase === "aufgedeckt";
  const tippPhase = lauf.phase === "tippen";
  const [tippt, setTippt] = useState(null);
  /* Im Kopf ist die Vorgabe; das Feld gilt nur für diese eine Karte. */
  const wahlfrei = r.einTippOffen || Boolean(aufgabe.wiederholung);
  const feldOffen = tippPhase && (rechenweg || !wahlfrei || tippt === wo || lauf.eingabe !== "");
  const feld = useRef(null);
  const mitte = useRef(null);
  const [bearbeitet, setBearbeitet] = useState(null);

  /* Beim Aufdecken wandert die Frage nach oben und wird klein, mit denselben
     Umbrüchen: Schrift und Breite schrumpfen gemeinsam. */
  const vorher = useRef(null);
  if (vorher.current === null) vorher.current = { wo, stelle: auf ? uebernehmen(aufgabe.schluessel)?.lage || null : null };
  const aufdecken = (fn) => { vorher.current = { wo, stelle: textStelle(mitte.current) }; fn(); };
  const von = vorher.current.wo === wo ? vorher.current.stelle : null;
  const klein = rechenweg ? 40 * KLEINER : von ? Math.max(KLEINSTE, von.schrift * KLEINER) : 40 * KLEINER;
  const gewandert = useRef(null);
  useLayoutEffect(() => {
    if (!auf || !von || gewandert.current === wo) return;
    gewandert.current = wo;
    const nach = textStelle(mitte.current);
    const wechsel = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--wechsel"));
    const text = mitte.current.querySelector(".abruf-frage .passend-text");
    if (!nach || !(wechsel > 0) || !text.animate) return;
    const platz = text.parentNode;
    platz.classList.add("wandert");
    text.animate([{ transform: `translate(${von.x - nach.x}px, ${von.y - nach.y}px) scale(${von.schrift / nach.schrift})`, opacity: 1 }, {}],
      { duration: 240, easing: "cubic-bezier(.3,0,.1,1)" }).finished.catch(() => {}).finally(() => platz.classList.remove("wandert"));
  }, [wo, auf]);

  /* Synchron, sonst öffnet das iPhone die Tastatur nicht. */
  const tippen = (zeichen = "") => {
    flushSync(() => { setTippt(wo); if (zeichen) r.schreiben(zeichen); });
    feld.current?.focus({ preventScroll: true });
  };
  const imKopf = () => { setTippt(null); r.schreiben(""); };
  useEffect(() => { if (feldOffen && (rechenweg || breit)) feld.current?.focus({ preventScroll: true }); }, [wo, lauf.schrittNr, feldOffen]);

  const fertig = () => aufdecken(r.antwortFertig);
  const waehlen = (wert) => aufdecken(() => r.einschaetzen(wert));
  const eingabeTaste = () => {
    if (tippPhase) {
      if (rechenweg) { if (lauf.eingabe.trim()) r.schrittPruefen(); }
      /* Steht die Einschätzung schon da, beendet Enter nur das Schreiben. */
      else if (r.einTippOffen) document.activeElement?.blur?.();
      else fertig();
    } else if (auf && lauf.innehalten) r.nachInnehalten();
    else if (auf && r.vorschlag) r.bewerten(r.vorschlag);
  };
  const inMaske = (e) => e.target?.classList?.contains("maske-feld");
  /* Die Ziffer, solange kein Feld den Fokus hat; beim Schreiben Alt+Ziffer. */
  const ziffer = (n) => ({
    auchBeimTippen: true, wenn: (e, imFeld) => (!imFeld || e.altKey) && !e.ctrlKey && !e.metaKey && !inMaske(e),
    fn: () => { if (auf) r.bewerten(n); else if (n <= 3 && (r.einTippOffen || lauf.phase === "konfidenz")) waehlen(n); },
  });
  useTastatur({
    ...Object.fromEntries([1, 2, 3, 4].flatMap((n) => [["Digit" + n, ziffer(n)], ["Numpad" + n, ziffer(n)]])),
    /* Nur bei leerem Feld: Wer „die Zelle“ tippt, braucht das Leerzeichen. */
    " ": { auchBeimTippen: true, wenn: (e) => tippPhase && !rechenweg && !r.einTippOffen && !r.getippt && !inMaske(e), fn: fertig },
    Enter: { auchBeimTippen: true, fn: eingabeTaste },
    Backspace: () => r.weiterschreiben(),
    Escape: { auchBeimTippen: true, fn: (e) => {
      if (e.target?.matches?.("input, textarea")) { e.target.blur(); if (!lauf.eingabe && !rechenweg) setTippt(null); } else aufSchliessen();
    } },
    e: () => { if (auf) setBearbeitet(aufgabe.karte); },
    s: () => r.markieren(),
    z: () => r.rueckgaengig(), Z: () => r.rueckgaengig(),
  });
  /* Am PC öffnet Lostippen das Feld. */
  useEffect(() => {
    if (!breit || !tippPhase || rechenweg || feldOffen) return undefined;
    const taste = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !/^\p{L}$/u.test(e.key) || /^[esz]$/i.test(e.key)) return;
      if (e.target.closest?.("input, textarea, select, .schleier, .menue, math-field")) return;
      e.preventDefault();
      tippen(e.key);
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  const grund = lage(r);
  const kleiner = !breit && (auf || rechenweg);
  return (
    <div className={"abrufen" + (auf ? " auf" : "") + (feldOffen ? " schreibt" : "") + (rechenweg ? " weg" : "")}>
      <Kopf r={r} aufSchliessen={aufSchliessen} bearbeiten={() => setBearbeitet(aufgabe.karte)} />
      <main ref={mitte} className="abruf-mitte" key={wo}>
        <Passend className={"abruf-frage" + (teile.frageBild ? " bild" : "")}
          style={von && kleiner && !rechenweg ? { "--frage-breite": Math.ceil(von.breite * klein / von.schrift + 1) + "px" } : undefined}
          gross={breit ? 46 : kleiner ? klein : 40} klein={kleiner ? KLEINSTE : 22}>
          {grund && !auf && <span className="neben abruf-lage">{grund}</span>}
          <FrageInhalt teile={teile} aufgedeckt={auf} eingabe={lauf.eingabe} bild={{
            vergroessern: auf, eingaben: lauf.masken,
            aufEingabe: tippPhase && !rechenweg && !aufgabe.karte.diagramm ? r.maskeSchreiben : undefined }} />
        </Passend>
        {rechenweg && !auf && <WegBisher r={r} />}
        {auf && <Loesung r={r} breit={breit} />}
        <div className="abruf-rand">
          {r.hinweisDa && (lauf.mitHinweis
            ? <p className="abruf-hinweis"><Formel text={r.hinweis} /></p>
            : <button type="button" className="textknopf" onClick={r.hinweisZeigen}>Hinweis zeigen</button>)}
          <Meldung r={r} umbauen={setBearbeitet} />
        </div>
      </main>
      <Unten r={r} feld={feld} feldOffen={feldOffen} wahlfrei={wahlfrei} tippen={tippen} imKopf={imKopf}
        waehlen={waehlen} fertig={fertig} breit={breit} />
      {bearbeitet && (
        <KarteBearbeiten karte={bearbeitet} aufSchliessen={() => setBearbeitet(null)}
          aufGeloescht={(k) => r.karteHeraus(k.id)} aufGespeichert={r.karteErneuert} />
      )}
    </div>
  );
}
