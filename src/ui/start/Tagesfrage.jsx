/*
 * Die Runde auf der Startseite (Regel 251): Frage, einschätzen, Lösung und
 * bewerten an einem Platz, dann steht dort die nächste Frage. Es ist dieselbe
 * Runde, die auch der Anker öffnet; ein Tipp auf Frage oder Antwort zeigt sie
 * groß, mit derselben Karte und demselben Stand (ui/abrufen/bereit.js). Womit
 * eine neue Runde beginnt, sagt `tagesfrage` (core/startseite.js).
 *
 * Dieselbe Fläche geht auch die Fehler von gestern durch: am Telefon über den
 * Knopf darunter, am PC über die Karten in `FehlerKarten`.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDaten } from "../../core/store.jsx";
import { aufgabeAusSchluessel, baueSitzung } from "../../core/warteschlange.js";
import { gewichtNachKlausur, klausurHoechst } from "../../core/klausuren.js";
import { aufgabeTeile } from "../../core/aufgabenteile.js";
import { gesternZumUeben } from "../../core/fehler.js";
import { rundeBegonnen, rundeGilt, rundenOrt } from "../../core/runde.js";
import { VORGABE_MENGE } from "../../core/rundenwahl.js";
import { tagesfrage } from "../../core/startseite.js";
import { tagesSchluessel } from "../../core/util.js";
import { gehe } from "../wege.js";
import { rundeLaden, rundenMerkmal } from "../runde.js";
import { useBreit, useTippSchutz } from "../bedienung.js";
import { KLICKBAR, Knopf, useMerker, useTastatur } from "../basis.jsx";
import { bewegt } from "../uebergang.js";
import { GLEITEN } from "../gleiten.js";
import { Passend, FrageInhalt, langeFrage, textStelle } from "../Frage.jsx";
import Herkunft from "../Herkunft.jsx";
import KarteBearbeiten from "../KarteBearbeiten.jsx";
import { useAbruflauf } from "../abrufen/lauf.js";
import { bereitlegen, zurueckNehmen } from "../abrufen/bereit.js";
import { useWandern, KLEINSTE } from "../abrufen/wandern.js";
import Hinweis from "../abrufen/Hinweis.jsx";
import Loesung from "../abrufen/Loesung.jsx";
import Meldung from "../abrufen/Meldung.jsx";
import Unten from "../abrufen/Unten.jsx";

const MERKER = "kk:tagesfrage";
const gemerkteLesen = () => {
  try { const m = JSON.parse(localStorage.getItem(MERKER)); return m?.tag === tagesSchluessel() ? m.schluessel : null; } catch { return null; }
};
const ALLE = rundenOrt({}).basis;
const FEHLERRUNDE = "Fehler von gestern";

/** Was gestern falsch war und noch nicht geübt ist. */
export function useFehlerVonGestern() {
  const { karten, zustaende, stapelVon, reviews, einstellungen: { heftWeg } } = useDaten();
  return useMemo(() => gesternZumUeben({ reviews, karten, zustaende, stapelVon, weg: heftWeg })
    .map((s) => aufgabeAusSchluessel(s, { karten, zustaende, stapelVon })).filter(Boolean), [reviews, karten, zustaende, stapelVon, heftWeg]);
}

/** So viele stehen am PC nebeneinander, genau in der Breite der Seite; „Alle durchgehen“ nimmt jeden. */
const FEHLER_VORN = 3;

/** Am PC: die ersten Fehler nebeneinander. Ein Klick macht einen zur Frage oben. */
export function FehlerKarten({ fehler, ab, setAb }) {
  const { fachVon } = useDaten();
  if (!fehler.length) return null;
  const zeigen = (schluessel) => {
    setAb(schluessel === ab ? null : schluessel);
    window.scrollTo({ top: 0, behavior: bewegt() ? "smooth" : "auto" });
  };
  return (
    <section className="start-fehler">
      <div className="start-zeile"><h2>Fehler von gestern</h2>
        <button type="button" className="textknopf" onClick={() => gehe(rundenOrt({ bruecke: fehler.map((a) => a.schluessel) }).weg)}>{fehler.length === 1 ? "Durchgehen" : "Alle " + fehler.length + " durchgehen"}</button></div>
      <div className="fehler-reihe">
        {fehler.slice(0, FEHLER_VORN).map((a) => {
          const teile = aufgabeTeile(a.karte, a.richtung);
          return (
            <button key={a.schluessel} type="button" className="fehler-karte" aria-pressed={a.schluessel === ab} onClick={() => zeigen(a.schluessel)}>
              <span className="fehler-karte-frage"><FrageInhalt teile={{ ...teile, frageBild: null, frage: teile.frage || (teile.stuecke ? "" : "Ein Bild") }} /></span>
              <span className="neben">{fachVon(a.stapel?.subjectId)?.name}</span>
            </button>);
        })}
      </div>
    </section>
  );
}

/* Wie der Platz zuletzt aussah: Größe der Frage und wie weit beides gescrollt war. Nach dem großen Abrufen baut er
   sich neu auf und soll genauso dastehen. */
let zuvor = { wo: null };

/* Was im Platz einen eigenen Tipp hat. Die Frage selbst ist auch ein Knopf, sie öffnet wie der Platz. */
const EIGENER_TIPP = "button, a, input, textarea, select, label, math-field, [role=button]:not(.tagesfrage-frage)";
const markiert = () => window.getSelection()?.isCollapsed === false;

/**
 * `offen`: heute steht noch etwas an. `geschafft`: was sonst hier steht.
 * `ab`: der Fehler von gestern, mit dem die Runde durch die Fehler beginnt.
 */
export default function Tagesfrage({ offen, geschafft, fehler, ab, setAb, ...rest }) {
  const { karten, zustaende } = useDaten();
  const [menge] = useMerker("abrufGroesse", VORGABE_MENGE);
  /* `stand`: womit das große Abrufen gerade schloss. `meldung`: was nach der letzten Karte der Runde davor noch dasteht. */
  const [{ nr, stand, meldung }, setRunde] = useState({ nr: 0, stand: null, meldung: null });
  const neu = (stand = null, meldung = null) => setRunde((r) => ({ nr: r.nr + 1, stand, meldung }));
  /* Fest, bis ein anderer Fehler oben steht: Was beantwortet ist, fällt aus der Liste der Fehler.
     Ein Stand von davor (`seit`) gehört zu einer anderen Runde. */
  const reihe = useRef({ ab: null, bruecke: null, seit: 0 });
  if (reihe.current.ab !== ab) reihe.current = { ab, bruecke: ab === null ? null : fehlerAb(fehler, ab), seit: nr };
  const mit = nr > reihe.current.seit ? stand : null;
  const { bruecke } = reihe.current;
  /* Die Seite bleibt im Speicher. Ging die Runde inzwischen anderswo weiter
     oder änderte sich der Bestand, beginnt sie hier mit dem neuen Stand. */
  const jetzt = useRef(null), zuletzt = useRef(null);
  jetzt.current = { karten, zustaende, menge, nr, basis: bruecke ? rundenOrt({ bruecke }).basis : ALLE };
  zuletzt.current ??= { ...jetzt.current, runde: rundenMerkmal(jetzt.current.basis) };
  useLayoutEffect(() => {
    const z = zuletzt.current, x = zurueckNehmen(), runde = rundenMerkmal(jetzt.current.basis);
    const stand = x?.basis === jetzt.current.basis ? x.stand : null;
    /* Groß ging die Runde durch die Fehler zu Ende. */
    if (jetzt.current.basis !== ALLE && !runde) setAb(null);
    /* Sie wurde groß neu geladen, und hier ist vergessen, dass sie durch die Fehler ging. */
    else if (jetzt.current.basis === ALLE && x?.bruecke && x.stand.titel === FEHLERRUNDE) {
      reihe.current = { ab: x.bruecke[0], bruecke: x.bruecke, seit: jetzt.current.nr };
      setAb(x.bruecke[0]);
      neu(x.stand);
    }
    else if (stand || z.karten !== jetzt.current.karten || z.zustaende !== jetzt.current.zustaende || z.menge !== jetzt.current.menge || z.runde !== runde) neu(stand);
    return () => { zuletzt.current = { ...jetzt.current, runde: rundenMerkmal(jetzt.current.basis) }; };
  }, []);

  /* Eine begonnene Runde geht hier zu Ende, auch wenn die Tagesmenge schon erreicht ist. */
  const begonnen = useMemo(() => { const r = rundeLaden(ALLE); return rundeGilt(r) && (rundeBegonnen(r) || r.phase === "aufgedeckt"); }, [nr]);
  const steht = useRef(-1);
  if (ab === null && (offen || begonnen)) steht.current = nr;
  const weiter = (meldung) => neu(null, meldung);
  if (ab !== null) return <Fehlerrunde key={ab + nr} stand={mit} fehler={fehler} bruecke={bruecke} setAb={setAb} />;
  if (steht.current !== nr) return geschafft;
  return <Tagesrunde key={nr} stand={mit} meldung={meldung} nochmal={offen ? weiter : null} geschafft={geschafft} fehler={fehler} setAb={setAb} {...rest} />;
}

/* Die Runde über alles: geht weiter, wo sie heute steht, sonst beginnt sie mit der Tagesfrage. */
function Tagesrunde({ stand, meldung, schon, zuletztIds, nochmal, ...rest }) {
  const { karten, zustaende, stapelVon, faecher, stapel, ordner, einstellungen } = useDaten();
  const [start] = useState(() => {
    if (rundeLaden(ALLE)) return null;
    const { aufgaben } = baueSitzung({ karten, zustaende, stapelVon, faecherVon: () => faecher, umfang: 100000,
      gewicht: gewichtNachKlausur(faecher, stapel, ordner, Date.now(), klausurHoechst(einstellungen)) });
    return tagesfrage(aufgaben, { gemerkt: gemerkteLesen(), zuletzt: zuletztIds, schon })?.schluessel || null;
  });
  useEffect(() => {
    if (!start) return;
    try { localStorage.setItem(MERKER, JSON.stringify({ tag: tagesSchluessel(), schluessel: start })); } catch { /* gesperrt */ }
  }, []);
  const r = useAbruflauf({ startSchluessel: start, aufStart: true, stand, meldung });
  /* Die Runde ist um, die Tagesmenge noch nicht: gleich die nächste, sobald alles gespeichert ist. */
  const fertig = r.lauf.fertig && Boolean(nochmal) && r.lauf.ergebnisse.every((e) => e.verbucht);
  useEffect(() => { if (fertig) nochmal(r.meldungMitnehmen()); }, [fertig]);
  return <Platz r={r} {...rest} />;
}

/** Alle Fehler von gestern, von diesem an. */
function fehlerAb(fehler, ab) {
  const alle = fehler.map((a) => a.schluessel), i = Math.max(0, alle.indexOf(ab));
  return [...alle.slice(i), ...alle.slice(0, i)];
}

function Fehlerrunde({ stand, fehler, bruecke, setAb }) {
  const r = useAbruflauf({ brueckeSchluessel: bruecke, titel: FEHLERRUNDE, aufStart: true, stand });
  const breit = useBreit();
  const zurueck = () => setAb(null);
  const dran = new Set(r.lauf.aufgaben.slice(0, r.lauf.stelle + 1).map((a) => a.schluessel)).size;
  return <Platz r={r} fehler={fehler} setAb={setAb} zurueck={zurueck}
    oben={breit ? "Gestern falsch" : "Fehler " + dran + " von " + bruecke.length}
    geschafft={<section className="start-genug nichts"><h1>Geschafft.</h1><p className="neben">Die Fehler von gestern sind durch.</p>
      <div className="start-genug-zeile"><Knopf onClick={zurueck}>Zur Tagesfrage</Knopf></div></section>} />;
}

function Platz({ r, oben = null, geschafft, fehler, setAb, zurueck = null }) {
  const { karten, zustaende } = useDaten();
  const [menge] = useMerker("abrufGroesse", VORGABE_MENGE);
  const { lauf, aufgabe, teile, wo, rechenweg } = r;
  const breit = useBreit();
  const auf = lauf.phase === "aufgedeckt";
  const [tippt, setTippt] = useState(null);
  const [bearbeitet, setBearbeitet] = useState(null);
  const wahlfrei = r.einTippOffen || Boolean(aufgabe?.wiederholung);
  const feldOffen = Boolean(aufgabe) && lauf.phase === "tippen" && !rechenweg && (!wahlfrei || tippt === wo || lauf.eingabe !== "");
  const feld = useRef(null), mitte = useRef(null);
  const [davor] = useState(() => (zuvor.wo === wo ? zuvor : null));
  const { aufdecken, klein, stil, von } = useWandern(mitte, { wo, auf, anfang: davor?.von, schon: Boolean(davor) });

  /* Mit dem Feld rückt die Frage zusammen: Der Platz springt, der Text gleitet. */
  const lageVorher = useRef(null), war = useRef({ wo, feldOffen });
  if (war.current.feldOffen !== feldOffen || war.current.wo !== wo) {
    lageVorher.current = war.current.wo === wo && !auf && bewegt() ? textStelle(mitte.current) : null;
    war.current = { wo, feldOffen };
  }
  useLayoutEffect(() => {
    const alt = lageVorher.current, neu = alt && textStelle(mitte.current);
    lageVorher.current = null;
    if (neu) mitte.current.querySelector(".passend-text")
      ?.animate([{ transform: `translateY(${alt.y - neu.y}px) scale(${alt.schrift / neu.schrift})` }, { transform: "none" }], GLEITEN);
  }, [feldOffen, wo]);

  /* Der Stand für den Anker und fürs Großwerden, mit dem Platz, an dem die Frage gerade steht. */
  useLayoutEffect(() => {
    bereitlegen(!aufgabe ? null : { ...r.ort, karten, zustaende, menge, stand: () => {
      const lage = auf ? null : textStelle(mitte.current);
      return { ...r.stand(), wo, lage: lage?.breite ? lage : null };
    } });
  });
  const oeffnen = () => gehe(r.ort.weg);

  /* Der ganze Platz öffnet. Wer dort markiert, eine Markierung wegtippt oder beim Einschätzen doppelt tippt,
     meint etwas anderes. Tasten klicken ohne `detail`, für sie gilt das nicht. */
  const schutz = useTippSchutz(lauf.phase + wo);
  const druck = useRef({});
  const antippen = (e) => {
    if (e.target.closest(EIGENER_TIPP)) return;
    /* Mit der Maus vom Häkchen weggezogen: Der Klick trifft dann den Platz, gemeint war das Häkchen. */
    if (e.detail && (druck.current.eigen || druck.current.markiert || markiert() || !schutz.gilt())) return;
    oeffnen();
  };
  useLayoutEffect(() => {
    const stellen = [".tagesfrage-frage", ".abruf-loesung"].map((x) => mitte.current?.querySelector(x));
    if (zuvor.wo === wo) stellen.forEach((el, i) => { if (el) el.scrollTop = zuvor.stellen[i]; });
    return () => { zuvor = { wo, von, stellen: stellen.map((el) => el?.scrollTop || 0) }; };
  }, [wo, auf]);

  /* Synchron: Sonst öffnet das iPhone keine Tastatur, und am PC ginge der zweite Buchstabe verloren. */
  const tippen = (zeichen = "") => {
    flushSync(() => { setTippt(wo); if (zeichen) r.schreiben(zeichen); });
    feld.current?.focus({ preventScroll: breit });
  };
  const imKopf = () => { setTippt(null); r.schreiben(""); };
  const fertig = () => aufdecken(r.antwortFertig);
  const waehlen = (wert) => aufdecken(() => r.einschaetzen(wert));

  /* Am PC: Lostippen öffnet das Feld, Ziffern antworten, Esc schließt es. */
  const ziffer = (n) => () => { if (auf) r.bewerten(n); else if (n <= 3 && (r.einTippOffen || lauf.phase === "konfidenz")) waehlen(n); };
  useTastatur({
    1: ziffer(1), 2: ziffer(2), 3: ziffer(3), 4: ziffer(4),
    Enter: { auchBeimTippen: true, wenn: (e, imFeld) => (imFeld ? e.target === feld.current : auf && !e.target?.closest?.("button, [role=button]")), fn: () => {
      if (!auf) { if (r.einTippOffen) feld.current?.blur(); else fertig(); } else if (lauf.innehalten) r.nachInnehalten();
    } },
    Escape: { auchBeimTippen: true, wenn: () => feldOffen && wahlfrei, fn: imKopf },
  }, Boolean(aufgabe) && !rechenweg);
  useEffect(() => {
    if (!aufgabe || rechenweg || feldOffen || !breit || lauf.phase !== "tippen") return undefined;
    const taste = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !/^\p{L}$/u.test(e.key)) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable], .dialog, math-field")) return;
      e.preventDefault();
      tippen(e.key);
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  const lage = [oben, r.anlass].filter(Boolean).join(", ");
  const meldung = <div className="tagesfrage-meldung"><Meldung r={r} umbauen={setBearbeitet} /></div>;
  const blatt = bearbeitet && <KarteBearbeiten karte={bearbeitet} aufSchliessen={() => setBearbeitet(null)}
    aufGeloescht={(k) => r.karteHeraus(k.id)} aufGespeichert={r.karteErneuert} />;
  if (!aufgabe) return <>{geschafft}{meldung}{blatt}</>;
  return (
    <section className={"tagesfrage" + (feldOffen ? " tippt" : "") + (auf ? " auf" : "")} aria-label={zurueck ? "Fehler von gestern" : "Deine Frage"}>
      {/* Für Tastatur und Vorleser ist allein die Frage der Knopf: In der Antwort stehen eigene. */}
      <div ref={mitte} className="tagesfrage-platz" key={wo} onPointerDown={(e) => { druck.current = { markiert: markiert(), eigen: Boolean(e.target.closest(EIGENER_TIPP)) }; }} onClick={antippen}>
        <Passend className="tagesfrage-frage" gross={auf ? klein : breit ? 50 : 40} klein={auf ? KLEINSTE : 22} lang={langeFrage(breit, auf)} style={auf ? stil : undefined}
          title="Groß öffnen" {...KLICKBAR}>
          {r.herkunft && <Herkunft {...r.herkunft} />}
          {lage && !auf && <span className="neben tagesfrage-stelle">{lage}</span>}
          <FrageInhalt ganz teile={teile} aufgedeckt={auf} eingabe={lauf.eingabe} />
        </Passend>
        {/* Der Platz ist von Anfang an da, sonst rückte die Frage nach zehn Sekunden hoch. */}
        {!auf && r.hinweis && <div className="tagesfrage-hinweis"><Hinweis r={r} /></div>}
        {auf && <Loesung r={r} breit={breit} gross={breit ? 30 : 26} />}
      </div>
      {rechenweg
        ? <Knopf art="voll breit" onClick={oeffnen}>{auf ? "Lösung ansehen" : lauf.schrittNr ? "Rechenweg fortsetzen" : "Rechenweg beginnen"}</Knopf>
        : <Unten r={r} feld={feld} feldOffen={feldOffen} wahlfrei={wahlfrei} tippen={tippen} imKopf={imKopf} waehlen={waehlen} fertig={fertig} breit={breit} aufStart />}
      {meldung}
      {!breit && (zurueck || fehler.length > 0) && (
        <button type="button" className={"textknopf tagesfrage-fehler" + (zurueck ? " zurueck" : "") + (r.meldung ? " weg" : "")} inert={Boolean(r.meldung)} onClick={zurueck || (() => setAb(fehler[0].schluessel))}>
          <span>{zurueck ? "Zurück zur Tagesfrage" : fehler.length + " Fehler von gestern"}</span>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9h12M10.5 4.5L15 9l-4.5 4.5" /></svg>
        </button>
      )}
      {blatt}
    </section>
  );
}
