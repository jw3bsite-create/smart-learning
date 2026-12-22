/*
 * „Fächer“: Die Karten liegen übereinander wie in einer Brieftasche. Mit dem
 * Finger zieht man eine heraus, sieht hinein, lässt los, und sie geht auf
 * oder rutscht zurück. Antippen öffnet sie gleich.
 *
 * Liste und Fach sind dieselbe Seite: So wächst die Karte zur Seite, statt
 * dass eine die andere ablöst. Maße und Zahlen rechnet core/faecherseite.js.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { brieftasche, fachAngabe, fachPunkteStand, infoText, rechtsText, OEFFNET_AB, zugWeg } from "../../core/faecherseite.js";
import { fachStil } from "../../core/aussehen.js";
import { laufendesHalbjahr, punkteText, PUNKTE_MAX } from "../../core/noten.js";
import { gehe, zurueck, rolleSetzen, erstellenOeffnen } from "../wege.js";
import { Knopf, SymbolKnopf } from "../basis.jsx";
import { Kopf } from "../Seite.jsx";
import Balken from "../Balken.jsx";
import FachInhalt from "./Fach.jsx";
import FachMenue from "./FachMenue.jsx";
import WasKommt from "./WasKommt.jsx";
import NeuesFach, { SCHULFAECHER } from "./NeuesFach.jsx";

/* Ab hier ist es ein Zug und kein Tipp mehr. */
const ZUG_AB = 6;
/* Offen trägt der Kopf den Namen erst, wenn er oben verschwindet. */
const NAME_WEG = 46;

const BEWEGUNG = { duration: 460, easing: "cubic-bezier(0.3, 0, 0.1, 1)" };

/** Die Zeilen, die beim Herausziehen und im offenen Fach zu sehen sind. */
function Angaben({ angabe, punkte }) {
  return (
    <>
      <span className="fk-info-zeile">{infoText(angabe)}</span>
      {punkte.punkte !== null && (
        <span className="fk-stand">
          <span><span>Punkte</span><strong>{punkteText(punkte.punkte)}{punkte.ziel !== null ? " von " + punkteText(punkte.ziel) : ""}</strong></span>
          <Balken max={PUNKTE_MAX} erreicht={punkte.punkte} ziel={punkte.ziel} />
        </span>)}
      {angabe.sitzt !== null && (
        <span className="fk-stand">
          <span><span>Karten, die sitzen</span><strong>{Math.round(angabe.sitzt * 100)} %</strong></span>
          <Balken max={1} erreicht={angabe.sitzt} />
        </span>)}
    </>
  );
}

/**
 * Eine Karte. `stand`: "zu", "offen", "darueber" oder "darunter" (sie macht
 * der offenen Platz). Offen ist sie so hoch wie ihr Inhalt, und ihr Name so
 * groß, wie die Breite es erlaubt; beides wird gemessen.
 */
const FachKarte = React.memo(function FachKarte({ angabe, punkte, platz, letzte, stand, zug, griffe, oeffnen }) {
  const { fach } = angabe;
  const name = useRef(null), info = useRef(null), karte = useRef(null);
  const offen = stand === "offen";
  const rechts = rechtsText(angabe);
  useLayoutEffect(() => {
    const messen = () => {
      if (!karte.current || !name.current) return;
      const breit = name.current.scrollWidth, frei = karte.current.parentElement.clientWidth - 52;
      karte.current.style.setProperty("--gross", String(Math.min(1.42, Math.max(0.8, frei / breit))));
      const hoch = (info.current?.offsetHeight || 0) + "px";
      karte.current.style.setProperty("--info", hoch);
      /* Der Inhalt darunter braucht dieselbe Höhe. */
      if (offen) karte.current.closest(".faecher").style.setProperty("--info", hoch);
    };
    messen();
    const auge = new ResizeObserver(messen);
    auge.observe(name.current); auge.observe(info.current); auge.observe(karte.current.parentElement);
    return () => auge.disconnect();
  }, [fach.name, offen]);
  return (
    <div ref={karte} className={"fach fach-karte ist-" + stand + (letzte ? " letzte" : "") + (zug ? " " + zug : "")}
      style={{ ...fachStil(fach.farbe), "--i": platz }} {...griffe}>
      <span className="fk-name" ref={name} role={offen ? "heading" : undefined} aria-level={offen ? 1 : undefined} aria-hidden={offen ? undefined : true}>{fach.name}</span>
      <span className="fk-rechts" aria-hidden="true">{rechts}</span>
      <span className="fk-info" ref={info} aria-hidden={!offen}><Angaben angabe={angabe} punkte={punkte} /></span>
      {!offen && (
        <button type="button" className="fk-tipp" data-fach={fach.id} tabIndex={stand === "zu" ? 0 : -1} onClick={oeffnen}
          aria-label={fach.name + (angabe.heute ? ", " + (angabe.heute === 1 ? "eine Karte" : angabe.heute + " Karten") + " heute" : "") + (rechts.startsWith("Klausur") ? ", " + rechts : "")} />)}
    </div>
  );
});

function ErsteFaecher() {
  const { fachAnlegen, setzeEinstellung } = useDaten();
  const [neu, setNeu] = useState(false);
  const alle = async () => {
    for (const [name, farbe] of SCHULFAECHER) await fachAnlegen(name, farbe);
    setzeEinstellung("faecherAngelegt", true);
  };
  return (
    <div className="leerer-zustand">
      <p className="neben">Ein Fach sammelt deine Stapel, kennt deine Klausuren und sorgt dafür, dass die Karten rechtzeitig drankommen.</p>
      <Knopf art="voll breit" onClick={() => setNeu(true)}>Erstes Fach anlegen</Knopf>
      <Knopf art="breit" onClick={alle}>Sechs Schulfächer anlegen</Knopf>
      {neu && <NeuesFach aufSchliessen={() => setNeu(false)} />}
    </div>
  );
}

export default function Faecher({ fachId = null }) {
  const { faecher, stapel, kartenVon, kartenNachStapel, zustaende, notenfaecher, einstellungen } = useDaten();
  const [blatt, setBlatt] = useState(false);
  const [unterKopf, setUnterKopf] = useState(false);
  const [masse, setMasse] = useState({ platz: 0, gr: 1 });
  const [zug, setZug] = useState(null);            // die Stelle der gezogenen Karte
  const huelle = useRef(null), mass = useRef(null), stapelung = useRef(null);
  const griff = useRef(null);                      // { y, i, weit, weg }

  const angaben = useMemo(() => faecher.map((fach) => fachAngabe({ fach, stapel, kartenVon, zustaende, faecher })),
    [faecher, stapel, kartenNachStapel, zustaende]);
  const halbjahr = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id;
  const punkte = useMemo(() => new Map(faecher.map((f) => [f.id, fachPunkteStand({ notenfaecher, fachId: f.id, halbjahr, ziele: einstellungen.ziele || {} })])),
    [faecher, notenfaecher, halbjahr, einstellungen.ziele]);
  /* Fächer ohne Karten liegen hinter dem Kalender — außer es gibt nur solche. */
  const mitKarten = angaben.filter((a) => a.zahl > 0);
  const ohneKarten = mitKarten.length ? angaben.filter((a) => a.zahl === 0) : [];
  const sichtbar = (mitKarten.length ? mitKarten : angaben).concat(ohneKarten.filter((a) => a.fach.id === fachId));
  const offen = fachId ? sichtbar.findIndex((a) => a.fach.id === fachId) : -1;
  const dasFach = offen >= 0 ? sichtbar[offen] : null;
  const { schritt, hoehe, scrollt } = brieftasche({ anzahl: sichtbar.length, ...masse });

  /* Wie viel Platz zwischen Überschrift und Leiste ist, weiß der Browser. */
  useLayoutEffect(() => {
    if (!mass.current) return undefined;
    const messen = () => {
      const gr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--gr")) || 1;
      const platz = mass.current?.offsetHeight || 0;
      setMasse((alt) => (alt.platz === platz && alt.gr === gr ? alt : { platz, gr }));
    };
    messen();
    const auge = new ResizeObserver(messen);
    auge.observe(mass.current);
    return () => auge.disconnect();
  }, [faecher.length > 0]);

  /* Auf und zu: Die Seite springt an ihre Stelle, die Karten gleiten hin. */
  const vorher = useRef(fachId);
  useLayoutEffect(() => {
    if (vorher.current === fachId) return;
    vorher.current = fachId;
    const alt = window.scrollY;
    rolleSetzen();
    const weit = Math.max(-360, Math.min(360, window.scrollY - alt));
    const ruhig = getComputedStyle(document.documentElement).getPropertyValue("--wechsel").trim() === "0";
    if (weit && !ruhig) stapelung.current?.animate?.([{ transform: `translateY(${weit}px)` }, { transform: "none" }], BEWEGUNG);
    griff.current = null;
    setZug(null);
    setUnterKopf(false);
    setBlatt(false);
  }, [fachId]);
  useEffect(() => {
    const f = () => setUnterKopf(window.scrollY > NAME_WEG);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [fachId]);

  /* ----------------------------- Herausziehen ---------------------------- */
  const setzeWeg = (dy, i) => {
    const s = huelle.current?.style;
    if (!s) return;
    s.setProperty("--dy", String(dy));
    /* Die obersten Karten schieben sich vor die Überschrift. */
    s.setProperty("--titel", String(i === 0 ? Math.max(0, 1 - dy / 50) : i === 1 ? Math.max(0, 1 - Math.max(0, dy - 60) / 50) : 1));
  };
  const zuruecklegen = () => { griff.current = null; setZug(null); setzeWeg(0, -1); };
  const griffe = (i) => (offen >= 0 ? {} : {
    onPointerDown: (e) => {
      if (e.button || (scrollt && e.pointerType === "touch")) return;
      griff.current = { y: e.clientY, i, weit: false, weg: 0 };
    },
    onPointerMove: (e) => {
      const g = griff.current;
      if (!g || g.i !== i || !e.buttons) return;
      const d = g.y - e.clientY;
      if (!g.weit) {
        if (d <= ZUG_AB) return;
        g.weit = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* der Finger ist schon weg */ }
        setZug(i);
      }
      g.weg = zugWeg(d);
      setzeWeg(g.weg, i);
    },
    onPointerUp: () => {
      const g = griff.current;
      if (!g?.weit) { griff.current = null; return; }
      if (g.weg > OEFFNET_AB) { griff.current = { fertig: true }; gehe("/fach/" + sichtbar[i].fach.id); }
      else { zuruecklegen(); griff.current = { fertig: true }; }
      /* Der Klick, der auf das Loslassen folgt, ist keiner. */
      setTimeout(() => { if (griff.current?.fertig) griff.current = null; }, 60);
    },
    onPointerCancel: zuruecklegen,
  });
  const oeffnen = (id) => () => { if (!griff.current?.fertig) gehe("/fach/" + id); };

  const zurListe = () => zurueck("/faecher");
  if (fachId && !dasFach) {
    return (
      <div className="mitte">
        <Kopf titel="Fach" zurueck={zurListe} />
        <div className="leerer-zustand"><h2>Dieses Fach gibt es nicht mehr.</h2>
          <Knopf art="voll breit" className="oben-24" onClick={() => gehe("/faecher")}>Zu den Fächern</Knopf></div>
      </div>);
  }

  const stand = (i) => (offen < 0 ? "zu" : i === offen ? "offen" : i < offen ? "darueber" : "darunter");
  return (
    <div ref={huelle} className={"mitte faecher" + (dasFach ? " offen fach" : "") + (scrollt ? " scrollt" : "") + (zug !== null && !dasFach ? " im-zug" : "")}
      style={{ "--schritt": schritt + "px", "--hoehe": hoehe + "px", ...(dasFach ? fachStil(dasFach.fach.farbe) : null) }}>
      <Kopf titel={dasFach ? dasFach.fach.name : "Fächer"} zurueck={dasFach ? zurListe : null} sichtbar={unterKopf}
        rechts={dasFach ? <FachMenue key={dasFach.fach.id} angabe={dasFach} /> : <>
          {faecher.length > 0 && <SymbolKnopf symbol="kalender" titel="Was kommt" groesse={25} onClick={() => setBlatt(true)} />}
          <SymbolKnopf symbol="plus" titel="Erstellen" groesse={26} onClick={erstellenOeffnen} />
        </>} />
      <h1 className="seite-titel" aria-hidden={dasFach ? true : undefined}>Fächer</h1>
      {!faecher.length ? <ErsteFaecher /> : (
        <>
          <div ref={mass} className="brieftasche-mass" aria-hidden="true" />
          <div className="brieftasche-raum">
            <div ref={stapelung} className="brieftasche">
              {sichtbar.map((a, i) => (
                <FachKarte key={a.fach.id} angabe={a} punkte={punkte.get(a.fach.id)} platz={i} letzte={i === sichtbar.length - 1} stand={stand(i)}
                  zug={zug === null || dasFach ? "" : i === zug ? "dran" : i > zug ? "danach" : ""} griffe={griffe(i)} oeffnen={oeffnen(a.fach.id)} />))}
            </div>
          </div>
          <div className="brieftasche-platz" />
          {dasFach && <FachInhalt key={dasFach.fach.id} angabe={dasFach} notenfachId={punkte.get(dasFach.fach.id)?.notenfachId} />}
        </>)}
      {blatt && <WasKommt ohneKarten={ohneKarten.map((a) => a.fach)} aufSchliessen={() => setBlatt(false)} />}
    </div>
  );
}
