/*
 * Ein Durchgang Karteikarten, ohne Anzeige: welche Karte steht da, umdrehen,
 * urteilen, zurücknehmen, von allein weiter, und wo man aufgehört hat.
 * Gezeichnet wird in modes/Karteikarten.jsx.
 *
 * Seit dem 24. November 2026 kommt nicht mehr alles der Reihe nach: Was
 * falsch war oder nur langsam gewusst, kommt in derselben Sitzung wieder, im
 * Abstand nach der Erinnerungszeit (core/wiedervorlage.js). Gemessen wird vom
 * Erscheinen der Karte bis zum Umdrehen (stoppuhr.js).
 *
 * Selbstlauf (core/selbstlauf.js): Die Vorderseite steht so lange, wie die
 * Antwort zum Abrufen braucht, dann dreht sie sich, und die nächste kommt.
 * Eine von selbst umgedrehte Karte hat keine Erinnerungszeit: Sonst stünde
 * die Denkzeit als gemessene Zeit in der Historie und verschöbe die
 * Wiedervorlage.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { aktiv } from "../../core/massnahmen.js";
import { auswahlIds, standAnpassen } from "../../core/karteikartenstand.js";
import { seitenFuer, sprachenFuer } from "../../core/kartenseiten.js";
import { zeitenFuer } from "../../core/selbstlauf.js";
import { sprich } from "../../core/speech.js";
import { gleicheStelle } from "../../core/stellen.js";
import { mische, tagesSchluessel } from "../../core/util.js";
import { LETZTE_KARTEIKARTEN, standGilt } from "../../core/weitermachen.js";
import {
  antworten, fehlerlisteStapel, kappen, referenz, sitzungBeginnen, stapelMedian, werteFuer, zeitenAusVerlauf, zeitlichVorziehen, zusammenfassung,
} from "../../core/wiedervorlage.js";
import { useBrauchbar, useModus } from "../../modes/gemeinsam.jsx";
import { stelleMerken } from "../stellen.js";
import { useStoppuhr } from "../stoppuhr.js";
import { stapelStelle } from "../zuletzt.js";

/** So lange lässt sich eine Bewertung zurücknehmen. */
const RUECKGAENGIG_MS = 10000;

/*
 * Die Stelle im Stapel bleibt, auch am anderen Gerät (core/stellen.js):
 * Reihenfolge, Wiedervorlagen, Balken und die Wahlen, je Stapel und je
 * einzeln geübtem Abschnitt. Ist der Stapel durch, wird sie vergessen.
 */
function gespeicherterStand(speicher) {
  try {
    const s = JSON.parse(localStorage.getItem(speicher)) || null;
    return s && standGilt(s.lerntag, tagesSchluessel()) ? s : null;
  } catch { return null; }
}

export function useDurchgang({ setId, stelleId, angefasst }) {
  const { derStapel, karten, antwortVerbuchen, antwortZuruecknehmen, einstellungen, sitzungMerken, reviews, probe } = useModus(setId);
  const speicher = "kk:" + stelleId;
  const [gespeichert] = useState(() => (probe ? null : gespeicherterStand(speicher)));
  /* „Weiter, wo du warst“ steht da, solange man noch nicht weitergeblättert hat. */
  const [fortgesetzt, setFortgesetzt] = useState(() => Boolean(gespeichert?.stelle));
  const [richtung, setRichtung] = useState(gespeichert?.richtung || "td");
  const [nurMarkierte, setNurMarkierte] = useState(Boolean(gespeichert?.nurMarkierte));
  const [gemischt, setGemischt] = useState(Boolean(gespeichert?.gemischt));
  const [stelle, setStelle] = useState(gespeichert?.stelle || 0);
  const [urteile, setUrteile] = useState(gespeichert?.urteile || []);   // für den Balken oben
  const [gedreht, setGedreht] = useState(false);
  const [selbstlauf, setSelbstlauf] = useState(null);                   // null | Tempo
  const [fertig, setFertig] = useState(false);
  const vonSelbst = useRef(false);                                      // diese Karte hat der Selbstlauf umgedreht

  const brauchbare = useBrauchbar(karten, nurMarkierte);
  const nachId = useMemo(() => new Map(brauchbare.map((k) => [k.id, k])), [brauchbare]);

  /* Neu begonnen wird nur, wenn man selbst umschaltet (Mischen, nur
     Markierte), nicht, wenn Karten dazukommen, verschwinden oder sich ändern. */
  const auswahl = brauchbare.map((k) => k.id).join(",") + (gemischt ? ":gemischt" : "");
  const art = (gemischt ? "gemischt" : "") + (nurMarkierte ? "markiert" : "");
  const neueSitzung = () => sitzungBeginnen((gemischt ? mische(brauchbare) : brauchbare).map((k) => k.id));
  const [wv, setWv] = useState(() => (gespeichert?.wv?.folge?.length ? gespeichert.wv : neueSitzung()));
  const [wvAuswahl, setWvAuswahl] = useState(gespeichert?.wv ? gespeichert.auswahl : auswahl);
  const [wvArt, setWvArt] = useState(art);
  if (wvArt !== art) {
    setWvArt(art); setWvAuswahl(auswahl); setWv(neueSitzung()); setStelle(0); setGedreht(false); setFertig(false);
    setUrteile([]);
  } else if (wvAuswahl !== auswahl) {
    const neu = standAnpassen({ wv, stelle, vorher: auswahlIds(wvAuswahl), jetzt: auswahlIds(auswahl) });
    const weg = !auswahlIds(auswahl).includes(wv.folge[stelle]?.id);
    setWvAuswahl(auswahl); setWv(neu.wv);
    if (weg) setGedreht(false);
    if (neu.stelle >= neu.wv.folge.length) {
      /* Die letzte offene Karte fiel weg: durch. War noch nichts da: von vorn. */
      if (neu.wv.folge.length) setFertig(true); else { setWv(neueSitzung()); setStelle(0); setUrteile([]); }
    } else setStelle(neu.stelle);
  }

  useEffect(() => {
    if (probe) return;                      // Probelauf aus dem Papierkorb
    try {
      const roh = localStorage.getItem(speicher);
      if (fertig) {
        localStorage.removeItem(speicher);
        if (roh) stelleMerken(stelleId, null);
      } else {
        const alt = roh ? JSON.parse(roh) : null;
        const unberuehrt = !alt && stelle === 0 && !urteile.length;
        const stand = { auswahl, gemischt, richtung, nurMarkierte, wv, stelle, urteile, lerntag: tagesSchluessel(),
          zeit: unberuehrt ? 0 : Date.now() };
        /* Nur geöffnet: Der Stand behält seine Zeit und bleibt hier, sonst
           verdrängte er den vom anderen Gerät. */
        if (!gleicheStelle(alt, stand)) {
          localStorage.setItem(speicher, JSON.stringify(stand));
          if (!unberuehrt) { angefasst.current = true; stelleMerken(stelleId, stand, stand.zeit); }
        }
        /* Für „Weitermachen“ auf der Startseite (core/weitermachen.js). */
        localStorage.setItem(LETZTE_KARTEIKARTEN, JSON.stringify({ setId, zeit: Date.now() }));
        stapelStelle(setId, { modus: "karteikarten", karteId: wv.folge[stelle]?.id || null });
      }
    } catch { /* voll oder gesperrt: dann eben nicht */ }
  }, [fertig, auswahl, gemischt, richtung, nurMarkierte, wv, stelle, urteile]);

  const eintrag = wv.folge[stelle];
  const karte = eintrag ? nachId.get(eintrag.id) || null : null;

  /* „Zufällig je Karte“: einmal je Durchgang ausgelost, damit eine Karte beim
     Zurückblättern dieselbe Seite zeigt. */
  const los = useMemo(() => new Map(brauchbare.map((k) => [k.id, Math.random() < 0.5 ? "td" : "dt"])), [auswahl, richtung]);
  const seite = richtung === "beide" ? (karte && los.get(karte.id)) || "td" : richtung;
  const seiten = karte ? seitenFuer(karte, seite) : null;
  const sprachen = sprachenFuer(derStapel, seite);

  /* Die Erinnerungszeit: läuft, sobald die Vorderseite steht, und hält beim
     ersten Umdrehen an. Nach „Rückgängig“ gilt die schon gemessene weiter. */
  const stoppuhr = useStoppuhr();
  const gemessen = useRef(null);
  const wieder = useRef(null);
  useEffect(() => {
    gemessen.current = wieder.current ? wieder.current.gemessen : null;
    vonSelbst.current = wieder.current ? wieder.current.vonSelbst : false;
    wieder.current = null;
    stoppuhr.starten();
  }, [stelle, wv]);
  useEffect(() => { if (gedreht && gemessen.current === null) gemessen.current = stoppuhr.anhalten(); }, [gedreht]);
  const zeiten = useMemo(() => zeitenAusVerlauf(reviews, setId), [reviews, setId]);

  const vorlesen = () => {
    const text = gedreht ? seiten?.antwort : seiten?.frage;
    if (text) sprich(text, gedreht ? sprachen.antwort : sprachen.frage, einstellungen.sprechTempo);
  };
  useEffect(() => { if (karte && einstellungen.vorlesenAutomatisch) vorlesen(); }, [karte, gedreht]);

  const weiter = (laenge = wv.folge.length) => {
    setFortgesetzt(false);
    setGedreht(false);
    if (stelle + 1 >= laenge) setFertig(true);
    else setStelle(stelle + 1);
  };
  const zurueck = () => { setGedreht(false); setStelle((s) => Math.max(0, s - 1)); };

  /* Selbstlauf: umdrehen nach der Denkzeit, weiter nach der Lesezeit, beide
     nach der Länge der Seite, die aufgedeckt wird. Verborgen steht er still. */
  const dauer = selbstlauf && karte ? zeitenFuer(seiten.antwort, selbstlauf)[gedreht ? "lesezeit" : "denkzeit"] : 0;
  const [sichtbar, setSichtbar] = useState(() => !document.hidden);
  useEffect(() => {
    const pruefen = () => setSichtbar(!document.hidden);
    document.addEventListener("visibilitychange", pruefen);
    return () => document.removeEventListener("visibilitychange", pruefen);
  }, []);
  useEffect(() => {
    if (!selbstlauf || fertig || !karte || !sichtbar) return undefined;
    const t = setTimeout(() => {
      if (!gedreht) { vonSelbst.current = true; setGedreht(true); } else weiter();
    }, dauer);
    return () => clearTimeout(t);
  }, [selbstlauf, gedreht, stelle, fertig, karte, dauer, sichtbar]);

  /* Die letzte Bewertung lässt sich zurücknehmen: Ein Wisch geht schnell in
     die falsche Richtung. */
  const [letzte, setLetzte] = useState(null);
  useEffect(() => {
    if (!letzte) return undefined;
    const t = setTimeout(() => setLetzte(null), RUECKGAENGIG_MS);
    return () => clearTimeout(t);
  }, [letzte]);

  /* Verbuchen, und die Sitzung entscheidet, ob und wann die Karte wiederkommt.
     `muehe` (nach oben gewischt) zählt als gewusst, kommt in dieser Runde
     nicht wieder und wird am Ende zum Wiederholen angeboten. */
  const urteilen = (kann, muehe = false) => {
    if (!karte) return;
    const vorher = { wv, stelle, urteile, gedreht, gemessen: gemessen.current, vonSelbst: vonSelbst.current };
    setUrteile((alt) => [...alt, { schluessel: karte.id, richtig: kann }]);
    const roh = gemessen.current ?? stoppuhr.anhalten();
    const stapelMs = stapelMedian(zeiten.stapel);
    /* Vom Selbstlauf umgedreht: keine gemessene Zeit (0 gilt in der
       Wiedervorlage als schnell, also keine Extra-Runde wegen „langsam“). */
    const ohneZeit = vonSelbst.current;
    const zeitMs = ohneZeit ? 0 : Math.round(kappen(roh, stapelMs));
    const verbucht = antwortVerbuchen(karte, seite, kann ? (muehe ? 1 : 2) : 0, { erinnerungszeit: ohneZeit ? null : zeitMs, modus: "karten" });
    setLetzte({ kann, muehe, vorher, verbucht });
    const werte = werteFuer(aktiv(einstellungen, "m5"));
    const jetzt = Date.now();
    /* Falsches kommt nach der Kartenzahl, oder früher, wenn seine Zeit um ist. */
    const sitzung = zeitlichVorziehen(antworten(wv, stelle, {
      richtig: kann, muehe, zeitMs, stapelMs, jetzt, referenzMs: referenz(zeiten.jeKarte.get(karte.id) || [], stapelMs),
    }, werte).sitzung, stelle + 1, jetzt, werte);
    setWv(sitzung);
    weiter(sitzung.folge.length);
  };

  const rueckgaengig = async () => {
    const l = letzte;
    if (!l) return;
    setLetzte(null);
    setSelbstlauf(null);
    wieder.current = { gemessen: l.vorher.gemessen, vonSelbst: l.vorher.vonSelbst };
    setWv(l.vorher.wv); setStelle(l.vorher.stelle); setUrteile(l.vorher.urteile);
    setGedreht(l.vorher.gedreht); setFertig(false);
    const v = await l.verbucht;
    if (v) await antwortZuruecknehmen(v);
  };

  /* Die Sitzung wird gemerkt, sobald sich die letzte Bewertung nicht mehr
     zurücknehmen lässt, oder sofort beim Verlassen und bei einer neuen Runde.
     Sonst stünde sie nach einem Rückgängig doppelt da. */
  const merken = useRef(null);
  merken.current = fertig ? () => {
    const z = zusammenfassung(wv);
    if (z.ersteGesamt) sitzungMerken({ setId, modus: "karten", gesamt: z.ersteGesamt, richtig: z.ersteRichtig });
  } : null;
  const gemerkt = useRef(false);
  const jetztMerken = () => { if (merken.current && !gemerkt.current) { gemerkt.current = true; merken.current(); } };
  useEffect(() => {
    if (!fertig) gemerkt.current = false;
    else if (!letzte) jetztMerken();
  }, [fertig, letzte]);
  useEffect(() => jetztMerken, []);

  /** Neu beginnen, mit allen Karten oder nur mit diesen. */
  const beginnen = (ids = null) => {
    jetztMerken();
    setLetzte(null); setWv(ids ? sitzungBeginnen(ids) : neueSitzung());
    setStelle(0); setUrteile([]); setGedreht(false); setFertig(false); setFortgesetzt(false);
  };

  /* Die Fehlerliste des Stapels über Tage: letzte Antwort „Noch üben“. */
  const fehlerliste = useMemo(() => fehlerlisteStapel(reviews, setId).filter((id) => nachId.has(id)), [reviews, setId, nachId]);

  return {
    derStapel, probe, einstellungen, brauchbare, nachId, wv, stelle, eintrag, karte, urteile, fertig, fehlerliste,
    seite, seiten, sprachen, gedreht, umdrehen: () => setGedreht((g) => !g), vorlesen, weiter, zurueck, urteilen, letzte, rueckgaengig,
    fortgesetzt, beginnen, selbstlauf, setSelbstlauf, dauer, sichtbar,
    richtung, setRichtung: (r) => { setRichtung(r); setGedreht(false); },
    gemischt, setGemischt, nurMarkierte, setNurMarkierte,
  };
}
