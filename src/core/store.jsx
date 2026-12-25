/*
 * Der gemeinsame Datenbestand — die Brücke zu React.
 *
 * Die Daten und jede Änderung daran stehen in core/bestand.js, ohne React
 * und darum prüfbar. Hier wird der Bestand nur angehängt: Jede Komponente,
 * die `useDaten()` ruft, bekommt den jetzigen Stand, die Befehle und ein paar
 * abgeleitete Nachschlagehilfen.
 *
 * Alles liegt im Speicher des Browsers und wird beim Start einmal vollständig
 * geladen. Bilder bleiben außen vor und werden erst geholt, wenn sie gezeigt
 * werden.
 */

import { mitAbgelaufenen, mitKlausurTermin, vergangeneKlausuren } from "./klausuren.js";
import { mitVerhaeltnis } from "./noten.js";
import { fachWohin, mitHeutigemFach } from "./fachverweis.js";
import { maskenVerzeichnis } from "./masken.js";
import { faecherSortiert } from "./ordnen.js";
import React, {
  createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore,
} from "react";
import { stummeDb } from "./papierkorb.js";
import { stellenVerbinden } from "../ui/stellen.js";
import { erzeugeBestand, STANDARD_EINSTELLUNGEN } from "./bestand.js";
import { heuteAnstehend, planVorgabenSetzen } from "./warteschlange.js";
import { aktiv as massnahmeAktiv } from "./massnahmen.js";
import { portionHeute, heuteAbgerufen, TAGESPORTION } from "./flow.js";

export { STANDARD_EINSTELLUNGEN };

const Zusammenhang = createContext(null);
let standNr = 0;

export function DatenSpeicher({ children }) {
  const bestand = useRef(null);
  if (!bestand.current) bestand.current = erzeugeBestand();
  useEffect(() => {
    bestand.current.aktionen.laden();
    return stellenVerbinden(bestand.current.aktionen);
  }, []);
  return <Bruecke bestand={bestand.current}>{children}</Bruecke>;
}

/**
 * Ein zweiter Bestand nur im Arbeitsspeicher, der nichts speichert und nicht
 * abgeglichen wird: der Probelauf mit Gelöschtem (core/papierkorb.js).
 * `probe` ist darin wahr.
 */
export function ProbeSpeicher({ anfang, children }) {
  const [bestand] = useState(() => erzeugeBestand({ db: stummeDb, anfang }));
  return <Bruecke bestand={bestand} probe>{children}</Bruecke>;
}

function Bruecke({ bestand, probe = false, children }) {
  const { lesen, abonnieren, aktionen } = bestand;
  const zustand = useSyncExternalStore(abonnieren, lesen);

  const { stapel, zustaende } = zustand;

  /* Fächer mit Klausuren: ihr Prüfungstermin ist die nächste kommende
     Klausur (core/klausuren.js). Neu gerechnet, wenn sich die Fächer
     ändern oder ein neuer Tag beginnt. */
  const heute = new Date().toDateString();
  /* Eigene Reihenfolge (`reihenfolge`, Ziehen auf der Fächerseite); ohne sie
     bleibt die Reihenfolge des Anlegens. Alle, die Fächer lesen, sehen dieselbe. */
  const faecher = useMemo(() => faecherSortiert(zustand.faecher).map((f) => mitKlausurTermin(f)),
    [zustand.faecher, heute]);
  /* Was nur bis zu einer Klausur gebraucht wurde, kommt danach nicht mehr dran. */
  const karten = useMemo(() => mitAbgelaufenen(zustand.karten, vergangeneKlausuren(zustand.faecher)),
    [zustand.karten, zustand.faecher, heute]);

  /* Punkte-Fächer mit dem Verhältnis schriftlich zu mündlich aus den
     Einstellungen (`notenVerhaeltnis`), außer sie haben eigene Gewichte.
     Nur gelesen: Geschrieben wird weiter der gespeicherte Stand. */
  const verhaeltnis = zustand.einstellungen?.notenVerhaeltnis ?? null;
  const notenfaecher = useMemo(() => (verhaeltnis === null ? zustand.notenfaecher
    : (zustand.notenfaecher || []).map((n) => mitVerhaeltnis(n, verhaeltnis))),
  [zustand.notenfaecher, verhaeltnis]);

  /* Antworten und Sitzungen aus einem Fach, das in einem anderen aufging,
     zählen dort. Auch das ist nur gelesen (Regel 3). */
  const wohin = useMemo(() => fachWohin(zustand.faecher), [zustand.faecher]);
  const reviews = useMemo(() => mitHeutigemFach(zustand.reviews, wohin), [zustand.reviews, wohin]);
  const sitzungen = useMemo(() => mitHeutigemFach(zustand.sitzungen, wohin), [zustand.sitzungen, wohin]);

  /* ------------------------------ Ableitungen ------------------------- */
  const kartenNachStapel = useMemo(() => {
    const karte = new Map();
    for (const k of karten) {
      if (!karte.has(k.setId)) karte.set(k.setId, []);
      karte.get(k.setId).push(k);
    }
    for (const liste of karte.values())
      liste.sort((a, b) => (a.order - b.order) || a.id.localeCompare(b.id));
    return karte;
  }, [karten]);

  const stapelNachId = useMemo(() => new Map(stapel.map((s) => [s.id, s])), [stapel]);
  const fachNachId = useMemo(() => new Map(faecher.map((f) => [f.id, f])), [faecher]);

  const nachschlagen = useMemo(() => ({
    kartenVon: (setId) => kartenNachStapel.get(setId) || [],
    stapelVon: (setId) => stapelNachId.get(setId) || null,
    fachVon: (subjectId) => fachNachId.get(subjectId) || fachNachId.get(wohin.get(subjectId)) || null,
    /** Das Fach eines Stapels — über die Zuordnung des Stapels. */
    fachDesStapels: (setId) => {
      const s = stapelNachId.get(setId);
      return s?.subjectId ? fachNachId.get(s.subjectId) || null : null;
    },
  }), [kartenNachStapel, stapelNachId, fachNachId, wohin]);

  /*
   * Was insgesamt ansteht — eine Zählung für alle Stellen (Navigierleiste,
   * Seitenleiste, Startseite, „Alles abrufen“). Gezählt wird über die
   * Karten, nicht über die Lernstände: Lernstände gelöschter oder
   * abgehakter Karten zählten sonst mit, und oben stand „12 fällig", während
   * das Abrufen nichts fand. Und mit der Rechnung der Sitzung selbst
   * (`heuteAnstehend`), damit die Zahl zu dem passt, was das Abrufen bringt.
   */
  /* Das gemeinsame Tageslimit (M3) gilt für jede Zählung gleich: gesetzt
     vor dem ersten Zählen, in jedem Zeichnen (es ist nur eine Zahl). */
  const neuGesamt = zustand.einstellungen?.neuGesamtProTag || 0;
  /* Rückstau in Tagesportionen (f7, core/flow.js): Neue Karten pausieren in
     einem Fach im Rückstau — auch das für jede Zählung gleich. */
  const portionAn = massnahmeAktiv(zustand.einstellungen, "f7");
  const portion = Number(zustand.einstellungen?.tagesportion) || TAGESPORTION;
  planVorgabenSetzen({ neuGesamt, rueckstauPause: portionAn });

  /* Die Zahl hängt auch an der Uhr: Karten werden im Lauf des Tages fällig,
     um 4 Uhr beginnt ein neuer Lerntag. Vorher wurde nur neu gezählt, wenn
     sich Daten änderten — in einer offenen App (am PC) stand morgens die
     Zahl vom Vorabend, und die Erinnerung rechnete damit (2.12.2026).
     Gezählt wird darum alle fünf Minuten und beim Zurückkehren in die App;
     gleiche Zahlen geben dasselbe Objekt, sonst zeichnete alles neu. */
  const [takt, setTakt] = useState(0);
  useEffect(() => {
    const weiter = () => setTakt((t) => t + 1);
    const sichtbar = () => { if (document.visibilityState === "visible") weiter(); };
    const t = setInterval(weiter, 5 * 60000);
    document.addEventListener("visibilitychange", sichtbar);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", sichtbar); };
  }, []);
  const offenVorher = useRef(null);
  const offen = useMemo(() => {
    // Stapel ohne Fach kommen im Abrufen nicht vor, also auch nicht hier.
    const mitFach = (setId) => {
      const s = stapelNachId.get(setId);
      return s && s.subjectId && fachNachId.has(s.subjectId) ? s : null;
    };
    const h = heuteAnstehend({ karten, zustaende, stapelVon: mitFach, faecherVon: () => faecher });
    /* Die Tagesportion (f7): Bei Rückstau steht vorn, was heute noch dran
       ist (`heute`), nicht die ganze Menge (`gesamt`). Ohne Rückstau gleich. */
    const p = portionHeute({ gesamt: h.gesamt, heuteSchon: portionAn && h.rueckstau ? heuteAbgerufen(zustand.reviews) : 0,
      portion, rueckstau: portionAn && h.rueckstau });
    const neu = { ...h, heute: p.heute, rest: p.rest, portion: p.portion, portionGeschafft: p.geschafft };
    const alt = offenVorher.current;
    if (alt && ["gesamt", "faellig", "neu", "ungesehen", "heute", "portion"].every((x) => alt[x] === neu[x])) return alt;
    offenVorher.current = neu;
    return neu;
  }, [karten, zustaende, stapelNachId, fachNachId, faecher, neuGesamt, takt, portionAn, portion,
    portionAn ? zustand.reviews : null]);

  const wert = useMemo(() => ({
    ...zustand, faecher, karten, notenfaecher, reviews, sitzungen, ...aktionen, ...nachschlagen, kartenNachStapel, offen, probe, stand: ++standNr,
  }), [zustand, faecher, karten, notenfaecher, reviews, sitzungen, nachschlagen, kartenNachStapel, offen]);

  return <Zusammenhang.Provider value={wert}>{children}</Zusammenhang.Provider>;
}

/**
 * Bildmasken aller Karten (core/masken.js) — auch außerhalb des
 * Datenspeichers aufrufbar, dann ohne Masken. Für `Bild` in basis.jsx.
 */
export function useMaskenVerzeichnis() {
  const wert = useContext(Zusammenhang);
  return maskenVerzeichnis(wert?.karten);
}

/** Wie es um den Abgleich steht: `{ zustand, zeit, text }`. */
export function useWolkeStand() {
  const { wolkeLesen, wolkeAbonnieren } = useDaten();
  return useSyncExternalStore(wolkeAbonnieren, wolkeLesen);
}

/** Ein festgehaltener Stand für Seiten, die im Speicher ruhen (ui/Buehne.jsx). */
export const DatenVon = ({ wert, children }) => <Zusammenhang.Provider value={wert}>{children}</Zusammenhang.Provider>;

export function useDaten() {
  const wert = useContext(Zusammenhang);
  if (!wert) throw new Error("useDaten außerhalb des Datenspeichers");
  return wert;
}
