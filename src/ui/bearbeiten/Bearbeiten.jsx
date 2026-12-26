/*
 * Einen Stapel bearbeiten: Titel, Beschreibung und alle Karten untereinander,
 * mit der Tastatur wie in einem Schreibprogramm (core/bearbeiten.js).
 *
 * Die Seite führt Buch, welche Karte gerade dran ist, und erledigt alles, was
 * mehr als eine Karte betrifft. Die Texte einer Karte hält sie selbst
 * (kartentexte.js).
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDaten } from "../../core/store.jsx";
import { bildAufnehmen, bildWegWennFrei } from "../../core/media.js";
import { neueKarten, pruefenText } from "../../core/neuekarten.js";
import { istLeererStapel, kartenArt, KARTENARTEN } from "../../core/model.js";
import { gliederung, folgeVon, abschnittKennung } from "../../core/abschnitte.js";
import { markenLage, pfeilZiel, verrueckt } from "../../core/bearbeiten.js";
import { maskenFuer, maskenSetzen, maskenOhneBild } from "../../core/masken.js";
import { BILDFELDER, bildErsetzen, originalZurueck } from "../../core/verpixeln.js";
import { fehlerSatz } from "../../core/grenzen.js";
import { gehe, zurueckZu } from "../wege.js";
import { useBreit, useStets } from "../bedienung.js";
import { useZiehen } from "../ziehen.js";
import { useKurzmeldung } from "../Kurzmeldung.jsx";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf, Leer, Menue, MenuePunkt, Symbol, SymbolKnopf, WahlBlatt, Zeile, useMerker } from "../basis.jsx";
import Seite from "../Seite.jsx";
import WachsFeld from "../WachsFeld.jsx";
import Tonaufnahme from "../Tonaufnahme.jsx";
import Maskieren from "../Maskieren.jsx";
import ErstellenBlatt from "../Erstellen.jsx";
import Karte from "./Karte.jsx";
import Ueberschrift from "./Ueberschrift.jsx";
import Kuerzel from "./Kuerzel.jsx";

const ARTEN = Object.entries(KARTENARTEN).map(([wert, name]) => ({ wert, name }));

function feld(karteId, seite) {
  return document.querySelector(`textarea[data-karte="${karteId}"][data-seite="${seite}"]`);
}
/** Setzt die Schreibmarke in ein Feld. false, wenn es das nicht gibt. */
function schreibeIn(karteId, seite, stelle = "anfang") {
  const f = feld(karteId, seite);
  if (!f) return false;
  f.focus();
  const wo = stelle === "ende" ? f.value.length : stelle === "anfang" ? 0 : stelle;
  f.setSelectionRange(wo, wo);
  f.scrollIntoView({ block: "nearest" });
  return true;
}

/*
 * Wer einen neuen Stapel weder benennt noch füllt und geht, wird gefragt, ob er
 * weg soll. Die Rückfrage kommt nach dem Verlassen; liegt der Weg noch im
 * Editor (React baut beim Entwickeln doppelt auf), fragt sie nicht.
 */
function useLeerVerlassen(setId, leer) {
  const { stapelLoeschen } = useDaten();
  const fragen = useStets(async () => {
    const hier = "/stapel/" + setId, jetzt = () => window.location.hash.replace(/^#/, "");
    if (!leer || jetzt().startsWith(hier + "/bearbeiten")) return;
    if (!(await bestaetigen({ titel: "Leeren Stapel löschen?", ja: "Löschen", nein: "Behalten", gefahr: true,
      text: "Er hat noch keinen Namen und keine Karten. Du findest ihn danach im Papierkorb." }))) return;
    await stapelLoeschen(setId);
    if (jetzt() === hier || jetzt().startsWith(hier + "/")) gehe("/");
  });
  useEffect(() => () => { setTimeout(fragen, 0); }, [setId, fragen]);
}

export default function Bearbeiten({ setId, zielKarte = null }) {
  const daten = useDaten();
  const { stapel, kartenVon, stapelAendern, karteEinfuegen, karteAendern, karteLoeschen, wiederherstellen, kartenGliedern,
    abschnittEinfuegen, abschnittUmbenennen, abschnittRuecken, abschnittEntfernen, entwuerfe } = daten;
  const breit = useBreit();
  const [melden, meldung] = useKurzmeldung();
  const [zeichen, setZeichen] = useMerker("zeichenleisteOffen", false);
  const [fenster, setFenster] = useState(null);     // null | { was, id, seite }
  const [aktiv, setAktiv] = useState(null);         // { id, seite }
  const [sprung, setSprung] = useState(null);       // die angesprungene Karte
  const datei = useRef(null), wohin = useRef(null);

  const der = stapel.find((s) => s.id === setId);
  const karten = kartenVon(setId);
  const warten = neueKarten({ karten, entwuerfe, stapel, setId }).length;
  const abschnitte = der?.abschnitte;
  const liste = useMemo(() => gliederung(karten, abschnitte || []), [karten, abschnitte]);
  const folge = folgeVon(liste);
  const reihe = liste.filter((e) => e.art === "karte").map((e) => e.karte);
  const { zeile, anfassen, griff } = useZiehen({ kennungen: folge, aufOrdnen: (f) => kartenGliedern(setId, f), abstand: 0 });
  useLeerVerlassen(setId, istLeererStapel(der, karten, warten));

  /* Wechselt die Karte, schließen sich Werkzeuge weiter oben. Damit die eben
     angetippte dabei nicht unter dem Finger wegrutscht, rollt die Seite mit. */
  const halt = useRef(null);
  const dran = (id, seite) => {
    if (aktiv?.id === id && aktiv.seite === seite) return;
    const el = document.querySelector(`[data-zieh="${id}"]`);
    halt.current = el && { el, oben: el.getBoundingClientRect().top };
    setAktiv({ id, seite });
  };
  useLayoutEffect(() => {
    const h = halt.current;
    halt.current = null;
    const weg = h?.el.isConnected ? h.el.getBoundingClientRect().top - h.oben : 0;
    if (Math.abs(weg) > 1) window.scrollBy(0, weg);
  }, [aktiv]);

  /* „Bearbeiten“ an einer Karte führt gleich zu ihr. */
  const gesprungen = useRef(null);
  const da = karten.some((k) => k.id === zielKarte);
  useEffect(() => {
    if (!da || gesprungen.current === zielKarte) return undefined;
    gesprungen.current = zielKarte;
    feld(zielKarte, "vorn")?.closest(".bk-platz")?.scrollIntoView({ block: "center" });
    const f = feld(zielKarte, "vorn");
    f?.focus({ preventScroll: true });
    f?.setSelectionRange(f.value.length, f.value.length);
    setSprung(zielKarte);
    const t = setTimeout(() => setSprung(null), 1600);
    return () => clearTimeout(t);
  }, [zielKarte, da]);

  /** Eine leere Karte vor den Eintrag `index`; die Schreibmarke steht danach darin. */
  const einfuegen = (index) => {
    let neu = null;
    flushSync(() => { karteEinfuegen(setId, index, (k) => { neu = k; }); });
    if (neu) schreibeIn(neu.id, "vorn");
  };
  /** Ebenso eine Sektion. Beides sofort, noch im Tipp: Sonst bleibt am iPhone die Tastatur zu. */
  const sektionEinfuegen = (index) => {
    let neu = null;
    flushSync(() => { abschnittEinfuegen(setId, index, (a) => { neu = a; }); });
    const f = neu && document.querySelector(`[data-zieh="${abschnittKennung(neu.id)}"] input`);
    f?.focus();
    f?.scrollIntoView({ block: "nearest" });
  };
  const bildSetzen = async (karte, seite, neu) => {
    const alt = karte[BILDFELDER[seite]];
    let satz = "Das Bild ließ sich nicht öffnen";
    const kennung = neu ? await bildAufnehmen(neu).catch((e) => { satz = fehlerSatz(e, satz); return null; }) : null;
    if (neu && !kennung) { melden(satz); return; }
    await karteAendern(karte.id, { ...bildErsetzen(seite, kennung), ...(maskenOhneBild(karte, alt) || {}) });
    /* Kopien und Karten zum selben Diagramm teilen sich ein Bild. */
    if (alt) bildWegWennFrei(alt);
  };

  const taste = (karte, seite, e) => {
    const f = e.currentTarget, stelle = f.selectionStart;
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const neu = verrueckt(folge, karte.id, e.key === "ArrowUp" ? -1 : 1);
      if (!neu) return;
      kartenGliedern(setId, neu);
      requestAnimationFrame(() => schreibeIn(karte.id, seite, stelle));
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const i = reihe.indexOf(karte);
    if (e.key === "Tab" && !e.shiftKey && seite === "hinten" && i === reihe.length - 1) {
      e.preventDefault();
      einfuegen(folge.indexOf(karte.id) + 1);
      return;
    }
    const ziel = !e.shiftKey && pfeilZiel(e.key, seite, markenLage(f));
    const nachbar = ziel && reihe[i + ziel.schritt];
    if (nachbar && schreibeIn(nachbar.id, ziel.seite, ziel.stelle)) e.preventDefault();
  };

  const tun = useStets(async (was, id, seite, zusatz) => {
    const karte = karten.find((k) => k.id === id);
    if (was === "zeichen") setZeichen((z) => !z);
    else if (was === "aktiv") dran(id, seite);
    else if (!karte) return;
    else if (was === "taste") taste(karte, seite, zusatz);
    else if (was === "bild") { wohin.current = { id, seite }; datei.current.click(); }
    else if (was === "datei") bildSetzen(karte, seite, zusatz);
    else if (was === "bildWeg") bildSetzen(karte, seite, null);
    else if (was === "original") karteAendern(id, originalZurueck(karte, seite));
    else if (was === "davor") einfuegen(folge.indexOf(id));
    else if (was === "darunter") einfuegen(folge.indexOf(id) + 1);
    else if (was === "sektion") sektionEinfuegen(folge.indexOf(id) + 1);
    else if (was === "rueck") { const neu = verrueckt(folge, id, seite); if (neu) kartenGliedern(setId, neu); }
    else if (was === "stern") karteAendern(id, { starred: !karte.starred });
    else if (was === "loeschen") {
      await karteLoeschen(id);
      melden("Karte gelöscht", { zurueck: () => wiederherstellen("karte", id) });
    } else setFenster({ was, id, seite });
  });
  const aendern = useStets(karteAendern);

  if (!der) return <Seite titel="Bearbeiten" gross={false} zurueck={() => zurueckZu("/")}><Leer titel="Diesen Stapel gibt es nicht mehr" /></Seite>;

  const offene = fenster && karten.find((k) => k.id === fenster.id);
  const zu = () => setFenster(null);
  let nummer = 0;

  return (
    <Seite titel="Bearbeiten" gross={false} className="bearbeiten" zurueck={() => zurueckZu("/stapel/" + setId)}
      rechts={<>
        {breit && <SymbolKnopf symbol="tastatur" titel="Tastenkürzel" onClick={() => setFenster({ was: "kuerzel" })} />}
        <Menue titel="Hinzufügen" knopf={<SymbolKnopf symbol="plus" titel="Hinzufügen" />}>
          <MenuePunkt symbol="papier" onClick={() => einfuegen(liste.length)}>Karte</MenuePunkt>
          <MenuePunkt symbol="balken" onClick={() => sektionEinfuegen(liste.length)}>Sektion</MenuePunkt>
          <hr />
          <MenuePunkt symbol="hinauf" onClick={() => setFenster({ was: "neu" })}>Aus Text, Foto oder Datei</MenuePunkt>
        </Menue>
      </>}>
      <WachsFeld className="bk-titel" rows={1} value={der.title} placeholder="Name des Stapels" aria-label="Name des Stapels" enterKeyHint="next"
        onChange={(e) => stapelAendern(setId, { title: e.target.value.replace(/\n/g, " ") })}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (!reihe.length) einfuegen(0); else schreibeIn(reihe[0].id, "vorn"); } }} />
      <WachsFeld className="bk-beschreibung" rows={1} value={der.description || ""} placeholder="Beschreibung, wenn du magst" aria-label="Beschreibung"
        onChange={(e) => stapelAendern(setId, { description: e.target.value })} />

      {warten > 0 && <Zeile className="unten-16" name={pruefenText(warten)} unter={"Vorher " + (warten === 1 ? "kommt sie" : "kommen sie") + " nicht dran"} pfeil onClick={() => gehe("/stapel/" + setId + "/neu")} />}

      <div className="bk-liste">
        {liste.map((e, i) => {
          const a = e.abschnitt, id = folge[i], zug = zeile(id, i);
          if (e.art === "karte") nummer += 1;
          return (
            <div key={id} {...zug} {...anfassen(id)} className={"bk-platz" + (sprung === id ? " sprung" : "") + (zug.className ? " " + zug.className : "")}>
              {i > 0 && (
                <Menue titel="Hier einfügen" klasse="bk-dazwischen" ausrichtung="links"
                  knopf={<button type="button" title="Hier einfügen" aria-label="Hier einfügen"><Symbol name="plus" groesse={16} /></button>}>
                  <MenuePunkt symbol="papier" onClick={() => einfuegen(i)}>Karte</MenuePunkt>
                  <MenuePunkt symbol="balken" onClick={() => sektionEinfuegen(i)}>Sektion</MenuePunkt>
                </Menue>)}
              {a ? (
                <Ueberschrift abschnitt={a} griff={griff(id)} umbenennen={(t) => abschnittUmbenennen(setId, a.id, t)}
                  rueck={(r) => abschnittRuecken(setId, a.id, r)} karteHier={() => einfuegen(i + 1)} entfernen={() => abschnittEntfernen(setId, a.id)} />
              ) : (
                <Karte karte={e.karte} nummer={nummer} aktiv={aktiv?.id === id ? aktiv.seite : null} zeichen={zeichen} aendern={aendern} tun={tun} />
              )}
            </div>);
        })}
      </div>

      <div className="bk-unten">
        <Knopf art="voll" className="breit" onClick={() => einfuegen(liste.length)}>Karte hinzufügen</Knopf>
        {reihe.length > 0 ? <Knopf className="breit" onClick={() => sektionEinfuegen(liste.length)}>Sektion hinzufügen</Knopf>
          : <Knopf art="leer" className="breit ruhig" onClick={() => setFenster({ was: "neu" })}>Aus Text, Foto oder Datei</Knopf>}
      </div>

      <input ref={datei} type="file" accept="image/*" hidden aria-hidden="true" onChange={(e) => {
        const neu = e.target.files[0], z = wohin.current;
        e.target.value = "";
        if (neu && z) tun("datei", z.id, z.seite, neu);
      }} />
      {fenster?.was === "neu" && <ErstellenBlatt setId={setId} imEditor aufSchliessen={zu} />}
      {fenster?.was === "kuerzel" && <Kuerzel aufSchliessen={zu} />}
      {fenster?.was === "art" && offene && <WahlBlatt titel="Kartenart" wahl={ARTEN} wert={kartenArt(offene)} setzen={(art) => karteAendern(offene.id, { art })} aufSchliessen={zu} />}
      {fenster?.was === "ton" && offene && (
        <Dialog titel="Selbst sprechen" aufSchliessen={zu}>
          <p className="beschriftung">Frage</p><Tonaufnahme cardId={offene.id} seite="t" />
          <p className="beschriftung oben-24">Antwort</p><Tonaufnahme cardId={offene.id} seite="d" />
        </Dialog>)}
      {fenster?.was === "masken" && offene && (() => {
        const bild = offene[BILDFELDER[fenster.seite]];
        return <Maskieren kennung={bild} anfang={maskenFuer(offene, bild)} aufSchliessen={zu}
          aufFertig={(neu) => { karteAendern(offene.id, maskenSetzen(offene, bild, neu)); zu(); }} />;
      })()}
      {meldung}
    </Seite>
  );
}
