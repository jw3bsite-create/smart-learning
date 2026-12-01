/*
 * Verpixeln mit dem Pinsel (core/verpixeln.js, 01.12.2026).
 *
 * Drei Leinwände: das Original, dasselbe ganz verpixelt, und die sichtbare.
 * Ein Pinselstrich kopiert aus der verpixelten in die sichtbare, nur im
 * Kreis unter dem Finger. Gespeichert wird ein neues Bild; das alte bleibt
 * als Original an der Karte.
 */

import React, { useEffect, useRef, useState } from "react";
import { bildBlob, bildAufnehmen } from "../core/media.js";
import { kloetzchen } from "../core/verpixeln.js";
import { Dialog, Knopf } from "./basis.jsx";

const PINSEL = { klein: 0.025, mittel: 0.05, gross: 0.09 };
const PINSEL_NAME = { klein: "Klein", mittel: "Mittel", gross: "Groß" };
const STUFE_NAME = { fein: "Fein", mittel: "Mittel", grob: "Grob" };
const RUECK_HOECHSTENS = 15;

/* Ein Blob als zeichenbares Bild. SVG (etwa die Flaggen der Beispieldaten)
   versteht createImageBitmap nicht — dann über ein <img>. */
async function ladeBild(blob) {
  try { return await createImageBitmap(blob); } catch { /* weiter unten */ }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // SVG kennt keine feste Größe: mindestens 800 Punkte, sonst wird das
    // gespeicherte Bild unscharf.
    const w0 = img.naturalWidth || 800, h0 = img.naturalHeight || 600;
    const f = Math.max(1, 800 / Math.max(w0, h0));
    const b = Math.round(w0 * f), h = Math.round(h0 * f);
    const c = document.createElement("canvas");
    c.width = b; c.height = h;
    c.getContext("2d").drawImage(img, 0, 0, b, h);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

function verpixelt(quelle, stufe) {
  const { width: b, height: h } = quelle;
  const k = kloetzchen(b, h, stufe);
  const klein = document.createElement("canvas");
  klein.width = Math.max(1, Math.ceil(b / k)); klein.height = Math.max(1, Math.ceil(h / k));
  klein.getContext("2d").drawImage(quelle, 0, 0, klein.width, klein.height);
  const gross = document.createElement("canvas");
  gross.width = b; gross.height = h;
  const g = gross.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.drawImage(klein, 0, 0, b, h);
  return gross;
}

export default function Verpixeln({ kennung, aufFertig, aufSchliessen }) {
  const anzeige = useRef(null);
  const original = useRef(null);
  const pixel = useRef(null);
  const rueck = useRef([]);
  const zug = useRef(null);
  const [bereit, setBereit] = useState(false);
  const [fehler, setFehler] = useState("");
  const [pinsel, setPinsel] = useState("mittel");
  const [stufe, setStufe] = useState("mittel");
  const [schritte, setSchritte] = useState(0);
  const [speichert, setSpeichert] = useState(false);

  /* Bild laden und auf die Leinwände legen. */
  useEffect(() => {
    let lebt = true;
    (async () => {
      try {
        const blob = await bildBlob(kennung);
        if (!blob) throw new Error("Bild nicht gefunden");
        const bild = await ladeBild(blob);
        if (!lebt) return;
        const o = document.createElement("canvas");
        o.width = bild.width; o.height = bild.height;
        o.getContext("2d").drawImage(bild, 0, 0);
        bild.close?.();
        original.current = o;
        const a = anzeige.current;
        a.width = o.width; a.height = o.height;
        a.getContext("2d").drawImage(o, 0, 0);
        setBereit(true);
      } catch (e) {
        if (lebt) setFehler("Das Bild ließ sich nicht öffnen (" + (e?.message || e) + ").");
      }
    })();
    return () => { lebt = false; };
  }, [kennung]);

  /* Die verpixelte Vorlage folgt der gewählten Stufe. */
  useEffect(() => {
    if (bereit && original.current) pixel.current = verpixelt(original.current, stufe);
  }, [bereit, stufe]);

  const radius = () => {
    const a = anzeige.current;
    return Math.max(6, Math.max(a.width, a.height) * PINSEL[pinsel]);
  };

  const punkt = (e) => {
    const a = anzeige.current;
    const r = a.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (a.width / r.width), y: (e.clientY - r.top) * (a.height / r.height) };
  };

  const tupfen = (von, bis) => {
    const ctx = anzeige.current.getContext("2d");
    const rad = radius();
    const weg = Math.hypot(bis.x - von.x, bis.y - von.y);
    const n = Math.max(1, Math.ceil(weg / (rad / 2)));
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = von.x + ((bis.x - von.x) * i) / n, y = von.y + ((bis.y - von.y) * i) / n;
      ctx.moveTo(x + rad, y);
      ctx.arc(x, y, rad, 0, Math.PI * 2);
    }
    ctx.clip();
    ctx.drawImage(pixel.current, 0, 0);
    ctx.restore();
  };

  const runter = (e) => {
    if (!bereit || !pixel.current) return;
    e.preventDefault();
    anzeige.current.setPointerCapture?.(e.pointerId);
    const a = anzeige.current;
    rueck.current.push(a.getContext("2d").getImageData(0, 0, a.width, a.height));
    if (rueck.current.length > RUECK_HOECHSTENS) rueck.current.shift();
    setSchritte(rueck.current.length);
    const p = punkt(e);
    zug.current = p;
    tupfen(p, p);
  };
  const bewegen = (e) => {
    if (!zug.current) return;
    e.preventDefault();
    const p = punkt(e);
    tupfen(zug.current, p);
    zug.current = p;
  };
  const hoch = () => { zug.current = null; };

  const zuruecknehmen = () => {
    const letzter = rueck.current.pop();
    if (letzter) anzeige.current.getContext("2d").putImageData(letzter, 0, 0);
    setSchritte(rueck.current.length);
  };
  const allesZurueck = () => {
    const a = anzeige.current;
    rueck.current.push(a.getContext("2d").getImageData(0, 0, a.width, a.height));
    a.getContext("2d").drawImage(original.current, 0, 0);
    setSchritte(rueck.current.length);
  };

  const speichern = async () => {
    if (speichert) return;
    setSpeichert(true);
    try {
      const blob = await new Promise((fertig) => anzeige.current.toBlob(fertig, "image/webp", 0.9));
      const neu = blob && await bildAufnehmen(blob);
      if (!neu) throw new Error("Speichern ging nicht");
      aufFertig(neu);
    } catch (e) {
      setFehler(String(e?.message || e));
      setSpeichert(false);
    }
  };

  const wahl = (liste, wert, setWert) => (
    <div className="reihe" style={{ gap: 4 }}>
      {Object.entries(liste).map(([k, name]) => (
        <button key={k} type="button" className={"knopf klein" + (wert === k ? " voll" : "")}
          onClick={() => setWert(k)}>{name}</button>
      ))}
    </div>
  );

  return (
    <Dialog titel="Verpixeln" weit aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" disabled={!bereit || !schritte || speichert} onClick={speichern}>
          {speichert ? "Speichere …" : "Als neues Bild speichern"}
        </Knopf>
      </>}>
      <p className="klein matt oben-0 erklaerung">
        Mit dem Finger oder der Maus über die Stelle streichen, die verschwinden soll.
        Das Original bleibt erhalten und lässt sich an der Karte zurückholen.
      </p>
      {fehler && <div className="rueckmeldung schlecht klein unten-8">{fehler}</div>}
      <div className="reihe umbruch unten-8" style={{ gap: 12 }}>
        <span className="reihe klein" style={{ gap: 6 }}><span className="matt">Pinsel</span>{wahl(PINSEL_NAME, pinsel, setPinsel)}</span>
        <span className="reihe klein" style={{ gap: 6 }}><span className="matt">Klötzchen</span>{wahl(STUFE_NAME, stufe, setStufe)}</span>
      </div>
      <div className="verpixeln-flaeche">
        <canvas ref={anzeige} className="verpixeln-leinwand"
          onPointerDown={runter} onPointerMove={bewegen} onPointerUp={hoch} onPointerCancel={hoch}
          onPointerLeave={hoch} />
        {!bereit && !fehler && <div className="matt klein">Lade das Bild …</div>}
      </div>
      <div className="reihe oben-8" style={{ gap: 8 }}>
        <Knopf art="klein" symbol="zurueck" disabled={!schritte} onClick={zuruecknehmen}>Rückgängig</Knopf>
        <Knopf art="klein" disabled={!bereit} onClick={allesZurueck}>Alles zurück</Knopf>
      </div>
    </Dialog>
  );
}
