/*
 * Bildmasken setzen (core/masken.js, 3.12.2026) — ersetzt den Pinsel.
 *
 * Auf freier Fläche ziehen legt ein Rechteck an, auf einer Maske ziehen
 * verschiebt sie, ein Tipp wählt sie aus (dann „Entfernen“ oder die Taste
 * Entf). Das Bild selbst bleibt unverändert; gespeichert werden nur die
 * Rechtecke an der Karte.
 *
 * Am Telefon (6.12.2026, Nutzer: „dafür ist das Bild einfach zu klein“):
 * Der Dialog nimmt den ganzen Bildschirm, und das Bild lässt sich bis 4×
 * vergrößern. Vergrößert gibt es zwei Arten zu ziehen — Masken setzen oder
 * das Bild verschieben —, denn derselbe Finger kann nicht beides heißen.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { bildUrl } from "../core/media.js";
import { rechteckAusZug, verschieben, maskeBei } from "../core/masken.js";
import { Dialog, Knopf } from "./basis.jsx";

const RUECK_HOECHSTENS = 30;
const STUFEN = [1, 2, 3, 4];

export default function Maskieren({ kennung, anfang = [], aufFertig, aufSchliessen }) {
  const buehne = useRef(null);
  const flaeche = useRef(null);
  const mitte = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [schieben, setSchieben] = useState(false);   // vergrößert: Bild verschieben statt zeichnen
  const zug = useRef(null);
  const rueck = useRef([]);
  const [url, setUrl] = useState(null);
  /* Seitenverhältnis des Bildes: Am Telefon füllt es damit die Fläche, ohne
     sich zu verzerren (sonst lägen die Masken daneben). */
  const [verh, setVerh] = useState(null);
  const [fehler, setFehler] = useState("");
  const [masken, setMasken] = useState(anfang);
  const [entwurf, setEntwurf] = useState(null);
  const [gewaehlt, setGewaehlt] = useState(null);
  const [schritte, setSchritte] = useState(0);
  const [geaendert, setGeaendert] = useState(false);

  useEffect(() => {
    let lebt = true;
    bildUrl(kennung).then((u) => {
      if (!lebt) return;
      if (u) setUrl(u); else setFehler("Das Bild ließ sich nicht öffnen.");
    });
    return () => { lebt = false; };
  }, [kennung]);

  /* Beim Vergrößern bleibt die Mitte des Ausschnitts, wo sie war. */
  const zoomen = (neu) => {
    const f = flaeche.current;
    if (f) {
      mitte.current = {
        x: (f.scrollLeft + f.clientWidth / 2) / Math.max(1, f.scrollWidth),
        y: (f.scrollTop + f.clientHeight / 2) / Math.max(1, f.scrollHeight),
      };
    }
    setZoom(neu);
    if (neu === 1) setSchieben(false);
  };
  useLayoutEffect(() => {
    const f = flaeche.current, m = mitte.current;
    if (!f || !m) return;
    f.scrollLeft = m.x * f.scrollWidth - f.clientWidth / 2;
    f.scrollTop = m.y * f.scrollHeight - f.clientHeight / 2;
    mitte.current = null;
  }, [zoom]);

  /* Jede Änderung merkt den Stand davor — für „Rückgängig“. */
  const aendern = (neu) => {
    rueck.current.push(masken);
    if (rueck.current.length > RUECK_HOECHSTENS) rueck.current.shift();
    setSchritte(rueck.current.length);
    setMasken(neu);
    setGeaendert(true);
  };

  const punkt = (e) => {
    const r = buehne.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };

  const runter = (e) => {
    if (!url || schieben) return;
    e.preventDefault();
    e.stopPropagation();   // die Kartenzeile lässt sich ziehen (ui/ziehen.js)
    buehne.current.setPointerCapture?.(e.pointerId);
    const p = punkt(e);
    const treffer = maskeBei(masken, p);
    zug.current = treffer
      ? { art: "schieben", start: p, maske: treffer, bewegt: false }
      : { art: "zeichnen", start: p };
    if (treffer) setGewaehlt(treffer.id);
  };

  const bewegen = (e) => {
    const z = zug.current;
    if (!z) return;
    e.preventDefault();
    const p = punkt(e);
    if (z.art === "zeichnen") {
      setEntwurf(rechteckAusZug(z.start, p, "entwurf"));
    } else {
      const neu = verschieben(z.maske, p.x - z.start.x, p.y - z.start.y);
      z.bewegt = z.bewegt || Math.hypot(p.x - z.start.x, p.y - z.start.y) > 0.005;
      z.jetzt = neu;
      setEntwurf(neu);
    }
  };

  const hoch = (e) => {
    const z = zug.current;
    zug.current = null;
    setEntwurf(null);
    if (!z) return;
    if (z.art === "zeichnen") {
      const neu = rechteckAusZug(z.start, punkt(e));
      if (neu) { aendern([...masken, neu]); setGewaehlt(neu.id); } else setGewaehlt(null);
    } else if (z.bewegt && z.jetzt) {
      aendern(masken.map((m) => (m.id === z.maske.id ? z.jetzt : m)));
    }
  };
  /* Abbruch (Scrollen, Systemgeste) verwirft den Zug, legt nichts an. */
  const abbruch = () => { zug.current = null; setEntwurf(null); };

  const entfernen = () => {
    if (!gewaehlt) return;
    aendern(masken.filter((m) => m.id !== gewaehlt));
    setGewaehlt(null);
  };
  const zuruecknehmen = () => {
    const vorher = rueck.current.pop();
    if (vorher) setMasken(vorher);
    setSchritte(rueck.current.length);
    setGewaehlt(null);
  };

  const tasten = (e) => {
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); entfernen(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); zuruecknehmen(); }
  };

  /* Beim Verschieben steht die Maske an ihrer neuen Stelle, nicht doppelt. */
  const sichtbar = entwurf && zug.current?.art === "schieben"
    ? masken.map((m) => (m.id === zug.current.maske.id ? { ...entwurf, id: m.id } : m))
    : masken;

  return (
    <Dialog titel="Bildmasken" weit klasse="masken-schleier" aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" disabled={!url || !geaendert} onClick={() => aufFertig(masken)}>Speichern</Knopf>
      </>}>
      <p className="klein matt oben-0 erklaerung">
        Über die Stelle ziehen, die beim Fragen verdeckt sein soll. Beim Aufdecken im Abrufen hebt sich
        die Maske, und die Lösung im Bild wird sichtbar. Das Bild selbst bleibt, wie es ist.
      </p>
      {fehler && <div className="rueckmeldung schlecht klein unten-8">{fehler}</div>}
      <div ref={flaeche} className={"masken-flaeche" + (zoom > 1 ? " gezoomt" : "")} tabIndex={0} onKeyDown={tasten}>
        {url ? (
          <div ref={buehne} className={"masken-buehne" + (schieben ? " schieben" : "")}
            style={zoom > 1 ? { width: zoom * 100 + "%" } : verh ? { "--verh": verh } : undefined}
            onPointerDown={runter} onPointerMove={bewegen} onPointerUp={hoch} onPointerCancel={abbruch}
            onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
            <img src={url} alt="" draggable={false}
              onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) setVerh(i.naturalWidth / i.naturalHeight); }} />
            {sichtbar.map((m, i) => (
              <span key={m.id} className={"maske" + (m.id === gewaehlt ? " gewaehlt" : "")}
                style={{ left: m.x * 100 + "%", top: m.y * 100 + "%", width: m.b * 100 + "%", height: m.h * 100 + "%" }}>
                <span className="maske-nummer">{i + 1}</span>
              </span>
            ))}
            {entwurf && zug.current?.art === "zeichnen" && (
              <span className="maske" style={{ opacity: 0.6, left: entwurf.x * 100 + "%", top: entwurf.y * 100 + "%",
                width: entwurf.b * 100 + "%", height: entwurf.h * 100 + "%" }} />
            )}
          </div>
        ) : !fehler && <div className="matt klein">Lade das Bild …</div>}
      </div>
      <div className="reihe umbruch oben-8 masken-zoom" style={{ gap: "var(--a-2)" }}>
        <div className="reihe" role="group" aria-label="Vergrößerung" style={{ gap: "var(--a-1)" }}>
          {STUFEN.map((s) => (
            <button key={s} type="button" aria-pressed={zoom === s}
              className={"knopf klein" + (zoom === s ? " voll" : "")} onClick={() => zoomen(s)}>{s}×</button>
          ))}
        </div>
        {zoom > 1 && (
          <div className="reihe" role="radiogroup" aria-label="Ziehen heißt" style={{ gap: "var(--a-1)" }}>
            <button type="button" role="radio" aria-checked={!schieben}
              className={"knopf klein" + (!schieben ? " voll" : "")} onClick={() => setSchieben(false)}>Masken</button>
            <button type="button" role="radio" aria-checked={schieben}
              className={"knopf klein" + (schieben ? " voll" : "")} onClick={() => setSchieben(true)}>Verschieben</button>
          </div>
        )}
      </div>
      <div className="reihe umbruch oben-8" style={{ gap: "var(--a-2)" }}>
        <Knopf art="klein" symbol="zurueck" disabled={!schritte} onClick={zuruecknehmen}>Rückgängig</Knopf>
        <Knopf art="klein" symbol="muell" disabled={!gewaehlt} onClick={entfernen}>Entfernen</Knopf>
        <Knopf art="klein" disabled={!masken.length} onClick={() => { aendern([]); setGewaehlt(null); }}>Alle entfernen</Knopf>
        <span className="klein matt">{masken.length} {masken.length === 1 ? "Maske" : "Masken"}</span>
      </div>
    </Dialog>
  );
}
