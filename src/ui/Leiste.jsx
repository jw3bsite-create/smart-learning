/*
 * Die Leiste: Start, Fächer, Abrufen, Stapel, Mehr. Sie schwebt unten und
 * bleibt über alle Seiten eingehängt, damit die Markierung zum neuen Platz
 * gleitet. Im breiten Fenster steht links die Seitenleiste (Seitenleiste.jsx);
 * Ziele, Zeichen und „Fortsetzen“ nimmt sie von hier.
 *
 * Ein Tipp auf den Anker beginnt sofort mit der ersten Frage, oder geht in
 * seiner unterbrochenen Runde weiter; die Leiste sinkt erst danach weg.
 * Gedrückt gehalten (oder Rechtsklick, oder Umschalt+Enter) öffnet er die
 * Auswahl: wie viele Karten, welche Fächer. Ein Tipp auf den Reiter, auf dem
 * man steht, führt nach oben. Das Ziehen steht in leistenzug.js.
 */

import React, { useEffect, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { gehe, jetzigerWeg, reiterVon, START } from "./wege.js";
import { dranText } from "../core/warteschlange.js";
import { ankerWeg, beendetSatz, rundeBalken, rundeFortschritt, rundenName } from "../core/runde.js";
import { rundenLaden, useRunden, useRundenDort, rundeLoeschen } from "./runde.js";
import { useKurzmeldung } from "./Kurzmeldung.jsx";
import { bestaetigen } from "./Rueckfragen.jsx";
import { SymbolKnopf } from "./basis.jsx";
import { AnkerForm } from "./Lote.jsx";
import RundenBlatt from "./RundenBlatt.jsx";
import { bereitWeg, useBereitWeg } from "./abrufen/bereit.js";
import { bewegt } from "./uebergang.js";
import { schrumpfStand } from "../core/leistenform.js";
import { useLeistenzug } from "./leistenzug.js";

export const ABRUFEN = 2;
export const REITER = [
  { name: "Start", ziel: START }, { name: "Fächer", ziel: "/faecher" }, { name: "Abrufen", ziel: "/abrufen/alle" },
  { name: "Stapel", ziel: "/" }, { name: "Mehr", ziel: "/mehr" },
];

const strich = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
const s = { width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": true };

/** Der Anker, oder der Blitz, wer ihn lieber mag. `faden`: er hängt an einer Linie. */
export const AnkerZeichen = ({ blitz, faden = false }) => (
  <svg {...s} {...strich} strokeWidth="1.8">
    {blitz ? <path d="M13 2L4 14h7l-1 8 9-12h-7z" /> : <>
      {faden && <path d="M12 -20V1.7" strokeWidth="1.3" strokeLinecap="butt" />}<g transform="translate(12 1.7)"><AnkerForm faden={faden ? 1.3 : 0} /></g></>}
  </svg>);

export function Zeichen({ i, blitz }) {
  if (i === 0) return <svg {...s} {...strich}><path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" /></svg>;
  if (i === 1) return (
    <svg {...s} {...strich}>
      <rect x="3.5" y="4" width="4.6" height="16" rx="1.3" /><rect x="8.1" y="7" width="4.6" height="13" rx="1.3" />
      <rect x="14.6" y="5.2" width="4.4" height="15" rx="1.3" transform="rotate(-13 16.8 12.7)" />
      <path d="M3.5 8h4.6M8.1 16.3h4.6" />
    </svg>);
  if (i === ABRUFEN) return (
    /* Bewegt werden die Hüllen, nicht die Zeichnung: Teile einer Zeichnung zu verschieben setzte sie jedes Mal neu. */
    <span className="reiter-zeichen"><span className={blitz ? undefined : "anker-schwung"}><span className="anker-senken"><AnkerZeichen blitz={blitz} faden /></span></span></span>);
  if (i === "punkte") return <svg {...s} {...strich}><path d="M6 20v-6M12 20V4M18 20v-9" /></svg>;
  if (i === "fehler") return <svg {...s} {...strich}><rect x="5" y="3.5" width="14" height="17" rx="2.2" /><path d="M9.8 9.8l4.4 4.4M14.2 9.8l-4.4 4.4" /></svg>;
  if (i === 3) return <svg {...s} {...strich}><rect x="4" y="9" width="16" height="11" rx="2.5" /><path d="M6.5 5.8h11M8.5 3h7" /></svg>;
  return <svg {...s} {...strich} strokeWidth="1.6"><path d="M4.5 7h15M4.5 12h15M4.5 17h15" /></svg>;
}

/*
 * Unter der Maus schwingt der Anker einmal klein und immer zu Ende, auch wenn
 * sie schon weg ist, danach ruht er eine Sekunde (Regel 291).
 */
const SCHWUNG_MS = 1000, RUHE_MS = 1000;
const SCHWUNG = [0, 3, -2, 1, 0].map((grad) => ({ transform: `rotate(${grad}deg)`, easing: "ease-in-out" }));
let wiederAb = 0;
function pendeln(e) {
  if (e.pointerType !== "mouse" || e.buttons || Date.now() < wiederAb || !bewegt()) return;
  wiederAb = Date.now() + SCHWUNG_MS + RUHE_MS;
  e.currentTarget.querySelector(".anker-schwung")?.animate(SCHWUNG, SCHWUNG_MS);
}

/** Wohin die Einträge führen, für die Leiste unten und die Seitenleiste. `gewaehlt` gilt nur unten: der Reiter, aus dem man kam. */
export function useLeistenwege(weg) {
  const { offen } = useDaten();
  const pfad = weg.join("/");
  /* Wohin es gerade geht: Die Marke wartet nicht, bis die Seite steht. */
  const [hin, setHin] = useState(null);
  useEffect(() => { setHin(null); }, [pfad]);
  /* `wer` ist ein Platz in REITER oder, mit eigenem `ziel`, ein Eintrag, den es nur in der Seitenleiste gibt. */
  const oeffnen = (wer, ziel = null) => {
    /* Auf der Startseite öffnet der Anker genau die Frage, die dort steht. */
    const dorthin = ziel || (wer !== ABRUFEN ? REITER[wer].ziel : (jetzigerWeg() === START && bereitWeg()) || ankerWeg(rundenLaden()));
    if (dorthin === jetzigerWeg()) { setHin(null); window.scrollTo({ top: 0, behavior: bewegt() ? "smooth" : "auto" }); return; }
    setHin(wer);
    gehe(dorthin);
  };
  const faellig = offen?.heute ?? offen?.gesamt ?? 0;
  return { gewaehlt: reiterVon("/" + pfad), hin, oeffnen,
    abrufenSatz: "Abrufen, " + (faellig ? (offen.rest ? faellig + " heute" : dranText(offen)) : "nichts fällig") + ". Gedrückt halten: auswählen" };
}

export default function Leiste({ weg, geht = false }) {
  const { einstellungen } = useDaten();
  const [wahl, setWahl] = useState(false);
  const { gewaehlt, hin, oeffnen, abrufenSatz } = useLeistenwege(weg);
  const ort = hin ?? gewaehlt;
  const { leiste, form, kreis, griffe } = useLeistenzug({ ort, oeffnen, halten: () => setWahl(true) });
  return (
    <>
      <div className={"leiste-verlauf" + (geht ? " geht" : "")} aria-hidden="true" />
      <nav ref={leiste} className={"hauptleiste" + (geht ? " geht" : "")} inert={geht} aria-label="Hauptwege" {...griffe}>
        <i ref={kreis} className="anker-kreis" aria-hidden="true" /><i ref={form} className="leiste-form" aria-hidden="true" />
        {REITER.map((r, i) => (
          <button key={r.name} type="button" data-i={i} style={{ "--i": i }}
            className={"reiter" + (i === ort ? " an" : "") + (i === ABRUFEN ? " abruf" : "") + (i === ABRUFEN && (ort === ABRUFEN || wahl) ? " sinkt" : "")}
            onPointerEnter={i === ABRUFEN ? (e) => pendeln(e) : undefined}
            aria-current={i === gewaehlt ? "page" : undefined}
            aria-label={i === ABRUFEN ? abrufenSatz : undefined}>
            {i === ABRUFEN ? <Zeichen i={i} blitz={einstellungen.abrufzeichen === "blitz"} /> : <span className="reiter-bild"><Zeichen i={i} /></span>}
            <span className="reiter-wort">{r.name}</span>
          </button>
        ))}
      </nav>
      {wahl && !geht && <RundenBlatt aufSchliessen={() => setWahl(false)} />}
    </>
  );
}

/**
 * Eine unterbrochene Runde wartet hier, auf jeder Seite außer beim Lernen und
 * außer dort, wo sie selbst steht. Liegen mehrere, zeigt es eine zweite Kante
 * darüber an; nach dem Beenden sagt eine Meldung, welche jetzt da ist.
 * Ein Tipp führt zu der Karte zurück, an der man war. Das Kreuz beendet sie:
 * Bewertetes bleibt verbucht, nur Reihenfolge und Wiedervorlagen verfallen.
 *
 * `inLeiste`: in der Seitenleiste über „Abrufen“, mit Balken, schmal nur als Zeichen. Beginnt eine Runde, bleibt
 * sie dort stehen, bis die Leiste hinausgeglitten ist (`inRunde`, `auf`).
 */
const ABSPIELEN = <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.5 4.2v11.6L15.8 10z" /></svg>;

/** Klein, solange nach unten gerollt wird (nur über der Leiste unten, Stilblatt). Jede neue Seite beginnt ganz. */
function useGeschrumpft(weg) {
  const [klein, setKlein] = useState(false);
  useEffect(() => {
    let stand = { klein: false, wende: window.scrollY };
    setKlein(false);
    const rollen = () => {
      stand = schrumpfStand(stand, window.scrollY, document.documentElement.scrollHeight - window.innerHeight);
      setKlein(stand.klein);
    };
    window.addEventListener("scroll", rollen, { passive: true });
    return () => window.removeEventListener("scroll", rollen);
  }, [weg]);
  return klein;
}

export function Fortsetzen({ weg, inLeiste = false, inRunde = false, auf = true }) {
  /* In den Einstellungen reicht immer der Knopf. */
  const geschrumpft = useGeschrumpft(weg);
  const klein = geschrumpft || weg.startsWith("/einstellungen");
  const { stapel, ordner, faecher } = useDaten();
  const runden = useRunden(), dort = useRundenDort();
  /* Steht sie gerade auf der Startseite, wartet sie nirgends. */
  const bereit = useBereitWeg();
  const wartend = runden.filter((r) => !dort.includes(r.basis) && !(weg === START && r.weg === bereit));
  const runde = wartend[0], mehr = wartend.length;
  const [melden, meldung] = useKurzmeldung();
  useEffect(() => {
    if (inLeiste) return undefined;
    const k = document.documentElement.classList;
    k.toggle("mit-runde", Boolean(runde));
    k.toggle("mit-runden", mehr > 1);
    k.toggle("runde-klein", Boolean(runde) && klein);
    return () => k.remove("mit-runde", "mit-runden", "runde-klein");
  }, [Boolean(runde), mehr > 1, klein]);
  const zuletzt = useRef(null);
  if (inRunde) return auf ? null : zuletzt.current;
  zuletzt.current = null;
  if (!runde) return meldung || null;
  const name = rundenName(runde, { stapel, ordner, faecher });
  const { geschafft, noch } = rundeFortschritt(runde);
  const beenden = async () => {
    const ja = await bestaetigen({
      titel: "Runde „" + name + "“ beenden?",
      text: "Was du bewertet hast, bleibt gespeichert. Die übrigen Karten kommen, wenn sie wieder dran sind.",
      ja: "Beenden", nein: "Offen lassen",
    });
    if (!ja) return;
    const naechste = wartend[1];
    rundeLoeschen(runde.id);
    if (naechste) melden(beendetSatz(name, rundenName(naechste, { stapel, ordner, faecher }), rundeFortschritt(naechste).noch));
  };
  const bereich = { role: "region", "aria-label": mehr > 1 ? "Offene Runde, " + mehr + " Runden offen" : "Offene Runde" };
  if (inLeiste) {
    const balken = rundeBalken(runde);
    return zuletzt.current = (
      <div className="sl-runde">
        {mehr > 1 && <div className="sl-dahinter" aria-hidden="true">{mehr} Runden offen</div>}
        <div key={runde.id} className="sl-karte" {...bereich}>
          <button type="button" className="sl-los" data-schild={"Fortsetzen: " + name} onClick={() => gehe(runde.weg)}>
            {ABSPIELEN}
            <span className="nur-vorlesen">Fortsetzen: </span>
            <span className="sl-worte">
              <span className="fortsetzen-name">{name}</span>
              <span className="neben">noch {balken.noch} von {balken.gesamt}</span>
              <span className="sl-balken" aria-hidden="true">{balken.stuecke.map((anteil, i) => <span key={i}><i style={{ transform: `scaleX(${anteil})` }} /></span>)}</span>
            </span>
          </button>
          <SymbolKnopf symbol="kreuz" groesse={16} titel="Runde beenden" onClick={beenden} />
        </div>
        {meldung}
      </div>
    );
  }
  return (
    <>
      {mehr > 1 && <div className="fortsetzen-dahinter" aria-hidden="true">{mehr} Runden offen</div>}
      {/* Mit neuer Kennung neu eingesetzt: Die nachrückende Runde kommt sichtbar von hinten. */}
      <div key={runde.id} className="fortsetzen" {...bereich}>
        <button type="button" className="fortsetzen-los" onClick={() => gehe(runde.weg)}>
          <span className="fortsetzen-zeichen">{ABSPIELEN}</span>
          <span className="nur-vorlesen">Fortsetzen: </span>
          <span className="fortsetzen-worte">
            <span className="fortsetzen-name">{name}</span>
            <span className="fortsetzen-rest">{geschafft > 0 ? geschafft + " geschafft, noch " + noch : "noch " + noch}</span>
          </span>
        </button>
        <SymbolKnopf symbol="kreuz" groesse={18} titel="Runde beenden" onClick={beenden} />
      </div>
      <button type="button" className="fortsetzen-knopf" aria-label={"Fortsetzen: " + name} onClick={() => gehe(runde.weg)}>
        {ABSPIELEN}{mehr > 1 && <span aria-hidden="true">{mehr}</span>}
      </button>
      {meldung}
    </>
  );
}
