/*
 * Buchstabieren: anhören und schreiben.
 *
 * Hier wird streng geprüft, es geht ja gerade um die Schreibung: Umlaute und
 * Betonungszeichen zählen, Tippfehler werden nicht verziehen. Wer daneben
 * liegt, schreibt das Wort einmal richtig ab; das prägt sich ein.
 */

import React, { useEffect, useRef, useState } from "react";
import { kartenArt } from "../core/model.js";
import { sprachAusgabeDa, sprich } from "../core/speech.js";
import { normalisiere, unterschied } from "../core/text.js";
import { mische } from "../core/util.js";
import { useTippSchutz } from "../ui/bedienung.js";
import { Knopf, useTastatur } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import { Passend } from "../ui/Frage.jsx";
import { useReihe } from "../ui/ueben/reihe.js";
import UebenEnde, { aufAnhieb, dieFalschen } from "../ui/ueben/Ende.jsx";
import Uebung, { NichtsZuUeben, Noch, NurMarkierte, Start, UrteilZeichen, WahlZeile } from "../ui/ueben/Rahmen.jsx";
import { AntwortFeld } from "../ui/ueben/Teile.jsx";
import { kartenZahl, useBrauchbar, useModus } from "./gemeinsam.js";

const NAME = "Buchstabieren";
const KUERZEL = [[["Enter"], "Prüfen, dann weiter"]];
const STRENG = { tippfehlerErlauben: false, ohneArtikel: false, zeichenEgal: false, satzzeichenEgal: true, ohneKlammern: false };
const gleich = (a, b) => normalisiere(a, STRENG) === normalisiere(b, STRENG);
/** So lange steht „Richtig geschrieben“, dann kommt das nächste Wort. */
const RICHTIG_MS = 800;
const TEMPI = [{ wert: 0.7, name: "Langsam" }, { wert: 1, name: "Normal" }, { wert: 1.3, name: "Zügig" }];

export default function Buchstabieren({ setId, aufSchliessen }) {
  const { derStapel, karten, antwortVerbuchen, sitzungMerken } = useModus(setId);
  const [seite, setSeite] = useState("term");
  const [tempo, setTempo] = useState(1);
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const alle = useBrauchbar(karten, nurMarkierte);
  /* Ein Bild lässt sich nicht vorlesen, ein Lückentext und ein Rechenweg nicht nach Gehör schreiben. */
  const brauchbare = alle.filter((k) => !["cloze", "mehrschritt"].includes(kartenArt(k)) && (seite === "term" ? k.term : k.definition)?.trim());
  const r = useReihe({
    wieder: true,
    verbuchen: (a, richtig) => antwortVerbuchen(a.karte, a.richtung, richtig ? 2 : 0),
    amEnde: (b) => sitzungMerken({ setId, modus: "buchstabieren", gesamt: b.versuche, richtig: b.treffer }),
  });
  const rahmen = { titel: NAME, aufSchliessen, kuerzel: KUERZEL };
  /* Geschrieben wird die gehörte Seite, gewusst also deren Richtung. */
  const beginnen = (liste = brauchbare) => r.beginnen(mische(liste).map((karte) => ({ karte, richtung: seite === "term" ? "dt" : "td" })));

  if (!r.laeuft) {
    if (!alle.length && !nurMarkierte) return <NichtsZuUeben uebung={NAME} setId={setId} aufSchliessen={aufSchliessen} />;
    const stumm = !sprachAusgabeDa();
    return (
      <Uebung {...rahmen} art="blatt">
        <Start titel={NAME} worum={derStapel.title} gesperrt={stumm || !brauchbare.length} los={() => beginnen()}
          text={stumm ? "Dieser Browser kann nicht vorlesen. Ohne Stimme geht diese Übung nicht." : "Du hörst ein Wort und schreibst es. Jeder Buchstabe zählt, auch Umlaute und Betonungszeichen."}
          losText={brauchbare.length ? kartenZahl(brauchbare.length) + " anhören" : nurMarkierte ? "Nichts markiert" : "Kein Text zum Vorlesen"}>
          <WahlZeile name="Vorgelesen wird" wert={seite} setzen={setSeite}
            wahl={[{ wert: "term", name: derStapel.termLabel || "Vorderseite" }, { wert: "definition", name: derStapel.defLabel || "Rückseite" }]} />
          <WahlZeile name="Tempo" wahl={TEMPI} wert={tempo} setzen={setTempo} />
          <NurMarkierte an={nurMarkierte} setzen={setNurMarkierte} />
        </Start>
      </Uebung>
    );
  }
  const b = r.bilanz;
  if (r.fertig) {
    const falsche = karten.filter((k) => b.falsch.includes(k.id));
    return <UebenEnde uebung={NAME} satz={aufAnhieb(b)} karten={b.karten} aufSchliessen={aufSchliessen}
      haupt={dieFalschen(falsche.length, () => beginnen(falsche))} zweit={{ name: "Alle noch einmal", tun: () => beginnen() }} />;
  }
  return <Wort key={r.aufgabe.schluessel} r={r} rahmen={{ ...rahmen, balken: b.balken, rechts: <Noch zahl={b.noch} /> }}
    derStapel={derStapel} seite={seite} tempo={tempo} />;
}

function Wort({ r, rahmen, derStapel, seite, tempo }) {
  const { karte } = r.aufgabe;
  const [loesung, gegenseite] = seite === "term" ? [karte.term, karte.definition] : [karte.definition, karte.term];
  const sprache = seite === "term" ? derStapel.termLang : derStapel.defLang;
  const [eingabe, setEingabe] = useState("");
  const [geschrieben, setGeschrieben] = useState("");
  const [phase, setPhase] = useState("hoeren");     // hoeren | richtig | falsch | abschreiben
  const feld = useRef(null);
  const schutz = useTippSchutz(phase);
  const vorlesen = (langsam = false) => { sprich(loesung, sprache, langsam ? 0.6 : tempo); feld.current?.focus(); };
  useEffect(() => { vorlesen(); }, []);
  useEffect(() => { if (phase === "abschreiben") feld.current?.focus(); }, [phase]);
  useEffect(() => {
    if (phase !== "richtig") return undefined;
    const t = setTimeout(r.weiter, RICHTIG_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const stimmt = gleich(eingabe, loesung);
  const pruefen = () => {
    if (phase === "abschreiben") { if (stimmt) r.weiter(); return; }
    if (phase !== "hoeren") return;
    r.werten(stimmt);
    setGeschrieben(eingabe.trim());
    setPhase(stimmt ? "richtig" : "falsch");
  };
  const abschreiben = () => { setEingabe(""); setPhase("abschreiben"); };
  useTastatur({ Enter: { auchBeimTippen: true, fn: (e) => { if (e.repeat) return; if (phase === "falsch") abschreiben(); else pruefen(); } } });
  const wenn = (fn) => (e) => { if (schutz.gilt(e)) fn(); };
  /* Ist mehr als die Hälfte anders, hilft das Anstreichen nicht. */
  const stellen = phase === "falsch" && geschrieben ? unterschied(geschrieben, loesung) : [];
  const anders = stellen.length && stellen.length * 2 <= loesung.length ? new Set(stellen) : null;
  const schreibt = phase === "hoeren" || phase === "abschreiben";
  return (
    <Uebung {...rahmen} art={schreibt ? "schreibt" : ""}>
      <main className="abruf-mitte">
        {phase === "hoeren" ? (
          <div className="hoeren">
            <button type="button" className="hoeren-knopf" onClick={() => vorlesen()}><span className="nur-vorlesen">Noch einmal anhören</span>
              <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" className="textknopf" onClick={() => vorlesen(true)}>Langsamer</button>
          </div>
        ) : (
          <Passend className="abruf-loesung" gross={44} klein={20}>
            {phase !== "abschreiben" && (
              <p className={"ueben-urteil" + (phase === "richtig" ? "" : " falsch")} role="status">
                <UrteilZeichen gut={phase === "richtig"} />{phase === "richtig" ? "Richtig geschrieben" : geschrieben ? "Nicht ganz" : "So heißt es"}</p>)}
            <div className="frage">{anders
              ? [...loesung].map((z, i) => (anders.has(i) ? <span key={i} className="falsche-stelle">{z}</span> : z)) : <Formel text={loesung} />}</div>
            {geschrieben && phase === "falsch" && <p className="abruf-zusatz neben">Du hast geschrieben: {geschrieben}</p>}
            {gegenseite && <p className="abruf-zusatz neben"><Formel text={gegenseite} /></p>}
          </Passend>
        )}
      </main>
      <footer className="abruf-unten">
        {schreibt ? (
          <>
            <AntwortFeld feld={feld} wert={eingabe} setzen={setEingabe} platzhalter={phase === "abschreiben" ? "Schreib es einmal ab" : "Was hast du gehört?"} />
            <Knopf art={eingabe.trim() ? "voll breit" : "leer breit"} disabled={phase === "abschreiben" && !stimmt} onClick={wenn(pruefen)}>
              {phase === "abschreiben" ? "Weiter" : eingabe.trim() ? "Prüfen" : "Weiß ich nicht"}</Knopf>
          </>
        ) : phase === "falsch" ? (
          <>
            <Knopf art="voll breit" onClick={wenn(abschreiben)}>Einmal richtig schreiben</Knopf>
            <button type="button" className="abruf-leise" onClick={() => vorlesen()}>Noch einmal anhören</button>
          </>
        ) : <Knopf art="leer breit" onClick={wenn(r.weiter)}>Weiter</Knopf>}
      </footer>
    </Uebung>
  );
}
