/*
 * Das Gerüst: Wegweiser (über die Adresszeile), Erscheinungsbild, Seitenleiste
 * und der Abgleich mit der Wolke im Hintergrund.
 */

import React, { useEffect, useState, useCallback, useRef, lazy, Suspense } from "react";
import { useDaten } from "./core/store.jsx";
import * as wolke from "./core/cloud.js";
import { sollAbgleichen, neuLadenNoetig } from "./core/abgleichtakt.js";
import * as erinnerung from "./core/erinnerung.js";
import { lageSchreiben } from "./core/push.js";
import * as tagessicherung from "./core/tagessicherung.js";
import { maustastenEinrichten } from "./core/maustasten.js";
import { tagesplan } from "./core/pushplan.js";
import { zustaendeImPlan } from "./core/warteschlange.js";
import { tagesLage } from "./core/straehne.js";
import { anwenden as gestaltungAnwenden } from "./core/gestaltung.js";
import { fortschreiben, vorheriger, naechster } from "./core/verlauf.js";
import { Symbol, useTastatur, useMerker } from "./ui/basis.jsx";
import Seitenleiste from "./ui/Seitenleiste.jsx";
import Bibliothek from "./ui/Bibliothek.jsx";
import Stapelansicht from "./ui/Stapelansicht.jsx";
import Faecher from "./ui/Faecher.jsx";
import { useZweiSpalten } from "./ui/bedienung.js";
import FachSeite from "./ui/FachSeite.jsx";
import Startseite from "./ui/Startseite.jsx";
import { wegGesetzt } from "./ui/uebergang.js";
import MenueStreifen from "./ui/MenueStreifen.jsx";
import ErstellenBlatt from "./ui/Erstellen.jsx";
import RundenLeiste from "./ui/RundenLeiste.jsx";
import Zeitmesser from "./ui/Zeitmesser.jsx";
import { korb, umgeleitet } from "./ui/korbprobe.js";
import { Ladefehler, Hinweisleiste } from "./ui/Meldungen.jsx";
import Auffanglinie from "./ui/Auffanglinie.jsx";
import RueckfragenWurzel, { hinweisen, bestaetigen } from "./ui/Rueckfragen.jsx";
import { kontoName, istPersoenlicherMerker } from "./core/konto.js";
import { herunterladen } from "./core/datei.js";
import { dateiname } from "./core/sicherung.js";
import Abrufen from "./modes/Abrufen.jsx";
import { UebungsBereich } from "./modes/gemeinsam.jsx";

/*
 * Seiten, die man beim Start nicht braucht, kommen erst, wenn man sie
 * öffnet. Vorher lag die ganze App in einem Block von fast einem Megabyte,
 * den das Telefon bei jedem Öffnen lesen musste. Was beim Start zu sehen ist
 * — Startseite, Fächer, Stapel, Abrufen —, bleibt sofort da; der Rest liegt
 * nach dem ersten Besuch im Vorrat des Dienst-Arbeiters und ist offline
 * genauso schnell.
 */
const Bearbeiten = lazy(() => import("./ui/Bearbeiten.jsx"));
const QuizletUebernahme = lazy(() => import("./ui/Einfuhr.jsx").then((m) => ({ default: m.QuizletUebernahme })));
const Einstellungen = lazy(() => import("./ui/Einstellungen.jsx"));
const Statistik = lazy(() => import("./ui/Statistik.jsx"));
const Papierkorb = lazy(() => import("./ui/Papierkorb.jsx"));
const KorbLauf = lazy(() => import("./ui/KorbLauf.jsx"));
const Fehlerheft = lazy(() => import("./ui/Fehlerheft.jsx"));
const Kalibrierung = lazy(() => import("./ui/Kalibrierung.jsx"));
const Auswertung = lazy(() => import("./ui/Auswertung.jsx"));
const Noten = lazy(() => import("./ui/Noten.jsx"));
const Hilfe = lazy(() => import("./ui/Hilfe.jsx"));
const Fragen = lazy(() => import("./modes/Fragen.jsx"));
const EntwuerfeAnsicht = lazy(() => import("./ui/Entwuerfe.jsx"));
const Feynman = lazy(() => import("./modes/Feynman.jsx"));
const Pretest = lazy(() => import("./modes/Pretest.jsx"));
const Tutor = lazy(() => import("./modes/Tutor.jsx"));
const Pruefung = lazy(() => import("./modes/Pruefung.jsx"));
const Karteikarten = lazy(() => import("./modes/Karteikarten.jsx"));
const Lernen = lazy(() => import("./modes/Lernen.jsx"));
const Schreiben = lazy(() => import("./modes/Schreiben.jsx"));
const Buchstabieren = lazy(() => import("./modes/Buchstabieren.jsx"));
const Test = lazy(() => import("./modes/Test.jsx"));
const Zuordnen = lazy(() => import("./modes/Zuordnen.jsx"));
const Meteor = lazy(() => import("./modes/Meteor.jsx"));
const Thema = lazy(() => import("./modes/Thema.jsx"));
const Aufgaben = lazy(() => import("./modes/Aufgaben.jsx"));

export { MODI } from "./modes/modi.js";

/* ------------------------------ Wegweiser ------------------------------ */

export function gehe(weg) { window.location.hash = umgeleitet(weg); }

/* Ohne Weg in der Adresse (frisch geoeffnet, vom Startbildschirm) beginnt
   die App auf der Startseite. "#/" bleibt "Alle Stapel". */
export const START = "/start";

/* Erstellen öffnen (17.12.2026): Der runde +-Knopf ist entfallen, das Blatt
   öffnet das Plus oben rechts auf Fächer, Fach und Stapel, dazu Alt+E. */
export function erstellenOeffnen() { window.dispatchEvent(new CustomEvent("anchor:erstellen")); }

/*
 * Der Verlauf, siehe core/verlauf.js.
 *
 * Jeder Eintrag im Browserverlauf bekommt seine Tiefe angeheftet. So weiss
 * „Zurueck", ob es einen Schritt zurueck gibt und wohin er fuehrt — auch
 * nach einem Neuladen, denn der Browser bewahrt die angehefteten Angaben,
 * und die Wege liegen in der Sitzung.
 */
const VERLAUF = "sl:wege";
let wege = (() => {
  try { return JSON.parse(sessionStorage.getItem(VERLAUF)) || []; } catch (e) { return []; }
})();
let letzteTiefe = null;
let ersetzend = false;

function stelleFest() {
  const weg = window.location.hash.slice(1) || START;
  const zustand = window.history.state;
  let tiefe;
  let neu = false;
  if (zustand && Number.isFinite(zustand.slTiefe)) {
    tiefe = zustand.slTiefe;                       // zurueck, vor, neu geladen
  } else {
    tiefe = letzteTiefe === null ? 0 : ersetzend ? letzteTiefe : letzteTiefe + 1;
    neu = letzteTiefe !== null && !ersetzend;
    try { window.history.replaceState({ ...(zustand || {}), slTiefe: tiefe }, ""); } catch (e) { /* egal */ }
  }
  ersetzend = false;
  letzteTiefe = tiefe;
  wege = fortschreiben(wege, tiefe, weg, { neu });
  try { sessionStorage.setItem(VERLAUF, JSON.stringify(wege)); } catch (e) { /* egal */ }
}

/** Der Weg vor dem jetzigen, oder null. */
export function vorigerWeg() {
  return vorheriger(wege, window.history.state?.slTiefe);
}

/** Der Weg nach dem jetzigen (nach einem Zurück), oder null. */
export function naechsterWeg() {
  return naechster(wege, window.history.state?.slTiefe);
}

/** Den jetzigen Eintrag ersetzen, statt einen neuen anzulegen. */
export function ersetze(weg) {
  if ((window.location.hash.slice(1) || START) === weg) return;
  ersetzend = true;
  window.location.replace("#" + weg);
}

/** Einen Schritt zurück, wo es einen gibt; sonst zum Ersatz. */
export function zurueck(ersatz) {
  const tiefe = window.history.state?.slTiefe;
  if (Number.isFinite(tiefe) && tiefe > 0) window.history.back();
  else ersetze(ersatz);
}

/*
 * Zurück zu einem bestimmten Ort — etwa vom Bearbeiten zum Stapel. Kam man
 * genau von dort, ist das ein Schritt im Verlauf; sonst wird der jetzige
 * Eintrag ersetzt. So entsteht nie „Stapel, Bearbeiten, Stapel", und das
 * nächste Zurück führt dorthin, wo man vor dem Stapel war.
 */
export function zurueckZu(ziel) {
  if (vorigerWeg() === ziel) window.history.back();
  else ersetze(ziel);
}

function useWeg() {
  const [weg, setWeg] = useState(() => { stelleFest(); return window.location.hash.slice(1) || START; });
  useEffect(() => {
    const f = () => { stelleFest(); setWeg(window.location.hash.slice(1) || START); };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [weg]);
  /* Läuft gerade ein Übergang (ui/uebergang.js), wartet er genau hierauf:
     Die neue Seite steht, es darf fotografiert werden. */
  useEffect(() => { wegGesetzt(); }, [weg]);
  return weg;
}

/* --------------------------------- App --------------------------------- */

/*
 * Die Leiste unten am Telefon, wie in Quizlet und den meisten Apps: die
 * Hauptwege dort, wo der Daumen ohnehin ist. Vorher lag alles hinter dem
 * Menüknopf oben links — die weiteste Stelle für eine Hand. „Mehr“ öffnet
 * das bisherige Menü mit Ordnern, Suche und Einstellungen.
 */
/*
 * Die Navigierleiste (so nennt sie der Nutzer): Start, Fächer, Abrufen,
 * Stapel, Mehr. Seit dem 26.11.2026:
 *   - Der Hintergrund des aktiven Reiters ist ein eigenes Stück, das beim
 *     Wechsel hinübergleitet, in der Farbe des Reiters.
 *   - Größe fest 115 % (01.12.2026, vom Nutzer entschieden; vorher ein
 *     Regler, `NAV_SKALA`). Die Variante „Fächer und Stapel vereint“ und die
 *     Zurück-/Vor-Pfeile darüber sind seitdem weg.
 */
export const NAV_SKALA = 1.15;

function Fussleiste({ weg, faellig, aufMehr }) {
  const erster = weg[0] || "";
  const stapelWeg = erster === "" || erster === "ordner" || erster === "stapel" || erster === "suche";
  const punkte = [
    ["start", "Start", "haus", START, erster === "start"],
    ["faecher", "Fächer", "buch", "/faecher", erster === "faecher" || erster === "fach"],
    ["abrufen", "Abrufen", "blitz", "/abrufen", false],
    ["stapel", "Stapel", "stapel", "/", stapelWeg],
  ];
  const aktiv = punkte.findIndex((p) => p[4]);
  const g = NAV_SKALA;
  return (
    <nav className="fussleiste nur-schmal" aria-label="Hauptwege" style={{ "--nav-skala": g }}>
      <div className="fuss-raster">
        <span className="fuss-zeiger" aria-hidden="true"
          style={{ transform: "translateX(" + Math.max(0, aktiv) * 100 + "%)", opacity: aktiv < 0 ? 0 : 1 }}>
          <span />
        </span>
        {punkte.map(([schluessel, name, symbol, ziel, an]) => (
          <button key={schluessel} type="button"
            className={"fuss-knopf" + (an ? " aktiv" : "") + (schluessel === "abrufen" ? " haupt" : "")}
            aria-current={an ? "page" : undefined}
            onClick={() => gehe(ziel)}>
            <span className="fuss-symbol"><Symbol name={symbol} groesse={Math.round((schluessel === "abrufen" ? 22 : 20) * g)} /></span>
            <span>{name}</span>
            {/* Ein Punkt statt „99+“ (17.12.2026): Es gibt etwas abzurufen;
                wie viel, steht auf der Seite. */}
            {schluessel === "abrufen" && faellig > 0 && (
              <span className="fuss-punkt" role="img" aria-label={faellig + " offen"} />
            )}
          </button>
        ))}
        <button type="button" className="fuss-knopf" onClick={aufMehr}>
          <span className="fuss-symbol"><Symbol name="balken" groesse={Math.round(20 * g)} /></span>
          <span>Mehr</span>
        </button>
      </div>
    </nav>
  );
}

export default function App() {
  const daten = useDaten();
  const { bereit, einstellungen, setWolkeStand, setAenderungsMelder, neuLaden } = daten;
  const weg = useWeg();
  const [leisteOffen, setLeisteOffen] = useState(false);
  const abgleichLaeuft = useRef(false);
  const abgleichZuletzt = useRef(0);      // Beginn des letzten Abgleichs (core/abgleichtakt.js)
  const abgleichNochmal = useRef(false);  // während eines Laufs verlangt → gleich danach noch einmal
  // Der jüngste Stand für den stündlichen Takt — sonst prüfte er mit Zahlen vom Start.
  const aktuell = useRef(daten);
  aktuell.current = daten;
  const anstoss = useRef(null);

  /* Die Gestaltung an die Wurzel hängen. Bei „wie das System" wird zusätzlich
     auf den Wechsel gehorcht — wer abends umschaltet, soll das sehen. */
  useEffect(() => {
    const wurzel = document.documentElement;
    gestaltungAnwenden(wurzel, einstellungen);
    if (einstellungen.design !== "system") return;
    const beobachter = window.matchMedia("(prefers-color-scheme: dark)");
    const f = () => gestaltungAnwenden(wurzel, einstellungen);
    beobachter.addEventListener("change", f);
    return () => beobachter.removeEventListener("change", f);
  }, [einstellungen]);

  /* ---------------------------- Wolkenabgleich --------------------------- */

  /*
   * Gehören die Daten hier zu einem anderen Konto (core/konto.js, 2.12.2026),
   * gleicht Anchor nichts ab und fragt. „Neu beginnen“ sichert vorher als
   * Datei und im Browser, leert die Daten des Geräts und holt das angemeldete
   * Konto ganz. Wer nicht neu beginnen will, wird abgemeldet — so geht nichts
   * ins falsche Konto.
   */
  const kontoFrage = useRef(false);
  const nochmalAbgleichen = useRef(null);
  const kontoKlaeren = useCallback(async (k) => {
    if (kontoFrage.current) return;
    kontoFrage.current = true;
    try {
      if (k.lage === "unklar") {
        const meins = await bestaetigen({
          titel: "Wem gehören die Karten auf diesem Gerät?",
          text: "Bisher war nicht vermerkt, zu welchem Konto die Karten hier gehören. Angemeldet bist du als "
            + kontoName(k.aktuell) + ". Gehören sie zu diesem Konto, gleicht Anchor wie gewohnt ab. Gehören sie "
            + "jemand anderem, wird nichts in dieses Konto geschickt.",
          ja: "Zu " + kontoName(k.aktuell), nein: "Zu einem anderen Konto",
        });
        if (meins) {
          await wolke.kontoBinden(k.aktuell);
          kontoFrage.current = false;
          nochmalAbgleichen.current?.();
          return;
        }
      }
      const neu = await bestaetigen({
        titel: "Daten eines anderen Kontos",
        text: "Auf diesem Gerät liegen die Karten von " + kontoName(k.gebunden) + ". Angemeldet bist du als "
          + kontoName(k.aktuell) + ", darum wird nichts abgeglichen. Neu beginnen: Anchor lädt vorher eine "
          + "Sicherungsdatei herunter, legt eine Kopie im Browser ab, leert die Karten auf diesem Gerät und holt die von "
          + kontoName(k.aktuell) + " aus der Cloud. Die des anderen Kontos bleiben in dessen Cloud und kommen zurück, "
          + "wenn es sich wieder anmeldet.",
        ja: "Für " + kontoName(k.aktuell) + " neu beginnen", nein: "Abmelden",
      });
      if (neu) {
        const d = aktuell.current;
        herunterladen(dateiname("kontowechsel"), JSON.stringify(await d.alsSicherung()), "application/json");
        await d.datenFuerKontowechselLeeren();
        try {
          for (const s of Object.keys(localStorage)) if (istPersoenlicherMerker(s)) localStorage.removeItem(s);
        } catch { /* gesperrt: dann eben nicht */ }
        await wolke.kontoNeuBeginnen(k.aktuell);
        kontoFrage.current = false;
        nochmalAbgleichen.current?.();
      } else {
        await wolke.abmelden().catch(() => {});
        setWolkeStand({ zustand: "fehler", zeit: Date.now(),
          text: "Abgemeldet: Die Karten hier gehören zu " + kontoName(k.gebunden) + "." });
      }
    } finally {
      kontoFrage.current = false;
    }
  }, [setWolkeStand]);

  const abgleichen = useCallback(async (still = true) => {
    if (abgleichLaeuft.current) { abgleichNochmal.current = true; return; }
    const zugang = await wolke.zugangLesen();
    if (!wolke.eingerichtet(zugang)) return;
    const sitz = await wolke.sitzung().catch(() => null);
    if (!sitz) return;
    if (abgleichLaeuft.current) { abgleichNochmal.current = true; return; }
    abgleichLaeuft.current = true;
    abgleichNochmal.current = false;
    abgleichZuletzt.current = Date.now();
    let nochmal = false;
    setWolkeStand({ zustand: "arbeitet", zeit: Date.now(), text: "Gleiche ab …" });
    try {
      const ergebnis = await wolke.abgleichen((text) =>
        setWolkeStand({ zustand: "arbeitet", zeit: Date.now(), text }));
      // Neu geladen wird nur, wenn etwas kam: Der Takt gleicht jetzt auch
      // ohne Änderung ab, und ein Neuladen zeichnet die ganze App neu.
      if (neuLadenNoetig(ergebnis)) await neuLaden(ergebnis.bilder ? null : ergebnis.betroffen);
      // Einmal am Tag eine Sicherung in die Wolke (core/tagessicherung.js).
      // Scheitert sie, leidet der Abgleich nicht darunter.
      tagessicherung.wolkeSichern(aktuell.current.alsSicherung).catch(() => {});
      setWolkeStand({
        zustand: ergebnis.medienFehler ? "fehler" : "gut", zeit: ergebnis.zeit,
        text: ergebnis.geholt + " geholt, " + ergebnis.geschickt + " geschickt"
          + (ergebnis.bilder ? ", " + ergebnis.bilder + " Bilder und Aufnahmen" : "")
          + (ergebnis.medienFehler
            ? " — Bilder und Aufnahmen gingen nicht: " + ergebnis.medienFehler : ""),
      });
    } catch (fehler) {
      setWolkeStand({ zustand: "fehler", zeit: Date.now(), text: fehler.message });
      if (fehler.konto) {
        abgleichLaeuft.current = false;
        kontoKlaeren(fehler.konto);
      } else if (!still) hinweisen({ titel: "Abgleich misslungen", text: fehler.message });
    } finally {
      abgleichLaeuft.current = false;
      nochmal = abgleichNochmal.current;
      abgleichNochmal.current = false;
    }
    // Was während des Laufs geändert wurde, geht gleich hinterher hinaus.
    if (nochmal) abgleichenSelbst.current?.(true);
  }, [neuLaden, setWolkeStand, kontoKlaeren]);
  const abgleichenSelbst = useRef(null);
  abgleichenSelbst.current = abgleichen;
  nochmalAbgleichen.current = () => abgleichen(false);

  useEffect(() => {
    if (!bereit) return;
    abgleichen(true);
    // Änderungen stoßen den Abgleich verzögert an, damit nicht jede getippte
    // Karte eine Übertragung auslöst.
    setAenderungsMelder(() => {
      clearTimeout(anstoss.current);
      anstoss.current = setTimeout(() => abgleichen(true), 20000);
    });
    /* Beim Verlassen schicken, beim Zurückkehren und im Takt holen
       (core/abgleichtakt.js) — vorher holte eine offene App nie. */
    const beimWechsel = () => {
      if (document.visibilityState === "hidden") { clearTimeout(anstoss.current); abgleichen(true); return; }
      if (sollAbgleichen({ anlass: "sichtbar", zuletzt: abgleichZuletzt.current })) abgleichen(true);
    };
    const takt = setInterval(() => {
      if (sollAbgleichen({ anlass: "takt", zuletzt: abgleichZuletzt.current,
        sichtbar: document.visibilityState === "visible" })) abgleichen(true);
    }, 60000);
    document.addEventListener("visibilitychange", beimWechsel);
    return () => {
      clearInterval(takt);
      document.removeEventListener("visibilitychange", beimWechsel);
      clearTimeout(anstoss.current);
      setAenderungsMelder(null);
    };
  }, [bereit, abgleichen, setAenderungsMelder]);

  /* Die Erinnerung bei offener App: einmal beim Start prüfen, danach alle
     fünf Minuten — die Uhrzeiten sind minutengenau einstellbar. Bei
     geschlossener App schickt sie der Absender (core/pushplan.js). */
  useEffect(() => {
    if (!bereit) return;
    const pruefen = () => {
      const { faellig } = aktuell.current.offen;
      const lage = tagesLage(aktuell.current.reviews, faellig);
      if (!lage.heuteGeschafft) erinnerung.vielleichtErinnern({ faellig, text: lage.text });
    };
    pruefen();
    const takt = setInterval(pruefen, 5 * 60000);
    return () => clearInterval(takt);
  }, [bereit]);

  /*
   * Die Vorschau für die Push-Erinnerung (core/push.js): wie viele Karten an
   * den nächsten Tagen fällig sind. Geschrieben wird, wenn sich etwas
   * geändert hat und eine halbe Minute Ruhe ist — nach einer Lernrunde also
   * gleich, damit abends keine Nachricht über Erledigtes kommt. Ohne Cloud
   * oder ohne die Tabelle bleibt es still.
   */
  const { karten, zustaende, stapelVon, wolkeStand } = daten;
  useEffect(() => {
    if (!bereit) return undefined;
    const schreiben = () =>
      lageSchreiben(tagesplan(zustaendeImPlan(karten, zustaende, stapelVon))).catch(() => {});
    const t = setTimeout(schreiben, 30000);
    /* Wer nach dem Lernen gleich zum Startbildschirm wischt, wartet keine
       halbe Minute. Dann sofort — sonst zählt die Erinnerung am Abend
       (Kurzbefehl, Push) Karten, die längst erledigt sind. lageSchreiben
       schreibt nur, wenn sich etwas geändert hat. */
    const weg = () => { if (document.visibilityState === "hidden") schreiben(); };
    document.addEventListener("visibilitychange", weg);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", weg); };
  }, [bereit, karten, zustaende, stapelVon, wolkeStand.zeit]);

  /* Einmal am Tag eine Kopie im Browser, kurz nach dem Start und still. */
  useEffect(() => {
    if (!bereit) return undefined;
    const t = setTimeout(() => { tagessicherung.lokalSichern().catch(() => {}); }, 8000);
    return () => clearTimeout(t);
  }, [bereit]);

  /* Die Seitentasten der Maus: zurück und vor (core/maustasten.js). */
  useEffect(() => maustastenEinrichten(), []);

  /* Beim Wechsel des Weges die Leiste auf schmalen Geräten schließen. */
  useEffect(() => { setLeisteOffen(false); }, [weg]);

  if (daten.ladefehler) return <Ladefehler text={daten.ladefehler} />;

  if (!bereit) {
    return (
      <div style={{ display: "grid", placeItems: "center", height: "100vh", gap: "var(--a-3)" }}>
        <img src="./logo-96.png" alt="" style={{ width: 64, height: 64, borderRadius: "var(--r-2)" }} />
        <div className="matt">Anchor wird geöffnet …</div>
      </div>
    );
  }

  return (
    <>
      <Zeitmesser weg={weg} />
      <Hinweisleiste />
      <RueckfragenWurzel />
      <Inhalt weg={weg} leisteOffen={leisteOffen} setLeisteOffen={setLeisteOffen}
        abgleichen={abgleichen} />
    </>
  );
}

/* Die Wege. Eigenes Bauteil, damit der Zeitmesser oben bei jedem Weg dabei ist. */
/** Zwei Spalten: links die Liste, rechts das Gewählte in Lesebreite. */
/*
 * Fokus (19.12.2026, Wunsch des Nutzers): Ein Knopf blendet Liste und
 * Seitenleiste aus, der geöffnete Stapel oder das Fach steht allein und
 * breiter da. Gemerkt je Gerät; Taste F (außerhalb von Feldern) schaltet um.
 */
function ListeUndDetail({ liste, detail }) {
  const [fokus, setFokus] = useMerker("fokusAnsicht", false);
  useEffect(() => {
    document.documentElement.classList.toggle("fokus-an", Boolean(fokus));
    return () => document.documentElement.classList.remove("fokus-an");
  }, [fokus]);
  useTastatur({ f: () => setFokus(!fokus), F: () => setFokus(!fokus) });
  return (
    <div className={"liste-detail" + (fokus ? " fokus" : "")}>
      {!fokus && <div className="ld-liste">{liste}</div>}
      <div className="ld-detail">
        <button type="button" className="fokus-knopf" onClick={() => setFokus(!fokus)}
          title={fokus ? "Liste und Seitenleiste zeigen (F)" : "Nur diese Seite zeigen (F)"}
          aria-label={fokus ? "Liste und Seitenleiste zeigen" : "Nur diese Seite zeigen"} aria-pressed={Boolean(fokus)}>
          <Symbol name={fokus ? "pfeilRechts" : "pfeilLinks"} groesse={16} />
        </button>
        {detail}
      </div>
    </div>
  );
}

function Inhalt({ weg, leisteOffen, setLeisteOffen, abgleichen }) {
  const teile = weg.split("/").filter(Boolean);
  const { stapel, offen } = useDaten();
  const [erstellt, setErstellt] = useState(false);
  useEffect(() => { setErstellt(false); }, [weg]);
  const zweiSpalten = useZweiSpalten();
  /* Tastenkürzel wie bei Quizlet: Alt+N legt sofort einen leeren Stapel an
     und öffnet den Editor (im Fach gleich mit Fach), Alt+E öffnet das
     Erstellen-Blatt. Auch aus einem Feld heraus (die Startseite setzt den
     Fokus selbst in den Lernsnack), nie in Dialogen (useTastatur). */
  const { stapelAnlegen, stapelAendern } = useDaten();
  const fachHier = teile[0] === "fach" ? teile[1] : null;
  useTastatur({
    KeyN: { auchBeimTippen: true, wenn: (e) => e.altKey && !e.ctrlKey && !e.metaKey, fn: async () => {
      const s = await stapelAnlegen("Neuer Stapel", null);
      if (fachHier) await stapelAendern(s.id, { subjectId: fachHier });
      gehe("/stapel/" + s.id + "/bearbeiten");
    } },
    KeyE: { auchBeimTippen: true, wenn: (e) => e.altKey && !e.ctrlKey && !e.metaKey, fn: () => setErstellt(true) },
  });
  /* „Nein, trotzdem weiter“ gilt, solange man bei diesem Stapel bleibt. */
  useEffect(() => {
    const bei = teile[0] === "papierkorb" && teile[1] === "stapel" ? teile[2] : null;
    for (const id of korb.erlaubt) if (id !== bei) korb.erlaubt.delete(id);
  }, [weg]);

  useEffect(() => {
    const auf = () => setErstellt(true);
    window.addEventListener("anchor:erstellen", auf);
    return () => window.removeEventListener("anchor:erstellen", auf);
  }, []);
  /* Die Größe der Navigierleiste wirkt auch auf den Platz unter den Seiten. */
  useEffect(() => {
    document.documentElement.style.setProperty("--nav-skala", String(NAV_SKALA));
  }, []);

  /* Jede Seite in ihrer eigenen Auffanglinie. Der Schlüssel ist der Weg:
     Wer nach einem Absturz woandershin geht, bekommt eine frische Hülle. */
  const gefangen = (seite) => (
    <Auffanglinie bereich key={weg}>
      <Suspense fallback={<div className="mitte"><div className="leerer-zustand">Einen Augenblick …</div></div>}>
        {seite}
      </Suspense>
    </Auffanglinie>
  );

  /* Das Abrufen ist der verbindliche Lernweg und bekommt die ganze Fläche. */
  if (teile[0] === "abrufen") {
    // /abrufen/<fach>/ordner/<id,id>: nur diese Ordner (core/fachordner.js)
    /* /abrufen/alle/…: alle Fächer ohne Fächerwahl (von der Startseite). */
    const alle = teile[1] === "alle";
    const start = teile.indexOf("start");
    return gefangen(<Abrufen fachId={alle ? null : teile[1] || null} alleFaecher={alle}
      ordnerAuswahl={teile[2] === "ordner" && teile[3] ? teile[3].split(",") : null}
      stapelAuswahl={teile[2] === "stapel" && teile[3] ? teile[3].split(",") : null}
      // …/bruecke/<schlüssel,…>: genau diese Karten (M4, core/bruecke.js)
      brueckeSchluessel={teile[2] === "bruecke" && teile[3] ? teile[3].split(",").map(decodeURIComponent) : null}
      // …/stapel/<id>/ganz: alle Karten des Stapels (nicht Fälliges als Übung)
      ganzerStapel={teile[2] === "stapel" && teile[4] === "ganz"}
      // …/start/<karte:richtung>/<konfidenz>: aus dem Stapel, Einschätzung schon gesetzt
      startSchluessel={start > 0 && teile[start + 1] ? decodeURIComponent(teile[start + 1]) : null}
      startKonfidenz={start > 0 && teile[start + 2] ? Number(teile[start + 2]) : null}
      aufSchliessen={() => zurueck("/faecher")} />);
  }

  /* Fragen ist ein Modus wie die anderen: ganze Fläche, eigener Kopf. Im
     Seitenrahmen stand die Logo-Leiste doppelt da und die Navigierleiste
     blieb stehen (8.12.2026). */
  if (teile[0] === "fragen") {
    return gefangen(<Fragen
      bereichArt={teile[1] === "fehler" ? "fehler" : teile[1] === "nachpruefung" ? "nachpruefung"
        : teile[1] === "haerte" ? "haerte" : teile[1] ? "fach" : "alles"}
      bereichId={teile[1] === "fehler" ? (teile[2] || null)
        : teile[1] === "nachpruefung" || teile[1] === "haerte" ? null : (teile[1] || null)}
      aufSchliessen={() => zurueck(teile[1] === "fehler" ? "/fehler" : teile[1] === "nachpruefung" ? START : "/")} />);
  }

  if (teile[0] === "erklaeren") {
    return gefangen(<Feynman erklaerungId={teile[1] || null}
      aufSchliessen={() => (teile[1] ? zurueckZu("/erklaeren") : zurueck("/faecher"))} />);
  }

  if (teile[0] === "pruefung") {
    return gefangen(<Pruefung pruefungId={teile[1] || null}
      aufSchliessen={() => (teile[1] ? zurueckZu("/pruefung") : zurueck("/faecher"))} />);
  }

  if (teile[0] === "tutor") {
    return gefangen(<Tutor tutorSchluessel={teile[1] || null}
      aufSchliessen={() => (teile[1] ? zurueckZu("/tutor") : zurueck("/faecher"))} />);
  }

  if (teile[0] === "vorab" && teile[1]) {
    return gefangen(<Pretest setId={teile[1]} aufSchliessen={() => zurueckZu("/stapel/" + teile[1])} />);
  }

  /* Probelauf mit einem gelöschten Stapel (ui/KorbLauf.jsx):
     /papierkorb/stapel/<id>/<modus>, beim Abrufen mit …/start/<karte>/<k>. */
  if (teile[0] === "papierkorb" && teile[1] === "stapel" && teile[3]) {
    const setId = teile[2];
    const modus = teile[3];
    const zumStapel = () => zurueckZu("/papierkorb/stapel/" + setId);
    const Modus = {
      karten: Karteikarten, lernen: Lernen, schreiben: Schreiben, buchstabieren: Buchstabieren,
      test: Test, zuordnen: Zuordnen, meteor: Meteor,
    }[modus];
    if (Modus || modus === "abrufen") {
      return gefangen(
        <KorbLauf stapelId={setId}>
          {(s) => (Modus ? <Modus setId={setId} aufSchliessen={zumStapel} /> : (
            <Abrufen fachId={s.subjectId} stapelAuswahl={[setId]}
              startSchluessel={teile[5] ? decodeURIComponent(teile[5]) : null}
              startKonfidenz={teile[6] ? Number(teile[6]) : null}
              aufSchliessen={zumStapel} />))}
        </KorbLauf>);
    }
  }

  /* Lernmodi bekommen die ganze Fläche. */
  if (teile[0] === "stapel" && teile[2] && teile[2] !== "bearbeiten"
    && teile[2] !== "entwuerfe") {
    const setId = teile[1];
    const modus = teile[2];
    const gemeinsam = { setId, aufSchliessen: () => zurueckZu("/stapel/" + setId) };
    // Nur ein Abschnitt? (siehe UebungsBereich in modes/gemeinsam.jsx)
    const bereich = teile[3]
      ? (stapel.find((s) => s.id === setId)?.abschnitte || []).find((a) => a.id === teile[3]) || null
      : null;
    const mitBereich = (seite) => gefangen(
      <UebungsBereich.Provider value={bereich}>{seite}</UebungsBereich.Provider>);
    if (modus === "karten") return mitBereich(<Karteikarten {...gemeinsam} />);
    if (modus === "lernen") return mitBereich(<Lernen {...gemeinsam} />);
    if (modus === "schreiben") return mitBereich(<Schreiben {...gemeinsam} />);
    if (modus === "buchstabieren") return mitBereich(<Buchstabieren {...gemeinsam} />);
    if (modus === "test") return mitBereich(<Test {...gemeinsam} />);
    if (modus === "zuordnen") return mitBereich(<Zuordnen {...gemeinsam} />);
    if (modus === "meteor") return mitBereich(<Meteor {...gemeinsam} />);
    if (modus === "thema") return mitBereich(<Thema {...gemeinsam} />);
    if (modus === "aufgaben") return mitBereich(<Aufgaben {...gemeinsam} />);
  }

  let inhalt = <Bibliothek ordnerId={null} />;
  if (teile[0] === "start") inhalt = <Startseite />;
  else if (teile[0] === "ordner") inhalt = <Bibliothek ordnerId={teile[1]} />;
  else if (teile[0] === "suche") inhalt = <Bibliothek suchbegriff={decodeURIComponent(teile[1] || "")} />;
  else if (teile[0] === "stapel" && teile[2] === "bearbeiten") inhalt = <Bearbeiten setId={teile[1]} zielKarte={teile[3] || null} />;
  else if (teile[0] === "stapel" && teile[2] === "entwuerfe") inhalt = <EntwuerfeAnsicht setId={teile[1]} />;
  else if (teile[0] === "stapel" && zweiSpalten)
    inhalt = <ListeUndDetail liste={<Bibliothek />} detail={<Stapelansicht setId={teile[1]} />} />;
  else if (teile[0] === "stapel") inhalt = <Stapelansicht setId={teile[1]} />;
  else if (teile[0] === "einstellungen")
    inhalt = <Einstellungen teil={teile[1] || null} aufAbgleich={() => abgleichen(false)} />;
  else if (teile[0] === "statistik") inhalt = <Statistik />;
  else if (teile[0] === "papierkorb") inhalt = <Papierkorb art={teile[1] || null} kennung={teile[2] || null} />;
  /* Am breiten Rechner Liste und Detail nebeneinander (17.12.2026). */
  else if (teile[0] === "fach" && zweiSpalten)
    inhalt = <ListeUndDetail liste={<Faecher />}
      detail={<FachSeite fachId={teile[1]} ordnerId={teile[2] === "ordner" ? teile[3] : null} />} />;
  else if (teile[0] === "faecher") inhalt = <Faecher />;
  else if (teile[0] === "fach")
    inhalt = <FachSeite fachId={teile[1]} ordnerId={teile[2] === "ordner" ? teile[3] : null} />;
  else if (teile[0] === "kalibrierung") inhalt = <Kalibrierung />;
  else if (teile[0] === "auswertung") inhalt = <Auswertung />;
  else if (teile[0] === "fehler") inhalt = <Fehlerheft fachId={teile[1] || null} />;
  else if (teile[0] === "punkte") inhalt = <Noten />;
  else if (teile[0] === "hilfe") inhalt = <Hilfe frage={teile[1] || null} />;
  // Vom Quizlet-Knopf: die Karten stehen im Weg (core/quizletknopf.js).
  else if (teile[0] === "quizlet") inhalt = <QuizletUebernahme daten={teile[1] || ""} />;

  return (
    <div className="huelle">
      <Seitenleiste offen={leisteOffen} aufSchliessen={() => setLeisteOffen(false)}
        aufAbgleich={() => abgleichen(false)} />
      {leisteOffen && (
        <div className="schleier nur-schmal" style={{ zIndex: 45 }}
          onClick={() => setLeisteOffen(false)} />
      )}
      <main className="buehne">
        {/* Der Abstand steht im Stilblatt, nicht hier: Auf dem iPhone muss
            oben die Statusleiste ausgeglichen werden, und ein fest
            eingetragener Wert kann das nicht. */}
        <MenueStreifen />
        {gefangen(inhalt)}
      </main>
      {erstellt && <ErstellenBlatt fachId={teile[0] === "fach" ? teile[1] : null}
        aufSchliessen={() => setErstellt(false)} />}
      {/* Eine offene Abrufen-Runde: „Fortsetzen“ über der Navigierleiste. */}
      <RundenLeiste weg={teile} />
      <Fussleiste weg={teile} faellig={offen?.heute ?? offen?.gesamt ?? 0} aufMehr={() => setLeisteOffen(true)} />
    </div>
  );
}
