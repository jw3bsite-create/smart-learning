/*
 * Das Tiefenprofil (17.12.2026, Auftrag „Tiefe“): Oben an der Oberfläche
 * treibt, was fällig ist; unten liegt, was sitzt.
 *
 * Jede Abfrage (Karte und Richtung) ist ein Punkt. Seine Tiefe folgt der
 * FSRS-Stabilität, logarithmisch: Ein Tag und ein Jahr sollen beide sichtbar
 * sein. Fällige liegen an der Wasserlinie, Ungesehene als Ringe darüber.
 * Bei vielen Abfragen werden die Punkte zu Schichten zusammengefasst; die
 * kleine Ansicht kennt nur drei (fällig, im Aufbau, gefestigt).
 *
 * Reine Rechnung, ohne React. Die Grafik trägt nie allein eine Information:
 * `profilText` liefert den Klartext daneben.
 */

import { istNeu, istFaellig } from "./fsrs.js";

/** Ab hier gilt eine Abfrage als gefestigt (Tage) — wie Stufe 3 in fsrs.js. */
export const GEFESTIGT_AB = 30;
/** Die tiefste Tiefe: ein Jahr Stabilität und mehr. */
export const BODEN_TAGE = 365;
/** Mehr Punkte zeichnet die große Ansicht nicht einzeln. */
export const HOECHSTENS_PUNKTE = 160;
/** So viele Schichten, wenn zusammengefasst wird. */
export const SCHICHTEN = 8;

/** Tiefe 0 (Wasserlinie) bis 1 (Boden) aus der Stabilität in Tagen. */
export function tiefeAus(stabilitaet) {
  const s = Math.max(0, Number(stabilitaet) || 0);
  return Math.min(1, Math.log1p(s) / Math.log1p(BODEN_TAGE));
}

/** Eine kleine, feste Streuung je Schlüssel — der Punkt springt nicht. */
export function streuung(schluessel) {
  let h = 2166136261;
  const s = String(schluessel || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** Die Art einer Abfrage: neu, faellig, aufbau, fest. */
export function artVon(zustand, jetzt = Date.now()) {
  if (istNeu(zustand)) return "neu";
  if (istFaellig(zustand, jetzt)) return "faellig";
  return (zustand.stability || 0) >= GEFESTIGT_AB ? "fest" : "aufbau";
}

/**
 * Das Profil einer Menge von Kartenzuständen.
 * Liefert die Zählung, die Punkte (oder Schichten) und die drei Schichten
 * der kleinen Ansicht. `schluessel` je Zustand: `id`, sonst `cardId:richtung`.
 */
export function tiefenprofil(zustaende, { jetzt = Date.now(), hoechstens = HOECHSTENS_PUNKTE } = {}) {
  const zaehlung = { neu: 0, faellig: 0, aufbau: 0, fest: 0, gesamt: 0 };
  const punkte = [];
  for (const z of zustaende || []) {
    if (!z || z.gesperrt) continue;
    const art = artVon(z, jetzt);
    zaehlung[art] += 1;
    zaehlung.gesamt += 1;
    const schluessel = z.id || (z.cardId + ":" + z.richtung);
    punkte.push({
      schluessel,
      art,
      /* Fällige an der Linie, Neue darüber (Tiefe null). */
      tiefe: art === "neu" ? null : art === "faellig" ? 0 : tiefeAus(z.stability),
      x: streuung(schluessel),
    });
  }
  const gesehen = punkte.filter((p) => p.art !== "neu");
  const zusammengefasst = gesehen.length > hoechstens;
  /* Schichten nach Tiefe: die oberste trägt die Fälligen. */
  let schichten = null;
  if (zusammengefasst) {
    schichten = Array.from({ length: SCHICHTEN }, (_, i) => ({
      von: i / SCHICHTEN, bis: (i + 1) / SCHICHTEN, anzahl: 0, faellig: 0,
    }));
    for (const p of gesehen) {
      const i = Math.min(SCHICHTEN - 1, Math.floor(p.tiefe * SCHICHTEN));
      schichten[i].anzahl += 1;
      if (p.art === "faellig") schichten[i].faellig += 1;
    }
  }
  return {
    zaehlung,
    punkte: zusammengefasst ? punkte.filter((p) => p.art === "neu") : punkte,
    schichten,
    drei: [
      { art: "faellig", anzahl: zaehlung.faellig },
      { art: "aufbau", anzahl: zaehlung.aufbau },
      { art: "fest", anzahl: zaehlung.fest },
    ],
  };
}

/** Der Klartext daneben: „12 fällig, 15 neu“, auf Wunsch mit den übrigen. */
export function profilText(zaehlung, { lang = false } = {}) {
  const teile = [];
  if (zaehlung.faellig) teile.push(zaehlung.faellig + " fällig");
  if (zaehlung.neu) teile.push(zaehlung.neu + " neu");
  if (lang) {
    if (zaehlung.aufbau) teile.push(zaehlung.aufbau + " im Aufbau");
    if (zaehlung.fest) teile.push(zaehlung.fest + " gefestigt");
  }
  if (!teile.length) return zaehlung.gesamt ? "nichts offen" : "noch leer";
  return teile.join(", ");
}
