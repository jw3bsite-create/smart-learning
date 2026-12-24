/*
 * Das Bild am Ende einer Runde (Rechnung in core/tauchgang.js, Bewegung in
 * tauchfahrt.js): Linien, Wasser, Tiere und der Fisch. Was darunter steht,
 * Satz und Knöpfe, kommt als Kinder herein und fährt mit herauf.
 *
 *   linien      aus `rundenLinien`
 *   licht       0 bis 1, wie weit der Anker des Fisches leuchtet
 *   miene       „froh“ oder „strahlt“
 *   nacht       sonst nach der Uhr
 *   oben        bleibt oben stehen, etwa „···“
 *   aufAnkunft  einmal, wenn die Fahrt vorbei ist oder übersprungen wurde
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ANKER, BREITE, FISCH_BREITE, FISCH_UNTER_ANKER, WASSER, aufwachen, feld, istNacht, tauchbild, tiere, wasserRollen } from "../../core/tauchgang.js";
import { ansatzWeg } from "../../core/ankerbild.js";
import { KALMAR, KALMAR_FELD, QUALLE, QUALLE_FELD, SCHWARM, SCHWARM_FELD } from "../../core/fischbild.js";
import { useDaten } from "../../core/store.jsx";
import { Fisch } from "../Fisch.jsx";
import { AnkerForm } from "../Lote.jsx";
import { bewegt } from "../uebergang.js";
import { useImTakt, useTauchfahrt } from "./tauchfahrt.js";

/* So weit reichen Linien und Wasser über den oberen Rand, wenn er nachgibt. */
const DARUEBER = 140;
/* Der dunkle Verlauf und die einzeilige Meldung reichen beide so weit über den Text; eine zweizeilige weiter. */
const RAND_MIT_MELDUNG = 70, ABSTAND_MELDUNG = 22;
const TIERE = { schwarm: [SCHWARM, SCHWARM_FELD], qualle: [QUALLE, QUALLE_FELD], kalmar: [KALMAR, KALMAR_FELD] };

const Tier = React.memo(function Tier({ t, f }) {
  const [form, kasten] = TIERE[t.art];
  const inhalt = useMemo(() => ({ __html: form }), [form]);
  return (
    <div className={"tauch-tier" + (t.da ? "" : " fort")} style={{ left: t.x * f, top: t.y * f, "--dx": t.dx * f + "px", "--dy": t.dy * f + "px", "--d": t.dauer + "s" }}>
      <svg style={{ transform: t.art === "kalmar" ? "scaleX(-1)" : undefined }} width={t.breite * f} viewBox={kasten} fill={WASSER.tiere} color={WASSER.tiere} dangerouslySetInnerHTML={inhalt} />
    </div>
  );
});

/* Alle Linien sind ein Bild. Linie, Ansatz und Anker haben dieselbe volle Farbe, sonst sähe man, wo sie sich treffen. */
const Linien = React.memo(function Linien({ bild }) {
  const { linien, beste, fein, texte } = bild;
  return (
    <>
      {linien.map((l) => l !== beste && (
        <g key={l.schluessel}>
          <path d={`M${l.x} -${DARUEBER}V${l.y}`} stroke={WASSER.linie} strokeWidth={fein.strich} opacity={fein.deckkraft} />
          <circle cx={l.x} cy={l.y} r={fein.punkt} fill={WASSER.linie} />
        </g>
      ))}
      <path d={`M${beste.x} -${DARUEBER}V${beste.y}`} stroke={WASSER.anker} strokeWidth={ANKER.faden} />
      <g transform={`translate(${beste.x} ${beste.y})`} color={WASSER.anker} stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={ansatzWeg(ANKER.k, ANKER.w, ANKER.faden)} fill="currentColor" stroke="none" />
        <g className="tauch-pendel"><AnkerForm k={ANKER.k} w={ANKER.w} /></g>
      </g>
      {texte.map((t) => <text key={t.von.schluessel} x={t.x} y={t.y} textAnchor={t.an} fill={t.von === beste ? WASSER.anker : WASSER.schrift}>{t.text}</text>)}
    </>
  );
});

/**
 * Wie viel Platz da ist. Der Text darunter bestimmt mit, wo die Fahrt hält, und
 * die Meldung darüber zählt immer mit, auch wenn sie vergangen ist oder keine
 * da war: Sonst rückte das Bild nach, sobald sie verschwindet.
 */
function useMass({ wurzel, fuss, oben }) {
  const [mass, setMass] = useState(null);
  useLayoutEffect(() => {
    const messen = () => {
      const w = wurzel.current, u = fuss.current, stil = getComputedStyle(u);
      if (!w.clientWidth) return;                      // verborgen
      u.classList.toggle("rollt", u.scrollHeight > u.clientHeight + 1);
      const meldung = u.querySelector(".abruf-meldung")?.offsetHeight ?? 0;
      const daneben = u.offsetLeft > 0;                // Handy quer
      const neu = { breite: daneben ? u.offsetLeft : w.clientWidth, hoehe: w.clientHeight,
        oben: oben.current && !daneben ? oben.current.offsetTop + oben.current.offsetHeight : 0,
        textOben: daneben ? w.clientHeight : u.offsetTop + parseFloat(stil.paddingTop), schrift: parseFloat(stil.getPropertyValue("--gr")) || 1 };
      setMass((alt) => {
        neu.rand = Math.max(RAND_MIT_MELDUNG, meldung + ABSTAND_MELDUNG, alt?.rand ?? 0);
        neu.textZuerst = alt && Math.abs(alt.breite - neu.breite) < 1 && Math.abs(alt.hoehe - neu.hoehe) < 1 ? alt.textZuerst : neu.textOben;
        return alt && Object.keys(neu).every((k) => Math.abs(alt[k] - neu[k]) < 0.6 && (k !== "schrift" || alt[k] === neu[k])) ? alt : neu;
      });
    };
    messen();
    const horcher = new ResizeObserver(messen);
    horcher.observe(wurzel.current);
    horcher.observe(fuss.current);
    return () => horcher.disconnect();
  }, []);
  return mass;
}

const WEICH_MS = 700;
/** Ändert sich das Licht, weil ältere Antworten erst jetzt da sind, wird es langsam heller statt zu springen. */
function useWeich(ziel) {
  const [wert, setWert] = useState(ziel);
  const jetzt = useRef(ziel);
  useEffect(() => {
    const von = jetzt.current;
    if (von === ziel) return undefined;
    const stellen = (w) => { jetzt.current = w; setWert(w); };
    if (!bewegt()) { stellen(ziel); return undefined; }
    let lauf = 0, beginn = null;
    const schritt = (t) => {
      beginn ??= t;
      const p = Math.min(1, (t - beginn) / WEICH_MS);
      stellen(p < 1 ? von + (ziel - von) * p * p * (3 - 2 * p) : ziel);
      if (p < 1) lauf = requestAnimationFrame(schritt);
    };
    lauf = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(lauf);
  }, [ziel]);
  return wert;
}

export default function Tauchgang({ linien, licht = 0.9, miene = "froh", nacht: nachts = null, oben = null, aufAnkunft, className = "", children }) {
  const wurzel = useRef(null), welt = useRef(null), hinten = useRef(null), gast = useRef(null), zug = useRef(null), fuss = useRef(null), drueber = useRef(null);
  const refs = useMemo(() => ({ wurzel, welt, hinten, gast, zug, fuss, oben: drueber }), []);
  const [nacht] = useState(() => nachts ?? istNacht());
  const mass = useMass(refs);
  const flaeche = useMemo(() => mass && feld(mass), [mass]);
  const platz = useMemo(() => flaeche && { ...flaeche, schrift: mass.schrift, oben: mass.oben / flaeche.f }, [flaeche]);
  const bild = useMemo(() => platz && tauchbild(linien, platz), [linien, platz]);
  const schwaerme = useMemo(() => bild && tiere(bild, platz), [bild, platz]);
  const f = flaeche?.f ?? 1;
  const seit = useTauchfahrt(refs, bild && { f, ziel: bild.ziel * f, dauer: bild.dauer }, { nacht, aufAnkunft });
  const fisch = aufwachen(seit, { licht: useWeich(licht), miene });
  useImTakt(zug, [fisch.licht, fisch.miene, fisch.lid, f]);

  const { einstellungen } = useDaten(), rollen = useMemo(() => wasserRollen(einstellungen), [einstellungen]);
  const [hell, mitte] = nacht ? WASSER.nacht : WASSER.tag, grund = WASSER.grund;
  return (
    <div ref={wurzel} className={"tauch " + className} style={{ ...rollen, backgroundColor: grund }}>
      <div aria-hidden="true">
        <div ref={hinten} className="tauch-hinten">
          <div className="tauch-wasser" style={{ top: -DARUEBER * f, height: (DARUEBER + WASSER.tiefe) * f,
            background: `linear-gradient(${hell} ${DARUEBER * f}px, ${mitte} ${(DARUEBER + WASSER.tiefe * 0.4) * f}px, ${grund})` }} />
          <div style={{ position: "absolute", left: flaeche?.links }}>{schwaerme?.map((t) => <Tier key={t.art} t={t} f={f} />)}</div>
        </div>
        <svg ref={welt} className="tauch-welt" style={{ left: flaeche?.links }} width={(flaeche?.breite ?? BREITE) * f} height={(bild?.hoehe ?? 0) * f}
          viewBox={`0 0 ${flaeche?.breite ?? BREITE} ${bild?.hoehe ?? 1}`}>
          {bild && <Linien bild={bild} />}
        </svg>
        <div ref={gast} className="tauch-gast" style={flaeche && { left: flaeche.links + (flaeche.breite / 2) * f, top: (flaeche.halt + FISCH_UNTER_ANKER) * f }}>
          <div ref={zug} className="tauch-zug" style={{ width: FISCH_BREITE * f }}>
            {flaeche && <Fisch licht={fisch.licht} miene={fisch.miene} lid={fisch.lid} breite={FISCH_BREITE * f} />}
          </div>
        </div>
      </div>
      {oben && <div ref={drueber} className="tauch-oben">{oben}</div>}
      <div ref={fuss} className="tauch-fuss" style={{ background: mass && mass.textOben < mass.hoehe ? `linear-gradient(${grund}00, ${grund} 66px)` : undefined }}>{children}</div>
    </div>
  );
}
