/*
 * Licht und Laune des Anglerfischs. Sein Licht ist die Strähne, sein Gesicht
 * folgt der Uhrzeit und dem, was eben gelernt wurde. Gerechnet wird nur aus den
 * Antworten, gespeichert nichts. Zu sehen ist er im Logbuch, am Rundenende und
 * im Widget, nie beim Abrufen und nie auf der Startseite.
 */

import { lerntage, rekordHeute, straehne as straehneVon, zaehltFuerTag } from "./straehne.js";

const STUNDE = 3600000;

/* ---------------------------------- Licht ---------------------------------- */

const DUNKEL = 0.06, ERSTER = 0.14, TEMPO = 11;

/** Wie weit der Anker nach `t` Tagen am Stück leuchtet, 0,06 bis 1. */
export const licht = (t) => (t ? ERSTER + (1 - ERSTER) * (1 - Math.exp(-t / TEMPO)) : DUNKEL);

/* Einen Lerntag weiter auf derselben Kurve, von jeder Helligkeit aus. */
const heller = (l) => 1 - (1 - Math.max(l, ERSTER)) * Math.exp(-1 / TEMPO);

/**
 * Das Licht heute, Tag für Tag aus den Antworten: Ein Lerntag hebt es entlang
 * der Kurve, ein verpasster nimmt ein Drittel weg. Auch ein Ruhetag, der die
 * Strähne hält. Heute gilt erst als verpasst, wenn der Tag vorbei ist.
 */
export function lichtVon(reviews, { mindest, jetzt = Date.now() } = {}) {
  const { tage, heute } = lerntage(reviews, { mindest, jetzt });
  const reihe = [...tage.keys()].filter((tag) => tag <= heute).sort((a, b) => a - b);
  let l = DUNKEL, vorher = reihe[0] - 1;
  const pause = (n) => { if (n > 0) l = Math.max(DUNKEL, l * (2 / 3) ** n); };
  for (const tag of reihe) {
    pause(tag - vorher - 1);
    l = heller(l);
    vorher = tag;
  }
  pause(heute - vorher - 1);
  return l;
}

/* ---------------------------------- Laune ---------------------------------- */

const uhr = (ms) => { const d = new Date(ms); return d.getHours() + d.getMinutes() / 60; };

/** Wie müde ihn die Uhrzeit macht: 0 wach, 1 schläft. Von 18:30 bis 22 Uhr fallen die Lider langsam zu. */
export const muede = (stunde) => (stunde < 6 || stunde >= 22 ? 1 : stunde < 18.5 ? 0 : 0.25 + ((stunde - 18.5) / 3.5) * 0.6);

/* Wie viele Karten die Strecke hat, die gerade läuft oder keine Stunde her ist; Pausen bis zu einer Stunde gehören dazu. */
function ebenGelernt(reviews, jetzt) {
  const antworten = (reviews || []).filter((r) => zaehltFuerTag(r) && r.zeit <= jetzt && r.zeit > jetzt - 24 * STUNDE).sort((a, b) => b.zeit - a.zeit);
  const karten = new Set();
  let ab = jetzt;
  for (const r of antworten) {
    if (ab - r.zeit >= STUNDE) break;
    karten.add(r.cardId);
    ab = r.zeit;
  }
  return karten.size;
}

/* Heute ist der 7. oder 30. Tag am Stück oder ein neuer Rekord, und der Tag zählt schon. */
const festtag = (straehne, rekord) => (straehne.heuteGeschafft || straehne.heuteGehalten)
  && (straehne.laenge === 7 || straehne.laenge === 30 || rekord);

/**
 * Wie er gerade dreinschaut: `{ miene, lid, licht }`, passend zu ui/Fisch.jsx.
 *   offen      wie viele Karten heute noch warten (`offen.gesamt` aus dem Bestand)
 *   straehne   aus straehne(), sonst hier gerechnet; `rekord` aus rekordHeute()
 */
export function laune({ jetzt = Date.now(), reviews = [], offen = null, mindest,
  straehne = straehneVon(reviews, { mindest, jetzt }), rekord = rekordHeute(reviews, { mindest, jetzt }) }) {
  const l = lichtVon(reviews, { mindest, jetzt }), stunde = uhr(jetzt), v = muede(stunde);
  const strahlt = { miene: "strahlt", lid: 0, licht: l }, feiert = festtag(straehne, rekord);
  const karten = ebenGelernt(reviews, jetzt);
  if (karten) {
    /* Jede Karte macht ihn ein Fünftel wacher, nach fünf ist er ganz da. */
    const noch = Math.max(0, v - karten * 0.2), wach = noch <= 0.05;
    if (feiert && (wach || v < 1)) return strahlt;
    return wach ? { miene: "froh", lid: 0, licht: l } : { miene: "muede", lid: noch * 0.8, licht: l };
  }
  if (v === 1 || offen === 0) return { miene: "schlaeft", lid: 1, licht: l * 0.55 };
  if (feiert) return strahlt;
  if (v) return { miene: "muede", lid: v * 0.8, licht: l };
  return { miene: stunde < 10 ? "neugierig" : "froh", lid: 0, licht: l };
}

/** Am Ende einer Runde ist er immer wach: froh, an einem besonderen Tag strahlt er. */
export function launeAmEnde({ jetzt = Date.now(), reviews = [], mindest,
  straehne = straehneVon(reviews, { mindest, jetzt }), rekord = rekordHeute(reviews, { mindest, jetzt }) } = {}) {
  return { miene: festtag(straehne, rekord) ? "strahlt" : "froh", lid: 0, licht: lichtVon(reviews, { mindest, jetzt }) };
}

/** Die Farbe des Wassers um ihn: mittags etwas heller, nachts fast schwarz. */
export function wasserFarbe(jetzt = Date.now()) {
  const tag = Math.max(0, Math.sin(((uhr(jetzt) - 5.5) / 16.5) * Math.PI));
  return `rgb(${[3 + 4 * tag, 17 + 27 * tag, 24 + 31 * tag].map(Math.round).join(", ")})`;
}
