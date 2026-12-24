/*
 * Gleichung des Tages (core/reaktionen.js): vor jedem Teilchen ein Feld für
 * die Zahl, darunter die Zahlen zum Antippen; mit Tastatur geht es auch. Bei
 * manchen Aufgaben fehlt ein Teilchen und wird selbst eingetragen. Geprüft
 * wird an der Atom- und Ladungsbilanz.
 *
 * Verbucht nichts: Die Aufgabe ist keine Karte. Was heute gelöst wurde, merkt
 * sich das Gerät bis zum nächsten Lerntag. Steht auf der Startseite und im
 * Fach Chemie.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  aufgabeDesTages, anzeigeTeile, koeffizientenLesen, pruefeGleichung, gleicheFormel, hinweise, loesungsweg, namenZeigen,
  STUFEN, vorratFuer,
} from "../core/reaktionen.js";
import { useDaten } from "../core/store.jsx";
import { tagesSchluessel } from "../core/util.js";
import { Knopf, Pillen, Dialog } from "./basis.jsx";
import { ANTWORTFELD, useBreit } from "./bedienung.js";

const SPEICHER = "kk:reaktion";
/* Zum Antippen stehen 1 bis 12 da, der Rest unter „mehr“; größer als 25 ist keine
   Lösung. „mehr“ steht immer da: Sonst verriete es, dass eine große Zahl fehlt. */
const VORN = 12;
const ZAHLEN = Array.from({ length: 25 }, (_, i) => i + 1);

function geloestHeute() {
  try {
    const roh = JSON.parse(localStorage.getItem(SPEICHER) || "null");
    return roh && roh.tag === tagesSchluessel() ? roh.ids || [] : [];
  } catch { return []; }
}
function alsGeloestMerken(id) {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify({ tag: tagesSchluessel(), ids: [...new Set([...geloestHeute(), id])] }));
  } catch { /* privates Fenster: dann eben nicht gemerkt */ }
}

/** Formel mit tiefen Indizes und hoher Ladung. */
export function FormelChemie({ formel }) {
  return (
    <span className="chemie-formel">
      {anzeigeTeile(formel).map((t, i) => (t.art === "tief" ? <sub key={i}>{t.text}</sub>
        : t.art === "hoch" ? <sup key={i}>{t.text}</sup> : <React.Fragment key={i}>{t.text}</React.Fragment>))}
    </span>
  );
}

/* Ein Wechsel der Stufe baut die Aufgabe neu auf, sonst blieben Zahlen der
   vorigen Gleichung stehen. */
export default function ReaktionDesTages() {
  const { einstellungen, setzeEinstellung } = useDaten();
  const stufe = STUFEN.some((s) => s.id === einstellungen.reaktionStufe) ? einstellungen.reaktionStufe : "alle";
  return (
    <div className="gleichung">
      <div className="gleichung-kopf">
        <h2>Gleichung des Tages</h2>
        <Pillen label="Schwierigkeit" wert={stufe} setzen={(id) => setzeEinstellung("reaktionStufe", id)}
          wahl={STUFEN.map((s) => ({ wert: s.id, name: s.name }))} />
      </div>
      <Gleichung key={stufe} stufe={stufe} />
    </div>
  );
}

function Weg({ aufgabe, offen, aufSchliessen }) {
  return (
    <Dialog titel={offen ? "So geht sie auf" : "So gleicht man aus"} aufSchliessen={aufSchliessen}>
      {offen && (
        <>
          {aufgabe.erklaerung && <p className="unten-16">{aufgabe.erklaerung}</p>}
          <table className="gleichung-weg unten-24"><tbody>
            {loesungsweg(aufgabe).map((z) => (
              <tr key={z.element}><th scope="row">{z.element}</th><td>links {z.links}</td><td>rechts {z.rechts}</td><td className="zahlen">= {z.summe}</td></tr>))}
          </tbody></table>
        </>
      )}
      <ol className="gleichung-regeln neben unten-16">
        <li>Schreib auf, wie viele Atome jeder Sorte links und rechts stehen.</li>
        <li>Ändere nur die großen Zahlen vor den Teilchen. Die kleinen gehören zur Formel; änderst du sie, wird ein anderer Stoff daraus.</li>
        <li>Fang mit dem Element an, das in den wenigsten Stoffen steckt. Sauerstoff und Wasserstoff kommen zuletzt.</li>
        <li>Geht es mit halben Zahlen auf, verdopple alles. Am Ende gelten die kleinsten ganzen Zahlen.</li>
        <li>Bei Ionen muss auch die Summe der Ladungen links und rechts gleich sein.</li>
      </ol>
    </Dialog>
  );
}

function urteil(e) {
  if (e.status === "ausgeglichen") return "Geht auf. Links und rechts steht gleich viel.";
  if (e.status === "kuerzbar") return "Geht auf, aber es gibt noch kleinere Zahlen.";
  if (e.status === "zahl") return "Nur ganze Zahlen ab 1. Ein leeres Feld zählt als 1.";
  if (e.status === "formel") return "Das fehlende Teilchen stimmt noch nicht.";
  if (e.status === "unlesbar") return "Die Gleichung lässt sich nicht lesen.";
  const falsch = (e.bilanz || []).filter((b) => b.links !== b.rechts).map((b) => b.element + ": links " + b.links + ", rechts " + b.rechts);
  if (e.ladung?.links !== e.ladung?.rechts) falsch.push("Ladung: links " + e.ladung.links + ", rechts " + e.ladung.rechts);
  return "Noch nicht. " + falsch.join("; ") + ".";
}

function Gleichung({ stufe }) {
  const vorrat = useMemo(() => vorratFuer(stufe), [stufe]);
  const [versatz, setVersatz] = useState(0);
  const aufgabe = useMemo(() => aufgabeDesTages(Date.now(), versatz, vorrat), [versatz, vorrat]);
  const anzahl = aufgabe.links.length + aufgabe.rechts.length;
  const fehlt = aufgabe.fehlt === undefined ? -1 : aufgabe.links.length + aufgabe.fehlt;
  const [zahlen, setZahlen] = useState(() => Array(anzahl).fill(""));
  const [gewaehlt, setGewaehlt] = useState(0);
  const [formel, setFormel] = useState("");
  const [ergebnis, setErgebnis] = useState(null);
  const [aufgegeben, setAufgegeben] = useState(false);
  const [tipp, setTipp] = useState(0);                 // wie viele Hinweise schon kamen
  const [weg, setWeg] = useState(false);
  const [alleZahlen, setAlleZahlen] = useState(false);
  const [geloest, setGeloest] = useState(geloestHeute);
  const tipps = useMemo(() => hinweise(aufgabe), [aufgabe]);
  const fertig = ergebnis?.status === "ausgeglichen" || aufgegeben;
  const schon = geloest.includes(aufgabe.id);
  const namen = namenZeigen(aufgabe, fertig || schon);
  /* Nennt der Satz darüber schon alle Stoffe, wären die Namen doppelt. */
  const satz = aufgabe.titel.toLowerCase();
  const namenNoetig = namen?.some((n) => !n || !satz.includes(n.toLowerCase()));
  /* Zwei Ziffern kurz hintereinander sind eine Zahl (12, nicht 1 und 2). */
  const getippt = useRef({ stelle: -1, zeit: 0 });
  const breit = useBreit();            // am PC tippt man die Zahlen
  const felder = useRef([]);

  const naechste = () => {
    const a = aufgabeDesTages(Date.now(), versatz + 1, vorrat);
    setVersatz((v) => v + 1);
    setZahlen(Array(a.links.length + a.rechts.length).fill(""));
    setGewaehlt(0); setFormel(""); setErgebnis(null); setAufgegeben(false); setTipp(0); setAlleZahlen(false);
  };
  const setzen = (i, wert) => {
    setZahlen((alt) => alt.map((x, j) => (j === i ? String(wert) : x)));
    setErgebnis(null); setTipp((n) => n);
  };
  const antippen = (n) => { setzen(gewaehlt, n); setGewaehlt((i) => Math.min(anzahl - 1, i + 1)); };
  const waehlen = (i) => { setGewaehlt(i); felder.current[i]?.focus(); };
  const pruefen = () => {
    if (fertig) return;
    const koeff = koeffizientenLesen(zahlen);
    if (koeff.some((k) => k === null)) return setErgebnis({ status: "zahl" });
    if (fehlt >= 0 && !gleicheFormel(formel, aufgabe.rechts[aufgabe.fehlt])) return setErgebnis({ status: "formel" });
    const e = pruefeGleichung(aufgabe.links, aufgabe.rechts, koeff);
    setErgebnis(e);
    if (e.status === "ausgeglichen") { alsGeloestMerken(aufgabe.id); setGeloest(geloestHeute()); }
    return undefined;
  };
  const taste = (e, i) => {
    if (fertig || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^\d$/.test(e.key)) {
      e.preventDefault(); e.stopPropagation();
      const jetzt = Date.now();
      const weiter = getippt.current.stelle === i && jetzt - getippt.current.zeit < 1200 && zahlen[i].length === 1;
      getippt.current = { stelle: i, zeit: jetzt };
      if (e.key !== "0" || weiter) setzen(i, weiter ? zahlen[i] + e.key : e.key);
    } else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); setzen(i, ""); }
    else if (e.key === "ArrowRight" && i + 1 < anzahl) { e.preventDefault(); waehlen(i + 1); }
    else if (e.key === "ArrowLeft" && i > 0) { e.preventDefault(); waehlen(i - 1); }
    else if (e.key === "Enter") { e.preventDefault(); pruefen(); }
  };
  useEffect(() => { felder.current.length = anzahl; }, [anzahl]);

  const teil = (f, i) => {
    const luecke = i === fehlt && !aufgegeben;
    const zahl = aufgegeben ? String(aufgabe.loesung[i]) : zahlen[i];
    return (
      <span className="gleichung-teil" key={i}>
        <button ref={(el) => { felder.current[i] = el; }} type="button" className="gleichung-zahl" aria-pressed={!fertig && i === gewaehlt}
          aria-label={"Zahl vor " + (luecke ? "dem fehlenden Teilchen" : f) + ": " + (zahl || "leer")}
          onFocus={() => setGewaehlt(i)} onClick={() => setGewaehlt(i)} onKeyDown={(e) => taste(e, i)}>{zahl}</button>
        {luecke ? <input className="feld gleichung-formel" placeholder="?" aria-label="Fehlendes Teilchen" value={formel} readOnly={fertig}
          onChange={(e) => { setFormel(e.target.value); setErgebnis(null); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); pruefen(); } }} {...ANTWORTFELD} /> : <FormelChemie formel={f} />}
      </span>
    );
  };
  const seite = (liste, ab) => liste.flatMap((f, j) => [
    j > 0 ? <span key={"p" + j} className="gleichung-plus" aria-label="plus">+</span> : null, teil(f, ab + j)]);

  const text = aufgegeben ? "Das ist die Lösung. Morgen kommt eine neue."
    : ergebnis ? urteil(ergebnis)
      : tipp ? tipps[tipp - 1]
        : schon ? "Heute schon gelöst. Du kannst sie noch einmal rechnen."
          : breit ? "Leer heißt 1." : "Tipp eine Zahl für das markierte Feld an. Leer heißt 1.";
  return (
    <>
      <p className="gleichung-was">{aufgabe.titel}{fehlt >= 0 && " Ein Teilchen fehlt."}</p>
      <div className={"gleichung-seiten" + (anzahl <= 3 ? " kurz" : "")}>
        <div className={"gleichung-seite" + (aufgabe.links.length > 2 ? " links" : "")}>{seite(aufgabe.links, 0)}</div>
        <div className="gleichung-seite">
          <svg width="34" height="18" viewBox="0 0 34 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="ergibt"><path d="M2 9h29M24 2l7 7-7 7" /></svg>
          {seite(aufgabe.rechts, aufgabe.links.length)}
        </div>
      </div>
      {namenNoetig && (
        <p className="neben klein oben-16">{namen.slice(0, aufgabe.links.length).map((n) => n ?? "?").join(" + ")} → {namen.slice(aufgabe.links.length).map((n) => n ?? "?").join(" + ")}</p>)}
      {!fertig && !breit && (
        <div className="gleichung-zahlen" role="group" aria-label="Zahlen">
          {ZAHLEN.slice(0, alleZahlen ? undefined : VORN).map((n) => <button key={n} type="button" tabIndex={-1} aria-pressed={zahlen[gewaehlt] === String(n)} onClick={() => antippen(n)}>{n}</button>)}
          <button type="button" className="gleichung-mehr" aria-expanded={alleZahlen} aria-label={alleZahlen ? "Weniger Zahlen" : "Mehr Zahlen"}
            onClick={() => setAlleZahlen((a) => !a)}>{alleZahlen ? "weniger" : "mehr"}</button>
        </div>)}
      <div className="gleichung-fuss">
      <p className={"gleichung-antwort" + (ergebnis?.status === "ausgeglichen" ? " gut" : "")} role="status">{text}
        {tipp > 0 && !ergebnis && !aufgegeben && tipps.length > 1 && <span className="neben"> Hinweis {tipp} von {tipps.length}.</span>}</p>
      <div className="gleichung-knoepfe">
        {fertig ? (
          <>
            <Knopf art="weiss" onClick={naechste}>Noch eine</Knopf>
            <Knopf art="leer ruhig" onClick={() => setWeg(true)}>Lösungsweg</Knopf>
          </>
        ) : (
          <>
            <Knopf art="weiss" onClick={pruefen}>Prüfen</Knopf>
            {tipp < tipps.length
              ? <Knopf art="leer ruhig" onClick={() => { setErgebnis(null); setTipp((n) => n + 1); }}>Hinweis</Knopf>
              : <Knopf art="leer ruhig" onClick={() => setWeg(true)}>Erklärung</Knopf>}
            <Knopf art="leer ruhig neben" onClick={() => { setAufgegeben(true); setErgebnis(null); }}>Komme nicht drauf</Knopf>
          </>)}
      </div>
      </div>
      {weg && <Weg aufgabe={aufgabe} offen={fertig} aufSchliessen={() => setWeg(false)} />}
    </>
  );
}
