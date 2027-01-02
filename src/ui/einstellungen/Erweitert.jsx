/* Einstellungen › Erweitert: Sprachmodell, Quizlet-Knopf, Beispieldaten. */

import React, { useEffect, useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import * as ki from "../../core/ki.js";
import * as beispiel from "../../core/beispiel.js";
import { probeMerken, probeUmgelegt } from "../../core/umzug.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf, WahlBlatt, Zeile } from "../basis.jsx";
import { bewegt } from "../uebergang.js";
import { gehe, START } from "../wege.js";
import KnopfAnleitung from "../quizlet/Quizletknopf.jsx";
import { Auskunft, SchalterZeile, Teil, ZahlZeile } from "./teile.jsx";

function Protokoll({ liste, aufSchliessen }) {
  return (
    <Dialog titel="Letzte Aufrufe" aufSchliessen={aufSchliessen}>
      {liste.map((p) => (
        <Zeile key={p.id} name={p.zweck || p.prompt}
          unter={new Date(p.zeit).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + ", " + p.zeichenHin + " Zeichen hin"
            + (p.gelungen ? ", " + p.zeichenZurueck + " zurück" : ", " + p.fehler)} />))}
    </Dialog>
  );
}

function Sprachmodell({ aufDa }) {
  const [zugang, setZugang] = useState(null);
  const [stand, setStand] = useState(null);
  const [prueft, setPrueft] = useState(false);
  const [verbraucht, setVerbraucht] = useState(0);
  const [protokoll, setProtokoll] = useState([]);
  const [blatt, setBlatt] = useState(null);
  useEffect(() => {
    ki.zugangLesen().then(setZugang).finally(aufDa);
    ki.verbrauchHeute().then(setVerbraucht);
    ki.protokoll(20).then(setProtokoll);
  }, []);
  if (!zugang) return null;
  const anbieter = ki.ANBIETER[zugang.anbieter] || ki.ANBIETER.lmstudio;
  const aendern = (teil) => { const neu = { ...zugang, ...teil }; setZugang(neu); setStand(null); return ki.zugangSchreiben(neu); };
  const pruefen = async () => { setPrueft(true); setStand(await ki.erreichbar(zugang)); setPrueft(false); };
  const feld = (id, name, rest) => (
    <label className="beschriftung unten-16" htmlFor={id}>{name}
      <input id={id} className="feld oben-8" autoComplete="off" autoCapitalize="none" autoCorrect="off" {...rest} /></label>);
  return (
    <Teil titel="Sprachmodell" text="Freiwillig. Es schlägt Fragen vor und findet Lücken in deinen Erklärungen, gelernt wird ohne.">
      <SchalterZeile name="Sprachmodell benutzen" an={zugang.angeschaltet} setzen={(an) => aendern({ angeschaltet: an })} />
      {zugang.angeschaltet && (
        <>
          <Zeile name="Anbieter" wert={anbieter.name.replace(/ \(.*/, "")} onClick={() => setBlatt("anbieter")} />
          <Zeile name="Modell" wert={zugang.modell || "das erste verfügbare"} onClick={() => setBlatt("modell")} />
          <ZahlZeile name="Aufrufe am Tag" unter={"höchstens, heute " + verbraucht} von={1} bis={1000} wert={zugang.tagesbudget} setzen={(n) => aendern({ tagesbudget: n })} />
          <Zeile name="Verbindung prüfen" wert={prueft ? "prüft …" : ""} disabled={prueft} onClick={pruefen} />
          {stand && <Auskunft gut={stand.gut} className="unten-16">{stand.text}</Auskunft>}
          {protokoll.length > 0 && <Zeile name="Letzte Aufrufe" onClick={() => setBlatt("protokoll")} />}
        </>)}
      {blatt === "anbieter" && (
        <Dialog titel="Anbieter" aufSchliessen={() => setBlatt(null)} fuss={<Knopf art="voll" onClick={() => setBlatt(null)}>Fertig</Knopf>}>
          <div className="pillen-hoch unten-16">
            {Object.entries(ki.ANBIETER).map(([k, a]) => (
              <button key={k} type="button" className="marke-wahl" aria-pressed={k === zugang.anbieter} onClick={() => aendern({ anbieter: k, adresse: a.adresse })}>{a.name}</button>))}
          </div>
          <p className="neben unten-16">{anbieter.hinweis}</p>
          {feld("ki-adresse", "Adresse", { value: zugang.adresse, onChange: (e) => aendern({ adresse: e.target.value }) })}
          {anbieter.schluesselNoetig && <>
            {feld("ki-schluessel", "Dein Schlüssel", { type: "password", placeholder: "sk-…", value: zugang.schluessel, onChange: (e) => aendern({ schluessel: e.target.value }) })}
            <p className="neben">Er bleibt auf diesem Gerät und geht nie in die Cloud. Wer an diesen Browser kommt, kann ihn auslesen.</p></>}
        </Dialog>)}
      {blatt === "modell" && (stand?.modelle?.length
        ? <WahlBlatt titel="Modell" wert={zugang.modell} setzen={(modell) => aendern({ modell })} aufSchliessen={() => setBlatt(null)}
          wahl={[{ wert: "", name: "Das erste verfügbare" }, ...stand.modelle.map((m) => ({ wert: m, name: m }))]} />
        : <Dialog titel="Modell" aufSchliessen={() => setBlatt(null)} fuss={<Knopf art="voll" onClick={() => setBlatt(null)}>Fertig</Knopf>}>
          {feld("ki-modell", "Name des Modells", { value: zugang.modell, placeholder: "zum Beispiel llama-3.1-8b", onChange: (e) => aendern({ modell: e.target.value }) })}
          <p className="neben">Nach „Verbindung prüfen“ stehen hier die gefundenen zur Wahl.</p>
        </Dialog>)}
      {blatt === "protokoll" && <Protokoll liste={protokoll} aufSchliessen={() => setBlatt(null)} />}
    </Teil>
  );
}

/*
 * Ein erfundener Bestand mit zwölf Wochen Lernhistorie. Fast alles in Anchor
 * wird erst sichtbar, wenn Wochen dahinterliegen.
 *
 * `zeigen`: Man kommt über „Beispiele ansehen“. Dann rollt die Seite hierher,
 * sobald `bereit` ist, was darüber steht, und der Weg geht zurück zur Startseite.
 */
function Beispieldaten({ zeigen, bereit }) {
  const teil = useRef(null), knopf = useRef(null);
  const { neuLaden } = useDaten();
  const [da, setDa] = useState(null);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState(null);
  useEffect(() => { beispiel.beispieldatenVorhanden().then(setDa); }, []);
  const hinrollen = () => teil.current?.scrollIntoView({ block: "center", behavior: bewegt() ? "smooth" : "auto" });
  const los = zeigen && bereit && da !== null, angelegt = zeigen && da && Boolean(meldung?.gut);
  useEffect(() => {
    if (!los) return undefined;
    /* Erst steht die neue Seite, dann rollt sie. */
    const uhr = setTimeout(() => {
      hinrollen();
      teil.current?.querySelector(".knopf")?.focus({ preventScroll: true });
    }, bewegt() ? 420 : 0);
    return () => clearTimeout(uhr);
  }, [los]);
  useEffect(() => {
    if (!angelegt) return;
    knopf.current?.querySelector("button")?.focus({ preventScroll: true });
    hinrollen();
  }, [angelegt]);
  const tun = async (arbeit) => {
    setLaeuft(true); setMeldung(null);
    try { setMeldung({ gut: true, text: await arbeit() }); await neuLaden(); }
    catch (e) { setMeldung({ gut: false, text: "Das ist schiefgegangen: " + (e?.message || e) }); } finally { setLaeuft(false); }
  };
  const anlegen = () => tun(async () => { const z = await beispiel.beispieldatenAnlegen(); setDa(true); return z.stapel + " Stapel mit " + z.karten + " Karten und zwölf Wochen Verlauf angelegt. Entfernen kannst du sie jederzeit hier: Einstellungen, Erweitert, „Beispieldaten entfernen“."; });
  const entfernen = async () => {
    const vorab = await beispiel.beispieldatenEntfernen({ trocken: true });
    if (!vorab.anzahl) { setDa(false); return; }
    if (await bestaetigen({ titel: "Beispieldaten entfernen?", ja: "Entfernen", gefahr: true, text: "Alles, was du selbst angelegt hast, bleibt." }))
      tun(async () => { const weg = await beispiel.beispieldatenEntfernen(); setDa(false); return weg.anzahl + " Einträge entfernt."; });
  };
  return (
    <div ref={teil} className={"beispiele" + (los ? " gezeigt" : "")}>
      <Teil titel="Beispieldaten" hilfe={zeigen ? "beispiele" : undefined} text="Karten passend zu deinen Fächern, mit zwölf Wochen Verlauf, damit du jede Seite ansehen kannst. Entferne sie vor dem ersten Abgleich, sonst wandern sie auf deine anderen Geräte.">
        {!da && (zeigen ? <Knopf art="voll breit" disabled={laeuft} onClick={anlegen}>{laeuft ? "Einen Moment …" : "Beispieldaten anlegen"}</Knopf>
          : <Zeile name="Beispieldaten anlegen" wert={laeuft ? "einen Moment …" : ""} disabled={laeuft} onClick={anlegen} />)}
        {da && !angelegt && <Zeile name="Beispieldaten entfernen" disabled={laeuft} onClick={entfernen} />}
        {meldung && <Auskunft gut={meldung.gut} className={angelegt ? "" : undefined}>{meldung.text}</Auskunft>}
        {angelegt && <div ref={knopf} className="oben-16"><Knopf art="voll breit" onClick={() => gehe(START)}>Zur Startseite</Knopf>
          <Zeile name="Beispieldaten entfernen" className="oben-8" disabled={laeuft} onClick={entfernen} /></div>}
      </Teil>
    </div>
  );
}

/* Der versteckte Schalter zum Umzug (Regel 314): siebenmal auf „Beispieldaten“ tippen. */
function useUmzugsprobe() {
  const tipps = useRef({ zahl: 0, zeit: 0 });
  return async (e) => {
    if (!e.target.closest?.("h3") || e.target.closest("button, a")) return;
    const t = tipps.current, jetzt = Date.now();
    t.zahl = jetzt - t.zeit < 1500 ? t.zahl + 1 : 1; t.zeit = jetzt;
    if (t.zahl < 7) return;
    t.zahl = 0;
    const ziel = probeUmgelegt(window.location.href);
    if (ziel === null) return;
    const ja = await bestaetigen(ziel ? { titel: "Umzug ausprobieren?", ja: "Einschalten", text: "Anchor bietet dann nur auf diesem Gerät den Umzug an die neue Adresse an. Gelöscht wird nichts." }
      : { titel: "Umzug wieder ausblenden?", ja: "Ausschalten", text: "An deinen Karten ändert sich nichts." });
    if (!ja) return;
    probeMerken(ziel); gehe(START); window.location.reload();
  };
}

export default function Erweitert({ stelle = null }) {
  const [knopf, setKnopf] = useState(false), [bereit, setBereit] = useState(false), probe = useUmzugsprobe();
  return (
    <>
      <Zeile name="Quizlet-Knopf" unter="holt Stapel mit einem Klick" onClick={() => setKnopf(true)} />
      <Sprachmodell aufDa={() => setBereit(true)} />
      <div onClick={probe}><Beispieldaten zeigen={stelle === "beispiele"} bereit={bereit} /></div>
      {knopf && <Dialog titel="Quizlet-Knopf" weit aufSchliessen={() => setKnopf(false)}><KnopfAnleitung /></Dialog>}
    </>
  );
}
