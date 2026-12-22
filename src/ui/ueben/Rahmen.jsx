/*
 * Der Rahmen aller Übungen, gebaut wie das Abrufen (ui/abrufen/): oben
 * verlassen, wie weit, und alles Übrige hinter drei Punkten.
 *
 *   art ""         füllt den Bildschirm: Frage in der Mitte, Antworten unten
 *   art "schreibt" ebenso, aber oben, weil unten die Tastatur steht
 *   art "blatt"    eine Seite zum Scrollen, der Kopf klebt
 *
 * `balken`: Anteile 0 bis 1 je Stück (core/fortschritt.js, inStuecke).
 */

import React, { useContext, useState } from "react";
import { modusNachName } from "../../modes/modi.js";
import { gehe } from "../wege.js";
import { NurAnsehen } from "../korbprobe.js";
import { useBreit } from "../bedienung.js";
import { SchalterZeile } from "../einstellungen/teile.jsx";
import { Dialog, HakenZeile, Knopf, Menue, MenuePunkt, Symbol, SymbolKnopf, WahlBlatt, useTastatur } from "../basis.jsx";
import { UebungsBereich } from "./bereich.js";

export default function Uebung({ titel, aufSchliessen, balken = null, rechts = null, menue = null, kuerzel = [], art = "", className = "", children }) {
  const [fenster, setFenster] = useState(null);     // "tasten" | "was"
  const breit = useBreit();
  const nurAnsehen = useContext(NurAnsehen);
  const was = modusNachName(titel)?.text;
  useTastatur({ "?": () => setFenster("tasten") }, kuerzel.length > 0);
  const voll = balken ? balken.reduce((a, b) => a + b, 0) / balken.length : 0;
  return (
    <div className={"abrufen ueben " + art + (className ? " " + className : "")}>
      <header className="abruf-kopf">
        <SymbolKnopf symbol="kreuz" groesse={26} titel="Beenden" onClick={aufSchliessen} />
        {balken ? (
          <div className="abruf-balken" role="progressbar" aria-label="Was schon sitzt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(voll * 100)}>
            {balken.map((anteil, i) => <span key={i}><i style={{ transform: `scaleX(${anteil})` }} /></span>)}
          </div>
        ) : <span className="dehnen" />}
        {rechts}
        <Menue titel={titel} knopf={<SymbolKnopf symbol="mehr" titel="Mehr" />}>
          {menue}
          {was && <MenuePunkt symbol="frage" onClick={() => setFenster("was")}>Was ist das?</MenuePunkt>}
          {breit && kuerzel.length > 0 && <MenuePunkt symbol="tastatur" onClick={() => setFenster("tasten")}>Tasten</MenuePunkt>}
          <MenuePunkt symbol="zahnrad" onClick={() => gehe("/einstellungen/lernen")}>Einstellungen</MenuePunkt>
        </Menue>
      </header>
      {nurAnsehen && <p className="ueben-probe neben">Aus dem Papierkorb, nichts wird gespeichert.</p>}
      {children}
      {fenster === "was" && (
        <Dialog titel={titel} aufSchliessen={() => setFenster(null)}>
          <p className="unten-8">{was}</p>
          <p className="neben">Eine Übung: Sie zählt für deinen Lerntag, verschiebt aber keine Termine.</p>
        </Dialog>
      )}
      {fenster === "tasten" && <Tasten kuerzel={kuerzel} aufSchliessen={() => setFenster(null)} />}
    </div>
  );
}

/** `kuerzel`: [[["1", "2"], "Was sie tun"], …] */
export function Tasten({ kuerzel, aufSchliessen, children }) {
  return (
    <Dialog titel="Tasten" aufSchliessen={aufSchliessen}>
      <dl className="tasten-liste">
        {kuerzel.map(([tasten, was]) => (
          <div key={was}><dt>{tasten.map((t) => <kbd key={t}>{t}</kbd>)}</dt><dd>{was}</dd></div>
        ))}
      </dl>
      {children}
    </Dialog>
  );
}

/** Wie viele noch kommen, neben dem Balken. */
export const Noch = ({ zahl }) => <span className="abruf-noch">noch {zahl}</span>;

/**
 * Das Blatt vor einer Übung: was sie ist, die wenigen Wahlen als Zeilen,
 * unten der eine große Knopf.
 */
export function Start({ titel, worum, text, los, losText, gesperrt = false, daneben = null, children }) {
  const bereich = useContext(UebungsBereich);
  /* Enter beginnt, außer man steht auf einem Knopf. */
  useTastatur({ Enter: { fn: los, wenn: (e) => !e.repeat && !e.target?.closest?.("button, a, input") } }, !gesperrt);
  const ort = [worum, bereich?.titel].filter(Boolean).join(", ");
  return (
    <>
      <main className="ueben-start">
        <h1 className="seite-titel">{titel}</h1>
        {ort && <p className="ueben-worum">{ort}</p>}
        {text && <p className="neben ueben-text">{text}</p>}
        {children}
      </main>
      <footer className="ueben-unten">
        <Knopf art="voll breit" disabled={gesperrt} onClick={los}>{losText}</Knopf>
        {daneben}
      </footer>
    </>
  );
}

/** Eine Wahl als Zeile: links der Name, rechts der Stand, ein Blatt zum Ändern. */
export function WahlZeile({ name, wahl, wert, setzen }) {
  const [offen, setOffen] = useState(false);
  return (
    <>
      <button type="button" className="listenzeile" onClick={() => setOffen(true)}>
        <span className="dehnen">{name}</span>
        <span className="zeile-wert">{wahl.find((w) => w.wert === wert)?.name}</span>
      </button>
      {offen && <WahlBlatt titel={name} wahl={wahl} wert={wert} setzen={setzen} aufSchliessen={() => setOffen(false)} />}
    </>
  );
}

/** Mehreres davon, mindestens eines. */
export function MehrereZeile({ name, wahl, werte, setzen }) {
  const [offen, setOffen] = useState(false);
  const an = wahl.filter((w) => werte[w.wert]);
  const um = (w) => { if (!(werte[w.wert] && an.length === 1)) setzen({ ...werte, [w.wert]: !werte[w.wert] }); };
  return (
    <>
      <button type="button" className="listenzeile" onClick={() => setOffen(true)}>
        <span className="dehnen">{name}</span>
        <span className="zeile-wert">{an.length === wahl.length ? "Alle" : an.map((w) => w.name).join(", ")}</span>
      </button>
      {offen && (
        <Dialog titel={name} aufSchliessen={() => setOffen(false)} fuss={<Knopf art="voll" onClick={() => setOffen(false)}>Fertig</Knopf>}>
          <div className="blatt-zeilen">{wahl.map((w) => <HakenZeile key={w.wert} name={w.name} an={Boolean(werte[w.wert])} tun={() => um(w)} />)}</div>
        </Dialog>
      )}
    </>
  );
}

/** Nur, was einen Stern trägt. */
export const NurMarkierte = ({ an, setzen }) => <SchalterZeile name="Nur markierte Karten" an={an} setzen={setzen} />;

/** Es gibt hier nichts zu üben: warum, und was stattdessen geht. */
export function NichtsZuUeben({ uebung, setId, titel = "Noch keine Karten.", text = "Zum Üben braucht der Stapel Karten mit zwei Seiten.",
  knopf = "Karten anlegen", tun = () => gehe("/stapel/" + setId + "/bearbeiten"), aufSchliessen }) {
  return (
    <Uebung titel={uebung} aufSchliessen={aufSchliessen} art="blatt">
      <main className="ueben-start ueben-leer">
        <h1>{titel}</h1>
        <p className="neben">{text}</p>
      </main>
      {knopf && <footer className="ueben-unten"><Knopf art="voll breit" onClick={tun}>{knopf}</Knopf></footer>}
    </Uebung>
  );
}

/** Woran man sieht, wie es war: nie nur an der Farbe. */
export const UrteilZeichen = ({ gut }) => <Symbol name={gut ? "haken" : "kreuz"} groesse={22} strokeWidth={2.2} />;
