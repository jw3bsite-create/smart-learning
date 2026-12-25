/* Bausteine, aus denen alle Seiten der Einstellungen bestehen. */

import React, { useState } from "react";
import { HilfeLink, Pillen, Regler } from "../basis.jsx";

/** Ein Teil einer Seite: Überschrift, höchstens ein Satz, dann Zeilen. */
export function Teil({ titel, text, hilfe, children }) {
  return (
    <section className="teil">
      {titel && <h3>{titel}{hilfe && <HilfeLink frage={hilfe} titel={titel} />}</h3>}
      {text && <p className="neben erklaerung unten-12">{text}</p>}
      {children}
    </section>
  );
}

/** Wenige Möglichkeiten nebeneinander. */
export const Wahl = ({ titel, text, ...rest }) => (
  <>
    <h3 className="wahl-kopf">{titel}</h3>
    {text && <p className="neben erklaerung unten-12">{text}</p>}
    <Pillen label={titel} className="wahl-pillen" {...rest} />
  </>
);

/** Ein Regler mit seinem Wert rechts in der Überschrift. */
export const ReglerWahl = ({ titel, text, ...rest }) => (
  <>
    <div className="wahl-kopf"><h3>{titel}</h3><span className="neben">{text}</span></div>
    <Regler name={titel} text={text} {...rest} />
  </>
);

export function SchalterZeile({ name, unter, an, setzen, disabled = false }) {
  return (
    <label className="listenzeile schalter">
      <span>{name}{unter && <span className="zeile-unter">{unter}</span>}</span>
      <input type="checkbox" checked={Boolean(an)} disabled={disabled} onChange={(e) => setzen(e.target.checked)} />
    </label>
  );
}

/** Eine Zeile mit einer Zahl. Leer schreibt 0; `leer` steht dann im Feld.
    `folge(zahl)` sagt darunter, was das heißt, schon beim Tippen. `nurAnsehen`: Getipptes gilt nicht, das Verlassen stellt zurück. */
export function ZahlZeile({ name, unter, folge = null, nurAnsehen = false, wert, setzen, leer = "", von = 0, bis = 500 }) {
  const [text, setText] = useState(null);
  const zahl = text === null ? wert : text === "" ? von : Math.max(von, Math.min(bis, Number(text)));
  const fertig = () => {
    if (text !== null && !nurAnsehen) setzen(zahl);
    setText(null);
  };
  return (
    <label className="listenzeile">
      <span className="dehnen"><span className="zeile-name">{name}</span>{unter && <span className="zeile-unter">{unter}</span>}
        {folge && <span className="zeile-unter">{folge(zahl || 0)}</span>}</span>
      <input className="feld klein zahl-kurz" inputMode="numeric" placeholder={String(leer)} value={text ?? (wert || "")}
        onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 4))}
        onBlur={fertig} onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); }} />
    </label>
  );
}

/** Der sechsstellige Code des zweiten Faktors. Das Telefon füllt ihn, wenn es ihn kennt. */
export const CodeFeld = ({ wert, setzen, className = "" }) => (
  <label className={"beschriftung " + className}>Code aus deiner Code-App
    <input className="feld oben-8" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="123456"
      value={wert} onChange={(e) => setzen(e.target.value.replace(/\D/g, "").slice(0, 6))} />
  </label>
);

/** Was gerade geschehen ist: eine Linie links, rot bei einem Fehler. */
export function Auskunft({ gut = true, children, className = "oben-16" }) {
  if (!children) return null;
  return <div className={"auskunft " + (gut ? "" : "schlecht ") + className} role={gut ? "status" : "alert"}>{children}</div>;
}

/** Text in die Zwischenablage; `null`, wenn der Browser es nicht erlaubt. */
export async function kopieren(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return null; }
}
