/*
 * Karteikarten oben im Stapel — wie bei Quizlet (in den Einstellungen unter
 * Lernen wählbar: „Oben im Stapel“).
 *
 * Seit dem 26.11.2026 nach einem Bildschirmfoto des Nutzers: eine große
 * Karte, die nächste schaut am Rand hervor; beim Ziehen läuft die Karte mit
 * dem Finger mit und rastet weich ein. Antippen dreht, das Symbol unten
 * rechts öffnet die Karteikarten im Ganzen. Zuerst kommen die Karten, die
 * heute anstehen — so entsteht ein Arbeitsablauf.
 *
 * Nur zum Ansehen: Hier wird nichts verbucht, kein Lernstand, keine Übung.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDaten, useMaskenVerzeichnis } from "../core/store.jsx";
import { loesungsBild } from "../core/masken.js";
import { seitenFuer } from "../core/kartenseiten.js";
import { istFaellig } from "../core/fsrs.js";
import { richtungenFuer } from "../core/model.js";
import { gehe } from "../App.jsx";
import { SymbolKnopf, Symbol, Bild } from "./basis.jsx";
import Formel from "./Formel.jsx";
import { useQuerzug } from "./wischen.js";
import { wischRichtung } from "../core/wisch.js";

const BREITE = 0.84;   // Anteil der Kartenbreite an der Fläche; der Rest zeigt die Nachbarn
const ABSTAND = 12;    // Pixel zwischen den Karten

export default function KartenVorschau({ setId = null, karten, reihenfolgeBehalten = false, alleHeuteDran = false, start = 0, unten = null }) {
  const { zustaende, stapelVon } = useDaten();
  const maskenV = useMaskenVerzeichnis();
  /* Was heute ansteht, zuerst; sonst die Reihenfolge des Stapels. */
  const reihe = useMemo(() => {
    if (reihenfolgeBehalten) return karten;
    const jetzt = Date.now();
    /* Alle Richtungen der Karte, auch die Lücken eines Lückentexts. */
    const faellig = (k) => richtungenFuer(k, stapelVon(k.setId)).some((r) => istFaellig(zustaende[k.id + ":" + r], jetzt));
    return [...karten.filter(faellig), ...karten.filter((k) => !faellig(k))];
  }, [karten, zustaende, reihenfolgeBehalten, stapelVon]);
  const anzahlFaellig = useMemo(() => reihe.filter((k) =>
    richtungenFuer(k, stapelVon(k.setId)).some((r) => istFaellig(zustaende[k.id + ":" + r]))).length, [reihe, zustaende, stapelVon]);

  const [stelle, setStelle] = useState(start);
  const [gedreht, setGedreht] = useState(false);
  const flaeche = useRef(null);
  const spur = useRef(null);
  const anfang = useRef(0);           // Versatz der Spur, als der Zug begann
  const [breite, setBreite] = useState(320);
  const n = reihe.length;

  useEffect(() => { if (stelle >= n) setStelle(Math.max(0, n - 1)); }, [n]);
  useEffect(() => {
    const messen = () => setBreite(flaeche.current?.clientWidth || 320);
    messen();
    window.addEventListener("resize", messen);
    return () => window.removeEventListener("resize", messen);
  }, []);
  const karteB = Math.round(breite * BREITE);
  const schritt = karteB + ABSTAND;
  const rand = Math.round((breite - karteB) / 2);
  const zu = (i) => { setGedreht(false); setStelle(Math.min(n - 1, Math.max(0, i))); };

  const lage = (i) => rand - i * schritt;
  const setze = (x) => { if (spur.current) spur.current.style.transform = "translateX(" + x + "px)"; };
  /* Loslassen oder Abbruch: weich auf die Karte `i` einrasten. */
  const einrasten = (i) => {
    spur.current?.classList.remove("zieht");
    setze(lage(i));
  };

  /* Gezogen wird am Element, ohne neu zu zeichnen (siehe ui/wischen.js).
     Gedreht wird nur bei einem echten Tippen — ein Zug nach oben oder unten
     ist Scrollen; ein Abbruch durch den Browser tut nichts. */
  const quer = useQuerzug({
    erkannt: () => {
      const el = spur.current;
      if (!el) return;
      /* Läuft die Spur noch, dort weitermachen, wo sie gerade ist. */
      const jetzt = new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
      anfang.current = jetzt - lage(stelle);
      el.classList.add("zieht");
      setze(jetzt);
    },
    ziehen: (dx) => {
      let x = anfang.current + dx;
      /* Am Anfang und am Ende gibt die Karte nur zögernd nach. */
      if ((stelle === 0 && x > 0) || (stelle === n - 1 && x < 0)) x /= 3;
      setze(lage(stelle) + x);
    },
    losgelassen: (weg, tempo) => {
      /* Es zählt, was der Finger tat — nicht, wo die Spur gerade stand. */
      const richtung = wischRichtung(weg, tempo, Math.min(70, schritt * 0.2));
      const ziel = Math.min(n - 1, Math.max(0, stelle - richtung));
      einrasten(ziel);
      if (ziel !== stelle) zu(ziel);
    },
    abbruch: () => einrasten(stelle),
    tippen: () => setGedreht((g) => !g),
  });
  const setzeFlaeche = useCallback((el) => { flaeche.current = el; quer.ref(el); }, [quer.ref]);
  if (!n) return null;

  /* Nur die Karten in der Nähe zeichnen — mehr sieht man nicht. */
  const sichtbar = [];
  for (let i = Math.max(0, stelle - 2); i <= Math.min(n - 1, stelle + 2); i++) sichtbar.push(i);

  return (
    <div className="vorschau unten-20">
      <div ref={setzeFlaeche} className="vorschau-flaeche" {...quer.griffe}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") { e.preventDefault(); setGedreht((g) => !g); }
          else if (e.key === "ArrowRight") zu(stelle + 1);
          else if (e.key === "ArrowLeft") zu(stelle - 1);
        }}
        tabIndex={0} role="group" aria-label={"Karteikarte " + (stelle + 1) + " von " + n}>
        <div ref={spur} className="vorschau-spur" style={{ transform: "translateX(" + lage(stelle) + "px)" }}>
          {sichtbar.map((i) => {
            const k = reihe[i];
            const vorn = i === stelle;
            const s = seitenFuer(k, "td");
            const dreh = vorn && gedreht;
            const text = dreh ? s.antwort : s.frage;
            const bild = dreh ? loesungsBild(s, maskenV) : s.frageBild;
            return (
              <div key={k.id} className={"vorschau-karte" + (dreh ? " gedreht" : "") + (vorn ? " vorn" : "")}
                style={{ width: karteB, left: i * schritt }}>
                <div className="vorschau-inhalt" key={k.id + (dreh ? ":r" : ":v")}>
                  {bild && <Bild kennung={bild} aufgedeckt={dreh} />}
                  {text && <div className={"vorschau-text" + (String(text).length > 120 ? " lang" : "")}><Formel text={text} /></div>}
                </div>
                {vorn && (
                  <button type="button" className="vorschau-vollbild" title="Karteikarten öffnen" aria-label="Karteikarten öffnen"
                    onClick={(e) => { e.stopPropagation(); gehe("/stapel/" + (setId || k.setId) + "/karten"); }}>
                    <Symbol name="vollbild" groesse={18} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="reihe vorschau-leiste">
        <SymbolKnopf symbol="pfeilLinks" titel="Vorige Karte" art="leer" onClick={() => zu(stelle - 1)} disabled={stelle === 0} />
        <span className="klein matt mono">
          {stelle + 1} / {n}{alleHeuteDran || (anzahlFaellig > 0 && stelle < anzahlFaellig) ? " · heute dran" : ""}
        </span>
        <SymbolKnopf symbol="pfeilRechts" titel="Nächste Karte" art="leer" onClick={() => zu(stelle + 1)} disabled={stelle >= n - 1} />
      </div>
    </div>
  );
}
