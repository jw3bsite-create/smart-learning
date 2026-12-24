/*
 * „Fächer“: Die Karten liegen übereinander wie in einer Brieftasche. Mit dem
 * Finger zieht man eine heraus, sieht hinein, lässt los, und sie geht auf
 * oder rutscht zurück. Antippen öffnet sie gleich.
 *
 * Liste und Fach sind dieselbe Seite: So wächst die Karte zur Seite, statt
 * dass eine die andere ablöst. Maße und Zahlen rechnet core/faecherseite.js.
 *
 * Steht das Fach oben, zieht man es nach unten wieder zu (Regel 258). Dafür
 * hängt sich die Liste noch einmal dahinter, wie sie nach dem Schließen
 * aussieht (`Rueckwand`), und das Fach landet darin auf seiner Karte.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDaten } from "../../core/store.jsx";
import { brieftasche, rechtsText, namenMass, OEFFNET_AB, zugWeg } from "../../core/faecherseite.js";
import { dranText } from "../../core/warteschlange.js";
import { fachStil } from "../../core/aussehen.js";
import { FEDER, federlauf, federrest } from "../../core/feder.js";
import { gehe, zurueck, zurueckZu, rolleSetzen, stelleBei, erstellenOeffnen } from "../wege.js";
import { anzahlOffen } from "../dialogstapel.js";
import { useZuziehen, zugAn } from "../zuziehen.js";
import { Knopf, Symbol, SymbolKnopf } from "../basis.jsx";
import { Kopf } from "../Seite.jsx";
import { bewegt } from "../uebergang.js";
import FachInhalt from "./Fach.jsx";
import Angaben from "./Angaben.jsx";
import { useFaecherStand } from "./stand.js";
import FachMenue from "./FachMenue.jsx";
import WasKommt from "./WasKommt.jsx";
import NeuesFach, { SCHULFAECHER } from "./NeuesFach.jsx";

/* Ab hier ist es ein Zug und kein Tipp mehr. */
const ZUG_AB = 6;
/* Offen trägt der Kopf den Namen erst, wenn er oben verschwindet. */
const NAME_WEG = 46;

const BEWEGUNG = { duration: 460, easing: "cubic-bezier(0.3, 0, 0.1, 1)" };
/* Dreht es mittendrin um, dauert der Rückweg so lange, wie es bis dahin kam. Ebenso rechnet der Browser bei den Übergängen im Stilblatt. */
const umgedreht = (lauf) => {
  const weit = lauf?.playState === "running" ? lauf.effect.getComputedTiming().progress : null;
  if (!weit) return BEWEGUNG;
  const teil = lauf.effect.getTiming().duration / BEWEGUNG.duration;
  return { ...BEWEGUNG, duration: Math.max(1, BEWEGUNG.duration * (weit * teil + 1 - teil)) };
};
const textBreite = (el) => { const s = getComputedStyle(el); return el.scrollWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); };
const stehtBei = (el) => new DOMMatrix(getComputedStyle(el).transform);

/**
 * Eine Karte. `stand`: "zu", "offen", "darueber" oder "darunter" (sie macht
 * der offenen Platz). Offen ist sie so hoch wie ihr Inhalt, und ihr Name so
 * groß, wie die Breite es erlaubt; beides wird gemessen.
 */
const FachKarte = React.memo(function FachKarte({ angabe, punkte, platz, eng, letzte, stand, zug, griffe, oeffnen }) {
  const { fach } = angabe;
  const name = useRef(null), info = useRef(null), karte = useRef(null), grund = useRef(null);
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
  /* Die Karte springt an ihr neues Maß, ihr Grund wächst oder schrumpft
     dorthin: Nur so muss der Browser nicht in jedem Bild neu setzen. */
  const vorher = useRef(null), lauf = useRef(null);
  useLayoutEffect(() => {
    /* Eine aufgezogene Karte war größer als beim letzten Zeichnen: Dann gilt ihr Maß beim Loslassen. */
    const g = grund.current, alt = offen && g.losgelassen ? { ...vorher.current, ...g.losgelassen } : vorher.current;
    g.losgelassen = null;
    const mass = { b: g.offsetWidth, h: g.offsetHeight, oben: g.offsetTop, offen };
    vorher.current = mass;
    if (!alt || alt.offen === offen || !mass.b || !bewegt()) return;
    /* Noch unterwegs: Es kehrt dort um, wo es gerade ist (Regel 263). */
    const art = umgedreht(lauf.current), m = art === BEWEGUNG ? null : stehtBei(g);
    lauf.current?.cancel();
    const b = alt.b * (m ? m.a : 1), h = alt.h * (m ? m.d : 1), oben = alt.oben + (m ? m.f : 0);
    lauf.current = g.animate([{ transform: `translateY(${oben - mass.oben}px) scale(${b / mass.b}, ${h / mass.h})` }, { transform: "none" }], art);
  });
  return (
    <div ref={karte} className={"fach fach-karte ist-" + stand + (letzte ? " letzte" : "") + (zug ? " " + zug : "")}
      style={{ ...fachStil(fach.farbe), "--i": platz, "--eng": eng }} {...griffe}>
      <i ref={grund} className="fk-grund" aria-hidden="true" />
      <span className="fk-name" ref={name} role={offen ? "heading" : undefined} aria-level={offen ? 1 : undefined} aria-hidden={offen ? undefined : true}>{fach.name}</span>
      <span className="fk-rechts" aria-hidden="true">{rechts}</span>
      <span className="fk-info" ref={info} aria-hidden={!offen}><Angaben angabe={angabe} punkte={punkte} /></span>
      {!offen && (
        <button type="button" className="fk-tipp" data-fach={fach.id} tabIndex={stand === "zu" ? 0 : -1} onClick={oeffnen}
          aria-label={[fach.name, dranText(angabe), rechts.startsWith("Klausur") ? rechts : ""].filter(Boolean).join(", ")} />)}
    </div>
  );
});

/** Die Liste hinter dem Fach, solange man es zuzieht. `zeigen.current` schaltet sie ein und aus. */
function Rueckwand({ angaben, eng, zeigen }) {
  const [da, setDa] = useState(false);
  zeigen.current = setDa;
  if (!da) return null;
  return (
    <div className="rueckwand" aria-hidden="true" inert>
      <div>
        <div className="kopf"><span className="kopf-platz" /><span className="kopf-titel" />
          <span className="kopf-platz rechts"><i className="symbolknopf"><Symbol name="kalender" groesse={25} /></i><i className="symbolknopf"><Symbol name="plus" groesse={26} /></i></span></div>
        <p className="seite-titel">Fächer</p>
        {angaben.map((a, i) => (
          <div key={a.fach.id} className={"fach fach-karte ist-zu" + (i === angaben.length - 1 ? " letzte" : "")} style={{ ...fachStil(a.fach.farbe), "--i": i, "--eng": eng[i] }}>
            <i className="fk-grund" /><span className="fk-name">{a.fach.name}</span><span className="fk-rechts">{rechtsText(a)}</span>
          </div>))}
      </div>
      <i className="fach-blatt" />
    </div>
  );
}

/** Noch kein Fach da. */
export function ErsteFaecher() {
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
  const { faecher } = useDaten();
  const [blatt, setBlatt] = useState(false);
  const [unterKopf, setUnterKopf] = useState(false);
  const [masse, setMasse] = useState({ platz: 0, gr: 1 });
  const [namen, setNamen] = useState({ unten: false, eng: [] });   // wie Name und Zahl auf die Karten passen (`namenMass`)
  const [zug, setZug] = useState(null);            // die Stelle der gezogenen Karte
  const huelle = useRef(null), mass = useRef(null), stapelung = useRef(null);
  const griff = useRef(null);                      // { y, i, weit, weg }

  const { mitKarten, ohneKarten, angaben, punkte } = useFaecherStand();
  const inListe = mitKarten.length ? mitKarten : angaben;
  const sichtbar = inListe.concat(ohneKarten.filter((a) => a.fach.id === fachId));
  const offen = fachId ? sichtbar.findIndex((a) => a.fach.id === fachId) : -1;
  const dasFach = offen >= 0 ? sichtbar[offen] : null;
  const { schritt, hoehe, scrollt } = brieftasche({ anzahl: sichtbar.length, unten: namen.unten, ...masse });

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

  /* Ob die Zahl neben den Namen passt, hängt an Schrift und Breite: messen, sobald sich eines davon ändert. */
  const fuerMass = sichtbar.map((a) => a.fach.id).join();
  useLayoutEffect(() => {
    const s = stapelung.current;
    if (!s) return undefined;
    const messen = () => {
      if (!s.clientWidth) return;
      const neu = namenMass([...s.children].map((k) => ({ name: textBreite(k.querySelector(".fk-name")), zahl: textBreite(k.querySelector(".fk-rechts")) })), s.clientWidth - 28);
      setNamen((alt) => (alt.unten === neu.unten && alt.eng.join() === neu.eng.join() ? alt : neu));
    };
    messen();
    const auge = new ResizeObserver(messen);
    for (const el of [s, ...s.querySelectorAll(".fk-name, .fk-rechts")]) auge.observe(el);
    return () => auge.disconnect();
  }, [fuerMass]);

  /* Auf und zu: Die Seite springt an ihre Stelle, die Karten gleiten hin. */
  const vorher = useRef(fachId), sprung = useRef(null);
  useLayoutEffect(() => {
    if (vorher.current === fachId) return;
    vorher.current = fachId;
    const alt = window.scrollY;
    rolleSetzen();
    if (gelandet.current && !fachId) { landen(gelandet.current); return; }
    gelandet.current?.fertig?.();                    // noch im Landen das nächste angetippt
    const art = umgedreht(sprung.current), noch = art === BEWEGUNG ? 0 : stehtBei(stapelung.current).f;
    sprung.current?.cancel();
    const weit = Math.max(-360, Math.min(360, window.scrollY - alt)) + noch;
    /* Die Karte zieht unter dem Kopf hindurch; seine Farbe hat er erst, wenn sie liegt. */
    if (bewegt()) huelle.current?.querySelector(":scope > .kopf")?.animate([{ background: "transparent" }, { background: "transparent" }], BEWEGUNG);
    if (weit && bewegt()) sprung.current = stapelung.current?.animate?.([{ transform: `translateY(${weit}px)` }, { transform: "none" }], art);
    griff.current = null;
    setZug(null);
    setzeWeg(0, -1);                                 // sonst bliebe die Überschrift verschwunden
    setUnterKopf(false);
    setBlatt(false);
  }, [fachId]);
  useEffect(() => {
    const f = () => setUnterKopf(window.scrollY > NAME_WEG);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [fachId]);

  /* ------------------------------- Zuziehen ------------------------------ */
  const rueckwand = useRef(null), blattzug = useRef(null), gelandet = useRef(null);
  const aufraeumen = () => {
    blattzug.current?.lassen();
    blattzug.current = null;
    if (huelle.current) delete huelle.current.dataset.zu;
    rueckwand.current?.(false);
  };
  useZuziehen({
    an: Boolean(dasFach), auchDaneben: true,
    wurzel: () => huelle.current,
    darf: () => window.scrollY <= 0 && !anzahlOffen() && !gelandet.current,
    beginnt: () => {
      const h = huelle.current, noch = blattzug.current?.steht() || 0;
      blattzug.current?.lassen();
      flushSync(() => rueckwand.current(true));
      h.dataset.zu = "ja";
      const wand = h.querySelector(".rueckwand"), grund = h.querySelector(".ist-offen > .fk-grund");
      wand.firstChild.style.transform = `translateY(${-stelleBei("/faecher")}px)`;
      blattzug.current = zugAn([stapelung.current, wand.lastChild, h.querySelector(":scope > .kopf"), h.querySelector(".fach-inhalt")], { runde: [grund, wand.lastChild] });
      return noch;
    },
    folgen: (d) => blattzug.current.folgen(d),
    zurueck: (tempo) => blattzug.current?.federn(aufraeumen, tempo),
    /* Erst wenn die Liste steht, landet die Karte darin (`landen`, im Wechsel oben). */
    schliessen: (tempo) => {
      const h = huelle.current, inhalt = h.querySelector(".fach-inhalt"), karte = h.querySelector(".ist-offen");
      const geist = inhalt.cloneNode(true);
      Object.assign(geist.style, { position: "absolute", top: inhalt.offsetTop + "px", left: inhalt.offsetLeft + "px", width: inhalt.offsetWidth + "px", margin: 0, animation: "none" });
      gelandet.current = { tempo, weg: blattzug.current.steht(), geist, karte, hoch: karte.offsetHeight, breit: karte.offsetWidth };
      h.dataset.zu = "landet";
      karte.dataset.landet = "";
      zurueckZu("/faecher");
    },
  });
  const landen = (l) => {
    const { tempo, weg, geist, karte, hoch, breit } = l;
    const wand = huelle.current.querySelector(".rueckwand"), ab = weg + window.scrollY, grund = karte.firstChild, laeufe = [];
    /* Nichts davon darf bleiben: Eine stehen gebliebene Deckkraft ließe die Karten im nächsten Fach durchscheinen. */
    l.fertig = () => {
      if (gelandet.current !== l) return;
      gelandet.current = null;
      laeufe.forEach((x) => x.cancel());
      delete karte.dataset.landet;
      geist.remove();
      aufraeumen();
    };
    blattzug.current.lassen();
    if (!bewegt() || !karte.isConnected) { l.fertig(); return; }
    wand.firstChild.style.transform = "";
    wand.append(geist);
    const blende = { duration: 260, easing: "ease-out" }, versatz = `translateY(${ab}px)`;
    for (const el of [geist, wand.children[1]]) laeufe.push(el.animate([{ transform: versatz, opacity: 1 }, { transform: versatz, opacity: 0 }], { ...blende, fill: "forwards" }));
    /* Was über der Karte liegt, legt sich wieder darüber. */
    for (let k = karte.nextElementSibling; k; k = k.nextElementSibling) laeufe.push(k.animate([{ opacity: 0 }, { opacity: 1 }], blende));
    for (const x of grund.getAnimations()) x.cancel();
    /* Mit dem Schwung des Fingers erst weiter und dann an den Platz; schmaler wird sie dabei gleichmäßig. */
    const ziel = stehtBei(karte), { orte, dauer } = federlauf(ab, ziel.f, tempo, FEDER.landen);
    const rest = federrest(FEDER.landen, orte.length);
    const bx = breit / grund.offsetWidth - 1, hy = hoch / grund.offsetHeight - 1;
    laeufe.push(grund.animate({ transform: orte.map((_, i) => `scale(${1 + bx * rest[i]}, ${1 + hy * rest[i]})`) }, { duration: dauer }));
    const lauf = karte.animate({ transform: orte.map((y, i) => `translate(${ziel.e * (1 - rest[i])}px, ${y}px)`) }, { duration: dauer });
    laeufe.push(lauf);
    lauf.finished.then(l.fertig, l.fertig);
  };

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
    onPointerUp: (e) => {
      const g = griff.current;
      if (!g?.weit) { griff.current = null; return; }
      if (g.weg > OEFFNET_AB) {
        const grund = e.currentTarget.firstChild;
        grund.losgelassen = { b: grund.offsetWidth, h: grund.offsetHeight };
        griff.current = { fertig: true }; gehe("/fach/" + sichtbar[i].fach.id);
      } else { zuruecklegen(); griff.current = { fertig: true }; }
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
    <div ref={huelle} className={"mitte faecher" + (dasFach ? " offen fach" : "") + (scrollt ? " scrollt" : "") + (namen.unten ? " zahl-unten" : "") + (zug !== null && !dasFach ? " im-zug" : "")}
      style={{ "--schritt": schritt + "px", "--hoehe": hoehe + "px", ...(dasFach ? fachStil(dasFach.fach.farbe) : null) }}>
      <Kopf titel={dasFach ? dasFach.fach.name : "Fächer"} zurueck={dasFach ? zurListe : null} sichtbar={unterKopf} className={dasFach ? "zieht" : ""}
        rechts={dasFach ? <FachMenue key={dasFach.fach.id} angabe={dasFach} /> : <>
          {faecher.length > 0 && <SymbolKnopf symbol="kalender" titel="Was kommt" groesse={25} onClick={() => setBlatt(true)} />}
          <SymbolKnopf symbol="plus" titel="Erstellen" groesse={26} onClick={erstellenOeffnen} />
        </>} />
      <h1 className="seite-titel" aria-hidden={dasFach ? true : undefined}>Fächer</h1>
      {!faecher.length ? <ErsteFaecher /> : (
        <>
          <div ref={mass} className="brieftasche-mass" aria-hidden="true" />
          <Rueckwand angaben={inListe} eng={namen.eng} zeigen={rueckwand} />
          <div className="brieftasche-raum">
            <div ref={stapelung} className="brieftasche">
              {sichtbar.map((a, i) => (
                <FachKarte key={a.fach.id} angabe={a} punkte={punkte.get(a.fach.id)} platz={i} eng={namen.eng[i]} letzte={i === sichtbar.length - 1} stand={stand(i)}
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
