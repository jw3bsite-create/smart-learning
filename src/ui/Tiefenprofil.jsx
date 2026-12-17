/*
 * Das Tiefenprofil als Grafik (17.12.2026). Rechnung: core/tiefenprofil.js.
 *
 * Groß (Fach- und Stapelseite): jeder Punkt einzeln, bei vielen Schichten.
 * Klein (Fächerliste): nur drei Schichten — fällig, im Aufbau, gefestigt.
 * Farben kommen aus dem Erscheinungsbild (--gelb für fällig, --gruen für
 * sitzt), Maße aus der Grafik selbst. Der Klartext steht immer daneben,
 * die Grafik ist für Vorleseprogramme ein Bild mit demselben Satz.
 *
 * Die einzige inszenierte Bewegung der App: Ändert sich die Tiefe eines
 * Punktes, sinkt oder steigt er (rund 450 ms, mit „Ruhig“ ohne). Die letzte
 * Lage merkt sich die Grafik neben der Komponente, darum sieht man es auch,
 * wenn man aus dem Abrufen zurückkommt.
 */

import React, { useEffect, useMemo, useState } from "react";
import { tiefenprofil, profilText, streuung, tiefeAus, GEFESTIGT_AB, SCHICHTEN } from "../core/tiefenprofil.js";

const B = 320;             // Breite der Zeichenfläche
const LINIE = 24;          // Wasserlinie
const OBEN = 30;           // erste Tiefe unter der Linie
const H = 120;             // Höhe der Zeichenfläche
const TIEF = H - OBEN - 6; // nutzbare Tiefe
const RAND = 8;

/* Letzte Lage je Punkt, über das Aus- und Einbauen hinweg. */
const letzte = new Map();

function lageVon(p, merk) {
  const x = RAND + p.x * (B - 2 * RAND);
  if (p.art === "neu") return { x, y: 8 + streuung(p.schluessel + "n") * 10 };
  if (p.art === "faellig") return { x, y: LINIE };
  const zittern = (streuung(p.schluessel + "y") - 0.5) * 6;
  return { x, y: OBEN + p.tiefe * TIEF + zittern, merk };
}

export function Tiefenprofil({ zustaende, merk = "", beschriftung }) {
  const profil = useMemo(() => tiefenprofil(zustaende), [zustaende]);
  const [angekommen, setAngekommen] = useState(false);
  useEffect(() => {
    const bild = requestAnimationFrame(() => setAngekommen(true));
    return () => cancelAnimationFrame(bild);
  }, []);
  /* Nach dem Zeichnen die Lage merken — nicht im Rendern (Fallstrick 2). */
  useEffect(() => {
    for (const p of profil.punkte) letzte.set(merk + p.schluessel, lageVon(p).y);
  }, [profil, merk]);

  const text = beschriftung ?? profilText(profil.zaehlung, { lang: true });
  const grenze = tiefeAus(GEFESTIGT_AB);
  const groesste = profil.schichten ? Math.max(1, ...profil.schichten.map((s) => s.anzahl)) : 1;

  return (
    <svg className="tiefenprofil" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={text}>
      <rect className="tp-wasser" x="0" y={LINIE} width={B} height={H - LINIE} rx="0" />
      <line className="tp-linie" x1="0" x2={B} y1={LINIE} y2={LINIE} />
      {profil.schichten && profil.schichten.map((s, i) => {
        if (!s.anzahl) return null;
        const hoehe = TIEF / SCHICHTEN;
        const y = OBEN + i * hoehe - 3;
        const breite = (B - 2 * RAND) * s.anzahl / groesste;
        const faelligBreite = breite * s.faellig / s.anzahl;
        return (
          <g key={i}>
            {faelligBreite > 0 && (
              <rect className="tp-faellig" x={RAND} y={LINIE - 2} width={faelligBreite} height="4" rx="2" />
            )}
            <rect className={s.von >= grenze ? "tp-fest" : "tp-aufbau"}
              x={RAND + (i === 0 ? faelligBreite : 0)} y={y} height={hoehe - 2} rx="2"
              width={Math.max(0, breite - (i === 0 ? faelligBreite : 0))} />
          </g>
        );
      })}
      {profil.punkte.map((p) => {
        const ziel = lageVon(p);
        const vorher = letzte.get(merk + p.schluessel);
        const y = !angekommen && vorher !== undefined ? vorher : ziel.y;
        return (
          <circle key={p.schluessel} className={"tp-punkt tp-" + p.art} r={p.art === "neu" ? 2.6 : 3.2}
            cx="0" cy="0" style={{ transform: `translate(${ziel.x}px, ${y}px)` }} />
        );
      })}
    </svg>
  );
}

/* Die kleine Ansicht: drei Schichten übereinander, Breite nach Anteil. */
export function TiefenStreifen({ zustaende }) {
  const profil = useMemo(() => tiefenprofil(zustaende), [zustaende]);
  const gesamt = Math.max(1, profil.zaehlung.gesamt);
  const text = profilText(profil.zaehlung, { lang: true });
  return (
    <svg className="tiefen-streifen" viewBox="0 0 100 24" preserveAspectRatio="none" role="img" aria-label={text}>
      <line className="tp-linie" x1="0" x2="100" y1="1" y2="1" vectorEffect="non-scaling-stroke" />
      {profil.drei.map((s, i) => (
        <rect key={s.art} className={"tp-" + s.art} x="0" y={4 + i * 7} height="5" rx="1"
          width={s.anzahl ? Math.max(2, 100 * s.anzahl / gesamt) : 0} />
      ))}
    </svg>
  );
}

/*
 * Der Klartext unter dem großen Profil. „neu“ heißt nach Regel 91 „kommt
 * heute“; wo es kein Tageslimit gibt (Stapel), steht „ungesehen“.
 */
export function ProfilZeile({ zaehlung, neuHeute = null }) {
  const teile = [];
  if (zaehlung.faellig) teile.push(<span key="f" className="text-faellig"><strong>{zaehlung.faellig}</strong> fällig</span>);
  if (neuHeute !== null && neuHeute > 0) teile.push(<span key="n"><strong>{neuHeute}</strong> neu heute</span>);
  if (neuHeute === null && zaehlung.neu) teile.push(<span key="n"><strong>{zaehlung.neu}</strong> ungesehen</span>);
  if (zaehlung.aufbau) teile.push(<span key="a">{zaehlung.aufbau} im Aufbau</span>);
  if (zaehlung.fest) teile.push(<span key="g">{zaehlung.fest} gefestigt</span>);
  if (!teile.length) return <span>noch leer</span>;
  return teile.map((t, i) => <React.Fragment key={i}>{i > 0 ? ", " : ""}{t}</React.Fragment>);
}
