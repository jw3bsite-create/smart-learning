/*
 * Was im Hintergrund läuft, solange die App offen ist: der Abgleich mit der
 * Cloud, die Erinnerung, die Vorschau für die Push-Nachricht und die
 * tägliche Kopie im Browser.
 */

import { useCallback, useEffect, useRef } from "react";
import { useDaten } from "../core/store.jsx";
import * as wolke from "../core/cloud.js";
import { sollAbgleichen, neuLadenNoetig } from "../core/abgleichtakt.js";
import * as erinnerung from "../core/erinnerung.js";
import { geraetAbmelden, lageSchreiben } from "../core/push.js";
import * as tagessicherung from "../core/tagessicherung.js";
import { tagesplan } from "../core/pushplan.js";
import { zustaendeImPlan } from "../core/warteschlange.js";
import { tagesLage } from "../core/straehne.js";
import { kontoName, istPersoenlicherMerker } from "../core/konto.js";
import { herunterladen } from "../core/datei.js";
import { dateiname } from "../core/sicherung.js";
import { useDoppelteSuche } from "./doppelte.js";
import { hinweisen, bestaetigen } from "./Rueckfragen.jsx";

const persoenlicheMerker = () => {
  try { return Object.fromEntries(Object.keys(localStorage).filter(istPersoenlicherMerker).map((s) => [s, localStorage.getItem(s)])); } catch { return {}; }
};

/** Hält alles am Laufen und gibt `abgleichen(still)` zurück. */
export function useHintergrund() {
  const daten = useDaten();
  useDoppelteSuche();
  const { bereit, verlaufDa, setWolkeStand, setAenderungsMelder, neuLaden } = daten;
  const abgleichLaeuft = useRef(false);
  const abgleichZuletzt = useRef(0);      // Beginn des letzten Abgleichs (core/abgleichtakt.js)
  const abgleichNochmal = useRef(false);  // während eines Laufs verlangt → gleich danach noch einmal
  // Der jüngste Stand für den stündlichen Takt — sonst prüfte er mit Zahlen vom Start.
  const aktuell = useRef(daten);
  aktuell.current = daten;
  const anstoss = useRef(null);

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
        const meins = await bestaetigen(k.ausLink ? {
          titel: "Ist das dein Konto?",
          text: "Ein Link hat dich angemeldet, als " + kontoName(k.aktuell) + ". Ist das dein Konto, kommt alles von "
            + "diesem Gerät dorthin. Kennst du es nicht, melde dich ab, dann bleibt alles nur hier.",
          ja: "Ja, mein Konto", nein: "Nein, abmelden",
        } : {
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
        if (k.ausLink) {
          await wolke.abmelden().catch(() => {});
          setWolkeStand({ zustand: "aus", zeit: Date.now(), text: "Abgemeldet." });
          return;
        }
      }
      const neu = await bestaetigen({
        titel: "Daten eines anderen Kontos",
        text: "Auf diesem Gerät liegen die Karten von " + kontoName(k.gebunden) + ". Angemeldet bist du als "
          + kontoName(k.aktuell) + ", darum wird nichts abgeglichen. Neu beginnen: Anchor lädt vorher eine "
          + "Sicherungsdatei herunter, legt eine Kopie im Browser ab, leert die Karten, angefangene Texte und die Einrichtung des Sprachmodells "
          + "und holt die Karten von " + kontoName(k.aktuell) + " aus der Cloud. Meldet sich das andere Konto hier wieder an, "
          + "kommt alles zurück, nur Schlüssel sind neu einzutragen.",
        ja: "Für " + kontoName(k.aktuell) + " neu beginnen", nein: "Abmelden",
      });
      if (neu) {
        const d = aktuell.current;
        herunterladen(dateiname("kontowechsel"), JSON.stringify(await d.alsSicherung()), "application/json");
        const zurueck = await d.datenFuerKontowechselLeeren({ neu: k.aktuell, merker: persoenlicheMerker() });
        try {
          for (const s of Object.keys(persoenlicheMerker())) localStorage.removeItem(s);
          for (const [s, wert] of Object.entries(zurueck)) localStorage.setItem(s, wert);
        } catch { /* gesperrt: dann eben nicht */ }
        geraetAbmelden().catch(() => {});      // sonst kämen hier weiter die Erinnerungen des anderen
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
        zustand: ergebnis.medienFehler || ergebnis.zuGross ? "fehler" : "gut", zeit: ergebnis.zeit,
        text: ergebnis.geholt + " geholt, " + ergebnis.geschickt + " geschickt"
          + (ergebnis.bilder ? ", " + ergebnis.bilder + " Bilder und Aufnahmen" : "")
          + (ergebnis.medienFehler
            ? ". Bilder und Aufnahmen gingen nicht: " + ergebnis.medienFehler : "")
          + (ergebnis.zuGross ? ". " + (ergebnis.zuGross === 1 ? "Ein Eintrag ist" : ergebnis.zuGross + " Einträge sind") + " zu groß für die Cloud" : ""),
      });
    } catch (fehler) {
      if (fehler.betroffen) await neuLaden(fehler.betroffen).catch(() => {});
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
    if (!bereit || !verlaufDa) return;            // die Strähne zählt über alle Antworten
    const pruefen = () => {
      const { faellig } = aktuell.current.offen;
      const lage = tagesLage(aktuell.current.reviews, faellig);
      if (!lage.heuteGeschafft) erinnerung.vielleichtErinnern({ faellig, text: lage.text });
    };
    pruefen();
    const takt = setInterval(pruefen, 5 * 60000);
    return () => clearInterval(takt);
  }, [bereit, verlaufDa]);

  /*
   * Die Vorschau für die Push-Erinnerung (core/push.js): wie viele Karten an
   * den nächsten Tagen fällig sind. Geschrieben wird, wenn sich etwas
   * geändert hat und eine halbe Minute Ruhe ist — nach einer Lernrunde also
   * gleich, damit abends keine Nachricht über Erledigtes kommt. Ohne Cloud
   * oder ohne die Tabelle bleibt es still.
   */
  const { karten, zustaende, stapelVon, wolkeLesen, wolkeAbonnieren } = daten;
  useEffect(() => {
    if (!bereit) return undefined;
    const schreiben = () =>
      lageSchreiben(tagesplan(zustaendeImPlan(karten, zustaende, stapelVon))).catch(() => {});
    let t = setTimeout(schreiben, 30000);
    /* Nach jedem Abgleich noch einmal: Vorher war vielleicht keine Cloud da. */
    const ab = wolkeAbonnieren(() => { if (wolkeLesen().zustand !== "arbeitet") { clearTimeout(t); t = setTimeout(schreiben, 30000); } });
    /* Wer nach dem Lernen gleich zum Startbildschirm wischt, wartet keine
       halbe Minute. Dann sofort — sonst zählt die Erinnerung am Abend
       (Kurzbefehl, Push) Karten, die längst erledigt sind. lageSchreiben
       schreibt nur, wenn sich etwas geändert hat. */
    const weg = () => { if (document.visibilityState === "hidden") schreiben(); };
    document.addEventListener("visibilitychange", weg);
    return () => { ab(); clearTimeout(t); document.removeEventListener("visibilitychange", weg); };
  }, [bereit, karten, zustaende, stapelVon, wolkeLesen, wolkeAbonnieren]);

  /* Einmal am Tag eine Kopie im Browser, kurz nach dem Start und still. */
  useEffect(() => {
    if (!bereit) return undefined;
    const t = setTimeout(() => { tagessicherung.lokalSichern().catch(() => {}); }, 8000);
    return () => clearTimeout(t);
  }, [bereit]);

  return abgleichen;
}
