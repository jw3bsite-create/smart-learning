/*
 * Die Tonwelle beim Sprechen (6.12.2026, Wunsch des Nutzers): Während einer
 * Aufnahme steht im Knopf statt „Selbst sprechen“ eine kleine Welle, die mit
 * der Stimme ausschlägt — man sieht, dass das Mikrofon hört.
 *
 * Gezeichnet wird ohne React-Zustand: Die Balken bekommen ihre Höhe direkt
 * ans Element, sonst zeichnete die Seite zwanzigmal je Sekunde neu. Die
 * Rechnung steckt in `pegel` (core/ton.js).
 *
 * Den AudioContext legt der Aufrufer im Tipp selbst an: Safari am iPhone
 * lässt einen später angelegten stumm („suspended“).
 */

import React, { useEffect, useRef } from "react";
import { pegel } from "../core/ton.js";

const BALKEN = 12;
const SCHRITT = 70;   // ms je neuem Balken; die Welle läuft von rechts nach links

export function audioKontext() {
  const K = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  if (!K) return null;
  try { return new K(); } catch { return null; }
}

export default function Tonwelle({ kontext, spur }) {
  const huelle = useRef(null);

  useEffect(() => {
    if (!kontext || !spur || !huelle.current) return undefined;
    let quelle = null;
    let analyse = null;
    try {
      kontext.resume?.().catch(() => {});
      quelle = kontext.createMediaStreamSource(spur);
      analyse = kontext.createAnalyser();
      analyse.fftSize = 512;
      quelle.connect(analyse);   // nicht an den Ausgang: sonst hörte man sich selbst
    } catch {
      return undefined;
    }
    const daten = new Uint8Array(analyse.fftSize);
    const werte = new Array(BALKEN).fill(0);
    const balken = [...huelle.current.children];
    let zuletzt = 0;
    let bild = 0;
    let hoechster = 0;   // lauteste Stelle seit dem letzten Balken
    const zeichnen = (jetzt) => {
      analyse.getByteTimeDomainData(daten);
      hoechster = Math.max(hoechster, pegel(daten));
      if (jetzt - zuletzt >= SCHRITT) {
        zuletzt = jetzt;
        werte.shift();
        werte.push(hoechster);
        hoechster = 0;
        for (let i = 0; i < BALKEN; i++) {
          balken[i].style.transform = "scaleY(" + (0.15 + 0.85 * werte[i]).toFixed(3) + ")";
        }
      }
      bild = requestAnimationFrame(zeichnen);
    };
    bild = requestAnimationFrame(zeichnen);
    return () => {
      cancelAnimationFrame(bild);
      try { quelle.disconnect(); } catch { /* schon getrennt */ }
    };
  }, [kontext, spur]);

  return (
    <span className="ton-welle" ref={huelle} aria-hidden="true">
      {Array.from({ length: BALKEN }, (_, i) => <i key={i} />)}
    </span>
  );
}
