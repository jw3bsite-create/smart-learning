/*
 * Die Strichliste mit Anker (Zeichnung in core/strichliste.js). Zählt der Tag,
 * geht der Anker an und baumelt, das Licht läuft über die Striche, und der neue
 * zeichnet sich. Das läuft einmal je Lerntag und Gerät. Als gezeigt gilt es
 * erst, wenn die Liste wirklich zu sehen ist: Die Startseite steht auch
 * verborgen im Speicher, und auf ihr liegt die Liste oft unter dem Rand oder
 * unter einem Blatt. Bis dahin zeigt sie den Stand davor.
 */

import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ANKERLISTE, OFFEN, ankerliste, strichSatz } from "../core/strichliste.js";
import { AnkerForm } from "./Lote.jsx";
import { bewegt } from "./uebergang.js";

const SCHLUESSEL = "kk:strichTag", SEHEN_MS = 300;
let gezeigt = null;                     // gilt auch, wenn der Speicher gesperrt ist
const alle = new Set();
const gezeigtLesen = () => { try { return localStorage.getItem(SCHLUESSEL) || gezeigt; } catch { return gezeigt; } };
function gezeigtMerken(tag) {
  gezeigt = tag;
  try { localStorage.setItem(SCHLUESSEL, tag); } catch { /* gesperrt */ }
  for (const f of alle) f(tag);
}

/** Liegt nichts darüber, weder ein Blatt noch die Leiste, und ist sie ganz im Bild? */
function freiZuSehen(el) {
  if (document.visibilityState !== "visible") return false;
  const k = el.getBoundingClientRect(), huelle = el.closest("button") || el;
  return k.width > 0 && [[k.left + 4, k.top + 4], [k.right - 4, k.bottom - 4]].every(([x, y]) => huelle.contains(document.elementFromPoint(x, y)));
}

/* Zeiten und Kurven der Vorlage. */
const PENDEL = [[0, 0], [9, 0.14], [-7, 0.34], [4.6, 0.55], [-2.4, 0.76], [0, 1]]
  .map(([grad, offset]) => ({ transform: `rotate(${grad}deg)`, offset, easing: "cubic-bezier(.45,0,.55,1)" }));
const STRICH_AB = 420, ZAHL_AB = STRICH_AB + 200, VORBEI = 3000;
function spielen(svg, quer) {
  const laeufe = [], q = (wahl) => svg.querySelector(wahl);
  const los = (el, bilder, duration, delay, easing = "linear") => laeufe.push(el.animate(bilder, { duration, delay, easing, fill: "both" }));
  los(q(".neu"), [{ strokeDashoffset: 1.02 }, { strokeDashoffset: 0 }], quer ? 440 : 360, STRICH_AB, "cubic-bezier(.5,0,.3,1)");
  for (const p of svg.querySelectorAll(".pendel")) los(p, PENDEL, 2400, 0);
  los(q(".aus"), [{ opacity: OFFEN.anker }, { opacity: 0 }], 260, 60);
  los(q(".ein"), [{ opacity: 0 }, { opacity: 1 }], 260, 60);
  los(q(".glut"), [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.7, offset: 0.6 }, { opacity: 1 }], 1100, 60);
  svg.querySelectorAll(".alt").forEach((s, i) => los(s, [{ opacity: OFFEN.striche }, { opacity: 1 }], 300, 160 + i * 16, "ease-out"));
  return laeufe;
}

const { anker: A, glut: G } = ANKERLISTE;
const Haenge = ({ name, an }) => (
  <g className={name} opacity={an ? (name === "aus" ? OFFEN.anker : 1) : 0}>
    {/* Der Ursprung liegt im Aufhängepunkt, darum schwingt sie ohne eigene Angabe darum. */}
    <g transform={`translate(${A.x} ${A.y})`}><g className="pendel">
      <path d={"M0 0V" + A.faden} strokeWidth={A.b} />
      <g transform={`translate(0 ${A.faden})`}><AnkerForm k={A.k} w={A.w} faden={A.b} /></g>
    </g></g>
  </g>
);

/** `stand` aus `strichStand`. `an`: Der Anker leuchtet. `ref` auf die Zeichnung. */
function Zeichnung({ nummern, an, bild }) {
  const id = useId();
  const { striche, breite, mehr } = useMemo(() => ankerliste(nummern), [nummern]);
  return (
    <svg ref={bild} viewBox={`0 0 ${breite} ${ANKERLISTE.hoehe}`} style={{ width: `calc(var(--sl) * ${breite / ANKERLISTE.breite})` }} aria-hidden="true">
      <defs>
        <radialGradient id={id + "g"}>{[[0, 0.5], [0.45, 0.16], [1, 0]].map(([o, d]) => <stop key={o} offset={o} stopOpacity={d} />)}</radialGradient>
        <linearGradient id={id + "v"} gradientUnits="userSpaceOnUse" x1={ANKERLISTE.ab - 4} x2={ANKERLISTE.ab + 52} y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={mehr ? 0.06 : 1} /><stop offset="1" stopColor="#fff" /></linearGradient>
        <mask id={id + "m"} maskUnits="userSpaceOnUse" x="0" y="0" width={ANKERLISTE.breite} height={ANKERLISTE.hoehe}><rect width={ANKERLISTE.breite} height={ANKERLISTE.hoehe} fill={`url(#${id}v)`} /></mask>
      </defs>
      <circle className="glut" cx={G.x} cy={G.y} r={G.r} fill={`url(#${id}g)`} opacity={an ? 1 : 0} />
      <Haenge name="aus" an={!an} /><Haenge name="ein" an={an} />
      <g className="striche" mask={`url(#${id}m)`}>
        {striche.map((s, i) => (i < striche.length - 1
          ? <path key={nummern.at(i - striche.length)} className="alt" d={s.d} strokeWidth={s.dicke} opacity={an ? 1 : OFFEN.striche} />
          : <React.Fragment key="heute">
              <path d={s.d} strokeWidth={s.dicke} opacity={OFFEN.heute} />
              <path className="neu" d={s.d} strokeWidth={s.dicke} pathLength="1" strokeDasharray="1 2" strokeDashoffset="0" opacity={an ? 1 : 0} />
            </React.Fragment>))}
      </g>
    </svg>
  );
}

/**
 * `steht`: nur ein Bild, ohne Bewegung (Vorschau). `darf`: Erst dann zählt sie als gezeigt
 * (das Ende einer Runde ist noch unterwegs). `ohneSatz`: Die Zahl steht schon daneben.
 */
export default function Ankerliste({ stand, steht = false, darf = true, ohneSatz = false }) {
  const { tag, tage, heute, nummern } = stand;
  const kasten = useRef(null), bild = useRef(null);
  const [zuletzt, setZuletzt] = useState(gezeigtLesen);
  const [spielt, setSpielt] = useState(false), [zahlDa, setZahlDa] = useState(true);
  useEffect(() => { setZuletzt(gezeigtLesen()); alle.add(setZuletzt); return () => { alle.delete(setZuletzt); }; }, []);

  const wartet = heute && !steht && zuletzt !== tag, an = heute && (!wartet || !bewegt());
  useEffect(() => {
    if (!wartet || !darf) return undefined;
    let uhr = null, frei = 0;
    /* Zweimal hintereinander: Wer nur vorbeirollt, hat es nicht gesehen. */
    const sehen = () => {
      frei = freiZuSehen(kasten.current) ? frei + 1 : 0;
      if (frei < 2) { uhr = setTimeout(sehen, SEHEN_MS); return; }
      if (gezeigtLesen() !== tag && bewegt()) { setSpielt(true); setZahlDa(false); }
      gezeigtMerken(tag);
    };
    const waechter = new IntersectionObserver(([e]) => { clearTimeout(uhr); frei = 0; if (e.isIntersecting) sehen(); });
    waechter.observe(kasten.current);
    return () => { waechter.disconnect(); clearTimeout(uhr); };
  }, [wartet, darf, tag]);

  const quer = nummern.length % 5 === 0;
  useLayoutEffect(() => {
    if (!spielt) return undefined;
    const laeufe = spielen(bild.current, quer), uhren = [setTimeout(() => setZahlDa(true), ZAHL_AB), setTimeout(() => setSpielt(false), VORBEI)];
    return () => { uhren.forEach(clearTimeout); laeufe.forEach((a) => a.cancel()); setZahlDa(true); setSpielt(false); };
  }, [spielt]);

  const zahl = tage - ((heute && !an) || !zahlDa ? 1 : 0);
  return (
    <span ref={kasten} className="strichliste ankerliste">
      <Zeichnung nummern={nummern} an={an} bild={bild} />
      <span className="nur-vorlesen">{strichSatz(stand)}</span>
      {!ohneSatz && <span className="satz" aria-hidden="true"><b>{zahl}</b> {zahl === 1 ? "Tag" : "Tage"} am Stück</span>}
    </span>
  );
}
