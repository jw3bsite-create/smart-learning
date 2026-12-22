/*
 * Meteor: Begriffe hängen an Linien und sinken, die Antwort hält sie auf, ehe
 * sie den Grund berühren. Gerechnet wird in core/meteor.js.
 *
 * Die Lage geht in jedem Bild direkt ans Element; neu gezeichnet wird nur,
 * wenn ein Begriff dazukommt oder verschwindet.
 */

import React, { useEffect, useRef, useState } from "react";
import { abwehren, LEBEN, meteorBeginnen, sinken } from "../core/meteor.js";
import { seitenFuer } from "../core/kartenseiten.js";
import { ziehe } from "../core/util.js";
import { ANTWORTFELD } from "../ui/bedienung.js";
import { Bild, useMerker } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import UebenEnde from "../ui/ueben/Ende.jsx";
import Uebung, { NichtsZuUeben, NurMarkierte, Start, UrteilZeichen, WahlZeile } from "../ui/ueben/Rahmen.jsx";
import { RICHTUNGEN, useBrauchbar, useModus } from "./gemeinsam.jsx";

const NAME = "Meteor";
const KUERZEL = [[["Enter"], "Antwort abschicken"]];

export default function Meteor({ setId, aufSchliessen }) {
  const { derStapel, karten, einstellungen, antwortVerbuchen, sitzungMerken } = useModus(setId);
  const [richtung, setRichtung] = useState("td");
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const [spiel, setSpiel] = useState(null);          // was zu sehen ist
  const [eingabe, setEingabe] = useState("");
  const [zuletzt, setZuletzt] = useState(null);      // { gut, frage, antwort }
  const [bestwert, setBestwert] = useMerker("meteor:" + setId, 0);
  const [bestVorher, setBestVorher] = useState(0);
  const stand = useRef(null);
  const verlauf = useRef([]);
  const himmel = useRef(null);
  const feld = useRef(null);

  const brauchbare = useBrauchbar(karten, nurMarkierte);
  const zeigen = () => setSpiel(stand.current);
  const verbuchen = (b, gut) => {
    verlauf.current.push({ id: b.karte.id, stand: gut ? "gut" : "falsch" });
    antwortVerbuchen(b.karte, b.richtung, gut ? 2 : 0);
    setZuletzt({ gut, frage: b.frage, antwort: b.antwort });
  };

  const laeuft = Boolean(spiel) && !spiel.aus;
  useEffect(() => {
    if (!laeuft) return undefined;
    let vorher = performance.now(), bild = 0;
    const wurf = (vergeben) => {
      const frei = brauchbare.filter((k) => !vergeben.has(k.id));
      const karte = ziehe(frei.length ? frei : brauchbare, 1)[0];
      if (!karte) return null;
      const r = richtung === "beide" ? (Math.random() < 0.5 ? "td" : "dt") : richtung;
      const s = seitenFuer(karte, r);
      return { karte, richtung: r, frage: s.frage, bild: s.frageBild, antwort: s.antwort };
    };
    const schritt = (jetzt) => {
      const { stand: neu, gefallen } = sinken(stand.current, { dt: Math.min(60, jetzt - vorher), jetzt, wurf });
      vorher = jetzt;
      const anders = neu.gezaehlt !== stand.current.gezaehlt || gefallen.length > 0;
      stand.current = neu;
      gefallen.forEach((b) => verbuchen(b, false));
      if (anders) zeigen();
      const hoehe = himmel.current?.clientHeight || 0;
      for (const b of neu.brocken) {
        const el = himmel.current?.querySelector(`[data-id="${b.id}"]`);
        if (el) { el.style.transform = `translateY(${(b.y / 100) * hoehe}px)`; el.classList.toggle("tief", b.y > 70); }
      }
      if (!neu.aus) bild = requestAnimationFrame(schritt);
    };
    bild = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(bild);
  }, [laeuft]);

  useEffect(() => {
    if (!spiel?.aus) return;
    if (spiel.punkte > bestwert) setBestwert(spiel.punkte);
    sitzungMerken({ setId, modus: "meteor", gesamt: spiel.treffer + LEBEN, richtig: spiel.treffer, punkte: spiel.punkte });
  }, [spiel?.aus]);

  const beginnen = () => {
    stand.current = meteorBeginnen(); verlauf.current = [];
    setBestVorher(bestwert); setZuletzt(null); setEingabe("");
    zeigen();
    setTimeout(() => feld.current?.focus(), 50);
  };
  const abschicken = (e) => {
    e.preventDefault();
    if (!eingabe.trim()) return;
    const r = abwehren(stand.current, eingabe, einstellungen);
    stand.current = r.stand;
    if (r.getroffen) verbuchen(r.getroffen, true);
    setEingabe("");
    zeigen();
  };

  if (!spiel) {
    if (brauchbare.length < 4 && !nurMarkierte) {
      return <NichtsZuUeben uebung={NAME} setId={setId} titel="Zu wenige Karten." text="Hier braucht es mindestens vier Karten." aufSchliessen={aufSchliessen} />;
    }
    return (
      <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt">
        <Start titel={NAME} worum={derStapel.title} los={beginnen} gesperrt={brauchbare.length < 4} losText={brauchbare.length < 4 ? "Zu wenig markiert" : "Loslegen"}
          text={"Begriffe sinken auf den Grund. Tipp die Antwort, ehe sie unten sind. Drei dürfen durch." + (bestwert ? " Dein Bestwert: " + bestwert + " Punkte." : "")}>
          <WahlZeile name="Gefragt wird" wahl={RICHTUNGEN(derStapel)} wert={richtung} setzen={setRichtung} />
          <NurMarkierte an={nurMarkierte} setzen={setNurMarkierte} />
        </Start>
      </Uebung>
    );
  }

  if (spiel.aus) {
    const n = spiel.treffer;
    return (
      <UebenEnde uebung={NAME} titel={spiel.punkte === 1 ? "Ein Punkt." : spiel.punkte + " Punkte."} karten={verlauf.current} aufSchliessen={aufSchliessen}
        satz={(n === 0 ? "Diesmal war keiner aufzuhalten." : n === 1 ? "Einen Begriff aufgehalten." : n + " Begriffe aufgehalten, bis Stufe " + spiel.stufe + ".")
          + (spiel.punkte > bestVorher ? " Neuer Bestwert." : bestVorher ? " Bestwert " + bestVorher + "." : "")}
        haupt={{ name: "Noch einmal", tun: beginnen }} />
    );
  }

  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} kuerzel={KUERZEL} art="schreibt" className="meteor"
      rechts={<>
        <span className="ueben-stand">Stufe {spiel.stufe}, {spiel.punkte} Punkte</span>
        <span className="meteor-leben" role="img" aria-label={"noch " + spiel.leben + " von " + LEBEN + " Leben"}>
          {Array.from({ length: LEBEN }, (_, i) => <i key={i} className={i < spiel.leben ? "an" : ""} />)}
        </span>
      </>}>
      <main ref={himmel} className="meteor-himmel" aria-live="off">
        {spiel.brocken.map((b) => (
          <div key={b.id} data-id={b.id} className={"meteor-lot" + (b.spur ? " rechts" : "")} style={{ transform: "translateY(-60px)" }}>
            <i /><span>{b.bild && <Bild kennung={b.bild} klasse="auswahl-bild" />}<Formel text={b.frage} /></span>
          </div>
        ))}
      </main>
      <form className="abruf-unten" onSubmit={abschicken}>
        <p className={"meteor-zuletzt" + (zuletzt ? (zuletzt.gut ? " gut" : " falsch") : "")} role="status">
          {zuletzt ? <><UrteilZeichen gut={zuletzt.gut} /><span><Formel text={zuletzt.frage} /> <b><Formel text={zuletzt.antwort} /></b></span></> : null}
        </p>
        <div className="abruf-feld"><input ref={feld} className="feld" value={eingabe} onChange={(e) => setEingabe(e.target.value)} {...ANTWORTFELD} aria-label="Deine Antwort" placeholder="Deine Antwort" /></div>
      </form>
    </Uebung>
  );
}
