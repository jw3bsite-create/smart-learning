/*
 * Karteikarten: durchblättern und umdrehen.
 *
 * Dazu die Selbsteinschätzung „Weiß ich“ / „Noch üben“ — sie geht in denselben
 * Lernstand ein wie die übrigen Modi, sodass sich Fächer und Wiederholungen
 * auch beim bloßen Durchblättern füllen.
 *
 * Seit dem 24. November 2026 kommt nicht mehr alles der Reihe nach: Was
 * falsch war oder nur langsam gewusst, kommt in derselben Sitzung wieder,
 * im Abstand nach der Erinnerungszeit (core/wiedervorlage.js). Gemessen wird
 * vom Erscheinen der Karte bis zum Umdrehen (ui/stoppuhr.js).
 *
 * Selbstlauf (seit 7.12.2026 nach der Länge der Rückseite, core/selbstlauf.js):
 * Die Vorderseite steht so lange, wie die Antwort zum Abrufen braucht, ein
 * Balken zeigt die verbleibende Zeit, dann dreht sie sich und die nächste
 * kommt. Bewerten geht weiter jederzeit. Eine von selbst umgedrehte Karte hat
 * keine Erinnerungszeit: Sonst stünde die Denkzeit als gemessene Zeit in der
 * Historie und verschöbe die Wiedervorlage.
 */

import { LETZTE_KARTEIKARTEN, standGilt } from "../core/weitermachen.js";
import { gleicheStelle } from "../core/stellen.js";
import { standAnpassen, auswahlIds } from "../core/karteikartenstand.js";
import { stapelStelle } from "../ui/zuletzt.js";
import { stelleMerken, STELLEN_EREIGNIS } from "../ui/stellen.js";
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { mische, anzahl, tagesSchluessel } from "../core/util.js";
import { fortschrittAnteil } from "../core/fortschritt.js";
import { sprich } from "../core/speech.js";
import { seitenFuerRichtung } from "../core/ton.js";
import Tonaufnahme from "../ui/Tonaufnahme.jsx";
import { Knopf, SymbolKnopf, Symbol, Stern, Leer, useTastatur, useMerker, MenuePunkt } from "../ui/basis.jsx";
import { gehe } from "../ui/wege.js";
import { zeitenFuer, TEMPI } from "../core/selbstlauf.js";
import KarteBearbeiten from "../ui/KarteBearbeiten.jsx";
import { useMaskenVerzeichnis } from "../core/store.jsx";
import { loesungsBild } from "../core/masken.js";
import { useWischen } from "../ui/wischen.js";
import { useStoppuhr } from "../ui/stoppuhr.js";
import {
  sitzungBeginnen, antworten, zusammenfassung, zeitenAusVerlauf, stapelMedian, referenz, kappen,
} from "../core/wiedervorlage.js";
import { werteFuer, zeitlichVorziehen, standJeKarte, nichtGewusst, mitMuehe, mehrmalsFalsch, fehlerlisteStapel } from "../core/wiedervorlage.js";
// Nicht „aktiv“: So heißt hier schon die abgefragte Richtung (Absturz beim Wischen, 1.12.2026).
import { aktiv as massnahmeAktiv } from "../core/massnahmen.js";
import {
  useModus, useBrauchbar, ModusRahmen, ModusMenue, Seite, Ergebnis, Hinweis, RICHTUNGEN, seitenFuer, sprachenFuer, LeerKnoepfe, Bruecke, UebungsBereich,
} from "./gemeinsam.jsx";

/* Die Übersicht hinter „···“ → Tastenkürzel und der Taste „?“ (8.12.2026). */
const KARTEN_KUERZEL = [
  [["Leertaste"], "Karte umdrehen"],
  [["↑"], "Weiß ich"],
  [["↓"], "Noch üben"],
  [["M"], "Gewusst, mit Mühe (wie nach oben wischen)"],
  [["←", "→"], "Zurück- und weiterblättern, ohne zu bewerten"],
  [["Z"], "Die letzte Bewertung zurücknehmen (zehn Sekunden lang)"],
  [["E"], "Die Karte bearbeiten"],
  [["S"], "Die Karte markieren"],
  [["A"], "Die sichtbare Seite vorlesen"],
  [["?"], "Diese Übersicht"],
];

/*
 * Kommt der Stand vom anderen Gerät, während hier noch nichts getan wurde
 * (App geöffnet, Stapel angetippt, dann erst ist der Abgleich fertig), beginnt
 * der Modus noch einmal, an der neuen Stelle.
 */
export default function Karteikarten(props) {
  const bereich = useContext(UebungsBereich);
  const stelleId = "karteikarten:" + props.setId + (bereich ? "#" + bereich.id : "");
  const [fassung, setFassung] = useState(0);
  const angefasst = useRef(false);
  useEffect(() => {
    const gekommen = (e) => { if (e.detail.includes(stelleId) && !angefasst.current) setFassung((n) => n + 1); };
    window.addEventListener(STELLEN_EREIGNIS, gekommen);
    return () => window.removeEventListener(STELLEN_EREIGNIS, gekommen);
  }, [stelleId]);
  return <Durchgang key={stelleId + "|" + fassung} {...props} stelleId={stelleId} angefasst={angefasst} />;
}

function Durchgang({ setId, aufSchliessen, stelleId, angefasst }) {
  const { derStapel, karten, karteAendern, antwortVerbuchen, antwortZuruecknehmen, einstellungen, sitzungMerken, reviews, probe }
    = useModus(setId);
  /*
   * Die Stelle im Stapel bleibt (UX-Bericht, 27.11.2026), seit dem
   * 22.12.2026 auch am anderen Gerät (core/stellen.js): Reihenfolge,
   * Wiedervorlagen, Balken und die Abfrage-Einstellungen, je Stapel und je
   * einzeln geübtem Abschnitt. Kommen Karten dazu oder fallen welche weg,
   * passt sich die Folge an (core/karteikartenstand.js); ist der Stapel
   * durch, wird vergessen.
   */
  const speicher = "kk:" + stelleId;
  const [gespeichert] = useState(() => {
    if (probe) return null;
    try {
      const s = JSON.parse(localStorage.getItem(speicher)) || null;
      return s && standGilt(s.lerntag, tagesSchluessel()) ? s : null;
    } catch (e) { return null; }
  });
  /* „Fortgesetzt“ zeigen, solange man noch nicht weitergeblättert hat. */
  const [fortgesetzt, setFortgesetzt] = useState(() => Boolean(gespeichert?.stelle));
  const [richtung, setRichtung] = useState(gespeichert?.richtung || "td");
  const [nurMarkierte, setNurMarkierte] = useState(Boolean(gespeichert?.nurMarkierte));
  const [gemischt, setGemischt] = useState(Boolean(gespeichert?.gemischt));
  const [stelle, setStelle] = useState(gespeichert?.stelle || 0);
  const [urteile, setUrteile] = useState(gespeichert?.urteile || []);   // für den Balken oben
  const [gedreht, setGedreht] = useState(false);
  const [selbstlauf, setSelbstlauf] = useState(false);
  const [tempo, setTempo] = useMerker("selbstlaufTempo", "normal");
  const vonSelbst = useRef(false);     // diese Karte hat der Selbstlauf umgedreht
  const [problemBearbeitet, setProblemBearbeitet] = useState(null);
  const [fertig, setFertig] = useState(false);
  const [bearbeitet, setBearbeitet] = useState(false);
  /* Der Klick darf die Karte nicht umdrehen — er gilt dem Stift. */
  const bearbeitenOeffnen = (e) => { e?.stopPropagation?.(); setSelbstlauf(false); setBearbeitet(true); };
  const uhr = useRef(null);

  const brauchbare = useBrauchbar(karten, nurMarkierte);
  const nachId = useMemo(() => new Map(brauchbare.map((k) => [k.id, k])), [brauchbare]);

  /* Die Sitzung: welche Karte wann kommt (core/wiedervorlage.js). Neu
     begonnen nur, wenn man selbst umschaltet (Mischen, nur Markierte) —
     nicht, wenn Karten dazukommen, verschwinden oder sich ändern. */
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
      /* Die letzte offene Karte fiel weg: durch — oder, war noch nichts da, von vorn. */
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
      }
      /* Für „Weitermachen“ auf der Startseite (core/weitermachen.js). */
      if (!fertig) {
        localStorage.setItem(LETZTE_KARTEIKARTEN, JSON.stringify({ setId, zeit: Date.now() }));
        stapelStelle(setId, { modus: "karteikarten", karteId: wv.folge[stelle]?.id || null });
      }
    } catch (e) { /* voll oder gesperrt: dann eben nicht */ }
  }, [fertig, auswahl, gemischt, richtung, nurMarkierte, wv, stelle, urteile]);
  const eintrag = wv.folge[stelle];
  const karte = eintrag ? nachId.get(eintrag.id) : null;
  const reihe = brauchbare;

  /* „Zufällig je Karte“: Jede Karte zeigt zufällig ihre Vorder- oder ihre
     Rückseite zuerst. Ausgelost einmal je Durchgang, damit eine Karte beim
     Zurückblättern dieselbe Seite zeigt. Mit „Mischen“ ist dann beides
     zufällig, Reihenfolge und Seite. */
  const los = useMemo(() => new Map(reihe.map((k) => [k.id, Math.random() < 0.5 ? "td" : "dt"])),
    [auswahl, richtung]);
  const aktiv = richtung === "beide" ? (karte && los.get(karte.id)) || "td" : richtung;

  const seiten = karte ? seitenFuer(karte, aktiv) : null;
  const maskenV = useMaskenVerzeichnis();
  const sprachen = sprachenFuer(derStapel, aktiv);

  /* Die Erinnerungszeit: läuft, sobald die Vorderseite steht, hält beim
     ersten Umdrehen an (ui/stoppuhr.js). */
  const stoppuhr = useStoppuhr();
  const gemessen = useRef(null);
  // Nach „Rückgängig“ gilt die schon gemessene Zeit der Karte weiter.
  const wieder = useRef(null);
  useEffect(() => {
    gemessen.current = wieder.current ? wieder.current.gemessen : null;
    vonSelbst.current = wieder.current ? wieder.current.vonSelbst : false;
    wieder.current = null;
    stoppuhr.starten();
  }, [stelle, wv]);
  useEffect(() => { if (gedreht && gemessen.current === null) gemessen.current = stoppuhr.anhalten(); }, [gedreht]);
  const zeiten = useMemo(() => zeitenAusVerlauf(reviews, setId), [reviews, setId]);

  /* Vorlesen, sobald eine Seite erscheint. */
  useEffect(() => {
    if (!karte || !einstellungen.vorlesenAutomatisch) return;
    const text = gedreht ? seiten.antwort : seiten.frage;
    const sprache = gedreht ? sprachen.antwort : sprachen.frage;
    if (text) sprich(text, sprache, einstellungen.sprechTempo);
  }, [karte, gedreht]);

  /* Selbstlauf: umdrehen nach der Denkzeit, weiter nach der Lesezeit —
     beide nach der Länge der Seite, die aufgedeckt wird. */
  const zeiten_ = karte ? zeitenFuer(seiten.antwort, tempo) : null;
  const laufzeit = zeiten_ ? (gedreht ? zeiten_.lesezeit : zeiten_.denkzeit) : 0;
  const [sichtbar, setSichtbar] = useState(() => typeof document === "undefined" || !document.hidden);
  useEffect(() => {
    const pruefen = () => setSichtbar(!document.hidden);
    document.addEventListener("visibilitychange", pruefen);
    return () => document.removeEventListener("visibilitychange", pruefen);
  }, []);
  useEffect(() => {
    clearTimeout(uhr.current);
    if (!selbstlauf || fertig || !karte || !sichtbar) return;
    uhr.current = setTimeout(() => {
      if (!gedreht) { vonSelbst.current = true; setGedreht(true); }
      else weiter();
    }, laufzeit);
    return () => clearTimeout(uhr.current);
  }, [selbstlauf, gedreht, stelle, fertig, karte, laufzeit, sichtbar]);

  const weiter = (laenge = wv.folge.length) => {
    setFortgesetzt(false);
    setGedreht(false);
    if (stelle + 1 >= laenge) setFertig(true);
    else setStelle(stelle + 1);
  };

  const zurueck = () => {
    setGedreht(false);
    setStelle((s) => Math.max(0, s - 1));
  };

  /* Bewertet: verbuchen, und die Sitzung entscheidet, ob und wann die Karte
     wiederkommt. Ohne Umdrehen gilt die Zeit bis zur Bewertung. */
  /* Die letzte Bewertung lässt sich zehn Sekunden lang zurücknehmen
     (8.12.2026, Wunsch des Nutzers) — ein Wisch geht schnell in die
     falsche Richtung. */
  const [letzte, setLetzte] = useState(null);
  useEffect(() => {
    if (!letzte) return;
    const t = setTimeout(() => setLetzte(null), 10000);
    return () => clearTimeout(t);
  }, [letzte]);

  /* `muehe`: nach oben gewischt, „gewusst, mit Mühe“ (10.12.2026, Wunsch
     des Nutzers). Zählt als gewusst (Übung, Note Schwer), kommt in dieser
     Runde nicht wieder und wird am Ende zum Wiederholen angeboten. */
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
    const verbucht = antwortVerbuchen(karte, aktiv, kann ? (muehe ? 1 : 2) : 0, { erinnerungszeit: ohneZeit ? null : zeitMs, modus: "karten" });
    setLetzte({ kann, muehe, vorher, verbucht });
    const wvWerte = werteFuer(massnahmeAktiv(einstellungen, "m5"));
    const jetzt = Date.now();
    /* Falsches kommt nach der Kartenzahl, oder früher, wenn seine Zeit um ist. */
    const sitzung = zeitlichVorziehen(antworten(wv, stelle, {
      richtig: kann, muehe, zeitMs, stapelMs, jetzt, referenzMs: referenz(zeiten.jeKarte.get(karte.id) || [], stapelMs),
    }, wvWerte).sitzung, stelle + 1, jetzt, wvWerte);
    setWv(sitzung);
    weiter(sitzung.folge.length);
  };

  const rueckgaengig = async () => {
    const l = letzte;
    if (!l) return;
    setLetzte(null);
    setSelbstlauf(false);
    wieder.current = { gemessen: l.vorher.gemessen, vonSelbst: l.vorher.vonSelbst };
    setWv(l.vorher.wv); setStelle(l.vorher.stelle); setUrteile(l.vorher.urteile);
    setGedreht(l.vorher.gedreht); setFertig(false);
    const v = await l.verbucht;
    if (v) await antwortZuruecknehmen(v);
  };
  useTastatur({ z: rueckgaengig, Z: rueckgaengig }, Boolean(letzte));

  useTastatur({
    " ": () => setGedreht((g) => !g),
    ArrowRight: () => weiter(),
    ArrowLeft: zurueck,
    ArrowUp: () => urteilen(true),
    ArrowDown: () => urteilen(false),
    m: () => urteilen(true, true),
    s: () => karte && karteAendern(karte.id, { starred: !karte.starred }),
    e: () => { if (karte && !probe) bearbeitenOeffnen(); },
    a: () => karte && sprich(gedreht ? seiten.antwort : seiten.frage,
      gedreht ? sprachen.antwort : sprachen.frage, einstellungen.sprechTempo),
  }, Boolean(karte) && !fertig);

  /* Wischen wie bei Quizlet: rechts „Weiß ich“, links „Noch üben“. */
  const wisch = useWischen({
    rechts: () => urteilen(true), links: () => urteilen(false), oben: () => urteilen(true, true),
    aktiv: Boolean(karte) && !fertig && !bearbeitet,
    schluessel: karte ? karte.id + ":" + stelle : null,
  });

  /* Die Sitzung wird gemerkt, sobald sich die letzte Bewertung nicht mehr
     zurücknehmen lässt — oder beim Verlassen —, sonst stünde sie nach einem
     Rückgängig doppelt da. */
  const merken = useRef(null);
  merken.current = fertig ? () => {
    const z = zusammenfassung(wv);
    if (z.ersteGesamt) sitzungMerken({ setId, modus: "karten", gesamt: z.ersteGesamt, richtig: z.ersteRichtig });
  } : null;
  const gemerkt = useRef(false);
  useEffect(() => {
    if (!fertig) { gemerkt.current = false; return; }
    if (letzte || gemerkt.current) return;
    gemerkt.current = true;
    merken.current?.();
  }, [fertig, letzte]);
  /* Sofort merken, wenn die Runde verlassen wird — beim Verlassen der Seite
     ebenso wie mit „Noch eine Runde“ in den zehn Sekunden. */
  const jetztMerken = () => {
    if (merken.current && !gemerkt.current) { gemerkt.current = true; merken.current(); }
  };
  useEffect(() => jetztMerken, []);

  const rueckLeiste = letzte && (
    <div className="rueckgaengig-leiste im-fluss" role="status">
      <span><strong>{letzte.muehe ? "Mit Mühe" : letzte.kann ? "Weiß ich" : "Noch üben"}</strong> verbucht</span>
      <Knopf art="klein" symbol="zurueckSetzen" onClick={rueckgaengig}>Rückgängig
        <span className="tastenhilfe nur-breit">Z</span></Knopf>
    </div>
  );

  /* Fehlerliste des Stapels über Tage (16.12.2026): letzte Antwort „Noch üben“. */
  const fehlerliste = useMemo(() => fehlerlisteStapel(reviews, setId).filter((id) => nachId.has(id)),
    [reviews, setId, nachId]);
  const fehlerlisteUeben = () => {
    jetztMerken(); setLetzte(null);
    setWv(sitzungBeginnen(fehlerliste)); setStelle(0); setGedreht(false); setFertig(false); setUrteile([]);
    setFortgesetzt(false);
  };

  if (!brauchbare.length) {
    return (
      <ModusRahmen titel="Karteikarten" symbol="stapel" aufSchliessen={aufSchliessen}>
        <Leer titel="Keine Karten zum Durchblättern"
          text={nurMarkierte ? ""
            : "Der Stapel braucht Karten mit Vorder- und Rückseite."}>
          <LeerKnoepfe setId={setId} nurMarkierte={nurMarkierte} aufAlle={() => setNurMarkierte(false)} />
        </Leer>
      </ModusRahmen>
    );
  }

  if (fertig) {
    const z = zusammenfassung(wv);
    const mittel = z.mittel[0];
    const offen = nichtGewusst(wv.verlauf).filter((id) => nachId.has(id));
    const muehsam = mitMuehe(wv.verlauf).filter((id) => nachId.has(id));
    /* Mehrmals falsch, zuletzt aber gewusst — die stehen in „offen“ nicht. */
    const wackelig = mehrmalsFalsch(wv.verlauf).filter((id) => nachId.has(id) && !offen.includes(id));
    const ueberTage = fehlerliste.filter((id) => !offen.includes(id));
    const nurDiese = (ids) => {
      jetztMerken(); setLetzte(null);
      setWv(sitzungBeginnen(ids)); setStelle(0); setGedreht(false); setFertig(false); setUrteile([]);
    };
    return (
      <ModusRahmen titel="Karteikarten" symbol="stapel" aufSchliessen={aufSchliessen}>
        {problemBearbeitet && (
          <KarteBearbeiten karte={problemBearbeitet} aufSchliessen={() => setProblemBearbeitet(null)} />
        )}
        <Ergebnis titel="Stapel durchgesehen" setId={setId}
          richtig={z.ersteRichtig} gesamt={z.ersteGesamt || reihe.length}
          aufNochmal={() => {
            jetztMerken(); setLetzte(null);
            setWv(neueSitzung()); setStelle(0); setGedreht(false); setFertig(false); setUrteile([]);
          }}
          aufWeiter={offen.length > 0 || muehsam.length > 0 || wackelig.length > 0 || ueberTage.length > 0
            ? <>
              {offen.length > 0 && (
                <Knopf art="gross" symbol="ziel" onClick={() => nurDiese(offen)}>
                  {offen.length === 1 ? "Die nicht gewusste noch einmal" : "Nur die " + offen.length + " nicht gewussten"}</Knopf>
              )}
              {muehsam.length > 0 && (
                <Knopf art="gross" symbol="zurueckSetzen" onClick={() => nurDiese(muehsam)}>
                  {muehsam.length === 1 ? "Die mit Mühe noch einmal" : "Die " + muehsam.length + " mit Mühe noch einmal"}</Knopf>
              )}
              {offen.length > 0 && muehsam.length > 0 && (
                <Knopf art="gross" onClick={() => nurDiese([...offen, ...muehsam])}>
                  Beide zusammen ({offen.length + muehsam.length})</Knopf>
              )}
              {wackelig.length > 0 && (
                <Knopf art="gross" onClick={() => nurDiese([...offen, ...wackelig])}>
                  {"Dazu die " + wackelig.length + " mehrmals falschen (" + (offen.length + wackelig.length) + ")"}</Knopf>
              )}
              {ueberTage.length > 0 && (
                <Knopf art="gross" symbol="ziel" onClick={() => nurDiese([...offen, ...ueberTage])}>
                  {"Fehlerliste des Stapels (" + (offen.length + ueberTage.length) + ")"}</Knopf>
              )}
            </>
            : null}>
          {rueckLeiste}
          <Bruecke modus="karten" richtig={z.ersteRichtig} gesamt={z.ersteGesamt || reihe.length}
            richtigIds={[...new Set(urteile.filter((u) => u.richtig).map((u) => u.schluessel))]} />
          <p className="klein matt oben-8">
            {anzahl(z.fehler, "Fehler", "Fehler")}
            {z.wiedervorlagen > 0 && " · " + anzahl(z.wiedervorlagen, "Wiedervorlage", "Wiedervorlagen")}
            {mittel && " · im Schnitt " + (mittel.ms / 1000).toFixed(1).replace(".", ",") + " s bis zum Umdrehen"}
          </p>
          {z.problem.length > 0 && (
            <div className="rueckmeldung schlecht oben-16" style={{ textAlign: "left" }}>
              <strong>{z.problem.length === 1 ? "Eine Problemkarte" : z.problem.length + " Problemkarten"}</strong>
              <div className="klein matt oben-4 unten-8">
                Viermal falsch in dieser Sitzung. Oft hilft es, sie umzuformulieren oder in zwei Karten
                zu teilen.
              </div>
              <div className="liste">
                {z.problem.map((id) => nachId.get(id)).filter(Boolean).map((k) => (
                  <button key={k.id} type="button" className="listenzeile" onClick={() => setProblemBearbeitet(k)}>
                    <span className="dehnen">{k.term}</span>
                    <Symbol name="stift" groesse={15} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </Ergebnis>
      </ModusRahmen>
    );
  }

  /* Die Folge wächst mit den Wiedervorlagen — der Balken und die Zahl
     rechnen mit der ganzen Folge, nicht nur mit dem Stapel. */
  /* Der Balken zeigt, was sitzt: „Weiß ich“ ganz, „Noch üben“ halb, je
     Karte nur ihr bester Stand (core/fortschritt.js). */
  const anteil = fortschrittAnteil(urteile, new Set(wv.folge.map((e) => e.id)).size);
  /* Für einen Zug kann die Karte fehlen: Wurde sie gelöscht oder hat sich die
     Auswahl geändert, rechnet dieser Durchlauf noch mit der alten Folge,
     bevor der Neubeginn oben greift. Dann nichts zeigen statt abstürzen. */
  if (!karte) return null;
  const offeneWieder = wv.folge.slice(stelle + 1).filter((e) => e.grund !== "erst").length;
  // Karten, nicht Versuche: je Karte zählt ihre letzte Antwort.
  const stand = standJeKarte(wv.verlauf);

  return (
    <ModusRahmen titel="Karteikarten" symbol="stapel" aufSchliessen={aufSchliessen} anteil={anteil}
      rechts={<>
        <SymbolKnopf symbol={selbstlauf ? "uhr" : "weiter"} art={selbstlauf ? "klein voll" : "leer klein"}
          titel={selbstlauf ? "Selbstlauf beenden" : "Von allein weiterblättern"}
          onClick={() => setSelbstlauf((x) => !x)} />
        <SymbolKnopf symbol="mischen" art={gemischt ? "klein voll" : "leer klein"}
          titel="Mischen" onClick={() => { setGemischt((x) => !x); setStelle(0); setGedreht(false); }} />
        {/* Was noch kommt, mit dieser Karte (Wunsch des Nutzers: die Zahl
            soll nur abnehmen). „3 / 20“ wuchs mit jeder Wiedervorlage auf
            „4 / 21“. Jede Bewertung rückt eine Stelle weiter und hängt
            höchstens eine Wiedervorlage an — so bleibt die Zahl gleich oder
            sinkt, nie steigt sie. */}
        <span className="klein matt mono"
          title={offeneWieder ? anzahl(offeneWieder, "Wiedervorlage folgt", "Wiedervorlagen folgen") : undefined}>
          noch {wv.folge.length - stelle}
        </span>
        {/* Abfragerichtung und „Nur Markierte“ stehen im Menü (17.12.2026),
            damit der Kopf nur Schließen, Fortschritt und Zähler trägt. */}
        <ModusMenue kuerzel={KARTEN_KUERZEL}>
          {RICHTUNGEN(derStapel).map(([w, name]) => (
            <MenuePunkt key={w} symbol={richtung === w ? "haken" : "leer"}
              onClick={() => { setRichtung(w); setGedreht(false); }}>
              {"Abfrage: " + (w === "beide" ? "Zufällig je Karte" : name)}</MenuePunkt>
          ))}
          <MenuePunkt symbol={nurMarkierte ? "haken" : "stern"}
            onClick={() => { setNurMarkierte(!nurMarkierte); setStelle(0); setGedreht(false); }}>
            {nurMarkierte ? "Alle Karten zeigen" : "Nur Markierte"}</MenuePunkt>
          {fehlerliste.length > 0 && (
            <MenuePunkt symbol="ziel" onClick={fehlerlisteUeben}>
              {"Fehlerliste üben (" + fehlerliste.length + ")"}</MenuePunkt>
          )}
          <MenuePunkt symbol="frage" onClick={() => gehe("/hilfe/karteikarten")}>
            Wie funktionieren die Karteikarten?</MenuePunkt>
        </ModusMenue>
      </>}>
      {fortgesetzt && (
        <div className="reihe klein matt unten-8" style={{ gap: "var(--a-2)", justifyContent: "center", flexWrap: "wrap" }}>
          <span>Fortgesetzt, wo du heute aufgehört hast.</span>
          <button type="button" className="pfad-verweis" onClick={() => {
            setWv(neueSitzung()); setStelle(0); setUrteile([]); setGedreht(false); setFertig(false); setFortgesetzt(false);
          }}>Neu beginnen</button>
        </div>
      )}
      {bearbeitet && karte && (
        <KarteBearbeiten karte={karte} aufSchliessen={() => setBearbeitet(false)} />
      )}


      {selbstlauf && (
        <div className="selbstlauf-zeile unten-8" role="radiogroup" aria-label="Tempo des Selbstlaufs">
          <span className="klein matt">Selbstlauf</span>
          {Object.entries(TEMPI).map(([k, t]) => (
            <button key={k} type="button" role="radio" aria-checked={tempo === k}
              className={"knopf klein" + (tempo === k ? " gewaehlt" : "")} onClick={() => setTempo(k)}>{t.name}</button>
          ))}
          <span className="klein blass mono" title={gedreht ? "bis zur nächsten Karte" : "bis zum Aufdecken"}>
            {(laufzeit / 1000).toFixed(1).replace(".", ",")} s
          </span>
        </div>
      )}
      {/* Die verbleibende Zeit: ein Balken, der sich leert. Über der Karte,
          nicht auf ihr — die Karte dreht sich beim Aufdecken um die
          Querachse. Je Phase und Karte neu aufgebaut, damit er von vorn
          beginnt; ist die Seite verborgen, steht er. */}
      {selbstlauf && (
        <div className={"selbstlauf-uhr unten-8" + (gedreht ? " lesen" : "") + (sichtbar ? "" : " steht")} aria-hidden="true">
          <i key={stelle + (gedreht ? "l" : "d") + laufzeit} style={{ animationDuration: laufzeit + "ms" }} />
        </div>
      )}
      <div className="karten-buehne" ref={wisch.ref} {...wisch.griffe}>
        <div className="karte-wisch" ref={wisch.karte}>
        <div className="wisch-marke gut" aria-hidden="true">Weiß ich</div>
        <div className="wisch-marke ueben" aria-hidden="true">Noch üben</div>
        <div className="wisch-marke muehe" aria-hidden="true">Mit Mühe</div>
        {/* Je Karte neu aufgebaut: Sonst dreht sich die Karte beim Weiterblättern
            sichtbar zurück, und für einen Augenblick steht die Antwort der
            nächsten Karte auf ihrer Rückseite. */}
        <div key={karte.id + ":" + stelle} className={"karte-gross" + (gedreht ? " gedreht" : "")}
          onClick={() => setGedreht((g) => !g)}>
          <div className="karte-seite">
            {eintrag?.grund !== "erst" && (
              <span className="wieder-marke" title={eintrag.grund === "falsch"
                ? "Kommt wieder, weil sie eben falsch war" : "Kommt zur Festigung noch einmal"}>
                <Symbol name="zurueckSetzen" groesse={13} />
                {eintrag.grund === "falsch" ? "noch einmal" : "zur Festigung"}
              </span>
            )}
            <div className="karte-ecke">{aktiv === "dt"
              ? (derStapel.defLabel || "Rückseite") : (derStapel.termLabel || "Vorderseite")}</div>
            <Seite text={seiten.frage} bild={seiten.frageBild} sprache={sprachen.frage}
              klasse="karte-text" />
            {gedreht === false && <Hinweis text={karte.hint} />}
            <div className="karte-werkzeuge">
              <SymbolKnopf symbol="stift" titel="Karte bearbeiten (E)" onClick={bearbeitenOeffnen} />
              <Stern an={karte.starred} aufKlick={() => karteAendern(karte.id, { starred: !karte.starred })} />
            </div>
          </div>
          <div className="karte-seite rueck">
            <div className="karte-ecke">{aktiv === "dt"
              ? (derStapel.termLabel || "Vorderseite") : (derStapel.defLabel || "Rückseite")}</div>
            {/* Trägt das Fragebild Masken, zeigt die Rückseite es offen (loesungsBild). */}
            <Seite text={seiten.antwort} bild={loesungsBild(seiten, maskenV)} aufgedeckt sprache={sprachen.antwort}
              klasse="karte-text" />
            {/* Der Stern auch hier: Ob eine Karte markiert gehört, merkt man
                oft erst beim Blick auf die Antwort. */}
            <div className="karte-werkzeuge">
              <SymbolKnopf symbol="stift" titel="Karte bearbeiten (E)" onClick={bearbeitenOeffnen} />
              <Stern an={karte.starred} aufKlick={() => karteAendern(karte.id, { starred: !karte.starred })} />
            </div>
            {/* Die Rueckseite ist aufgedeckt — hier darf gesprochen werden. */}
            <Tonaufnahme knapp
              cardId={karte.id}
              seite={seitenFuerRichtung(aktiv).loesung}
              autoAbspielen={gedreht && einstellungen.eigeneStimmeAutomatisch} />
          </div>
        </div>
        </div>
      </div>

      <div className="karten-leiste">
        <SymbolKnopf symbol="pfeilLinks" titel="Zurück" art="leer" groesse={22}
          onClick={zurueck} disabled={stelle === 0} />
        <Knopf art="klein" onClick={() => urteilen(false)}>
          <Symbol name="zurueckSetzen" groesse={16} /> Noch üben
        </Knopf>
        <Knopf art="klein voll" onClick={() => urteilen(true)}>
          <Symbol name="haken" groesse={16} /> Weiß ich
        </Knopf>
        <SymbolKnopf symbol="pfeilRechts" titel="Weiter" art="leer" groesse={22}
          onClick={() => weiter()} />
      </div>

      {rueckLeiste}
      <p className="klein blass" style={{ textAlign: "center", marginTop: "var(--a-4)" }}>
        {stand.richtig} richtig ·
        {" " + stand.falsch} falsch
        {offeneWieder > 0 && " · " + anzahl(offeneWieder, "kommt noch einmal", "kommen noch einmal")}
      </p>
    </ModusRahmen>
  );
}
