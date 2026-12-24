/*
 * Die Bühne: Welche Seiten im Speicher stehen und wann gewechselt wird.
 *
 * Die Hauptseiten bleiben stehen, wenn man sie verlässt, mit allem, was darin
 * aufgeklappt oder gewählt war. Verborgen ruhen sie: Uhren, Tasten und
 * Horcher sind ab (React `Activity`), und sie zeigen den Datenstand, mit dem
 * man sie verließ. Ändert sich etwas, ziehen sie nach, wenn gerade nichts zu
 * tun ist, eine nach der anderen; spätestens, wenn man sie öffnet.
 *
 * Gewechselt wird erst, wenn die neue Seite fertig ist. Bis dahin wird sie
 * verborgen gezeichnet, in kleinen Stücken, zwischen denen der Browser auf
 * Berührungen hört. Die alte bleibt so lange stehen und bedienbar. Einen
 * leeren Bildschirm oder ein Wartebild gibt es dazwischen nicht.
 */

import React, { Activity, Suspense, useEffect, useInsertionEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDaten, DatenVon } from "../core/store.jsx";
import { tagesSchluessel } from "../core/util.js";
import { jetzigerWeg, reiterVonVorn, rolleSetzen, stelleFest } from "./wege.js";
import { uebergehen, umkehren, wunschNehmen } from "./uebergang.js";
import { geraeteStand, Geraetestand } from "./stellen.js";
import { anzahlOffen } from "./dialogstapel.js";
import { inRuhe, vorladen } from "./spaeter.js";
import { useListenTaste, useZweiSpalten } from "./bedienung.js";
import { Inhalt, istVollbild, kommtOhneAus, listenWeg, ortVon, teileVon } from "./Wegweiser.jsx";
import Auffanglinie from "./Auffanglinie.jsx";

/* Diese bleiben im Speicher und werden nach dem Start vorgezeichnet. Seiten
   mit Eingaben gehören nicht dazu: Sie beginnen jedes Mal frisch. */
const HAUPTSEITEN = ["/start", "/faecher", "/", "/mehr", "/statistik", "/punkte"];
const AM_PC = HAUPTSEITEN.map((ort) => (ort === "/" ? "/stapel" : ort));

/** Länger wartet niemand auf eine Seite; dann wechselt es auch halb fertig. */
const LAENGSTENS = 2500;
/** So lange muss Ruhe sein, bevor verborgene Seiten nachziehen. */
const RUHE = 700;

let beruehrt = 0;
if (typeof window !== "undefined") {
  const f = () => { beruehrt = Date.now(); };
  for (const art of ["pointerdown", "pointermove", "scroll", "keydown"]) window.addEventListener(art, f, { capture: true, passive: true });
}

/** Meldet, sobald die Seite darüber fertig im Dokument steht, auch im Verborgenen (dort laufen andere Effekte nicht). */
function Steht({ melden, ort, weg, stand, fehler = false }) {
  useInsertionEffect(() => { melden(ort, weg, stand, fehler); }, [ort, weg, stand]);
  return null;
}

export const Startbild = () => <div className="startbild" role="status" aria-label="Anchor wird geöffnet"><img src="./symbol-192.png" alt="" /></div>;

const Platz = React.memo(function Platz({ ort, weg, sichtbar, bild, zwei, melden, abgleichen }) {
  return (
    <Activity mode={sichtbar ? "visible" : "hidden"}>
      <DatenVon wert={bild.daten}>
        <Geraetestand.Provider value={bild.geraet}>
          <Auffanglinie bereich meldung={<Steht melden={melden} ort={ort} weg={weg} stand={bild.stand} fehler />}>
            <Suspense fallback={<Startbild />}>
              {/* Manche Seiten rechnen mit der ganzen Historie und warten, bis sie da ist (core/bestand.js). */}
              {!bild.daten.verlaufDa && !kommtOhneAus(teileVon(weg), zwei) ? <Startbild />
                : <><Inhalt teile={teileVon(weg)} zwei={zwei} abgleichen={abgleichen} /><Steht melden={melden} ort={ort} weg={weg} stand={bild.stand} /></>}
            </Suspense>
          </Auffanglinie>
        </Geraetestand.Provider>
      </DatenVon>
    </Activity>
  );
});

/** Der Lerntag; wechselt auch in einer App, die über Nacht offen blieb. */
function useLerntag() {
  const [tag, setTag] = useState(() => tagesSchluessel());
  useEffect(() => {
    const sehen = () => { if (document.visibilityState === "visible") setTag(tagesSchluessel()); };
    const takt = setInterval(sehen, 60000);
    document.addEventListener("visibilitychange", sehen);
    return () => { clearInterval(takt); document.removeEventListener("visibilitychange", sehen); };
  }, []);
  return tag;
}

/** `{ weg, kommt }`: was zu sehen ist und was gerade vorbereitet wird. */
export function useBuehnenweg() {
  const [lage, setLage] = useState(() => ({ weg: stelleFest(), kommt: null }));
  const wechsel = useRef(null);
  useEffect(() => {
    const f = () => { const weg = stelleFest(); if (wechsel.current) wechsel.current(weg); else setLage({ weg, kommt: null }); };
    window.addEventListener("hashchange", f);
    /* Zwischen erstem Zeichnen und Horchen kann schon gewechselt worden sein. */
    if (jetzigerWeg() !== lage.weg) f();
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return [lage, setLage, wechsel];
}

export default function Buehne({ lage, setLage, wechsel, abgleichen }) {
  const daten = useDaten();
  const zwei = useZweiSpalten();
  const tag = useLerntag();
  const haupt = zwei ? AM_PC : HAUPTSEITEN;
  const vorn = ortVon(teileVon(lage.weg), zwei), naechster = lage.kommt === null ? null : ortVon(teileVon(lage.kommt), zwei);
  const inRunde = istVollbild(teileVon(lage.weg), daten.stapel);
  const [dran, setNachziehen] = useState(null);
  const nachziehen = inRunde ? null : dran;      // beim Abrufen gehört die Rechenzeit der Runde

  /* Was je Ort zuletzt gezeigt wurde: `wege` der Weg, `bilder` der Datenstand,
     `nummern` zählt hoch, wenn eine Seite von vorn beginnen soll. */
  const p = useRef(null);
  if (!p.current) p.current = { reihe: [], wege: new Map(), bilder: new Map(), nummern: new Map(), fertig: new Map(), kaputt: new Set(), wartet: null };
  const { reihe, wege, bilder, nummern, fertig, kaputt } = p.current;

  const geraet = geraeteStand();
  const stand = daten.stand + ":" + geraet + ":" + tag;
  const bild = useRef(null);
  if (bild.current?.stand !== stand || bild.current.daten !== daten) bild.current = { daten, geraet, stand };
  wege.set(vorn, lage.weg);
  if (naechster) wege.set(naechster, lage.kommt);
  if (nachziehen && !wege.has(nachziehen)) wege.set(nachziehen, nachziehen === "/stapel" ? "/" : nachziehen);
  for (const ort of [vorn, naechster, nachziehen]) if (ort) bilder.set(ort, bild.current);

  /* Die Reihenfolge bleibt: Umgehängtes finge mit seinen Scrollstellen von vorn an. */
  const da = (ort) => ort === vorn || ort === naechster || ort === nachziehen || (haupt.includes(ort) && bilder.has(ort));
  for (const ort of [vorn, naechster, nachziehen]) if (ort && !reihe.includes(ort)) reihe.push(ort);
  for (let i = reihe.length - 1; i >= 0; i--) if (!da(reihe[i])) { for (const m of [wege, bilder, fertig]) m.delete(reihe[i]); reihe.splice(i, 1); }

  const vonVorn = (ort) => { nummern.set(ort, (nummern.get(ort) || 0) + 1); fertig.delete(ort); kaputt.delete(ort); };

  const melden = useRef((ort, weg, st, fehler) => {
    const q = p.current;
    q.fertig.set(ort, { weg, stand: st });
    if (fehler) q.kaputt.add(ort);
    if (q.wartet?.ort === ort && q.wartet.weg === weg) { const { tauschen } = q.wartet; q.wartet.ort = null; setTimeout(tauschen, 0); }
    q.gemeldet?.(ort);
  }).current;

  /* ------------------------------- Wechseln ------------------------------ */
  wechsel.current = (neu) => {
    const q = p.current;
    clearTimeout(q.wartet?.uhr);
    q.wartet = null;
    const art = wunschNehmen();
    const ort = ortVon(teileVon(neu), zwei);
    /* Dieselbe Seite mit anderem Inhalt, etwa ein Fach in der Fächerliste: Sie bewegt sich selbst. */
    if (ort === vorn) { setLage({ weg: neu, kommt: null }); return; }
    const landen = art?.zugehend ? umkehren(neu) : null;
    const tauschen = () => {
      clearTimeout(q.wartet?.uhr);
      q.wartet = null;
      /* Ein offenes Blatt oder ein Absturz soll beim Wiederkommen nicht mehr da sein. */
      if (anzahlOffen() || kaputt.has(vorn)) vonVorn(vorn);
      const setzen = () => flushSync(() => setLage({ weg: neu, kommt: null }));
      if (landen) landen(setzen); else uebergehen(art, setzen, lage.weg);
    };
    if (kaputt.has(ort)) vonVorn(ort);             // im Verborgenen abgestürzt: ein neuer Versuch
    const f = fertig.get(ort);
    if (f?.weg === neu && f.stand === daten.stand + ":" + geraeteStand() + ":" + tag) { tauschen(); return; }
    q.wartet = { ort, weg: neu, tauschen, uhr: setTimeout(tauschen, LAENGSTENS) };
    setLage((l) => ({ ...l, kommt: neu }));
  };
  useLayoutEffect(rolleSetzen, [lage.weg]);
  useEffect(() => () => { clearTimeout(p.current.wartet?.uhr); wechsel.current = null; }, []);

  /* Ein neuer Lerntag: Was im Speicher steht, zählt noch den alten. */
  const alterTag = useRef(tag);
  if (alterTag.current !== tag) {
    alterTag.current = tag;
    for (const ort of reihe) if (haupt.includes(ort) && !(ort === vorn && anzahlOffen())) vonVorn(ort);
    reiterVonVorn();
  }

  /* ------------------------------ Nachziehen ----------------------------- */
  useEffect(() => { if (daten.verlaufDa) vorladen(); }, [daten.verlaufDa]);
  useEffect(() => {
    if (!daten.verlaufDa || inRunde) return undefined;
    let uhr = null, weiter = true;
    const naechste = () => {
      clearTimeout(uhr);
      if (!weiter) return;
      const ort = haupt.find((o) => o !== vorn && fertig.get(o)?.stand !== stand);
      if (!ort) { setNachziehen(null); return; }
      if (document.visibilityState !== "visible" || Date.now() - beruehrt < RUHE) { uhr = setTimeout(naechste, RUHE); return; }
      inRuhe(() => { if (weiter) setNachziehen(ort); });
    };
    p.current.gemeldet = (ort) => { if (ort !== vorn) uhr = setTimeout(naechste, 30); };
    uhr = setTimeout(naechste, RUHE);
    return () => { weiter = false; clearTimeout(uhr); p.current.gemeldet = null; };
  }, [stand, vorn, inRunde, zwei]);

  useListenTaste(zwei && listenWeg(teileVon(lage.weg)));
  return reihe.map((ort) => (
    <Platz key={ort + "#" + (nummern.get(ort) || 0)} ort={ort} weg={wege.get(ort)} sichtbar={ort === vorn} bild={bilder.get(ort)}
      zwei={zwei} melden={melden} abgleichen={abgleichen} />));
}
