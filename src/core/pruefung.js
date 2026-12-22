/* Eine Prüfung auf Zeit, ohne Oberfläche. Die Daten baut core/model.js (neuePruefung). */

const MINUTE = 60000;

export const phaseVon = (p) => (!p?.begonnen ? "davor" : p.abgegeben ? "danach" : "laeuft");

/** Wann die Zeit um ist, 0 ohne Zeitnahme. */
export const endeVon = (p) => (p?.begonnen && p.minuten ? p.begonnen + p.minuten * MINUTE : 0);

/**
 * Was die Abgabe festhält. War die App zu, als die Zeit ablief, gilt das Ende
 * der Zeit und nicht der Augenblick, in dem jemand wieder hineinsieht.
 */
export function abgabe(p, text, jetzt) {
  const ende = endeVon(p);
  const wann = ende ? Math.min(jetzt, ende) : jetzt;
  return { text, abgegeben: wann, gebrauchteZeit: p.begonnen ? wann - p.begonnen : 0 };
}

/** Die Kriterien mit dem, was gefunden wurde; das eigene Urteil sticht. */
export function kriterienVon(p) {
  return (p?.kriterien || []).map((text, i) => {
    const gefunden = (p.ergebnis || []).find((e) => e.kriterium === text) || null;
    return { text, stand: p.selbstpruefung?.[i] || gefunden?.stand || "offen", stelle: gefunden?.stelle || "" };
  });
}

/** Restzeit als „1:29:05“ oder „9:05“. */
export function restText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const zwei = (n) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? h + ":" + zwei(m) + ":" + zwei(s % 60) : m + ":" + zwei(s % 60);
}

export const kriterienAus = (text) => String(text || "").split("\n").map((z) => z.trim().replace(/^[•\-–*]\s+/, "")).filter(Boolean);
