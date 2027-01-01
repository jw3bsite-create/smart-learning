/*
 * Die Seitenleiste am PC: der Name, Abrufen, die vier Seiten, „Zuletzt
 * gelernt“ und unten die offene Runde. Darunter (unter 1100 Punkten) gilt die
 * Leiste unten (Leiste.jsx). Auf und zu steht in seitenlage.js, gerechnet wird
 * in core/seitenleiste.js.
 *
 * Zwei Flächen gleiten: eine hinter dem offenen Eintrag, mit ihr das Stück
 * Akzent auf dem Trennstrich, und eine schwächere unter der Maus. Der Finger
 * setzt die zweite nie, sonst bliebe sie nach dem Tippen hängen (Regel 309).
 */

import React, { useEffect, useInsertionEffect, useLayoutEffect, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { fachStil } from "../core/aussehen.js";
import { zuletztGeoeffnet } from "../core/startseite.js";
import { fachStandText, fachStufen, fachTiefe, reiheErgaenzen, zuletztFaecher } from "../core/seitenleiste.js";
import { zuletztLesen, NICHT_GEOEFFNET } from "./zuletzt.js";
import { useHalten, useStets } from "./bedienung.js";
import { useTastatur } from "./basis.jsx";
import { stellenGelesen, useStellenStand } from "./stellen.js";
import { inRuhe } from "./spaeter.js";
import RundenBlatt from "./RundenBlatt.jsx";
import { ABRUFEN, AnkerZeichen, Fortsetzen, pendeln, REITER, useLeistenwege, Zeichen } from "./Leiste.jsx";
import { leisteAnmelden, leisteInRunde, leisteUmklappen, useLeisteOffen } from "./seitenlage.js";

const SEITEN = [0, 1, 3, 4];
/* Wie sich ein Zeichen unter der Maus regt (Stilblatt). */
const REGUNG = { 0: "hebt", 1: "kippt", 3: "hebt", 4: "zieht" };
const PENDEL = [[0, 0], [0.25, 13], [0.55, -8], [0.8, 3], [1, 0]].map(([offset, grad]) => ({ offset, transform: `rotate(${grad}deg)`, easing: "ease-in-out" }));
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

/** Die beiden Flächen und der Strich gehen dorthin, wo ihr Eintrag steht. Gezeichnet wird an React vorbei. */
function useMarken({ nav, ort, anlass }) {
  const mitte = useRef(null), flaeche = useRef(null), maus = useRef(null), strich = useRef(null);
  const unter = useRef(null);
  const setzen = (el, y, sicht, gleitet) => {
    el.style.transition = gleitet ? "" : "none";
    el.style.transform = `translateY(${y}px)`;
    el.style.opacity = sicht ? 1 : 0;
    if (!gleitet) void el.offsetWidth;        // gleich dort, nicht erst beim nächsten Mal
  };
  const eintrag = (wer) => nav.current.querySelector(`[data-ort="${wer}"]`);
  const malen = (gleitet) => {
    const el = eintrag(ort), innen = el && mitte.current.contains(el);
    if (innen) setzen(flaeche.current, el.offsetTop, true, gleitet && flaeche.current.style.opacity === "1");
    else flaeche.current.style.opacity = 0;
    if (!el) { strich.current.style.opacity = 0; return; }
    const r = el.getBoundingClientRect(), m = mitte.current.getBoundingClientRect(), hoch = r.top + r.height / 2;
    setzen(strich.current, hoch - nav.current.getBoundingClientRect().top - 12, !innen || (hoch > m.top + 12 && hoch < m.bottom - 12), gleitet && strich.current.style.opacity === "1");
  };
  const stets = useStets(malen);
  const ueber = (el) => {
    const alt = unter.current;
    if (alt === el) return;
    alt?.removeAttribute("data-maus");
    el?.setAttribute("data-maus", "");
    unter.current = el;
    const innen = el && mitte.current.contains(el);
    if (innen) setzen(maus.current, el.offsetTop, el.dataset.ort !== String(ort), alt && mitte.current.contains(alt));
    else maus.current.style.opacity = 0;
  };
  const steht = useRef(false);
  useLayoutEffect(() => {
    malen(steht.current);
    steht.current = true;
    if (unter.current) maus.current.style.opacity = mitte.current.contains(unter.current) && unter.current.dataset.ort !== String(ort) ? 1 : 0;
  }, [ort]);
  useLayoutEffect(() => { if (steht.current) malen(false); }, [anlass]);
  useLayoutEffect(() => {
    const auge = new ResizeObserver(() => stets(false));
    auge.observe(mitte.current);
    return () => auge.disconnect();
  }, []);
  return { mitte, flaeche, maus, strich, ueber, rollen: () => malen(false) };
}

/** Ein Fach hängt an einer Linie, je fester es sitzt, desto tiefer. */
function FachLinie({ fach, stufen }) {
  const ende = (8 + 14 * fachTiefe(stufen)).toFixed(1);
  return (
    <svg className="sl-lot fach" style={fachStil(fach.farbe)} width="24" height="28" viewBox="0 0 24 28" aria-hidden="true">
      <path d={"M12 2V" + ende} /><circle cx="12" cy={ende} r="4" />
    </svg>);
}

export default function Seitenleiste({ weg, inRunde }) {
  const { einstellungen } = useDaten();
  const auf = useLeisteOffen();
  const nav = useRef(null), knopf = useRef(null);
  const faecher = useZuletztFaecher(inRunde, nav);
  const { gewaehlt, hin, oeffnen, abrufenSatz } = useLeistenwege(weg);
  const [wahl, setWahl] = useState(false);

  useInsertionEffect(() => leisteAnmelden(inRunde), []);
  useLayoutEffect(() => { leisteInRunde(inRunde); }, [inRunde]);
  useEffect(() => { setWahl(false); }, [weg.join("/")]);

  /* In einem Fach aus der Liste ist dieses markiert, in jedem anderen „Fächer“. */
  const hier = weg[0] !== "fach" ? gewaehlt : faecher.some((f) => f.fach.id === weg[1]) ? weg[1] : 1;
  const ort = hin ?? hier;
  const ids = faecher.map((f) => f.fach.id).join();
  const { mitte, flaeche, maus, strich, ueber, rollen } = useMarken({ nav, ort, anlass: ids });

  const klappen = () => {
    if (auf && nav.current.contains(document.activeElement)) knopf.current.focus({ preventScroll: true });
    if (auf) ueber(null);
    leisteUmklappen();
  };
  useTastatur({ KeyB: { wenn: (e) => (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.repeat && !e.target.closest?.("math-field, select"), fn: klappen } });

  const halten = useHalten(() => oeffnen(ABRUFEN), () => setWahl(true));
  const eintrag = (wer) => ({ "data-ort": wer, "aria-current": wer === hier ? "page" : undefined,
    onPointerEnter: (e) => { if (mitMaus(e)) ueber(e.currentTarget); } });
  const blitz = einstellungen.abrufzeichen === "blitz";
  const name = auf ? "Leiste einklappen" : "Leiste ausklappen";
  return (
    <>
      <button ref={knopf} type="button" className="leistenknopf" aria-expanded={auf} aria-label={name} title={name + " (Strg+B)"} onClick={klappen}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 4.5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2zM9.5 4.5v15" />
        </svg>
      </button>
      <nav ref={nav} className="seitenleiste" aria-label="Hauptwege" inert={!auf} onPointerLeave={() => ueber(null)}>
        <button type="button" className="sl-name" title="Zur Startseite" aria-label="Anchor, zur Startseite" onClick={() => oeffnen(0)}>Anchor</button>
        <button type="button" className="sl-abrufen" data-i={ABRUFEN} aria-label={abrufenSatz} {...eintrag(ABRUFEN)} {...halten}
          onPointerEnter={(e) => { if (!mitMaus(e)) return; ueber(e.currentTarget); if (!blitz) pendeln(e, PENDEL, 900); }}>
          <span className="anker-schwung"><AnkerZeichen blitz={blitz} /></span>
          <span>Abrufen</span>
        </button>
        <div ref={mitte} className="sl-mitte" onScroll={rollen}>
          <i ref={maus} className="sl-flaeche maus" aria-hidden="true" /><i ref={flaeche} className="sl-flaeche" aria-hidden="true" />
          {SEITEN.map((i) => (
            <button key={i} type="button" className={"sl-eintrag " + REGUNG[i] + (i === ort ? " an" : "")} data-i={i} {...eintrag(i)} onClick={() => oeffnen(i)}>
              <Zeichen i={i} /><span>{REITER[i].name}</span>
            </button>))}
          {faecher.length > 0 && (
            <div role="group" aria-labelledby="sl-zuletzt">
              <hr />
              <p id="sl-zuletzt" className="sl-titel">Zuletzt gelernt</p>
              {faecher.map(({ fach, stufen }) => (
                <button key={fach.id} type="button" className={"sl-eintrag sinkt" + (fach.id === ort ? " an" : "")} {...eintrag(fach.id)} onClick={() => oeffnen(fach.id, "/fach/" + fach.id)}>
                  <FachLinie fach={fach} stufen={stufen} /><span>{fach.name}</span>
                  {fachStandText(stufen) && <span className="nur-vorlesen">, {fachStandText(stufen)}</span>}
                </button>))}
            </div>)}
        </div>
        <Fortsetzen weg={"/" + weg.join("/")} inLeiste inRunde={inRunde} auf={auf} />
        <i ref={strich} className="sl-strich" aria-hidden="true" />
      </nav>
      {wahl && <RundenBlatt aufSchliessen={() => setWahl(false)} />}
    </>
  );
}
