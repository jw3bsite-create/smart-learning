/*
 * Die Seitenleiste am PC: der Name, die Seiten, „Zuletzt gelernt“, unten die
 * offene Runde und Abrufen. Darunter (unter 1100 Punkten) gilt die Leiste
 * unten (Leiste.jsx). Ihre drei Breiten stehen in seitenlage.js, Auswahl und
 * Hervorhebung in leistenwahl.js, der Anker in ankerzug.js, gerechnet wird in
 * core/seitenleiste.js und core/ankerzug.js.
 */

import React, { useEffect, useInsertionEffect, useLayoutEffect, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { fachStil } from "../core/aussehen.js";
import { zuletztGeoeffnet } from "../core/startseite.js";
import { fachStandText, fachStufen, leistenOrt, linienEnde, reiheErgaenzen, stufeBei, STUFEN, zuletztFaecher } from "../core/seitenleiste.js";
import { zuletztLesen, NICHT_GEOEFFNET } from "./zuletzt.js";
import { useHalten, useStets } from "./bedienung.js";
import { useTastatur } from "./basis.jsx";
import { stellenGelesen, useStellenStand } from "./stellen.js";
import { inRuhe } from "./spaeter.js";
import RundenBlatt from "./RundenBlatt.jsx";
import { ABRUFEN, AnkerZeichen, Fortsetzen, REITER, useLeistenwege, Zeichen } from "./Leiste.jsx";
import { leisteAnmelden, leisteInRunde, leisteLugt, leisteStellen, leisteUmklappen, leisteWeiter, useLeistenstand } from "./seitenlage.js";
import { useLeistenwahl } from "./leistenwahl.js";
import { useAnkerzug } from "./ankerzug.js";

const mitMaus = (e) => e.pointerType === "mouse";

/**
 * Die Fächer unter „Zuletzt gelernt“. Neu geordnet werden sie nur beim Laden
 * (bis der Verlauf und die Stellen anderer Geräte gelesen sind) und nach einer
 * Runde, und auch dann rückt unter der Maus nichts.
 */
function useZuletztFaecher(inRunde, nav) {
  const { reviews, stapelVon, faecher, karten, zustaende, verlaufDa } = useDaten();
  const rechnen = () => (reviews.some((r) => r && !r.deleted)
    ? zuletztFaecher(zuletztGeoeffnet({ reviews, gemerkt: zuletztLesen(), stapelVon, nicht: NICHT_GEOEFFNET })) : []);
  useStellenStand();
  const gelesen = stellenGelesen();
  const [reihe, setReihe] = useState(rechnen);
  useLayoutEffect(() => {
    if (inRunde || !verlaufDa) return;
    const neu = rechnen();
    setReihe((alt) => (nav.current?.matches(":hover") ? reiheErgaenzen(alt, neu) : neu));
  }, [inRunde, verlaufDa, gelesen]);

  /* Wie weit die Linien hängen. Beim Abrufen gehört die Rechenzeit der Runde. */
  const [stufen, setStufen] = useState(() => fachStufen(karten, zustaende, stapelVon, reihe));
  const erst = useRef(true);
  useEffect(() => {
    if (erst.current) { erst.current = false; return undefined; }
    if (inRunde) return undefined;
    let gilt = true;
    inRuhe(() => { if (gilt) setStufen(fachStufen(karten, zustaende, stapelVon, reihe)); });
    return () => { gilt = false; };
  }, [reihe, karten, zustaende, stapelVon, inRunde]);
  return reihe.map((id) => faecher.find((f) => f.id === id && !f.deleted)).filter(Boolean).map((fach) => ({ fach, stufen: stufen.get(fach.id) }));
}

/** Ein Fach hängt an einer Linie, je fester es sitzt, desto tiefer. Sie kommt von oberhalb der Zeile und reißt auch nicht ab, wenn der Punkt sinkt. */
function FachLinie({ fach, stufen }) {
  const ende = linienEnde(stufen).toFixed(1);
  return (
    <svg className="sl-lot fach" style={fachStil(fach.farbe)} width="24" height="40" viewBox="0 0 24 40" aria-hidden="true">
      <path d={"M12 -6V" + ende} /><circle cx="12" cy={ende} r="4" />
    </svg>);
}

/** Der rechte Rand: Gezogen rastet er an drei Stellen ein, geklickt geht er eine Stufe weiter. */
function Griff({ stand, stellen, losgelassen, griffZug }) {
  const weiter = { auf: "Leiste schmal machen", schmal: "Leiste ganz ausblenden" }[stand] || "Leiste breit stehen lassen";
  const el = useRef(null);
  const bewegen = useStets((e) => {
    const z = griffZug.current;
    if (!z || e.pointerId !== z.zeiger || (!z.zieht && Math.abs(e.clientX - z.x) < 6)) return;
    z.zieht = true;
    el.current.toggleAttribute("data-zieht", true);
    const stufe = stufeBei(e.clientX);
    if (stufe !== z.stufe) { z.stufe = stufe; stellen(() => leisteStellen(stufe)); }
  });
  const enden = useStets((e) => {
    const z = griffZug.current;
    if (!z || e.pointerId !== z.zeiger) return;
    el.current.removeAttribute("data-zieht");
    /* Der Klick danach gehört noch zum Zug. */
    setTimeout(() => { griffZug.current = null; losgelassen(); }, 0);
  });
  useEffect(() => {
    const arten = [["pointermove", bewegen], ["pointerup", enden], ["pointercancel", enden]];
    for (const [art, fn] of arten) window.addEventListener(art, fn);
    return () => { for (const [art, fn] of arten) window.removeEventListener(art, fn); };
  }, []);
  return (
    <button ref={el} type="button" className="sl-griff" aria-label={weiter} title={weiter + ", oder ziehen"}
      onPointerDown={(e) => { if (!e.button) griffZug.current = { x: e.clientX, zeiger: e.pointerId, zieht: false, stufe: stand }; }}
      onClick={() => { if (!griffZug.current?.zieht) stellen(leisteWeiter); }}
      onKeyDown={(e) => {
        const dahin = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0, stufe = STUFEN[STUFEN.indexOf(stand) + dahin];
        if (dahin) { e.preventDefault(); if (stufe) stellen(() => leisteStellen(stufe)); }
      }}><i aria-hidden="true" /></button>);
}

/* Was es nur hier gibt; die übrigen Plätze stehen in REITER. */
const EIGENE = { punkte: { name: "Punkte", ziel: "/punkte" }, fehler: { name: "Fehlerheft", ziel: "/fehler" } };
const OBEN = [0, 1, 3], UNTEN = ["punkte", "fehler", 4];
/** So lange bleibt die hervorgeholte Leiste noch, wenn die Maus sie verlässt. */
const BLEIBT_MS = 260;

export default function Seitenleiste({ weg, inRunde }) {
  const { einstellungen } = useDaten();
  const stand = useLeistenstand(), da = stand !== "zu", auf = stand === "auf";
  const nav = useRef(null), knopf = useRef(null), abrufen = useRef(null), griffZug = useRef(null);
  const faecher = useZuletztFaecher(inRunde, nav);
  const { hin, oeffnen, abrufenSatz } = useLeistenwege(weg);
  const [wahl, setWahl] = useState(false);
  const blitz = einstellungen.abrufzeichen === "blitz";

  useInsertionEffect(() => leisteAnmelden(inRunde), []);
  useLayoutEffect(() => { leisteInRunde(inRunde); }, [inRunde]);
  useEffect(() => { setWahl(false); }, [weg.join("/")]);

  const ids = faecher.map((f) => f.fach.id);
  const hier = leistenOrt(weg, ids), ort = hin ?? hier;
  const anker = useAnkerzug(abrufen, { blitz, da });
  const dorthin = (wer) => {
    const platz = REITER[wer] ? Number(wer) : wer;
    if (platz === ABRUFEN) anker.anstossen();
    oeffnen(platz, REITER[wer] ? null : EIGENE[wer]?.ziel ?? "/fach/" + wer);
  };

  /* Hervorgeholt bleibt sie, solange die Maus auf ihr oder auf dem Knopf ist. */
  const uhr = useRef(0);
  const bleiben = () => clearTimeout(uhr.current);
  const gehen = () => {
    bleiben();
    uhr.current = setTimeout(() => {
      if (!wahlen.zieht() && !griffZug.current && ![nav, knopf].some((r) => r.current?.matches(":hover"))) leisteLugt(false);
    }, BLEIBT_MS);
  };
  useEffect(() => bleiben, []);
  const wahlen = useLeistenwahl({ nav, ort, anlass: ids.join(), schmal: stand === "schmal", oeffnen: dorthin, anker, losgelassen: gehen });

  /** Ändert die Stufe. Verschwindet dabei, was den Fokus hat, bekommt ihn der Knopf. */
  const stellen = (tun) => {
    const el = document.activeElement, drin = nav.current.contains(el);
    wahlen.ruhe();
    tun();
    const jetzt = document.documentElement.dataset.leiste;
    if (drin && (jetzt === "zu" || (jetzt === "schmal" && el.matches(".sl-name, .symbolknopf")))) knopf.current.focus({ preventScroll: true });
  };
  useTastatur({ KeyB: { wenn: (e) => (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.repeat && !e.target.closest?.("math-field, select"), fn: () => stellen(leisteUmklappen) } });

  const halten = useHalten(() => dorthin(ABRUFEN), () => { wahlen.abbrechen(); setWahl(true); });
  const eintrag = (wer, mehr = "") => ({ type: "button", className: "sl-eintrag" + mehr, "data-ort": wer, "aria-current": wer === hier ? "page" : undefined, onClick: () => dorthin(wer) });
  const seite = (i) => (
    <button key={i} {...eintrag(i)} data-i={REITER[i] ? i : undefined}>
      <span className="sl-bild"><Zeichen i={i} /></span><span className="sl-wort">{(REITER[i] || EIGENE[i]).name}</span>
    </button>);
  const name = auf ? "Leiste einklappen" : "Leiste ausklappen";
  return (
    <>
      <button ref={knopf} type="button" className="leistenknopf" aria-expanded={auf} aria-label={name} title={name + " (Strg+B)"} onClick={() => stellen(leisteUmklappen)}
        onPointerEnter={bleiben} onPointerLeave={gehen}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 4.5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2zM9.5 4.5v15" />
        </svg>
      </button>
      {/* Für die Maus; mit Tastatur und Finger holt der Knopf daneben die Leiste. */}
      {!inRunde && stand === "zu" && <div className="sl-rand" aria-hidden="true" onPointerEnter={(e) => { if (mitMaus(e) && !e.buttons) { bleiben(); leisteLugt(true); } }}
        onClick={() => stellen(() => leisteStellen("auf"))}><i /></div>}
      <nav ref={nav} className="seitenleiste" aria-label="Hauptwege" inert={!da} {...wahlen.griffe}
        onPointerEnter={bleiben} onPointerLeave={(e) => { wahlen.griffe.onPointerLeave(e); gehen(); }}>
        <button type="button" className="sl-name" title="Zur Startseite" aria-label="Anchor, zur Startseite" onClick={() => oeffnen(0)}>Anchor</button>
        <div ref={wahlen.mitte} className="sl-mitte" onScroll={wahlen.rollen}>
          <i ref={wahlen.flaeche} className="sl-flaeche" aria-hidden="true" />
          {OBEN.map(seite)}
          <hr />
          {UNTEN.map(seite)}
          {faecher.length > 0 && (
            <div role="group" aria-labelledby="sl-zuletzt">
              <hr />
              <p id="sl-zuletzt" className="sl-titel">Zuletzt gelernt</p>
              {faecher.map(({ fach, stufen }) => (
                <button key={fach.id} {...eintrag(fach.id, " sl-fach")}>
                  <span className="sl-bild"><FachLinie fach={fach} stufen={stufen} /></span><span className="sl-wort">{fach.name}</span>
                  {fachStandText(stufen) && <span className="nur-vorlesen">, {fachStandText(stufen)}</span>}
                </button>))}
            </div>)}
        </div>
        <div className="sl-unten">
          <Fortsetzen weg={"/" + weg.join("/")} inLeiste inRunde={inRunde} auf={da} />
          <button ref={abrufen} type="button" className="sl-abrufen" data-i={ABRUFEN} data-ort={ABRUFEN} aria-current={hier === ABRUFEN ? "page" : undefined} aria-label={abrufenSatz} {...halten}>
            <span className="sl-haken"><span className="sl-schwung"><span className="sl-senken"><AnkerZeichen blitz={blitz} faden /></span></span></span>
            <span className="sl-ziehwort"><span className="sl-wort">Abrufen</span></span>
          </button>
        </div>
        <div className="sl-grund">
          <i ref={wahlen.strich} className="sl-strich" aria-hidden="true" />
          <Griff stand={stand} stellen={stellen} losgelassen={gehen} griffZug={griffZug} />
        </div>
        <span ref={wahlen.schild} className="sl-schild" aria-hidden="true" />
      </nav>
      {wahl && <RundenBlatt aufSchliessen={() => setWahl(false)} />}
    </>
  );
}
