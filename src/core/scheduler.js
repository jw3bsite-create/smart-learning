/*
 * Der Lernplan.
 *
 * Zwei Dinge zugleich:
 *
 * 1. Fächer (nach Leitner). Jede Karte sitzt je Abfragerichtung in einem Fach
 *    von 0 bis 6. Richtig beantwortet steigt sie ein Fach auf, falsch fällt sie
 *    zurück. Daraus ergibt sich, wie eine Karte abgefragt wird: frisch als
 *    Auswahlfrage, später als Schreibaufgabe.
 * 2. Abstände. Mit dem Fach wächst der Abstand bis zur nächsten Wiederholung
 *    (10 Minuten, 1 Tag, 3, 7, 16, 35, 90). Der Faktor `ease` dehnt oder staucht
 *    diese Abstände je nachdem, wie sicher eine Karte sitzt — das ist der Kern
 *    von SM-2 und der Grund, warum verteiltes Üben mehr bringt als Pauken.
 */

const TAG = 24 * 3600 * 1000;
/** Abstand je Fach, in Tagen. */
export const ABSTAENDE = [0, 10 / 1440, 1, 3, 7, 16, 35, 90];
export const HOECHSTES_FACH = 7;

/**
 * Verbucht eine Antwort und gibt den neuen Stand zurück (ohne den alten zu
 * verändern). `qualitaet`: 0 falsch, 1 fast richtig, 2 richtig.
 */
export function bewerte(stand, richtung, qualitaet, zeit = Date.now()) {
  const alt = stand[richtung];
  const r = { ...alt };
  r.reps += 1;

  if (qualitaet >= 2) {
    r.box = Math.min(HOECHSTES_FACH, r.box + 1);
    r.correct += 1;
    r.ease = Math.min(3.2, r.ease + 0.08);
  } else if (qualitaet === 1) {
    // Fast richtig: die Karte bleibt, wo sie ist, kommt aber bald wieder.
    r.correct += 1;
    r.ease = Math.max(1.3, r.ease - 0.05);
  } else {
    r.box = r.box >= 4 ? r.box - 2 : Math.max(0, r.box - 1);
    r.wrong += 1;
    r.lapses += 1;
    r.ease = Math.max(1.3, r.ease - 0.2);
  }

  const tage = (ABSTAENDE[Math.min(r.box, ABSTAENDE.length - 1)] || 0) *
    (r.box >= 2 ? r.ease / 2.5 : 1);
  r.interval = tage;
  r.due = zeit + Math.max(qualitaet >= 2 ? 60 * 1000 : 30 * 1000, tage * TAG);

  return { ...stand, [richtung]: r, seen: (stand.seen || 0) + 1, lastSeen: zeit,
    updatedAt: zeit };
}

export function faellig(stand, richtung, zeit = Date.now()) {
  if (!stand) return true;
  const r = stand[richtung];
  return !r || r.reps === 0 || (r.due || 0) <= zeit;
}
