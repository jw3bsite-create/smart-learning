/*
 * Der Ablauf von „Lernen“: Runden, bis jede Karte sitzt. Die Regeln stehen in
 * core/lernsitzung.js; hier hängen sie am Bestand. Der Stand bleibt je Stapel
 * auf dem Gerät: Wer aufhört, macht später dort weiter.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { fremdeKarten, seitenFuer } from "../../core/kartenseiten.js";
import { fortschritt, nachAntwort, rundeBauen } from "../../core/lernsitzung.js";
import { mische } from "../../core/util.js";
import { useBrauchbar, useModus } from "../../modes/gemeinsam.js";
import { useMerker } from "../basis.jsx";

const LEER = { stufen: {}, runden: 0 };
/** Richtig geht es von allein weiter; wer schneller ist, drückt „Weiter“. */
const VON_ALLEIN_MS = 800;

export function useLernen(setId) {
  const { derStapel, karten, einstellungen, antwortVerbuchen, antwortZuruecknehmen, sitzungMerken } = useModus(setId);
  const [sitzung, setSitzung] = useMerker("lernen:" + setId, LEER);
  const [richtung, setRichtung] = useMerker("lernenRichtung", "td");
  const [arten, setArten] = useMerker("lernenArten", { auswahl: true, schreiben: true, wahrFalsch: false });
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const [runde, setRunde] = useState([]);
  const [stelle, setStelle] = useState(0);
  const [phase, setPhase] = useState("start");     // start | frage | rundenende
  const [gewaehlt, setGewaehlt] = useState(undefined);   // undefined: noch keine Wahl, null: „Weiß ich nicht“
  const [ergebnis, setErgebnis] = useState({});    // je Karte: beim ersten Versuch richtig?
  const vorlauf = useRef(null);
  const letzte = useRef(null);                     // Stufe davor und die verbuchte Antwort
  useEffect(() => () => clearTimeout(vorlauf.current), []);

  const brauchbare = useBrauchbar(karten, nurMarkierte);
  const stufen = sitzung?.stufen || {};
  const stand = fortschritt(brauchbare, stufen);
  const aufgabe = phase === "frage" ? runde[stelle] || null : null;
  const seiten = aufgabe ? seitenFuer(aufgabe.karte, aufgabe.richtung) : null;

  /* Die Möglichkeiten bleiben stehen, solange die Aufgabe steht. Bei „Stimmt
     das?“ steht in der Hälfte der Fälle eine fremde Antwort da. */
  const { wahl, behauptung } = useMemo(() => {
    if (!aufgabe || aufgabe.art === "schreiben") return {};
    if (aufgabe.art === "auswahl") {
      return { wahl: mische([{ id: aufgabe.karte.id, text: seiten.antwort, bild: seiten.antwortBild, richtig: true },
        ...fremdeKarten(brauchbare, aufgabe.karte, aufgabe.richtung, 3).map((k) => {
          const s = seitenFuer(k, aufgabe.richtung);
          return { id: k.id, text: s.antwort, bild: s.antwortBild, richtig: false };
        })]) };
    }
    const [fremd] = fremdeKarten(brauchbare, aufgabe.karte, aufgabe.richtung, 1);
    const stimmt = Math.random() < 0.5 || !fremd;
    const s = stimmt ? seiten : seitenFuer(fremd, aufgabe.richtung);
    return { behauptung: { art: s.art, text: s.antwort, bild: s.antwortBild },
      wahl: [{ id: "ja", text: "Stimmt", richtig: stimmt }, { id: "nein", text: "Stimmt nicht", richtig: !stimmt }] };
  }, [aufgabe?.schluessel]);

  const rundeStarten = (stufenJetzt = stufen) => {
    const neu = rundeBauen(brauchbare, stufenJetzt, {
      groesse: Number(einstellungen.rundenGroesse) || 7, arten,
      zuletzt: [...new Set(runde.map((a) => a.karte.id))],
    });
    setRunde(neu.map((a, i) => ({ ...a, schluessel: a.karte.id + ":" + i + ":" + Date.now(),
      richtung: richtung === "beide" ? (Math.random() < 0.5 ? "td" : "dt") : richtung })));
    setStelle(0); setGewaehlt(undefined); setErgebnis({});
    setPhase(neu.length ? "frage" : "rundenende");
  };

  const weiter = () => {
    clearTimeout(vorlauf.current);
    setGewaehlt(undefined);
    if (stelle + 1 >= runde.length) {
      setSitzung((alt) => ({ ...(alt || LEER), runden: (alt?.runden || 0) + 1 }));
      setPhase("rundenende");
    } else setStelle(stelle + 1);
  };

  /* Eine Antwort festhalten: Stufe, Übungsstand, Wiederholung am Rundenende. */
  const verbuchen = (richtig, guete = richtig ? 2 : 0) => {
    const { karte } = aufgabe;
    letzte.current = { stufe: Number(stufen[karte.id]) || 0, verbucht: antwortVerbuchen(karte, aufgabe.richtung, guete) };
    setSitzung((alt) => ({ ...(alt || LEER), stufen: nachAntwort(alt?.stufen || {}, karte.id, richtig) }));
    setErgebnis((alt) => (karte.id in alt ? alt : { ...alt, [karte.id]: richtig }));
    if (!richtig && !aufgabe.wiederholung) setRunde((alt) => [...alt, { ...aufgabe, wiederholung: true, schluessel: aufgabe.schluessel + ":w" }]);
  };

  const waehlen = (m) => {
    if (gewaehlt !== undefined) return;
    setGewaehlt(m ? m.id : null);
    verbuchen(Boolean(m?.richtig));
  };
  const richtigGewaehlt = Boolean(wahl?.some((m) => m.richtig && m.id === gewaehlt));
  const naechste = useRef(null);
  naechste.current = weiter;
  useEffect(() => {
    if (!richtigGewaehlt) return undefined;
    vorlauf.current = setTimeout(() => naechste.current(), VON_ALLEIN_MS);
    return () => clearTimeout(vorlauf.current);
  }, [richtigGewaehlt, aufgabe?.schluessel]);

  /** Doch richtig: von der Stufe davor eine hinauf, als wäre es gleich richtig gewesen. */
  const dochRichtig = async () => {
    const { karte, richtung: r } = aufgabe;
    const davor = letzte.current;
    setSitzung((alt) => ({ ...(alt || LEER), stufen: nachAntwort({ ...(alt?.stufen || {}), [karte.id]: davor.stufe }, karte.id, true) }));
    if (!aufgabe.wiederholung) setErgebnis((alt) => ({ ...alt, [karte.id]: true }));
    const rest = runde.filter((a, i) => i <= stelle || !(a.wiederholung && a.karte.id === karte.id));
    setRunde(rest);
    if (stelle + 1 >= rest.length) {
      setSitzung((alt) => ({ ...(alt || LEER), runden: (alt?.runden || 0) + 1 }));
      setPhase("rundenende");
    } else setStelle(stelle + 1);
    const v = await davor.verbucht;
    if (v) await antwortZuruecknehmen(v);
    await antwortVerbuchen(karte, r, 2);
  };

  /* Am Rundenende die Sitzung vermerken, nicht in `weiter`: Das läuft auch aus
     dem Zeitgeber und sähe dort die letzte Antwort noch nicht. */
  useEffect(() => {
    if (phase !== "rundenende") return;
    const werte = Object.values(ergebnis);
    if (werte.length) sitzungMerken({ setId, modus: "lernen", gesamt: werte.length, richtig: werte.filter(Boolean).length });
  }, [phase]);

  /* Frage zuerst (Flow-Recherche Nr. 3): Wer schon begonnen hat, landet gleich
     bei der ersten Frage; die Wahlen stehen hinter den drei Punkten. */
  useEffect(() => {
    if (phase === "start" && brauchbare.length && !stand.fertig && stand.gemeistert + stand.bekannt > 0) rundeStarten();
  }, []);

  return {
    derStapel, brauchbare, stand, stufen, phase, aufgabe, seiten, wahl, behauptung, gewaehlt, waehlen, ergebnis,
    rundenKarten: [...new Map(runde.map((a) => [a.karte.id, a])).values()],
    noch: runde.length - stelle,
    rundeStarten: () => rundeStarten(), vonVorn: () => { setSitzung(LEER); rundeStarten({}); },
    optionen: () => { clearTimeout(vorlauf.current); setPhase("start"); },
    verbuchen, weiter, dochRichtig,
    richtung, setRichtung, arten, setArten, nurMarkierte, setNurMarkierte,
  };
}
