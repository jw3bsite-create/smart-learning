/*
 * Abrufen — der Modus, der über Termine entscheidet.
 *
 * Der Ablauf ist verbindlich und in dieser Reihenfolge festgelegt:
 *
 *   Frage sehen → sich selbst einschätzen → Antwort tippen → aufdecken → bewerten
 *
 * Die Selbsteinschätzung vor dem Aufdecken ist der Kern. Sie kostet eine
 * Sekunde und liefert die einzige Zahl, die zeigt, ob man sich selbst traut:
 * Wie oft war „sicher" tatsächlich richtig? Wer sie überspringt, lernt weiter
 * mit dem Gefühl statt mit dem Befund.
 *
 * Die Bewertung wird nicht aus dem Tippergebnis abgeleitet. Stimmt die Antwort
 * Zeichen für Zeichen (nach Normalisierung), sagt die App das — die Note wählt
 * trotzdem der Mensch. Bei Abweichung stehen eigene Antwort und Lösung
 * nebeneinander, und die Entscheidung liegt ganz beim Nutzer. Genau diese
 * Entscheidung ist der metakognitive Akt; sie darf nicht wegautomatisiert
 * werden.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDaten, useMaskenVerzeichnis } from "../core/store.jsx";
import { gleichwertig } from "../core/text.js";
import { fortschrittAnteil } from "../core/fortschritt.js";
import { clozeTeile, kartenArt, richtungName, schritteVon, schrittBilanz } from "../core/model.js";
import {
  NOTEN, NOTEN_NAMEN, KONFIDENZ, vorschau, abstandLang, neuerZustand, istNeu,
} from "../core/fsrs.js";
import {
  baueSitzung, baueCramSitzung, baueStapelGanz, baueWeitere, weitereZaehlung, heuteAnstehend,
  wirksameRetention, tageBisPruefung, CRAM_AB_TAGEN, aufgabeAusSchluessel, faelligJeTag, zustaendeImPlan,
} from "../core/warteschlange.js";
import { sanfterRahmen, rundenFazit, fazitInWorten } from "../core/flow.js";
import { kalibrierung, kalibrierungInWorten } from "../core/kalibrierung.js";
import { sprich } from "../core/speech.js";
import { seitenFuerRichtung } from "../core/ton.js";
import Tonaufnahme from "../ui/Tonaufnahme.jsx";
import { anzahl } from "../core/util.js";
import {
  sitzungBeginnen, antworten, zusammenfassung, zeitenAusVerlauf, stapelMedian, referenz, kappen, ersterVersuch,
} from "../core/wiedervorlage.js";
import { useStoppuhr } from "../ui/stoppuhr.js";
import { uebernehmen, uebergabeErledigt } from "../ui/uebergang.js";
import { rundeSchnappschuss, rundeGilt, rundeWiederherstellen, offeneKarte } from "../core/runde.js";
import { rundeLaden, rundeSpeichern, rundeLoeschen } from "../ui/runde.js";
import { maskenAntwort } from "../core/masken.js";
import { ANTWORTFELD, NOTEN_SINN, useUntereinander, useTippSchutz, erstesMal, useBreit } from "../ui/bedienung.js";
import { ganzesFach, stapelDerKlausur, gewichtNachKlausur, klausurHoechst } from "../core/klausuren.js";
import { aktiv } from "../core/massnahmen.js";
import { vorgezogen } from "../core/bruecke.js";
import { werteFuer, istProblemkarte, zeitlichVorziehen } from "../core/wiedervorlage.js";
import { startPhase, nachTippen, nachKonfidenz, erinnerungVorbei, hinweisFrei, HINWEIS_NACH_MS, eingabeWiederOffen } from "../core/ablauf.js";
import { notizSetzen, notizFuer } from "../core/schrittnotiz.js";
import { kernpunkte as kernpunkteVon, ohneKernpunkte, vorbelegung, leichtErlaubt, kernpunktDaten } from "../core/kernpunkte.js";
import { abrufStapel, OBEN } from "../core/fachordner.js";
import { gehe } from "../ui/wege.js";
import { stapelGeoeffnet, stapelStelle } from "../ui/zuletzt.js";
import {
  Knopf, SymbolKnopf, Symbol, Bild, Stern, Leer, useTastatur, useMerker, HilfeLink, Dialog, MenuePunkt,
} from "../ui/basis.jsx";
import { ModusRahmen, ModusMenue } from "./gemeinsam.jsx";
import KarteBearbeiten from "../ui/KarteBearbeiten.jsx";
import { bestaetigen } from "../ui/Rueckfragen.jsx";
import Formel from "../ui/Formel.jsx";
import Zeichenleiste from "../ui/Zeichenleiste.jsx";
import { tippfeld } from "../ui/tastatur.js";
import { hatFormel } from "../core/formel.js";

/* ------------------------------ Rundengröße ----------------------------- */

/**
 * Wie viele Karten eine Runde hat (seit dem 25. November 2026, jedes Mal
 * gefragt). Gezählt werden verschiedene Aufgaben; Wiedervorlagen kommen
 * obendrauf. „Frei“ nimmt alles, was ansteht, und fragt am Ende, ob es mit
 * anderen Karten weitergehen soll.
 */
export const GROESSEN = [
  { id: "klein", name: "Klein", zahl: 5 },
  { id: "mittel", name: "Mittel", zahl: 10 },
  { id: "gross", name: "Groß", zahl: 20 },
  { id: "frei", name: "Frei", zahl: Infinity },
];
const umfangVon = (id) => {
  const z = (GROESSEN.find((g) => g.id === id) || GROESSEN[1]).zahl;
  return Number.isFinite(z) ? z : 100000;
};

const ENDE_SPERRE = 700;  // ms nach Rundenende, ehe Tasten die nächste starten
/* Innehalten bei „sicher, aber falsch“ (f8): so lange steht die Lösung allein. */
const INNEHALTEN_MS = 1500;

/* Die Übersicht hinter „···“ → Tastenkürzel und der Taste „?“ (8.12.2026).
   Muss zu den `useTastatur` unten passen. */
const ABRUF_KUERZEL = [
  [["↵"], "Antwort fertig, aufdecken; aufgedeckt: die vorgeschlagene Bewertung"],
  [["Leertaste"], "Aufdecken, solange noch nichts geschrieben ist"],
  [["1", "2", "3"], "Einschätzen: sicher, unsicher, keine Ahnung (beim Schreiben mit Alt)"],
  [["1", "2", "3", "4"], "Aufgedeckt: Nochmal, Schwer, Gut, Leicht"],
  [["⌫"], "Bei der Einschätzung: zurück zur Antwort und weiterschreiben"],
  [["Z"], "Die letzte Bewertung zurücknehmen (zehn Sekunden lang)"],
  [["E"], "Aufgedeckt: die Karte bearbeiten"],
  [["S"], "Die Karte markieren"],
  [["?"], "Diese Übersicht"],
];

/**
 * Wenn alles Fällige durch ist: weitermachen? Der Nutzer entscheidet nur,
 * ob, nicht welche Karten — die nimmt der Plan (core/warteschlange.js,
 * `baueWeitere`).
 */
function WeiterFrage({ zahlen, aufWeiter }) {
  if (!zahlen.neu && !zahlen.vorziehen) return null;
  return (
    <div className="weiter-frage">
      <div className="matt unten-12">Alles Fällige ist durch. Mit anderen Karten weitermachen?</div>
      <div className="reihe" style={{ justifyContent: "center", flexWrap: "wrap", gap: "var(--a-2)" }}>
        {zahlen.neu > 0 && (
          <Knopf art="voll" symbol="plus" onClick={() => aufWeiter("neu")}>
            {Math.min(10, zahlen.neu)} neue Karten
          </Knopf>
        )}
        {zahlen.vorziehen > 0 && (
          <Knopf symbol="uhr" onClick={() => aufWeiter("vorziehen")}>
            {Math.min(10, zahlen.vorziehen)} vorziehen
          </Knopf>
        )}
      </div>
      {zahlen.vorziehen > 0 && (
        <div className="klein blass oben-8">Vorgezogene Karten zählen als Übung und verschieben keinen Termin.</div>
      )}
    </div>
  );
}

/* ------------------------- Was gefragt, was gesucht --------------------- */

/**
 * Zerlegt eine Aufgabe in Frageseite und Lösung — je nach Kartenart und
 * Abfragerichtung.
 */
function aufgabeTeile(karte, richtung) {
  const art = kartenArt(karte);

  /* Mehrschritt: der Rechenweg wird Schritt für Schritt abgefragt. Eine
     Bewertung gibt es trotzdem nur einmal, am Ende — es ist eine Karte. */
  if (art === "mehrschritt") {
    const schritte = schritteVon(karte);
    return {
      art: "mehrschritt", schritte,
      frage: karte.term, frageBild: karte.termImage,
      loesung: schritte.map((s) => s.antwort).join("\n"),
    };
  }

  if (art === "cloze" && richtung.startsWith("c")) {
    const nummer = Number(richtung.slice(1)) || 1;
    const stuecke = clozeTeile(karte.term);
    const gesucht = stuecke.find((s) => s.art === "luecke" && s.nummer === nummer);
    return {
      art: "cloze", stuecke, luecke: nummer,
      frageBild: karte.termImage,
      loesung: gesucht ? gesucht.text : "",
      zusatz: karte.definition,          // Erläuterung auf der Rückseite
    };
  }

  if (richtung === "dt") {
    return { art, frage: karte.definition, frageBild: karte.defImage,
      loesung: karte.term, loesungBild: karte.termImage };
  }
  return { art, frage: karte.term, frageBild: karte.termImage,
    loesung: karte.definition, loesungBild: karte.defImage };
}

/** Lückentext anzeigen — die gesuchte Lücke verdeckt, die übrigen offen. */
function ClozeText({ stuecke, luecke, aufgedeckt, eingabe }) {
  return (
    <div className="frage-text lang" style={{ lineHeight: 1.9 }}>
      {stuecke.map((s, i) => {
        /* Auch der Text um die Lücke läuft durch Formel (Regel 34). */
        if (s.art === "text") return <span key={i}><Formel text={s.text} /></span>;
        if (s.nummer !== luecke)
          return <span key={i} style={{ opacity: 0.75 }}><Formel text={s.text} /></span>;
        return (
          <span key={i} style={{
            borderBottom: "2px solid var(--akzent)",
            padding: "0 var(--a-2)", margin: "0 2px",
            color: aufgedeckt ? "var(--gruen)" : "var(--schrift-blass)",
            fontWeight: aufgedeckt ? 600 : 400,
          }}>
            {aufgedeckt ? <Formel text={s.text} /> : (eingabe ? <Formel text={eingabe} /> : "…")}
          </span>
        );
      })}
    </div>
  );
}

/* Knopf, der die Zeichenleiste unter dem Antwortfeld auf- und zuklappt. */
function ZeichenSchalter({ an, setzen }) {
  return (
    <Knopf art={"klein" + (an ? " voll" : "")} symbol="sigma" aria-pressed={an}
      title="Mathematische Zeichen und Formeln"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => setzen(!an)}>
      Zeichen
    </Knopf>
  );
}

/* Steht eine Formel in der Antwort, sieht man sie gleich gesetzt — im
   Eingabefeld selbst stünde nur ihr Quelltext. */
function Antwortvorschau({ eingabe }) {
  if (!hatFormel(eingabe)) return null;
  return (
    <div className="formel-vorschau oben-8">
      <span className="klein blass">So sieht deine Antwort aus: </span>
      <Formel text={eingabe} />
    </div>
  );
}

/* --------------------------------- Modus -------------------------------- */

export default function Abrufen({
  fachId = null, ordnerAuswahl = null, stapelAuswahl = null, startSchluessel = null, startKonfidenz = null,
  brueckeSchluessel = null, ganzerStapel = false,
  alleFaecher = false, aufSchliessen,
}) {
  const daten = useDaten();
  /* Das Abrufen eines einzelnen Stapels zählt als geöffnet (ui/zuletzt.js). */
  useEffect(() => {
    if (stapelAuswahl?.length === 1 && !daten.probe) stapelGeoeffnet(stapelAuswahl[0]);
  }, [stapelAuswahl?.[0]]);
  const {
    karten, zustaende, stapelVon: alleStapelVon, faecher, fachVon, einstellungen,
    abrufVerbuchen, abrufZuruecknehmen, karteAendern, sitzungMerken, stapel, ordner, reviews, erklaerungAnlegen,
    probe,       // Probelauf aus dem Papierkorb: nichts wird gespeichert
    offen,       // was heute ansteht, mit Tagesportion (f7)
  } = daten;

  /* Nur bestimmte Ordner des Fachs (core/fachordner.js): Der Sitzungsbau
     sieht dann nur deren Stapel. Die übrigen fälligen Karten bleiben fällig. */
  /* Oder nur bestimmte Stapel (vom Nutzer entschieden am 19. November 2026). */
  const auswahlSchluessel = (ordnerAuswahl || []).join(",") + "|" + (stapelAuswahl || []).join(",")
    + (brueckeSchluessel ? "|bruecke:" + brueckeSchluessel.join(",") : "")
    + (ganzerStapel ? "|ganz" : "");

  /*
   * Die laufende Runde lebt nicht nur auf dem Bildschirm (core/runde.js,
   * UX-Bericht 27.11.2026): Gibt es für genau diesen Ort eine gespeicherte
   * von heute, geht es dort weiter — nach Zurück, Reiterwechsel, Neuladen.
   * Ein Einstieg mit einer bestimmten Karte (Startseite, Stapel) beginnt
   * immer eine neue.
   */
  const rundenBasis = (fachId || "") + "|" + (alleFaecher ? "alle" : "") + "|" + auswahlSchluessel;
  const rundenWeg = "/abrufen" + (alleFaecher ? "/alle" : fachId ? "/" + fachId
    + (ordnerAuswahl ? "/ordner/" + ordnerAuswahl.join(",") : stapelAuswahl ? "/stapel/" + stapelAuswahl.join(",") : "")
    : "")
    // Die Brücke (M4) setzt dort fort, wo sie begann — mit denselben Karten.
    + (brueckeSchluessel ? "/bruecke/" + brueckeSchluessel.map(encodeURIComponent).join(",") : "")
    + (ganzerStapel ? "/ganz" : "");
  const [{ vorher, alt }] = useState(() => {
    const gespeichert = probe || startSchluessel || brueckeSchluessel ? null : rundeLaden(rundenBasis);
    /* Von einem früheren Tag (`alt`): erst die offene Karte, dann der heutige
       Plan (offeneKarte in core/runde.js). */
    return rundeGilt(gespeichert, { basis: rundenBasis }) ? { vorher: gespeichert, alt: null }
      : { vorher: null, alt: gespeichert };
  });
  const rundenId = useRef(vorher?.id || null);
  const erlaubt = useMemo(() => {
    if (stapelAuswahl && fachId) return new Set(stapelAuswahl);
    return ordnerAuswahl && fachId ? abrufStapel(stapel, ordner, fachId, ordnerAuswahl) : null;
  }, [stapel, ordner, fachId, auswahlSchluessel]);
  const stapelVon = useCallback((id) => (!erlaubt || erlaubt.has(id) ? alleStapelVon(id) : null),
    [erlaubt, alleStapelVon]);
  const auswahlName = stapelAuswahl
    ? (() => {
      const namen = stapelAuswahl.map((id) => stapel.find((x) => x.id === id)?.title).filter(Boolean);
      return namen.length > 2 ? namen.slice(0, 2).join(", ") + " und " + (namen.length - 2) + " weitere"
        : namen.join(", ");
    })()
    : ordnerAuswahl
      ? ordnerAuswahl.map((id) => (id === OBEN ? "ohne Ordner" : ordner.find((o) => o.id === id)?.name))
        .filter(Boolean).join(", ")
      : "";

  const fach = fachId ? fachVon(fachId) : null;
  /* Der Stern liest die Karte, wie sie jetzt im Bestand steht — nicht die
     Kopie, die beim Bau der Runde entstand. Sonst blieb er nach dem
     Antippen leer, obwohl die Markierung längst gespeichert war. */
  const markiert = (k) => Boolean((karten.find((x) => x.id === k.id) || k).starred);
  const [sitzung, setSitzung] = useState(null);
  const [stelle, setStelle] = useState(0);
  /* Einschätzung nach dem Antworten (M2, core/ablauf.js). */
  const danach = aktiv(einstellungen, "m2");
  const anfang = (a) => startPhase({ danach, wiederholung: a?.wiederholung });
  const [phase, setPhase] = useState(() => startPhase({ danach }));   // konfidenz | tippen | aufgedeckt
  const [konfidenz, setKonfidenz] = useState(null);
  const [eingabe, setEingabe] = useState("");
  // Antworten über den Bildmasken, je Karte (gilt nur für ihren Schlüssel).
  const [maskenText, setMaskenText] = useState({ schluessel: null, werte: {} });
  const maskenVerzeichnis = useMaskenVerzeichnis();
  // Hinweis der Karte (erst nach HINWEIS_NACH_MS sichtbarer Zeit), je
  // Erscheinen einer Karte: Schlüssel und Stelle, sonst stünde er bei der
  // Wiedervorlage derselben Karte gleich wieder offen da.
  const [hinweis, setHinweis] = useState({ wo: null, sichtbarMs: 0, offen: false });
  /* Abgehakte Kernpunkte (M1). Früh angelegt: Der Schnappschuss der Runde
     liest sie in seinen Abhängigkeiten — weiter unten stand sie zu spät, und
     das Abrufen stürzte beim Öffnen ab (TDZ, 1.12.2026). */
  const [haken, setHaken] = useState([]);
  const hakenWieder = useRef(null);
  const [ergebnisse, setErgebnisse] = useState([]);
  const [fertig, setFertig] = useState(false);
  // Verschachteln: mehrere Fächer in einer Sitzung, Herkunft verborgen (§3.5).
  const [gewaehlteFaecher, setGewaehlteFaecher] = useMerker("interleaving:faecher", []);
  const [herkunftVerbergen, setHerkunftVerbergen] = useMerker("interleaving:verbergen", true);
  /* „alle“ (von der Startseite): alle Fächer, ohne die Fächerwahl davor. */
  const [gestartet, setGestartet] = useState(Boolean(fachId) || alleFaecher || Boolean(vorher));
  const faecherAuswahl = fachId || alleFaecher ? null : gewaehlteFaecher;
  // Mehrschritt-Karten: welcher Schritt ist dran, und wie lief es bisher?
  const [schrittNr, setSchrittNr] = useState(0);
  const [schrittErgebnisse, setSchrittErgebnisse] = useState([]);
  const feld = useRef(null);
  // Zeichenleiste unter dem Antwortfeld: bleibt offen, wenn man sie einmal braucht.
  const [zeichen, setZeichen] = useMerker("abrufZeichen", false);
  const beginn = useRef(Date.now());
  /* Eine Bewertung je Karte. Ein Doppeltipp oder eine gehaltene Taste
     bewertete sonst dieselbe Karte zweimal, und ihr Abstand sprang doppelt. */
  const bewertet = useRef(false);
  /* Die letzte Bewertung, solange sie sich zurücknehmen lässt (zehn
     Sekunden). Nach dem Zurücknehmen zählt die ursprüngliche Antwortzeit —
     sonst hielte die App die zweite Bewertung für Durchklicken. */
  const [letzte, setLetzte] = useState(null);
  const alteAntwortzeit = useRef(null);
  /* Innehalten nach „sicher, aber falsch“ (f8): { note, ab } — die Note ist
     gewählt, verbucht wird erst mit „Weiter“. So bleibt nichts halb gebucht,
     wenn die Seite dazwischen neu lädt. */
  const [innehalten, setInnehalten] = useState(null);
  const [, setInnehaltenUhr] = useState(0);
  useEffect(() => {
    if (!innehalten) return undefined;
    const t = setTimeout(() => setInnehaltenUhr((n) => n + 1), Math.max(0, innehalten.ab - Date.now()) + 20);
    return () => clearTimeout(t);
  }, [innehalten]);
  /* „Bewertungen dieser Runde“ (UX-Bericht, 27.11.2026): jede Bewertung bis
     zum Rundenende änderbar, nicht nur die letzte zehn Sekunden lang. */
  const [bewertungenOffen, setBewertungenOffen] = useState(false);
  /*
   * Die Knopfzone wird gemessen, nicht geschätzt: Der Platzhalter am
   * Seitenende ist genau so hoch wie sie — mit oder ohne Rückgängig-Leiste.
   * Vorher war er fest auf vier Zeilen bemessen; dann verschwand Inhalt
   * unter der Zone, oder man konnte ins Leere scrollen (Nutzer, 28.11.2026).
   */
  const [zonenHoehe, setZonenHoehe] = useState(0);
  const zonenBeobachter = useRef(null);
  const zoneEl = useRef(null);
  const zoneMessen = useCallback((el) => {
    zoneEl.current = el;
    zonenBeobachter.current?.disconnect();
    if (!el) return;
    const messen = () => setZonenHoehe(el.offsetHeight);
    messen();
    if (window.ResizeObserver) {
      zonenBeobachter.current = new ResizeObserver(messen);
      zonenBeobachter.current.observe(el);
    }
  }, []);
  /*
   * Schreibt man am Handy in ein Feld, steht die Zone im Fluss direkt unter
   * ihm (`.ueber-tastatur`), sonst fest am unteren Rand.
   *
   * Entschieden wird **am Fokus, nicht an der Tastatur** (15.12.2026, zwei
   * Bildschirmvideos: „nicht flüssig, das Logo zieht sich nach oben und
   * unten“). Vorher hing es an der Größe des sichtbaren Ausschnitts: Während
   * die Tastatur hochfuhr, wechselte die Zone mitten in Safaris eigenem
   * Rollen von fest zu im Fluss, die Seite wurde kürzer, Safari rollte neu;
   * dazu schob die App den Kopf der Bewegung hinterher (`--vv-oben`) und
   * rollte selbst nach — alles einen Takt zu spät. Jetzt steht der Aufbau
   * schon, bevor die Tastatur kommt (beim Fokus, auch wenn das Abrufen ihn
   * selbst setzt), und beim Öffnen ändert sich nichts mehr: Safari rollt
   * allein, Kopf und Zone gehen mit dem Inhalt. Nie wieder auf
   * `visualViewport` hin etwas verschieben (Regel 188).
   */
  const [tastatur, setTastatur] = useState(false);
  const tastaturPruefen = useCallback(() => {
    if (!window.matchMedia?.("(pointer: coarse)").matches) return;
    const el = document.activeElement;
    /* Ein Tipp auf einen Knopf der Zone holt den Fokus in die Zone. Dann
       nichts umstellen: Sonst spränge die Zone unter dem Finger weg, und der
       Tipp träfe ins Leere (Oberflächentest, „Rückgängig“). */
    if (el && zoneEl.current?.contains(el)) return;
    setTastatur(Boolean(tippfeld(el)));
  }, []);
  useEffect(() => {
    if (!window.matchMedia?.("(pointer: coarse)").matches) return undefined;
    let t = null;
    const pruefen = () => { clearTimeout(t); tastaturPruefen(); };
    // Beim Wechsel von Feld zu Feld (Masken, Schritte) kommt erst focusout:
    // kurz warten, sonst spränge die Zone dazwischen nach unten.
    const spaeter = () => { clearTimeout(t); t = setTimeout(pruefen, 120); };
    document.addEventListener("focusin", pruefen);
    document.addEventListener("focusout", spaeter);
    pruefen();
    return () => {
      clearTimeout(t);
      document.removeEventListener("focusin", pruefen);
      document.removeEventListener("focusout", spaeter);
    };
  }, [tastaturPruefen]);
  /* Nach jedem Schritt (Einschätzung, Aufdecken, nächste Karte) neu
     entscheiden: Steht der Fokus dann auf einem Knopf der Zone, geht sie
     zurück an den unteren Rand — für die Bewertung mit dem Daumen. Das ist
     eine Folge des Tipps, nicht ein Sprung währenddessen. */
  useEffect(() => {
    if (!window.matchMedia?.("(pointer: coarse)").matches) return;
    const el = document.activeElement;
    const schreibt = Boolean(tippfeld(el) && !zoneEl.current?.contains(el));
    // Beim Rechenweg geht es nach „Nächster Schritt“ gleich ins nächste Feld:
    // solange getippt wird, nicht erst hinunter- und wieder hinaufspringen.
    if (phase === "tippen" && !schreibt) return;
    setTastatur(schreibt);
  }, [phase, stelle, schrittNr]);
  /* Nach dem Aufdecken die Lösung über die Zone holen: Vier Bewertungen
     übereinander sind höher als „Aufdecken“, die Lösung läge sonst halb
     darunter. Nur so weit, dass oben die Frage nicht unter dem Kopf
     verschwindet. Erst wenn der Platzhalter nachgemessen ist (Zeitgeber). */
  useEffect(() => {
    if (phase !== "aufgedeckt") return undefined;
    const t = setTimeout(() => {
      const block = document.querySelector(".rueckmeldung");
      const zone = document.querySelector(".knopf-zone:not(.versteckt)");
      const kopf = document.querySelector(".modus-oben");
      if (!block || !zone) return;
      const b = block.getBoundingClientRect();
      const fehlt = b.bottom + 12 - zone.getBoundingClientRect().top;
      const luft = b.top - (kopf ? kopf.getBoundingClientRect().bottom : 0) - 12;
      const weg = Math.min(fehlt, luft);
      if (weg > 4) {
        const ruhig = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        window.scrollBy({ top: weg, behavior: ruhig ? "auto" : "smooth" });
      }
    }, 60);
    return () => clearTimeout(t);
  }, [phase, stelle]);
  const [aendert, setAendert] = useState(false);
  useEffect(() => {
    if (!letzte) return undefined;
    const t = setTimeout(() => setLetzte(null), letzte.hinweis ? 16000 : 10000);
    return () => clearTimeout(t);
  }, [letzte]);

  const faecherVon = useCallback(() => faecher, [faecher]);

  /* Endspurt: in den letzten Tagen vor dem Termin lässt sich der ganze Stoff
     durchgehen, ohne dass es den Plan verstellt. */
  const [cram, setCram] = useState(Boolean(vorher?.cram));
  const [vorgabeGroesse, setVorgabeGroesse] = useMerker("abrufGroesse", "mittel");
  /* Aus dem Stapel mit schon gewählter Einschätzung: keine Größenwahl
     dazwischen, die zuletzt gewählte gilt. */
  /* Aus der kleinen Kachel kommt ihre Menge mit — sie gilt für diese Runde,
     die gemerkte Vorgabe bleibt. */
  const [groesse, setGroesse] = useState(() => (vorher ? vorher.groesse || (vorher.cram ? null : vorgabeGroesse)
    : startSchluessel ? uebernehmen(startSchluessel)?.groesse || vorgabeGroesse
      : brueckeSchluessel || ganzerStapel ? "frei" : vorgabeGroesse));
  /* Frage zuerst (Flow-Recherche, 15.12.2026): Die Runde beginnt sofort mit
     der zuletzt gewählten Größe; geändert wird sie im „···“ (vor der ersten
     Antwort gilt sie gleich, danach für die nächste Runde). Vorher stand die
     Wahl jedes Mal vor der ersten Frage. */
  /* Vorsprung aus dem Lernsnack (Flow-Recherche): Was dort in dieser Folge
     schon beantwortet wurde, zählt in der Runde als geschafft — echt
     abgerufen, nicht geschenkt. Die Runde ist um so viel kürzer. */
  const [vorsprung, setVorsprung] = useState(() => (vorher ? vorher.vorsprung || 0
    : startSchluessel ? Math.max(0, Math.min(Number(uebernehmen(startSchluessel)?.vorsprung) || 0,
      umfangVon(uebernehmen(startSchluessel)?.groesse || vorgabeGroesse) - 1)) : 0));
  const restTage = tageBisPruefung(fach);
  const cramMoeglich = restTage !== null && restTage >= 0 && restTage <= CRAM_AB_TAGEN;
  /* Der Endspurt vor einer Klausur nimmt nur deren Stapel (core/klausuren.js),
     nicht das ganze Fach — sonst mischte sich die Klausur aus der 12 in die
     aus der 13. Ohne Zuordnung bleibt es das ganze Fach. */
  const klausur = fach?.naechsteKlausur || null;
  const klausurStapel = useMemo(() => (klausur && !ganzesFach(klausur)
    ? stapelDerKlausur(klausur, fach, stapel, ordner) : null), [klausur, fach, stapel, ordner]);
  const cramStapelVon = useCallback((id) => (!klausurStapel || klausurStapel.has(id) ? stapelVon(id) : null),
    [klausurStapel, stapelVon]);

  /* Je näher die Klausur, desto öfter kommen ihre Karten (core/klausuren.js). */
  const hoechst = klausurHoechst(einstellungen);
  const gewicht = useMemo(() => gewichtNachKlausur(faecher, stapel, ordner, Date.now(), hoechst),
    [faecher, stapel, ordner, hoechst]);

  /* Leicht, schwer, leicht (f5, core/flow.js): nur die Reihenfolge der
     gezogenen Karten. */
  const rahmen = (s) => (aktiv(einstellungen, "f5") ? { ...s, aufgaben: sanfterRahmen(s.aufgaben) } : s);
  /* Tagesportion (f7): Über alle Fächer nimmt eine Runde höchstens, was von
     der Portion heute noch übrig ist. Ist sie geschafft, gilt kein Deckel —
     wer trotzdem weitermacht, bekommt eine gewöhnliche Runde. */
  const portionDeckel = (u) => (!fachId && offen?.portion && offen.heute > 0 ? Math.min(u, offen.heute) : u);

  /* `g`: eine andere Größe als die der laufenden Runde (Ende der Runde). */
  const sitzungBauen = useCallback((g) => (ganzerStapel && stapelAuswahl?.length === 1
    /* Der ganze Stapel (Wunsch des Nutzers, 1.12.2026): alle Karten, noch
       nicht Fälliges als Übung (core/warteschlange.js, baueStapelGanz). */
    ? baueStapelGanz({ karten, zustaende, stapel: alleStapelVon(stapelAuswahl[0]) })
    : brueckeSchluessel
    /* Die Brücke (M4): genau diese Karten; noch nicht Fälliges als Übung. */
    ? { aufgaben: brueckeSchluessel
      .map((s) => aufgabeAusSchluessel(s, { karten, zustaende, stapelVon }))
      .filter(Boolean).map((a) => ({ ...a, vorgezogen: vorgezogen(a.zustand) })), faellig: 0, neu: 0 }
    : cram && fach
    ? baueCramSitzung({ karten, zustaende, stapelVon: cramStapelVon, fach, umfang: 40 })
    : rahmen(baueSitzung({
      karten, zustaende, stapelVon, faecherVon, fach,
      faecherIds: faecherAuswahl,
      umfang: portionDeckel(umfangVon(g || groesse) - (g ? 0 : vorsprung)), gewicht,
    }))), [karten, zustaende, stapelVon, faecherVon, fach, faecherAuswahl, groesse, cram, gewicht, brueckeSchluessel,
    ganzerStapel, vorsprung, einstellungen, offen]);

  /* Für die Fächerwahl: Karten je Fach und was heute dran ist (dieselbe
     Rechnung wie überall, core/warteschlange.js). */
  const wahlZahlen = useMemo(() => {
    if (gestartet) return {};
    const z = {};
    for (const f of faecher) {
      const h = heuteAnstehend({ karten, zustaende, stapelVon, faecherVon, fach: f });
      const karteMitFach = karten.some((k) => stapelVon(k.setId)?.subjectId === f.id);
      z[f.id] = { heute: h.gesamt, karten: karteMitFach ? 1 : 0 };
    }
    return z;
  }, [gestartet, faecher, karten, zustaende, stapelVon, faecherVon]);

  /* Weitermachen, wenn alles durch ist. */
  const weitereEingaben = { karten, zustaende, stapelVon, fach, faecherIds: faecherAuswahl };
  const neuBeginnen = (s) => {
    rundenId.current = null;
    setSitzung(s); setStelle(0); setPhase(anfang(s?.aufgaben?.[0])); setKonfidenz(null); setEingabe("");
    setErgebnisse([]); setFertig(false); schritteZuruecksetzen(); setVorsprung(0); setInnehalten(null);
    beginn.current = Date.now();
  };
  const weiterMit = (art) => { setCram(false); neuBeginnen(baueWeitere({ ...weitereEingaben, art, umfang: 10 })); };

  /* Endspurt: Die Sitzung wird sofort neu zusammengestellt. Vorher stellte
     der Knopf nur den Schalter um, und die leere Seite blieb stehen. */
  const endspurt = () => {
    if (!fach) return;
    rundenId.current = null;
    setCram(true);
    setSitzung(baueCramSitzung({ karten, zustaende, stapelVon: cramStapelVon, fach, umfang: 40 }));
    setStelle(0); setPhase(anfang()); setKonfidenz(null); setEingabe("");
    setErgebnisse([]); setFertig(false); schritteZuruecksetzen(); setVorsprung(0); setInnehalten(null);
    beginn.current = Date.now();
  };

  /* Die Warteschlange wird einmal beim Betreten gebaut — was während der
     Sitzung fällig wird, kommt erst beim nächsten Mal dran. */
  useEffect(() => {
    if (!gestartet || (!groesse && !vorher)) return;
    /* Die gespeicherte Runde von heute, genau hier — wiederholbar, falls
       React den Effekt zweimal ausführt (Fallstrick 75). */
    if (vorher) {
      const zurueck = rundeWiederherstellen(vorher, { karten, zustaende, stapelVon: cram ? cramStapelVon : stapelVon });
      if (zurueck) {
        wiederherstellen.current = vorher.erinnert ?? null;
        setSitzung(zurueck);
        setStelle(zurueck.stelle);
        if (zurueck.aktuelleFehlt) {
          wiederherstellen.current = null;
          setPhase(anfang(zurueck.aufgaben[zurueck.stelle])); setKonfidenz(null); setEingabe("");
          schritteZuruecksetzen();
        } else {
          setPhase(vorher.phase || anfang());
          setKonfidenz(vorher.konfidenz ?? null); setEingabe(vorher.eingabe || "");
          hakenWieder.current = vorher.haken?.length ? vorher.haken : null;
          setSchrittNr(vorher.schrittNr || 0); setSchrittErgebnisse(vorher.schrittErgebnisse || []);
        }
        setErgebnisse(vorher.ergebnisse || []); setFertig(false);
        beginn.current = Date.now();
        return;
      }
      /* Nicht mehr herstellbar (keine Karte übrig): neu beginnen. */
      rundenId.current = null;
      if (!groesse) { setCram(false); return; }
    }
    rundenId.current = null;               // eine neue Runde bekommt eine neue Kennung
    let neu = sitzungBauen();
    /* Aus dem Stapel: die Karte, deren Frage dort stand, zuerst — mit der
       Einschätzung, die dort schon gewählt wurde. */
    let vorgewaehlt = false;
    /* Wiederholbar gebaut (kein „schon erledigt“-Merker): React führt den
       Effekt beim Entwickeln zweimal aus, und der zweite Lauf verlor sonst
       die Startkarte. Später läuft er nur bei neuem Fach/neuer Auswahl. */
    const offene = alt ? offeneKarte(alt, zustaende) : null;
    const zuerst = startSchluessel || offene?.schluessel;
    if (zuerst) {
      const i = neu.aufgaben.findIndex((a) => a.schluessel === zuerst);
      if (i >= 0) {
        neu = { ...neu, aufgaben: [neu.aufgaben[i], ...neu.aufgaben.filter((_, j) => j !== i)] };
        vorgewaehlt = true;
      } else {
        /* Nicht gezogen (neue Karten entscheidet der Zufall, das Tageslimit
           begrenzt sie): die Aufgabe geradewegs aus dem Schlüssel bauen. */
        const gebaut = aufgabeAusSchluessel(zuerst, { karten, zustaende, stapelVon });
        /* Gestern als Übung vorgezogen und heute noch nicht fällig: bleibt Übung. */
        const a = gebaut && offene && vorgezogen(gebaut.zustand) ? { ...gebaut, vorgezogen: true } : gebaut;
        if (a) {
          neu = { ...neu, aufgaben: [a, ...neu.aufgaben.slice(0, Math.max(0, neu.aufgaben.length - 1))] };
          vorgewaehlt = true;
        }
      }
    }
    if (alt) rundenId.current = alt.id;    // die heutige Runde tritt an ihre Stelle
    setSitzung(neu);
    setStelle(0); setEingabe((vorgewaehlt && offene?.eingabe) || "");
    // Eine mitgegebene Einschätzung gilt nur in der alten Reihenfolge.
    if (vorgewaehlt && startKonfidenz && !danach) { setKonfidenz(startKonfidenz); setPhase("tippen"); }
    else { setPhase(anfang(neu?.aufgaben?.[0])); setKonfidenz(null); }
    setErgebnisse([]); setFertig(false);
    beginn.current = Date.now();
  }, [fachId, gestartet, auswahlSchluessel, groesse]);

  const aufgabe = sitzung?.aufgaben?.[stelle] || null;
  /* Notiz zum falschen Schritt (core/schrittnotiz.js): nur im Gerät, gezeigt
     erst nach der nächsten Antwort auf dieselbe Karte. */
  const [schrittNotizen, setSchrittNotizen] = useMerker("schrittNotizen", {});
  const [notizEntwurf, setNotizEntwurf] = useState(null);
  const erschienen = useMemo(() => Date.now(), [aufgabe?.schluessel, stelle]);
  useEffect(() => { setNotizEntwurf(null); }, [aufgabe?.schluessel, stelle]);
  /* „Weitermachen“ (core/weitermachen.js): die zuletzt gefragte Karte eines
     einzeln abgerufenen Stapels und der Weg zurück in diese Runde. */
  useEffect(() => {
    if (stapelAuswahl?.length !== 1 || daten.probe || !aufgabe?.karte) return;
    if (aufgabe.karte.setId !== stapelAuswahl[0]) return;
    stapelStelle(stapelAuswahl[0], { modus: "abrufen", karteId: aufgabe.karte.id, richtung: aufgabe.richtung, weg: rundenWeg });
  }, [aufgabe?.schluessel]);
  /* Übereinander oder nebeneinander (Einstellungen → Lernen, Vorgabe
     automatisch), für Einschätzung und Bewertung gleich. */
  const untereinander = useUntereinander();
  /* Am PC steht die Zone direkt unter der Karte statt am Fensterrand
     (Nutzer, 3.12.2026: auf dem breiten Bildschirm lag die Bewertung weit
     unten, getrennt von Frage und Lösung). Sie klebt nur dann am unteren
     Rand, wenn die Lösung länger ist als das Fenster. Am Telefon bleibt sie
     fest unten — dort ist sie am Daumen. */
  const breit = useBreit();
  const imFluss = breit && !untereinander;
  /* Nach jedem Zustandswechsel kurz keine Tipps auf die neuen Knöpfe. */
  const schutz = useTippSchutz(phase + ":" + stelle + ":" + (aufgabe?.schluessel || ""));

  /* Der Balken oben: je Karte höchstens ein Punkt — richtig ganz, ein
     Fehlversuch halb (core/fortschritt.js). Gezählt werden die Karten der
     Runde, nicht die Aufgaben: Wiedervorlagen sind dieselbe Karte. */
  const fortschritt = useMemo(() => {
    const n = new Set((sitzung?.aufgaben || []).map((a) => a.schluessel)).size;
    const f = fortschrittAnteil(
      ergebnisse.map((e) => ({ schluessel: e.schluessel, richtig: e.note !== NOTEN.NOCHMAL })), n);
    /* Der Vorsprung aus dem Lernsnack zählt als ganz geschafft. */
    return vorsprung && n ? (vorsprung + f * n) / (vorsprung + n) : f;
  }, [ergebnisse, sitzung, vorsprung]);

  /* Auch neu, wenn die Karte während der Sitzung bearbeitet wurde. */
  const teile = useMemo(
    () => (aufgabe ? aufgabeTeile(aufgabe.karte, aufgabe.richtung) : null),
    [aufgabe?.schluessel, aufgabe?.karte]);
  const [bearbeitet, setBearbeitet] = useState(false);

  /* Nach dem Bearbeiten: die geänderte Karte in die Sitzung übernehmen —
     auch in nachgereihte Kopien derselben Karte. */
  const karteErneuert = (neu) => setSitzung((alt) => ({
    ...alt,
    aufgaben: alt.aufgaben.map((a) => (a.karte.id === neu.id ? { ...a, karte: { ...a.karte, ...neu } } : a)),
  }));

  const zustand = aufgabe
    ? (zustaende[aufgabe.schluessel] ||
       neuerZustand(aufgabe.karte.id, aufgabe.richtung, aufgabe.karte.setId, aufgabe.fachId))
    : null;

  const zeitfenster = useMemo(
    () => (zustand ? vorschau(zustand, {
      zielRetention: wirksameRetention(fach, Date.now(), { anheben: !aktiv(einstellungen, "m3") }),
      maximalTage: fach?.maximalTage ?? 3650,
    }) : null),
    [aufgabe?.schluessel, phase === "aufgedeckt"]);

  useEffect(() => {
    if (phase === "tippen") feld.current?.focus();
  }, [phase, stelle]);

  useEffect(() => { beginn.current = Date.now(); bewertet.current = false; }, [stelle, sitzung]);

  /* Die Erinnerungszeit für die Wiedervorlage (core/wiedervorlage.js): vom
     Erscheinen der Karte bis zum Aufdecken, ohne Zeit im Hintergrund. Die
     `antwortzeit` daneben misst weiter bis zur Bewertung — für die
     Plausibilität. */
  const stoppuhr = useStoppuhr();
  const erinnert = useRef(null);
  // Nach „Rückgängig“ gilt die schon gemessene Zeit weiter.
  const wiederherstellen = useRef(null);
  useEffect(() => {
    erinnert.current = wiederherstellen.current;
    wiederherstellen.current = null;
    if (erinnert.current === null) stoppuhr.starten();
  }, [stelle, sitzung?.aufgaben]);
  useEffect(() => {
    if (erinnerungVorbei(phase, { danach }) && erinnert.current === null) erinnert.current = stoppuhr.anhalten();
  }, [phase]);

  /* Vom Lernsnack der Startseite (ui/uebergang.js): dieselbe Karte im selben
     Stand — Einschätzung, getippte Antwort, schon aufgedeckt, mitsamt den
     Uhren. Steht hinter den beiden Uhr-Effekten, damit es sie im selben Zug
     überschreibt; wiederholbar je Sitzung (Fallstrick 75). */
  const uebernommen = useRef(null);
  useEffect(() => {
    if (!(alleFaecher || stapelAuswahl) || !startSchluessel || stelle !== 0 || !sitzung) return;
    const a = sitzung.aufgaben?.[0];
    const u = uebernehmen(startSchluessel);
    if (!a || !u || a.schluessel !== u.schluessel || uebernommen.current === sitzung) return;
    uebernommen.current = sitzung;
    if (u.beginn) beginn.current = u.beginn;
    if (u.konfidenz) setKonfidenz(u.konfidenz);
    setEingabe(u.eingabe || "");
    if (u.aufgedeckt && u.konfidenz) {
      erinnert.current = u.erinnert ?? (Date.now() - (u.beginn || Date.now()));
      setPhase("aufgedeckt");
    } else {
      setPhase(u.konfidenz && !danach ? "tippen" : anfang(a));
    }
  }, [sitzung, stelle]);
  const [problemKarte, setProblemKarte] = useState(null);
  /* Umbau einer Problemkarte (M5): eine Leiste, die nicht blockiert. */
  const [umbau, setUmbau] = useState(null);

  /* Nach jeder Handlung festhalten — für „Fortsetzen“ über der
     Navigierleiste und fürs Weitermachen nach Zurück oder Neuladen. Steht
     hinter den Uhr-Effekten, damit die gemessene Erinnerungszeit mitgeht.
     Ist die Runde fertig, verschwindet sie. */
  useEffect(() => {
    if (probe || !gestartet || !sitzung?.aufgaben?.length) return;
    if (fertig) {
      if (rundenId.current) rundeLoeschen(rundenId.current);
      return;
    }
    if (!rundenId.current) rundenId.current = "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    rundeSpeichern(rundeSchnappschuss({
      id: rundenId.current, basis: rundenBasis, weg: rundenWeg,
      titel: fach ? "Abrufen — " + fach.name : alleFaecher ? "Abrufen — alle Fächer" : "Abrufen",
      sitzung, stelle, phase, konfidenz, eingabe, schrittNr, schrittErgebnisse, ergebnisse,
      groesse, cram, erinnert: erinnert.current, haken, vorsprung,
    }));
  }, [gestartet, sitzung, stelle, phase, konfidenz, eingabe, schrittNr, schrittErgebnisse, ergebnisse, fertig,
    cram, groesse, haken, vorsprung]);

  /* ------------------------------ Handgriffe ---------------------------- */

  const konfidenzWaehlen = (wert) => {
    if (phase !== "konfidenz") return;
    setKonfidenz(wert);
    setPhase(nachKonfidenz({ danach }));
  };

  const aufdecken = () => {
    if (phase !== "tippen") return;
    setPhase(nachTippen({ danach, wiederholung: aufgabe?.wiederholung }));
  };

  /* --------------------------- Mehrschritt-Karten ------------------------ */

  const istMehrschritt = teile?.art === "mehrschritt";

  /* Von der Einschätzung zurück zur Eingabe: Die Uhr läuft weiter, wo sie
     stand — was einem jetzt noch einfällt, gehört zur Erinnerungszeit. */
  const zurueckOffen = eingabeWiederOffen(phase, { danach, mehrschritt: istMehrschritt });
  const zurueckZurEingabe = () => {
    if (!zurueckOffen) return;
    stoppuhr.fortsetzen();
    erinnert.current = null;
    setPhase("tippen");
  };
  const derSchritt = istMehrschritt ? teile.schritte[schrittNr] : null;

  /* Antworten und einschätzen in einem Tipp (f1, Flow-Recherche): Beim
     Tippen stehen die drei Einschätzungen schon da; die Wahl schließt die
     Antwort ab und deckt auf. Enter führt weiter über die Einschätzung als
     eigenen Schritt (dort geht auch „Weiterschreiben“). */
  const einTipp = danach && aktiv(einstellungen, "f1") && phase === "tippen" && !istMehrschritt
    && !aufgabe?.wiederholung;
  const einTippWaehlen = (wert) => {
    if (!einTipp) return;
    setKonfidenz(wert);
    setPhase("aufgedeckt");
  };

  /** Einen Zwischenschritt prüfen und zum nächsten gehen. */
  const schrittPruefen = () => {
    if (!derSchritt) return;
    const stimmt = gleichwertig(eingabe, derSchritt.antwort);
    const neueErgebnisse = [...schrittErgebnisse, stimmt];
    setSchrittErgebnisse(neueErgebnisse);
    setEingabe("");
    if (schrittNr + 1 >= teile.schritte.length) setPhase(nachTippen({ danach, wiederholung: aufgabe?.wiederholung }));
    else setSchrittNr((n) => n + 1);
  };

  const schritteZuruecksetzen = () => {
    setSchrittNr(0);
    setSchrittErgebnisse([]);
  };

  /* Kernpunkte (M1, core/kernpunkte.js): Zeilen mit „•“ werden zur Abhakliste. */
  const kp = useMemo(() => (aktiv(einstellungen, "m1") && teile && teile.art !== "mehrschritt"
    ? kernpunkteVon(teile.loesung) : []), [teile, einstellungen]);
  useEffect(() => { setHaken(hakenWieder.current || []); hakenWieder.current = null; }, [stelle, sitzung?.aufgaben]);
  const vorbelegt = vorbelegung(kp.length, haken.length);
  const hinweisWo = aufgabe ? aufgabe.schluessel + "@" + stelle : null;
  const hinweisStand = hinweis.wo === hinweisWo ? hinweis : { wo: hinweisWo, sichtbarMs: 0, offen: false };
  const hinweisText = aufgabe?.karte?.hint || "";
  const hinweisDa = hinweisFrei({ hinweis: hinweisText, sichtbarMs: hinweisStand.sichtbarMs, phase });
  const mitHinweis = hinweisStand.offen;
  /* Die Uhr für den Hinweis: zählt nur, solange die Seite sichtbar ist, und
     steht, sobald er frei ist oder die Karte aufgedeckt. */
  useEffect(() => {
    if (!hinweisWo || !hinweisText || phase === "aufgedeckt" || hinweisStand.sichtbarMs >= HINWEIS_NACH_MS)
      return undefined;
    let zuletzt = Date.now();
    const t = setInterval(() => {
      const j = Date.now();
      const plus = document.visibilityState === "visible" ? j - zuletzt : 0;
      zuletzt = j;
      if (!plus) return;
      setHinweis((h) => {
        const alt = h.wo === hinweisWo ? h : { wo: hinweisWo, sichtbarMs: 0, offen: false };
        return { ...alt, sichtbarMs: alt.sichtbarMs + plus };
      });
    }, 500);
    return () => clearInterval(t);
  }, [hinweisWo, hinweisText, phase, hinweisStand.sichtbarMs >= HINWEIS_NACH_MS]);
  const maskenWerte = maskenText.schluessel === aufgabe?.schluessel ? maskenText.werte : {};
  const maskenListe = teile?.frageBild ? maskenVerzeichnis.get(teile.frageBild) ?? [] : [];
  const getippt = eingabe.trim() || maskenAntwort(maskenListe, maskenWerte);
  const leichtDa = leichtErlaubt(kp.length, !getippt, mitHinweis);
  const hakenUm = (i) => setHaken((alt) => (alt.includes(i) ? alt.filter((x) => x !== i) : [...alt, i]));

  const stimmtGenau = useMemo(() => {
    if (!teile) return false;
    if (teile.art === "mehrschritt") {
      const b = schrittBilanz(schrittErgebnisse);
      return b.alleRichtig;
    }
    return gleichwertig(eingabe, teile.loesung);
  }, [eingabe, teile, schrittErgebnisse]);


  const bewerten = async (note) => {
    if (phase !== "aufgedeckt" || !aufgabe || bewertet.current) return;
    bewertet.current = true;
    setInnehalten(null);
    /* Schon Problemkarte und wieder falsch? Dann Umbau anbieten (vor dem
       Verbuchen gezählt, damit nur frühere Fehler zählen). */
    const umbauen = note === NOTEN.NOCHMAL && aktiv(einstellungen, "m5b")
      && istProblemkarte(reviews, aufgabe.schluessel);
    setUmbau(umbauen ? { karte: aufgabe.karte } : null);
    uebergabeErledigt(aufgabe.schluessel);
    const antwortzeit = alteAntwortzeit.current ?? (Date.now() - beginn.current);
    alteAntwortzeit.current = null;
    const richtig = note !== NOTEN.NOCHMAL;

    /* Die Erinnerungszeit gemessen am Stapel dieser Karte. */
    const zeiten = zeitenAusVerlauf(reviews, aufgabe.karte.setId);
    const stapelMs = stapelMedian(zeiten.stapel);
    const zeitMs = Math.round(kappen(erinnert.current ?? stoppuhr.anhalten(), stapelMs));

    /* Eine Wiedervorlage, weil die Karte nur langsam gewusst war, zählt als
       Übung: FSRS hat sie in dieser Sitzung schon als gewusst verbucht, ein
       zweites Mal verlängerte den Abstand künstlich. Ist sie jetzt falsch,
       ist das ein echter Fehler und geht an FSRS. */
    const flag = cram ? "cram"
      : sitzung.zusatz === "vorziehen" || aufgabe.vorgezogen ? "practice"
        : aufgabe.grund === "langsam" && richtig ? "practice" : "normal";
    const verbucht = await abrufVerbuchen({
      karte: aufgabe.karte, stapel: aufgabe.stapel, richtung: aufgabe.richtung,
      bewertung: note, konfidenz, antwortzeit, erinnerungszeit: zeitMs,
      eingabeLeer: !getippt, fach: fachVon(aufgabe.fachId), mitHinweis,
      flag, modus: cram ? "endspurt" : "abrufen",
      kernpunkte: kernpunktDaten(kp.length, haken.length, note),
    });
    setErgebnisse((alt) => [...alt, {
      schluessel: aufgabe.schluessel, note, konfidenz, stimmtGenau,
      wiederholung: aufgabe.wiederholung || 0,
      frage: teile.frage || teile.stuecke?.map((s) => s.text).join(" ") || "",
      loesung: teile.loesung,
      /* Für „Bewertungen dieser Runde“: was verbucht wurde und wie. */
      verbucht, antwortzeit, erinnerungszeit: zeitMs, eingabeLeer: !getippt, mitHinweis,
      flag, modus: cram ? "endspurt" : "abrufen", kernpunkte: kernpunktDaten(kp.length, haken.length, note),
    }]);

    /* Wiedervorlage (core/wiedervorlage.js): falsch nach A Karten wieder,
       langsam richtig einmal nach 2 · A, nach vier Fehlern Problemkarte. Die
       Folge der Sitzung und die Aufgaben bleiben deckungsgleich. */
    const wv = sitzung.wv || sitzungBeginnen(sitzung.aufgaben.map((a) => a.schluessel));
    const wvWerte = werteFuer(aktiv(einstellungen, "m5"));
    const jetzt = Date.now();
    /* Falsches kommt nach der Kartenzahl, oder früher, wenn seine Zeit um ist. */
    const wvNeu = zeitlichVorziehen(antworten(wv, stelle, {
      richtig, zeitMs, stapelMs, jetzt, referenzMs: referenz(zeiten.jeKarte.get(aufgabe.karte.id) || [], stapelMs),
    }, wvWerte).sitzung, stelle + 1, jetzt, wvWerte);
    const vorlage = new Map();
    for (const a of sitzung.aufgaben) if (!vorlage.has(a.schluessel)) vorlage.set(a.schluessel, a);
    const liste = wvNeu.folge.map((e, i) => (i < sitzung.aufgaben.length && sitzung.aufgaben[i].schluessel === e.id
      && (sitzung.aufgaben[i].grund || "erst") === e.grund
      ? sitzung.aufgaben[i]
      : { ...vorlage.get(e.id), grund: e.grund, wiederholung: e.grund === "erst" ? 0 : 1 }));
    const sitzungVorher = sitzung;
    setSitzung((alt) => ({ ...alt, aufgaben: liste, wv: wvNeu }));

    /*
     * Hinweise genau beim ersten Mal (UX-Bericht, 27.11.2026) — statt
     * Erklärtexten überall. Je Gerät einmal; der wichtigste zuerst.
     */
    const sicherFalsch = note === NOTEN.NOCHMAL && konfidenz === KONFIDENZ.SICHER;
    const stillgelegt = Boolean(verbucht?.zustand?.gesperrt && !verbucht?.vorher?.gesperrt);
    const hinweis = stillgelegt && erstesMal("stillgelegt")
      ? "Stillgelegt: Diese Karte ging immer wieder daneben. Sie wartet im Fehlerheft, bis du sie überarbeitest."
      : sicherFalsch && erstesMal("sicher-falsch")
        ? "Sicher, aber falsch: die teuerste Sorte. Morgen fragt Anchor sie zur Probe noch einmal nach."
        : note === NOTEN.NOCHMAL && erstesMal("nochmal")
          ? "Nicht gewusst: Die Karte kommt in dieser Runde nach ein paar Karten wieder."
          : null;

    setLetzte({
      verbucht, aufgabe, stelle, note, konfidenz, eingabe, antwortzeit,
      schrittErgebnisse, schrittNr, sitzungVorher, erinnert: erinnert.current,
      hinweis, sicherFalsch, haken,
    });

    const naechste = liste[stelle + 1];
    setEingabe(""); setKonfidenz(null); schritteZuruecksetzen();
    // Eine nachgereihte Karte kommt ohne Selbsteinschätzung.
    setPhase(anfang(naechste));
    if (stelle + 1 >= liste.length) setFertig(true);
    else setStelle((s) => s + 1);
  };

  /*
   * Eine frühere Bewertung dieser Runde ändern: zurücknehmen (der Lernstand
   * von davor kommt zurück) und mit der neuen Note zum selben Zeitpunkt
   * neu verbuchen. Nur, solange die Karte danach nicht noch einmal
   * bewertet wurde — sonst bauten die späteren Antworten auf der alten auf.
   * Die Reihenfolge der Runde bleibt, wie sie ist.
   */
  const spaeterErneut = (i) => ergebnisse.slice(i + 1).some((x) => x.schluessel === ergebnisse[i].schluessel);
  const bewertungAendern = async (i, neueNote) => {
    const e = ergebnisse[i];
    if (aendert || !e?.verbucht || e.note === neueNote || spaeterErneut(i)) return;
    const a = sitzung?.aufgaben.find((x) => x.schluessel === e.schluessel);
    if (!a) return;
    setAendert(true);
    try {
      await abrufZuruecknehmen(e.verbucht);
      const neu = await abrufVerbuchen({
        karte: a.karte, stapel: a.stapel, richtung: a.richtung, bewertung: neueNote,
        konfidenz: e.konfidenz, antwortzeit: e.antwortzeit, erinnerungszeit: e.erinnerungszeit,
        eingabeLeer: e.eingabeLeer, mitHinweis: Boolean(e.mitHinweis), fach: fachVon(a.fachId), flag: e.flag || "normal",
        modus: e.modus || "abrufen", zeit: e.verbucht.review?.zeit,
        kernpunkte: e.kernpunkte ? { ...e.kernpunkte, gewaehlt: neueNote } : null,
      });
      setErgebnisse((alt) => alt.map((x, j) => (j === i ? { ...x, note: neueNote, verbucht: neu } : x)));
      setLetzte(null);           // die Zehn-Sekunden-Leiste kennt den alten Stand
    } finally {
      setAendert(false);
    }
  };

  /*
   * „Schwer“ nach „Keine Ahnung“ und leerem Feld: Das ist fast immer als
   * „falsch“ gemeint. Einmal (je Gerät) sagt Anchor, was „Schwer“ heißt —
   * FSRS wertet es als Erfolg und setzte den Abstand sonst zu lang.
   */
  const bewertenMitHinweis = async (note) => {
    if (innehalten) return;
    /* Sicher, aber falsch (f8): erst innehalten, dann verbuchen. Die
       Antwortzeit gilt bis hierher, nicht bis „Weiter“. */
    if (note === NOTEN.NOCHMAL && konfidenz === KONFIDENZ.SICHER && aktiv(einstellungen, "f8") && !cram) {
      alteAntwortzeit.current = alteAntwortzeit.current ?? (Date.now() - beginn.current);
      setInnehalten({ note, ab: Date.now() + INNEHALTEN_MS });
      return;
    }
    if (note === NOTEN.SCHWER && konfidenz === KONFIDENZ.KEINE_AHNUNG && !getippt
      && erstesMal("schwer-ohne-ahnung")) {
      const nochmal = await bestaetigen({
        titel: "„Schwer“ heißt: gewusst, mit Mühe",
        text: "Du hattest keine Ahnung und nichts getippt. Wusstest du es nicht, ist „Nochmal“ richtig — "
          + "„Schwer“ zählt als Erfolg, und die Karte käme erst viel später wieder.",
        ja: "Nochmal nehmen", nein: "Doch „Schwer“",
      });
      return bewerten(nochmal ? NOTEN.NOCHMAL : NOTEN.SCHWER);
    }
    return bewerten(note);
  };

  /*
   * „Kommt nicht dran“ direkt im Abrufen (dieselbe Markierung wie in der
   * Stapelansicht, `nichtRelevant`; CLAUDE.md, Regel 7: Abhaken ist keine
   * Selbstauswahl). Die Karte verschwindet aus der laufenden Sitzung samt
   * ihrer Wiedervorlagen; die Rückfrage sagt, wofür der Haken gedacht ist.
   */
  const ausnehmen = async () => {
    if (!aufgabe) return;
    const k = aufgabe.karte;
    const name = (k.term || "").length > 60 ? k.term.slice(0, 57) + " …" : k.term;
    if (!(await bestaetigen({
      titel: "Kommt nicht dran?", ja: "Herausnehmen",
      text: "„" + name + "“ kommt dann weder im Abrufen noch in den Übungen dran und zählt nirgends "
        + "mehr mit. Gedacht für Stoff, der nicht geprüft wird — nicht für „kann ich schon“: Ob eine "
        + "Karte sitzt, entscheidet das Abrufen. Zurückholen geht in der Stapelansicht über denselben Haken.",
    }))) return;
    await karteAendern(k.id, { nichtRelevant: true });
    ausSitzungNehmen(k.id);
  };

  /* Eine Karte samt ihren Wiedervorlagen aus der laufenden Runde nehmen —
     nach „kommt nicht dran“ und nach dem Löschen. Schon Beantwortetes bleibt. */
  const ausSitzungNehmen = (kartenId) => {
    const behalten = sitzung.aufgaben.map((a, i) => i < stelle || a.karte.id !== kartenId);
    const aufgaben = sitzung.aufgaben.filter((_, i) => behalten[i]);
    setSitzung((alt) => ({
      ...alt, aufgaben,
      ...(alt.wv ? { wv: { ...alt.wv, folge: alt.wv.folge.filter((_, i) => behalten[i]) } } : {}),
    }));
    setLetzte(null);
    setEingabe(""); setKonfidenz(null); schritteZuruecksetzen();
    if (stelle >= aufgaben.length) setFertig(true);
    else setPhase(anfang(aufgaben[stelle]));
  };

  /* Die letzte Bewertung zurücknehmen: Karte wieder aufgedeckt vor sich,
     mit derselben Eingabe — man bewertet einfach neu. */
  const rueckgaengig = async () => {
    setUmbau(null);
    setInnehalten(null);
    const l = letzte;
    if (!l) return;
    setLetzte(null);
    await abrufZuruecknehmen(l.verbucht);
    /* Die Sitzung wie vor der Bewertung — samt Wiedervorlagen und Fehlern. */
    setSitzung(l.sitzungVorher);
    setErgebnisse((alt) => alt.slice(0, -1));
    setFertig(false);
    setStelle(l.stelle);
    setKonfidenz(l.konfidenz); setEingabe(l.eingabe);
    setSchrittErgebnisse(l.schrittErgebnisse); setSchrittNr(l.schrittNr);
    setPhase("aufgedeckt");
    alteAntwortzeit.current = l.antwortzeit;
    hakenWieder.current = l.haken || null;
    bewertet.current = false;
    wiederherstellen.current = l.erinnert;
  };

  /* Ziffern (19.12.2026, Nutzer: „funktionieren auf der Tastatur nicht“):
     Vorher riefen sie beim Ein-Tipp (f1) die Bewertung statt der
     Einschätzung, und im Antwortfeld waren sie gesperrt. Jetzt: ohne Fokus im
     Feld die Ziffer, beim Schreiben Alt+Ziffer (nach `code`, am Mac liefert
     Alt ein anderes Zeichen). Eine Ziffer im Feld bleibt eine Ziffer. */
  const ziffer = (n) => ({
    auchBeimTippen: true,
    wenn: (e, tippt) => (!tippt || e.altKey) && !e.ctrlKey && !e.metaKey
      && !e.target?.classList?.contains("maske-feld"),
    fn: () => {
      const konf = [null, KONFIDENZ.SICHER, KONFIDENZ.UNSICHER, KONFIDENZ.KEINE_AHNUNG][n];
      if (phase === "tippen" && einTipp) { if (konf) einTippWaehlen(konf); }
      else if (phase === "konfidenz") { if (konf) konfidenzWaehlen(konf); }
      else if (phase === "aufgedeckt" && !innehalten) {
        if (n === NOTEN.LEICHT && !leichtDa) return;
        bewertenMitHinweis(n);
      }
    },
  });
  useTastatur({
    Digit1: ziffer(1), Digit2: ziffer(2), Digit3: ziffer(3), Digit4: ziffer(4),
    Numpad1: ziffer(1), Numpad2: ziffer(2), Numpad3: ziffer(3), Numpad4: ziffer(4),
    /* Leertaste deckt nur auf, solange noch nichts geschrieben ist — wer
       „die Zelle" tippt, braucht das Leerzeichen. Beim Rechenweg nie. */
    " ": { auchBeimTippen: true,
      /* In einem Maskenfeld nie: Dort ist das Hauptfeld leer, und „New York“
         hätte beim Leerzeichen aufgedeckt (8.12.2026). */
      wenn: (e) => phase === "tippen" && !istMehrschritt && !getippt
        && !e.target?.classList?.contains("maske-feld"),
      fn: () => aufdecken() },
    e: () => { if (phase === "aufgedeckt") setBearbeitet(true); },
    Backspace: () => zurueckZurEingabe(),
    s: () => aufgabe && karteAendern(aufgabe.karte.id, { starred: !markiert(aufgabe.karte) }),
    Enter: { auchBeimTippen: true, fn: () => {
      if (phase === "tippen") { if (istMehrschritt) schrittPruefen(); else aufdecken(); }
      else if (phase === "aufgedeckt" && innehalten) weiterNachInnehalten();
      else if (phase === "aufgedeckt") bewertenMitHinweis(vorbelegt ?? (stimmtGenau ? NOTEN.GUT : NOTEN.NOCHMAL));
    } },
  }, Boolean(aufgabe) && !fertig);

  useTastatur({ z: rueckgaengig, Z: rueckgaengig }, Boolean(letzte));

  /* Nach dem Innehalten (f8) verbuchen — erst, wenn die Zeit um ist. */
  const innehaltenFrei = Boolean(innehalten) && Date.now() >= innehalten.ab;
  const weiterNachInnehalten = () => {
    if (!innehalten || Date.now() < innehalten.ab) return;
    const note = innehalten.note;
    setInnehalten(null);
    bewerten(note);
  };

  /*
   * Am Ende der Runde (Wunsch des Nutzers, 3.12.2026): Enter startet gleich
   * die nächste, 1 bis 4 wählen ihre Größe. Erst eine Weile nach dem Ende und
   * nie aus einer gehaltenen Taste — die letzte Bewertung kam oft selbst
   * per Enter oder Ziffer und hätte sonst schon die nächste Runde gestartet.
   */
  const fertigSeit = useRef(0);
  useEffect(() => { if (fertig) fertigSeit.current = Date.now(); }, [fertig]);
  const amEnde = (e) => !e.repeat && Date.now() - fertigSeit.current > ENDE_SPERRE;
  const groesseWaehlbar = !cram && !ganzerStapel && !brueckeSchluessel;
  /* Eigener Zustand, nicht `groesse`: Deren Wechsel baut die Sitzung sofort
     neu (Effekt oben) — die Wahl soll erst mit „Noch eine Runde“ gelten. */
  const [naechsteGroesse, setNaechsteGroesse] = useState(null);
  const endGroesse = naechsteGroesse || groesse;
  const groesseWaehlen = (id) => { setNaechsteGroesse(id); setVorgabeGroesse(id); };
  /* Aus dem „···“: Vor der ersten Antwort baut die neue Größe die Runde neu
     (Effekt oben, `groesse`), danach gilt sie für die nächste. */
  const rundenGroesseAendern = (id) => {
    setVorgabeGroesse(id);
    if (ergebnisse.length || stelle > 0 || vorher) setNaechsteGroesse(id);
    else { setVorsprung(0); setGroesse(id); }
  };
  const nochEineRunde = () => {
    const n = ende?.naechste || sitzungBauen(endGroesse);
    if (n?.aufgaben?.length) neuBeginnen(n);
  };
  /*
   * Für heute fertig (Flow-Recherche, 15.12.2026): Ist nichts mehr fällig
   * oder die Tagesportion (f7) geschafft, endet der Tag sichtbar — ein
   * ruhiger Schluss mit „Fertig“ vorn (auch Enter), „Noch eine Runde“
   * kleiner darunter. Vorher kam am Ende jeder Runde gleich die nächste.
   */
  const ende = useMemo(() => {
    if (!fertig) return null;
    const naechste = cram ? null : sitzungBauen(endGroesse);
    const leer = Boolean(naechste && !naechste.aufgaben.length);
    const portionDurch = Boolean(!fachId && offen?.portion && offen.portionGeschafft);
    const tagFertig = !cram && !brueckeSchluessel && !ganzerStapel && (leer || portionDurch);
    const morgen = tagFertig
      ? faelligJeTag(zustaendeImPlan(karten, zustaende, stapelVon, fachId), 2).eimer[1] : 0;
    return { naechste, leer, tagFertig, morgen, fazit: fazitInWorten(rundenFazit(ergebnisse)) };
  }, [fertig, endGroesse, offen, ergebnisse]);
  const tagBeenden = () => gehe("/start");
  useTastatur({
    Enter: { wenn: amEnde, fn: () => (ende?.tagFertig ? tagBeenden() : nochEineRunde()) },
    ...(groesseWaehlbar ? Object.fromEntries(GROESSEN.map((g, i) => [String(i + 1), {
      wenn: amEnde, fn: () => groesseWaehlen(g.id),
    }])) : {}),
  }, fertig);

  useEffect(() => {
    if (!fertig || !ergebnisse.length) return;
    sitzungMerken({
      setId: null, subjectId: fachId, modus: "abrufen",
      gesamt: ergebnisse.filter(ersterVersuch).length,
      richtig: ergebnisse.filter((e) => ersterVersuch(e) && e.note >= NOTEN.GUT).length,
      dauer: Date.now() - beginn.current,
    });
  }, [fertig]);

  /* ------------------------------- Anzeigen ----------------------------- */

  const titel = fach ? "Abrufen — " + fach.name + (auswahlName ? " · " + auswahlName : "")
    : alleFaecher ? "Abrufen — alle Fächer" : "Abrufen";

  /* Ohne Fachwahl: erst fragen, worüber. Das ist die einzige Wahl, die der
     Nutzer hat — welche Karten drankommen, entscheidet er nie. */
  if (!gestartet) {
    const bereit = gewaehlteFaecher.length > 0;
    const umschalten = (id) => setGewaehlteFaecher((alt) =>
      alt.includes(id) ? alt.filter((x) => x !== id) : [...alt, id]);
    /* Fächer ohne Karten stehen zusammengeklappt am Ende — eine Wahl ohne
       Wirkung (UX-Bericht). */
    const mitKarten = faecher.filter((f) => (wahlZahlen[f.id]?.karten || 0) > 0);
    const leere = faecher.filter((f) => !(wahlZahlen[f.id]?.karten > 0));
    const heuteGewaehlt = gewaehlteFaecher.reduce((n, id) => n + (wahlZahlen[id]?.heute || 0), 0);
    const fachZeile = (f) => {
      const an = gewaehlteFaecher.includes(f.id);
      const z = wahlZahlen[f.id];
      return (
        <button key={f.id} type="button" className={"fach-wahl-zeile" + (an ? " an" : "")}
          aria-pressed={an} onClick={() => umschalten(f.id)}>
          <span className="fach-wahl-punkt" style={{ background: f.farbe || "var(--akzent)" }} />
          <span className="dehnen">{f.name}</span>
          <span className="klein matt">{z?.heute ? z.heute + " heute" : z?.karten ? "nichts fällig" : "leer"}</span>
          <span className={"fach-wahl-haken" + (an ? " an" : "")}>{an && <Symbol name="haken" groesse={15} />}</span>
        </button>
      );
    };

    return (
      <ModusRahmen titel="Abrufen" symbol="blitz" aufSchliessen={aufSchliessen}>
        <h1>Verschachtelt abrufen <HilfeLink frage="abrufen" titel="Was macht das Abrufen besonders?" /></h1>
        <p className="matt erklaerung">
          Mehrere Fächer in einer Sitzung, gemischt und ohne Ankündigung, woher
          eine Frage kommt. Das ist mühsamer als ein Fach am Stück, und genau
          darum wirksamer: In der Prüfung steht auch nicht dabei, welches
          Verfahren gemeint ist.
        </p>

        {faecher.length === 0 ? (
          <Leer symbol="buch" titel="Noch keine Fächer"
            text="Lege zuerst Fächer an und ordne ihnen Stapel zu.">
            <Knopf art="voll" onClick={() => gehe("/faecher")}>Zu den Fächern</Knopf>
          </Leer>
        ) : (
          <>
            <div className="reihe oben-16" style={{ gap: "var(--a-2)" }}>
              <label className="beschriftung dehnen" style={{ margin: 0 }}>Welche Fächer?</label>
              <Knopf art="klein leer"
                onClick={() => setGewaehlteFaecher(mitKarten.map((f) => f.id))}>
                Alle
              </Knopf>
              <Knopf art="klein leer" onClick={() => setGewaehlteFaecher([])}>Keins</Knopf>
            </div>
            {/* Kompakte Zeilen mit Haken und der Zahl für heute. */}
            <div className="fach-wahl oben-8">
              {mitKarten.map(fachZeile)}
            </div>
            {leere.length > 0 && (
              <details className="fach-wahl-leer oben-8">
                <summary className="klein matt">{anzahl(leere.length, "leeres Fach", "leere Fächer")}</summary>
                <div className="fach-wahl oben-8">{leere.map(fachZeile)}</div>
              </details>
            )}

            <label className="schalter oben-16">
              <input type="checkbox" checked={herkunftVerbergen}
                onChange={(e) => setHerkunftVerbergen(e.target.checked)} />
              <span>Herkunft verbergen
                <span className="klein blass">(Fach und Stapel erst nach der Antwort)</span>
              </span>
            </label>

            {/* Fest unten, wo der Daumen ist — mit dem, was dann kommt. */}
            <div className="los-leiste">
              <Knopf art="voll gross" symbol="blitz" className="breite-leiste" disabled={!bereit}
                onClick={() => setGestartet(true)}>
                Losgehen
                {bereit && <span className="klein" style={{ opacity: 0.85 }}>
                  {" · "}{anzahl(gewaehlteFaecher.length, "Fach", "Fächer")} · {heuteGewaehlt} heute</span>}
              </Knopf>
            </div>


          </>
        )}
      </ModusRahmen>
    );
  }

  if (!sitzung) {
    return <ModusRahmen titel={titel} symbol="blitz" aufSchliessen={aufSchliessen}>
      <div className="leerer-zustand">Stelle die Sitzung zusammen …</div>
    </ModusRahmen>;
  }

  if (!sitzung.aufgaben.length) {
    const nichtsFaellig = sitzung.faellig === 0 && sitzung.neu > 0;
    return (
      <ModusRahmen titel={titel} symbol="blitz" aufSchliessen={aufSchliessen}>
        <Leer symbol="haken" titel={nichtsFaellig ? "Für heute genug Neues" : "Nichts fällig"}
          text={nichtsFaellig
            ? `Tageslimit erreicht, ${anzahl(sitzung.neu, "neue Karte wartet", "neue Karten warten")}.`
            : "Alles sitzt im Plan."}>
          <div className="reihe" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf onClick={() => gehe("/faecher")}>Zur Übersicht</Knopf>
            {cramMoeglich && (
              <Knopf art="voll" symbol="uhr" onClick={endspurt}>
                {klausur?.name ? "Endspurt für " + klausur.name : "Endspurt, alles durchgehen"}
              </Knopf>
            )}
          </div>
          {cramMoeglich && (
            <p className="klein blass" style={{ maxWidth: 460, margin: "var(--a-4) auto 0" }}>
              In {restTage === 0 ? "null" : restTage} Tagen ist deine Prüfung. Der
              Endspurt geht den ganzen Stoff durch, ohne Rücksicht auf Termine,
              und ohne den Plan zu verstellen: Was hier geschieht, zählt nicht
              als Wiederholung.
            </p>
          )}
          <div className="oben-24"><WeiterFrage zahlen={weitereZaehlung(weitereEingaben)} aufWeiter={weiterMit} /></div>
        </Leer>
      </ModusRahmen>
    );
  }

  /* Die Leiste zum Zurücknehmen, unten am Rand. */
  /*
   * „Warum lag ich falsch?“ nach „sicher, aber falsch“: öffnet Erklären mit
   * dieser Karte als Thema (Selbsterklärung, UX-Bericht). Die Runde bleibt
   * offen und wartet über der Navigierleiste.
   */
  const warumFalsch = async () => {
    const l = letzte;
    if (!l?.aufgabe) return;
    const t = aufgabeTeile(l.aufgabe.karte, l.aufgabe.richtung);
    const frage = (t.frage || (t.stuecke || []).map((x) => x.text).join("") || l.aufgabe.karte.term || "").trim();
    const thema = "Warum? " + (frage.length > 140 ? frage.slice(0, 137) + " …" : frage);
    const x = await erklaerungAnlegen({ thema, subjectId: l.aufgabe.fachId || null, setId: l.aufgabe.karte.setId });
    if (x?.id) gehe("/erklaeren/" + x.id);
  };

  const NOTEN_TOENE = { 1: "var(--rot)", 2: "var(--gelb)", 3: "var(--ton-blau)", 4: "var(--gruen)" };
  const bewertungsFenster = bewertungenOffen && (
    <Dialog titel="Bewertungen dieser Runde" aufSchliessen={() => setBewertungenOffen(false)}
      fuss={<Knopf art="voll" onClick={() => setBewertungenOffen(false)}>Fertig</Knopf>}>
      <p className="klein matt erklaerung" style={{ marginTop: 0 }}>
        Bis zum Ende der Runde lässt sich jede Bewertung ändern — außer die Karte kam danach noch
        einmal dran. Die Reihenfolge der Runde bleibt, verbucht wird neu.
      </p>
      <div className="bewertungs-liste">
        {ergebnisse.map((e, i) => {
          const gesperrt = !e.verbucht || spaeterErneut(i);
          return (
            <div key={i} className="bewertungs-zeile">
              <div className="dehnen eine-zeile" title={e.frage}>
                <span className="klein blass mono">{i + 1}</span>{" "}<Formel text={e.frage || "…"} />
              </div>
              {gesperrt ? (
                <span className="klein matt" title={e.verbucht ? "Kam danach noch einmal dran" : ""}>
                  <span style={{ color: NOTEN_TOENE[e.note], fontWeight: 600 }}>{NOTEN_NAMEN[e.note]}</span>
                  {e.verbucht ? " · später erneut" : ""}
                </span>
              ) : (
                <div className="bewertungs-wahl" role="radiogroup" aria-label={"Bewertung von Karte " + (i + 1)}>
                  {[1, 2, 3, 4].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={e.note === n} disabled={aendert}
                      className={"bewertungs-punkt" + (e.note === n ? " an" : "")}
                      style={{ "--ton": NOTEN_TOENE[n] }} title={NOTEN_NAMEN[n]}
                      onClick={() => bewertungAendern(i, n)}>
                      {NOTEN_NAMEN[n].slice(0, 1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Dialog>
  );

  const rueckgaengigLeiste = letzte && (
    <div className={"rueckgaengig-leiste" + (letzte.sicherFalsch ? " zwei" : "")} role="status">
      <span><strong>{NOTEN_NAMEN[letzte.note]}</strong> verbucht</span>
      {letzte.sicherFalsch && !probe && (
        <Knopf art="klein" symbol="schreiben" onClick={warumFalsch}>Warum lag ich falsch?</Knopf>
      )}
      <Knopf art="klein" symbol="zurueckSetzen" onClick={rueckgaengig}>Rückgängig</Knopf>
      {letzte.hinweis && <span className="rueckgaengig-hinweis klein">{letzte.hinweis}</span>}
    </div>
  );

  if (fertig) {
    // Nachgelernte Karten zählen nicht doppelt: Gewertet wird der erste Versuch.
    const erste = ergebnisse.filter(ersterVersuch);
    const k = kalibrierung(erste.map((e) => ({
      flag: "normal", konfidenz: e.konfidenz, bewertung: e.note,
    })));
    const gewusst = erste.filter((e) => e.note >= NOTEN.GUT).length;
    return (
      <ModusRahmen titel={titel} symbol="blitz" aufSchliessen={aufSchliessen} anteil={1}>
        <div style={{ textAlign: "center", paddingTop: "var(--a-5)" }}>
          <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-zahl)" }}>
            {gewusst}<span style={{ fontSize: "var(--s-6)" }}> / {erste.length}</span>
          </div>
          <h1 className="oben-8">{ende?.tagFertig ? "Für heute fertig" : "Sitzung beendet"}</h1>
          {/* Was die Runde bewirkt hat, in Tagen statt Prozent (Flow-Recherche). */}
          {ende?.fazit && <p className="oben-8">{ende.fazit}</p>}
          {ende?.tagFertig && (
            <p className="klein matt">
              {!ende.leer && "Die Tagesportion ist geschafft; der Rest wartet bis morgen."}
              {ende.morgen > 0 && " Morgen kommen etwa " + anzahl(ende.morgen, "Abfrage", "Abfragen") + "."}
            </p>
          )}
          <p className="matt">{kalibrierungInWorten(k)}</p>
          {sitzung?.wv && (() => {
            const z = zusammenfassung(sitzung.wv, (schluessel) => schluessel);
            const jeStapel = new Map();
            for (const m of z.mittel) {
              const a = sitzung.aufgaben.find((x) => x.schluessel === m.stapel);
              const name = a?.stapel?.title || "Ohne Titel";
              const alt = jeStapel.get(name) || { summe: 0, anzahl: 0 };
              jeStapel.set(name, { summe: alt.summe + m.ms * m.anzahl, anzahl: alt.anzahl + m.anzahl });
            }
            const problem = z.problem.map((s) => sitzung.aufgaben.find((a) => a.schluessel === s)).filter(Boolean);
            return (
              <div style={{ maxWidth: 620, margin: "0 auto", textAlign: "left" }}>
                <p className="klein matt" style={{ textAlign: "center" }}>
                  {anzahl(z.fehler, "Fehler", "Fehler")}
                  {z.wiedervorlagen > 0 && " · " + anzahl(z.wiedervorlagen, "Wiedervorlage", "Wiedervorlagen")}
                </p>
                {jeStapel.size > 0 && (
                  <div className="klein blass" style={{ textAlign: "center" }}>
                    Bis zum Aufdecken im Schnitt:{" "}
                    {[...jeStapel].map(([name, w]) => name + " " + (w.summe / w.anzahl / 1000).toFixed(1).replace(".", ",") + " s").join(" · ")}
                  </div>
                )}
                {problem.length > 0 && (
                  <div className="rueckmeldung schlecht oben-16">
                    <strong>{problem.length === 1 ? "Eine Problemkarte" : problem.length + " Problemkarten"}</strong>
                    <div className="klein matt oben-4 unten-8">
                      Viermal falsch in dieser Sitzung. Umformulieren oder in zwei Karten teilen hilft oft.
                    </div>
                    <div className="liste">
                      {problem.map((a) => (
                        <button key={a.schluessel} type="button" className="listenzeile" onClick={() => setProblemKarte(a.karte)}>
                          <span className="dehnen">{a.karte.term}</span>
                          <Symbol name="stift" groesse={15} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
          {problemKarte && <KarteBearbeiten karte={problemKarte} aufSchliessen={() => setProblemKarte(null)} />}

          {(() => {
            /* „Noch eine Runde“ in derselben Größe. Ist nichts mehr fällig,
               die Frage, ob es mit anderen Karten weitergeht. */
            const naechste = ende?.naechste || null;
            const leer = Boolean(ende?.leer);
            const tagFertig = Boolean(ende?.tagFertig);
            return (
              <>
                {/* Am Ende des Tages zuerst „Fertig“, das Weitermachen darunter. */}
                {leer && !tagFertig && <WeiterFrage zahlen={weitereZaehlung(weitereEingaben)} aufWeiter={weiterMit} />}
                {/* Die Größe der nächsten Runde, gleich hier (3.12.2026).
                    Umfang, keine Auswahl: welche Karten, bestimmt der Plan. */}
                {!leer && groesseWaehlbar && (
                  <div className="ende-groesse oben-16" role="group" aria-label="Größe der nächsten Runde">
                    {GROESSEN.map((g, i) => (
                      <button key={g.id} type="button" aria-pressed={g.id === endGroesse}
                        className={"ende-groesse-knopf" + (g.id === endGroesse ? " gewaehlt" : "")}
                        onClick={() => groesseWaehlen(g.id)}>
                        <span>{g.name}</span>
                        <span className="mono klein">{Number.isFinite(g.zahl) ? g.zahl : "∞"}</span>
                        <span className="tasten-hinweis">{i + 1}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="reihe oben-16" style={{ justifyContent: "center", flexWrap: "wrap" }}>
                  {tagFertig && (
                    <Knopf art="voll gross" symbol="haken" onClick={tagBeenden}>
                      Fertig
                      <span className="tastenhilfe nur-breit">↵</span>
                    </Knopf>
                  )}
                  {!leer && (
                    <Knopf art={tagFertig ? "" : "voll gross"} symbol="blitz" onClick={() => neuBeginnen(naechste || sitzungBauen(endGroesse))}>
                      Noch eine Runde
                      {groesseWaehlbar && naechste && <span className="klein" style={{ opacity: 0.85 }}>
                        {" · "}{naechste.aufgaben.length}</span>}
                      {!tagFertig && <span className="tastenhilfe nur-breit">↵</span>}
                    </Knopf>
                  )}
                  <Knopf art={tagFertig ? "" : "gross"} onClick={() => gehe("/kalibrierung")}>Kalibrierung ansehen</Knopf>
                  {!tagFertig && <Knopf art="gross" onClick={() => gehe("/faecher")}>Zur Übersicht</Knopf>}
                </div>
                {leer && tagFertig && <WeiterFrage zahlen={weitereZaehlung(weitereEingaben)} aufWeiter={weiterMit} />}
              </>
            );
          })()}
          <div className="gitter" style={{ maxWidth: 620, margin: "var(--a-5) auto",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            {[[KONFIDENZ.SICHER, "sicher"], [KONFIDENZ.UNSICHER, "unsicher"],
              [KONFIDENZ.KEINE_AHNUNG, "keine Ahnung"]].map(([stufe, name]) => {
              const s = k.stufen[stufe];
              return (
                <div key={stufe} className="zahl-kachel">
                  <div className="klein matt">{name}</div>
                  <div className="zahl">{s.anzahl ? Math.round(s.quote * 100) + " %" : "—"}</div>
                  <div className="klein blass">{s.anzahl ? s.gewusst + " von " + s.anzahl : "nicht gesagt"}</div>
                </div>
              );
            })}
          </div>

        </div>
        {rueckgaengigLeiste}
      </ModusRahmen>
    );
  }

  if (!aufgabe || !teile) {
    return <ModusRahmen titel={titel} symbol="blitz" aufSchliessen={aufSchliessen}>
      <div className="leerer-zustand">Einen Augenblick …</div>
    </ModusRahmen>;
  }

  const frisch = istNeu(zustaende[aufgabe.schluessel]);
  const sprache = aufgabe.richtung === "dt"
    ? aufgabe.stapel?.defLang : aufgabe.stapel?.termLang;

  return (
    <ModusRahmen titel={titel} symbol="blitz" aufSchliessen={aufSchliessen}
      anteil={fortschritt}
      unterKopf={(cram || sitzung.zusatz === "vorziehen" || (frisch && !cram && !aufgabe.wiederholung) || aufgabe.wiederholung > 0) && <>
        {cram && <span className="marke rot">Endspurt, zählt nicht für den Plan</span>}
        {sitzung.zusatz === "vorziehen" && <span className="marke">vorgezogen, zählt als Übung</span>}
        {frisch && !cram && !aufgabe.wiederholung && <span className="marke">neu</span>}
        {aufgabe.wiederholung > 0 && <span className="marke gelb">{aufgabe.grund === "langsam" ? "zur Festigung" : "noch einmal"}</span>}
      </>}
      rechts={<>
        <span className="klein matt mono" title={vorsprung ? anzahl(vorsprung, "Karte", "Karten") + " aus dem Lernsnack" : undefined}>
          {vorsprung + stelle + 1} / {vorsprung + sitzung.aufgaben.length}</span>
        <ModusMenue kuerzel={ABRUF_KUERZEL}>
          {/* Die Rundengröße im „···“ (Frage zuerst): vor der ersten Antwort
              gilt sie gleich, danach für die nächste Runde. */}
          {groesseWaehlbar && GROESSEN.map((g) => (
            <MenuePunkt key={g.id} symbol={g.id === (ergebnisse.length ? endGroesse : groesse) ? "haken" : "blitz"}
              onClick={() => rundenGroesseAendern(g.id)}>
              {"Runde " + g.name + " (" + (Number.isFinite(g.zahl) ? g.zahl : "alles") + ")"}
              {ergebnisse.length > 0 && g.id !== groesse ? " · ab der nächsten" : ""}
            </MenuePunkt>
          ))}
          {ergebnisse.length > 0 && (
            <MenuePunkt symbol="raster" onClick={() => setBewertungenOffen(true)}>Bewertungen dieser Runde</MenuePunkt>
          )}
        </ModusMenue>
      </>}>
      {bewertungsFenster}

      {/* ------------------------------ Frage ------------------------------ */}
      <div className="frage-block abruf-frage" style={{ position: "relative" }}>
        <div className="frage-kopf">
        <div className="klein blass dehnen">
          {/* Beim Verschachteln bleibt die Herkunft verdeckt, bis geantwortet
              ist — sonst verrät die Überschrift schon das Verfahren. */}
          {!fachId && herkunftVerbergen && phase !== "aufgedeckt" ? (
            /* Leer statt eines Satzes (17.12.2026): Die Herkunft kommt nach
               dem Aufdecken; vorher lenkt hier nichts von der Frage ab. */
            <span aria-hidden="true">&nbsp;</span>
          ) : (
            <>
              {/* Fach und Stapel nur, wo der Kopf sie nicht schon nennt. */}
              {!fachId && aufgabe.fachId && fachVon(aufgabe.fachId)
                ? fachVon(aufgabe.fachId).name + ", " : ""}
              {stapelAuswahl?.length === 1 ? "" : (aufgabe.stapel?.title || "") + ", "}
              {richtungName(aufgabe.richtung, aufgabe.stapel)}
            </>
          )}
        </div>
        <div className="frage-symbole">
          <SymbolKnopf symbol="laut" titel="Vorlesen"
            onClick={() => sprich(teile.frage || teile.loesung, sprache,
              einstellungen.sprechTempo)} />
          <Stern an={markiert(aufgabe.karte)}
            aufKlick={() => karteAendern(aufgabe.karte.id, { starred: !markiert(aufgabe.karte) })} />
          {!probe && (
            <SymbolKnopf symbol="haken" titel="Kommt nicht dran — aus dem Abrufen nehmen" onClick={ausnehmen} />
          )}
          {/* Erst nach dem Aufdecken: vorher zeigte das Fenster die Antwort. */}
          {phase === "aufgedeckt" && (
            <SymbolKnopf symbol="stift" titel="Karte bearbeiten (E)" onClick={() => setBearbeitet(true)} />
          )}
        </div>
        </div>

        {teile.art === "cloze" ? (
          <ClozeText stuecke={teile.stuecke} luecke={teile.luecke}
            aufgedeckt={phase === "aufgedeckt"} eingabe={eingabe} />
        ) : (
          <>
            {/* Bildmasken (core/masken.js) heben sich beim Aufdecken. */}
            {/* Vergrößern erst nach dem Aufdecken: Davor liegen die Felder
                über den Masken, und ein Tipp gehört ihnen (8.12.2026). */}
            {teile.frageBild && <Bild kennung={teile.frageBild} aufgedeckt={phase === "aufgedeckt"}
              vergroessern={phase === "aufgedeckt"} eingaben={maskenWerte}
              aufEingabe={phase === "tippen" && !istMehrschritt && !aufgabe?.karte?.diagramm ? (id, t) => setMaskenText({
                schluessel: aufgabe.schluessel, werte: { ...maskenWerte, [id]: t } }) : undefined} />}
            {teile.frage && (
              <div className={"frage-text" + (teile.frage.length > 90 ? " lang" : "")}>
                <Formel text={teile.frage} />
              </div>
            )}
          </>
        )}

        {/* Hinweis erst nach zehn Sekunden (core/ablauf.js); genutzt wird er
            an der Antwort vermerkt (`reviews.mitHinweis`). */}
        {hinweisDa && (mitHinweis ? (
          <div className="klein blass hinweis-text oben-8">Hinweis: <Formel text={hinweisText} /></div>
        ) : (
          <div className="oben-8">
            <Knopf art="klein leer" onClick={() => setHinweis({ ...hinweisStand, offen: true })}>
              <Symbol name="auge" groesse={15} /> Hinweis zeigen
            </Knopf>
          </div>
        ))}

        {bearbeitet && (
          <KarteBearbeiten karte={aufgabe.karte} aufSchliessen={() => setBearbeitet(false)}
            aufGeloescht={(k) => ausSitzungNehmen(k.id)}
            aufGespeichert={karteErneuert} />
        )}
      </div>

      {/* Einschätzung, Aufdecken und Bewertung stehen in der festen
          Knopfzone unten (siehe Ende dieser Seite). */}

      {/* ----------------------------- Tippen ----------------------------- */}
      {phase === "tippen" && istMehrschritt && (
        <>
          {/* Was schon steht, bleibt sichtbar — ein Rechenweg baut aufeinander auf. */}
          {schrittErgebnisse.length > 0 && (
            <div style={{ display: "grid", gap: "var(--a-2)", marginBottom: "var(--a-4)" }}>
              {teile.schritte.slice(0, schrittNr).map((s, i) => (
                <div key={i} className="reihe klein" style={{ gap: "var(--a-2)" }}>
                  <Symbol name={schrittErgebnisse[i] ? "haken" : "kreuz"} groesse={15}
                    style={{ color: schrittErgebnisse[i] ? "var(--gruen)" : "var(--rot)" }} />
                  <span className="matt">{s.frage || "Schritt " + (i + 1)}</span>
                  <span className="dehnen mono" style={{ textAlign: "right" }}><Formel text={s.antwort} /></span>
                </div>
              ))}
            </div>
          )}

          <div className="klein matt unten-8">
            Schritt {schrittNr + 1} von {teile.schritte.length}
            {derSchritt?.frage ? " — " + derSchritt.frage : ""}
          </div>
          <input ref={feld} className="feld" {...ANTWORTFELD}
            style={{ fontSize: "max(16px, var(--s-4))", padding: "var(--a-4) var(--a-4)", fontFamily: "ui-monospace, monospace" }}
            placeholder="Diesen Schritt schreiben"
            value={eingabe} onChange={(e) => setEingabe(e.target.value)} />
          <Antwortvorschau eingabe={eingabe} />
          <div className="klein blass nur-breit oben-8">
            Schreibweise ist egal: 2·x, 2*x und 2x gelten gleich.
          </div>
          {/* Zeichen und „im Kopf geht auch“ gleich unter dem Feld, nicht in
              der Zone (10.12.2026): Die Zone ist dann nur „Aufdecken“. */}
          <div className="zone-info oben-8">
            <ZeichenSchalter an={zeichen} setzen={setZeichen} />
            <span className="klein matt eine-zeile">
              {istMehrschritt ? "Schritt " + (schrittNr + 1) + " von " + teile.schritte.length
                : !konfidenz ? "Im Kopf antworten geht auch"
                  : "Eingeschätzt als " + (konfidenz === 1 ? "sicher" : konfidenz === 2 ? "unsicher" : "keine Ahnung")
                    + " · im Kopf geht auch"}
            </span>
          </div>
          {zeichen && <Zeichenleiste feld={feld} aufSchliessen={() => setZeichen(false)} />}
        </>
      )}

      {phase === "tippen" && !istMehrschritt && (
        <>
          <input ref={feld} className="feld" {...ANTWORTFELD} style={{ fontSize: "max(16px, var(--s-4))", padding: "var(--a-4) var(--a-4)" }}
            placeholder={danach && !aufgabe?.wiederholung ? "Antwort schreiben, dann Enter" : "Antwort schreiben, dann Enter zum Aufdecken"}
            value={eingabe} onChange={(e) => setEingabe(e.target.value)} />
          <Antwortvorschau eingabe={eingabe} />
          {/* Zeichen und „im Kopf geht auch“ gleich unter dem Feld, nicht in
              der Zone (10.12.2026): Die Zone ist dann nur „Aufdecken“. */}
          <div className="zone-info oben-8">
            <ZeichenSchalter an={zeichen} setzen={setZeichen} />
            <span className="klein matt eine-zeile">
              {istMehrschritt ? "Schritt " + (schrittNr + 1) + " von " + teile.schritte.length
                : !konfidenz ? "Im Kopf antworten geht auch"
                  : "Eingeschätzt als " + (konfidenz === 1 ? "sicher" : konfidenz === 2 ? "unsicher" : "keine Ahnung")
                    + " · im Kopf geht auch"}
            </span>
          </div>
          {zeichen && <Zeichenleiste feld={feld} aufSchliessen={() => setZeichen(false)} />}
        </>
      )}

      {/* Nach dem Antworten, vor dem Aufdecken (M2): die eigene Antwort steht da,
          die Lösung noch nicht. */}
      {danach && phase === "konfidenz" && (
        <div className="eigene-antwort">
          <div className="reihe" style={{ gap: "var(--a-2)" }}>
            <span className="klein matt dehnen">Deine Antwort</span>
            {zurueckOffen && (
              <button type="button" className="pfad-verweis klein" onClick={zurueckZurEingabe}
                title="Zurück zur Eingabe (Rücktaste)">
                <Symbol name="stift" groesse={13} /> Weiterschreiben
              </button>
            )}
          </div>
          <div>{istMehrschritt ? "Rechenweg abgeschlossen" : getippt || <span className="matt">im Kopf</span>}</div>
        </div>
      )}

      {/* ---------------------------- Aufgedeckt --------------------------- */}
      {phase === "aufgedeckt" && (
        <>
          {istMehrschritt ? (
            <div className={"rueckmeldung " + (stimmtGenau ? "gut" : "fast") + (innehalten ? " innehalten" : "")}>
              <div className="reihe unten-12">
                <Symbol name={stimmtGenau ? "haken" : "auge"} />
                <strong>
                  {stimmtGenau
                    ? "Der ganze Weg stimmt"
                    : "Bis Schritt " + ((schrittBilanz(schrittErgebnisse).erstesFalsch ?? 0) + 1)
                      + " war es richtig"}
                </strong>
                <div className="dehnen" />
                <span className="klein matt">
                  {schrittBilanz(schrittErgebnisse).richtig} von {teile.schritte.length}
                </span>
              </div>
              <div style={{ display: "grid", gap: "var(--a-2)" }}>
                {teile.schritte.map((s, i) => (
                  <div key={i} className="reihe klein" style={{ gap: "var(--a-2)", alignItems: "flex-start" }}>
                    <Symbol name={schrittErgebnisse[i] ? "haken" : "kreuz"} groesse={15}
                      style={{ color: schrittErgebnisse[i] ? "var(--gruen)" : "var(--rot)",
                        marginTop: "var(--a-1)" }} />
                    <div className="dehnen">
                      {s.frage && <div className="blass"><Formel text={s.frage} /></div>}
                      <div className="mono" style={{ fontSize: "var(--s-3)" }}><Formel text={s.antwort} /></div>
                      {i === schrittBilanz(schrittErgebnisse).erstesFalsch && !daten.probe && (
                        <input className="feld schritt-notiz" {...ANTWORTFELD}
                          aria-label="Was habe ich falsch gedacht? (freiwillig)"
                          placeholder="Was habe ich falsch gedacht? (freiwillig)"
                          value={notizEntwurf ?? ""}
                          onChange={(e) => setNotizEntwurf(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); e.currentTarget.blur(); } }}
                          onBlur={() => {
                            if (notizEntwurf === null) return;
                            setSchrittNotizen((alle) => notizSetzen(alle, aufgabe.schluessel, { schritt: i, text: notizEntwurf }));
                          }} />
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {(() => {
                const alt = notizFuer(schrittNotizen, aufgabe.schluessel, erschienen);
                return alt && (
                  <div className="schritt-notiz-alt oben-12">
                    <div className="klein matt">Deine Notiz vom letzten Mal, Schritt {alt.schritt + 1}</div>
                    <div>{alt.text}</div>
                  </div>
                );
              })()}
              <p className="klein matt erklaerung" style={{ marginTop: "var(--a-3)", marginBottom: 0 }}>
                Ein Weg, der an einer Stelle kippt, ist nicht halb richtig,
                aber du siehst, wo. Bewerte danach.
              </p>
            </div>
          ) : (
          <div className={"rueckmeldung " + (stimmtGenau ? "gut" : "fast") + (innehalten ? " innehalten" : "")}>
            {stimmtGenau ? (
              <div className="reihe">
                <Symbol name="haken" />
                <strong>Wort für Wort richtig</strong>
              </div>
            ) : (
              <div className="antwort-gitter" style={{ gap: "var(--a-4)" }}>
                <div>
                  <div className="klein matt">Deine Antwort</div>
                  <div style={{ fontSize: "var(--s-4)" }}>{getippt ? <Formel text={getippt} /> : <em className="blass">nichts geschrieben</em>}</div>
                </div>
                <div>
                  <div className="klein matt">Lösung</div>
                  {/* Mit Kernpunkten stehen die Punkte unten zum Abhaken, hier nur der Rest. */}
                  <div style={{ fontSize: "var(--s-4)" }}>{kp.length
                    ? (ohneKernpunkte(teile.loesung) ? <Formel text={ohneKernpunkte(teile.loesung)} /> : <ul className="kernpunkt-liste">{kp.map((t, i) => <li key={i}><Formel text={t} /></li>)}</ul>)
                    : <Formel text={teile.loesung} />}</div>
                  {/* Antippen vergrößert (8.12.2026, Wunsch des Nutzers). */}
                  {teile.loesungBild && <Bild kennung={teile.loesungBild} aufgedeckt vergroessern
                    klasse="" stil={{ maxHeight: 160, maxWidth: "100%", borderRadius: 8, marginTop: 6 }} />}
                </div>
              </div>
            )}
            {teile.zusatz && teile.art === "cloze" && (
              <div className="klein matt oben-12"><Formel text={teile.zusatz} /></div>
            )}
            {aufgabe.karte.hint && (
              <div className="klein blass oben-8">Hinweis{mitHinweis ? " (genutzt)" : ""}: <Formel text={aufgabe.karte.hint} /></div>
            )}
          </div>
          )}

          {/* Kernpunkte (M1): abhaken, was du hattest. Die Bewertung wird
              danach vorbelegt, du kannst sie überschreiben. */}
          {kp.length > 0 && (
            <div className="kernpunkte oben-12">
              <div className="klein matt unten-8">Was davon hattest du? Abhaken, dann bewerten.</div>
              {kp.map((t, i) => (
                <label key={i} className={"kernpunkt" + (haken.includes(i) ? " an" : "")}>
                  <input type="checkbox" checked={haken.includes(i)} onChange={() => hakenUm(i)} />
                  <span><Formel text={t} /></span>
                </label>
              ))}
            </div>
          )}

          {/* Erst hier, nie vorher: Die Loesung liegt offen, das Abrufen ist
              vorbei. Jetzt laut nachsprechen schadet nichts und praegt ein. */}
          <Tonaufnahme nurSymbol cardId={aufgabe.karte.id}
            seite={seitenFuerRichtung(aufgabe.richtung).loesung}
            autoAbspielen={einstellungen.eigeneStimmeAutomatisch} />

        </>
      )}

      {/*
        * Die feste Knopfzone (UX-Bericht, 27.11.2026): Einschätzung,
        * Aufdecken und Bewertung stehen immer in derselben Zone am unteren
        * Rand — nichts springt, und die Bewertung ist ohne Scrollen zu sehen,
        * auch unter einer langen Lösung. Vier feste Plätze: „Aufdecken“ sitzt
        * auf Platz 3, wo danach „Gut“ erscheint; die Einschätzung übereinander
        * auf den Plätzen von Schwer, Gut, Leicht (nebeneinander auf 1 bis 3,
        * passend zu den Tasten). Die Rückgängig-Leiste schwebt darüber.
        */}
      {/* Übereinander baut sich die Zone von unten auf und zeigt nur die
          Zeilen, die gebraucht werden: Der unterste Platz bleibt unten, darum
          sitzt „Aufdecken“ (vorletzte Zeile) genau dort, wo danach „Gut“
          steht — ohne leere Zeilen darüber. */}
      {/* Umbau aus der Leiste (M5): die durchgefallene Karte bearbeiten. */}
      {problemKarte && <KarteBearbeiten karte={problemKarte} aufSchliessen={() => setProblemKarte(null)} />}
      <div className="knopf-zone-platz" style={{ height: tastatur || imFluss ? 0 : zonenHoehe + 12 }} aria-hidden="true" />
      <div ref={zoneMessen} className={"knopf-zone " + (untereinander ? "hoch" : "flach") + (imFluss ? " im-fluss" : "")
        + (tastatur ? " ueber-tastatur" : "")}>
        {rueckgaengigLeiste && <div className="knopf-zone-rueck">{rueckgaengigLeiste}</div>}
        {/* Umbau einer Problemkarte (M5): ein Angebot, kein Zwang — die nächste
            Karte steht schon da, „Später“ oder einfach weitermachen. */}
        {umbau && (
          <div className="umbau-frage">
            <span className="klein"><strong>Diese Karte fällt immer wieder durch.</strong> Umbauen?</span>
            <div className="reihe" style={{ gap: "var(--a-2)", flexWrap: "wrap" }}>
              <Knopf art="klein" onClick={() => { setUmbau(null); gehe("/stapel/" + umbau.karte.setId + "/bearbeiten/" + umbau.karte.id); }}>
                Karte zerlegen</Knopf>
              <Knopf art="klein" onClick={() => { setProblemKarte(umbau.karte); setUmbau(null); }}>Merkhilfe ergänzen</Knopf>
              <Knopf art="klein" onClick={() => { setProblemKarte(umbau.karte); setUmbau(null); }}>Frage schärfen</Knopf>
              <Knopf art="klein leer" onClick={() => setUmbau(null)}>Später</Knopf>
            </div>
          </div>
        )}
        {(phase !== "tippen" || einTipp) && (
          <div className="knopf-zone-kopf klein matt">
            {innehalten ? "Sicher, aber falsch — lies die Lösung in Ruhe."
              : einTipp ? "Fertig? Wie sicher bist du, dass es stimmt?"
              : phase === "aufgedeckt" && !leichtDa ? (mitHinweis ? "Mit Hinweis kein Leicht." : "Ohne Stichworte kein Leicht.")
              : phase !== "konfidenz" ? "Du entscheidest, ob es zählt."
              : danach ? "Wie sicher bist du, dass deine Antwort stimmt?" : "Ehe du antwortest: Wie sicher bist du dir?"}
          </div>
        )}
        <div key={phase + ":" + stelle + (innehalten ? ":halt" : "")}
          className={"knopf-zone-raster schutz-ein" + (phase === "konfidenz" || einTipp ? " drei" : "")}
          style={{ "--schutz-ms": schutz.ms + "ms" }}>
          {(phase === "konfidenz" || einTipp) && [
            [KONFIDENZ.SICHER, "Sicher", "haken", "var(--gruen)"],
            [KONFIDENZ.UNSICHER, "Unsicher", "auge", "var(--gelb)"],
            [KONFIDENZ.KEINE_AHNUNG, "Keine Ahnung", "kreuz", "var(--rot)"],
          ].map(([wert, name, symbol, farbe], i) => (
            <button key={wert} type="button" className={"antwort einschaetzung platz-" + (untereinander ? i + 2 : i + 1)}
              style={{ "--farbe": farbe }}
              onClick={(e) => schutz.gilt(e) && (einTipp ? einTippWaehlen(wert) : konfidenzWaehlen(wert))}>
              <kbd className="ziffer nur-breit" aria-hidden="true">{wert}</kbd>
              {/* Neutral bis zum Tippen (17.12.2026): Farbe lenkt sonst die Wahl. */}
              <Symbol name={symbol} groesse={17} />
              <span>{name}</span>
            </button>
          ))}

          {phase === "tippen" && !einTipp && (
            <>
              {istMehrschritt ? (
                <Knopf art="voll" className="platz-3" onClick={(e) => schutz.gilt(e) && schrittPruefen()}
                  disabled={!eingabe.trim()}>
                  {schrittNr + 1 >= teile.schritte.length ? "Weg abschließen" : "Nächster Schritt"}
                  <span className="tastenhilfe nur-breit">↵</span>
                </Knopf>
              ) : (
                <Knopf art="voll" className="platz-3" onClick={(e) => schutz.gilt(e) && aufdecken()}>
                  {danach && !aufgabe?.wiederholung ? "Antwort fertig" : "Aufdecken"}
                  <span className="tastenhilfe nur-breit">↵</span>
                </Knopf>
              )}
            </>
          )}

          {phase === "aufgedeckt" && innehalten && (
            <Knopf art="voll" className="platz-4" disabled={!innehaltenFrei}
              onClick={(e) => schutz.gilt(e) && weiterNachInnehalten()}>
              Weiter · Nochmal verbuchen
              <span className="tastenhilfe nur-breit">↵</span>
            </Knopf>
          )}

          {phase === "aufgedeckt" && !innehalten && [
            [NOTEN.NOCHMAL, "var(--rot)"],
            [NOTEN.SCHWER, "var(--gelb)"],
            [NOTEN.GUT, "var(--ton-blau)"],
            [NOTEN.LEICHT, "var(--gruen)"],
          ].filter(([note]) => note !== NOTEN.LEICHT || leichtDa).map(([note, farbe]) => (
            <button key={note} type="button"
              className={"antwort note platz-" + note + (vorbelegt === note ? " vorbelegt" : "")}
              style={{ borderColor: (vorbelegt ? vorbelegt === note : stimmtGenau && note === NOTEN.GUT) ? farbe : undefined }}
              onClick={(e) => schutz.gilt(e) && bewertenMitHinweis(note)}>
              <kbd className="ziffer nur-breit" aria-hidden="true">{note}</kbd>
              {/* Nur Name und Abstand (19.12.2026, Wunsch des Nutzers): die
                  Beschreibung darunter brach nebeneinander am Handy um. Was
                  die Noten heißen, steht unter „?“ und im Hinweis beim ersten Mal. */}
              <span style={{ color: farbe, fontWeight: 600 }} title={NOTEN_SINN[note]}>{NOTEN_NAMEN[note]}</span>
              <span className="klein blass noten-abstand">
                {zeitfenster ? abstandLang(zeitfenster[note]) : ""}
              </span>
            </button>
          ))}
        </div>
      </div>
    </ModusRahmen>
  );
}
