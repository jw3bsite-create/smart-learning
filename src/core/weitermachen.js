/*
 * „Weitermachen“ auf der Startseite (10.12.2026, Wunsch des Nutzers): der
 * Stapel, der zuletzt in den Karteikarten offen war, mit der Stelle, an der
 * man aufgehört hat. Reine Rechnung; gelesen wird im Gerät (localStorage).
 */

export const LETZTE_KARTEIKARTEN = "kk:letzteKarteikarten";

/*
 * Wie lange die Stelle in den Karteikarten gilt (16.12.2026, Wunsch des
 * Nutzers: „War man auf Karte 7, soll es dort weitergehen“). Vorher verfiel
 * sie um 4 Uhr, am nächsten Tag stand wieder „1 von x“. Jetzt gilt sie
 * STAND_GILT_TAGE Lerntage, je Stapel für sich — seit dem 22.12.2026 ein Jahr
 * lang statt 30 Tage: Sie soll je Stapel erhalten bleiben.
 */
export const STAND_GILT_TAGE = 365;

/** Gilt ein Stand vom Lerntag `von` heute (`heute`) noch? */
export function standGilt(von, heute, laengstens = STAND_GILT_TAGE) {
  if (!von || !heute) return false;
  if (von === heute) return true;
  const a = Date.parse(von + "T12:00:00"), b = Date.parse(heute + "T12:00:00");
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  const tage = Math.round((b - a) / 86400000);
  return tage >= 0 && tage <= laengstens;
}

/**
 * @param {(schluessel: string) => string|null} lesen  etwa localStorage.getItem
 * @param {string} lerntag  heutiger Lerntag (tagesSchluessel)
 * @returns {{ setId: string, stelle: number, gesamt: number, zeit: number } | null}
 *   null, wenn nichts offen ist: kein Stapel gemerkt, Stand verfallen oder durch.
 */
export function offeneKarteikarten(lesen, lerntag) {
  try {
    const letzte = JSON.parse(lesen(LETZTE_KARTEIKARTEN));
    if (!letzte?.setId) return null;
    const s = JSON.parse(lesen("kk:karteikarten:" + letzte.setId));
    if (!s || !standGilt(s.lerntag, lerntag)) return null;
    const gesamt = s.wv?.folge?.length || 0;
    const stelle = Math.max(0, Math.min(s.stelle || 0, gesamt));
    if (!gesamt || stelle >= gesamt) return null;
    /* Die Karten der Folge, einmal je Karte und in Folgenordnung; `start` ist
       die Stelle der aktuellen Karte darin (Wiedervorlagen wiederholen Karten). */
    const ids = [];
    for (const e of s.wv.folge) if (e?.id && !ids.includes(e.id)) ids.push(e.id);
    const start = Math.max(0, ids.indexOf(s.wv.folge[stelle]?.id));
    return { setId: letzte.setId, stelle, gesamt, zeit: letzte.zeit || 0, ids, start };
  } catch (e) {
    return null;
  }
}

/** Der Karteikarten-Stand eines Stapels von heute, oder null (verfallen, durch, fehlt). */
export function karteikartenStand(lesen, setId, lerntag) {
  try {
    const s = JSON.parse(lesen("kk:karteikarten:" + setId));
    if (!s || !standGilt(s.lerntag, lerntag)) return null;
    const folge = s.wv?.folge || [];
    const gesamt = folge.length;
    const stelle = Math.max(0, Math.min(s.stelle || 0, gesamt));
    if (!gesamt || stelle >= gesamt) return null;
    const ids = [];
    for (const e of folge) if (e?.id && !ids.includes(e.id)) ids.push(e.id);
    return { stelle, gesamt, ids, start: Math.max(0, ids.indexOf(folge[stelle]?.id)) };
  } catch (e) {
    return null;
  }
}

/*
 * „Weitermachen“ je zuletzt gelerntem Stapel (15.12.2026, Wunsch des
 * Nutzers): Wo war ich zuletzt in diesem Stapel, und wie geht es dort
 * weiter?
 *
 * - karteikarten: Ein offener Stand von heute → die Karteikarten an dieser
 *   Stelle (Vorschau zum Blättern, sie verbucht nichts).
 * - abrufen: Die zuletzt gefragte Karte, **nur ihre Frage** — die Antwort
 *   zu zeigen hieße, die Lösung vor dem Abruf zu sehen (Leitsatz). Weiter geht
 *   es über den gemerkten Weg; das Abrufen setzt eine gespeicherte Runde von
 *   heute dort von selbst fort (Regel 93).
 * - sonst: der Stapel ab der zuletzt gesehenen Karte, samt ihrem Abschnitt.
 *
 * @param eintrag  aus ui/zuletzt.js: { setId, zeit, modus?, karteId?, weg? }
 * @param kk       karteikartenStand(…) des Stapels oder null
 * @param karten   die lebenden Karten des Stapels in Anzeigefolge
 * @param abschnitte  stapel.abschnitte
 */
export function weitermachenFeld({ eintrag, kk = null, karten = [], abschnitte = [] }) {
  if (!eintrag || !karten.length) return null;
  const nachId = new Map(karten.map((k) => [k.id, k]));
  const abschnittVon = (k) => (k?.abschnitt && abschnitte.find((a) => a.id === k.abschnitt)?.titel) || null;

  if (eintrag.modus === "karteikarten" && kk) {
    const liste = kk.ids.map((id) => nachId.get(id)).filter(Boolean);
    if (liste.length) {
      const start = Math.min(kk.start, liste.length - 1);
      return { art: "karteikarten", karten: liste, start, stelle: kk.stelle, gesamt: kk.gesamt,
        abschnitt: abschnittVon(liste[start]) };
    }
  }
  if (eintrag.modus === "abrufen" && eintrag.weg) {
    const karte = nachId.get(eintrag.karteId) || null;
    return { art: "abrufen", karte, richtung: eintrag.richtung || null, weg: eintrag.weg, abschnitt: abschnittVon(karte) };
  }
  const i = Math.max(0, karten.findIndex((k) => k.id === eintrag.karteId));
  return { art: "stapel", karten, start: i, abschnitt: abschnittVon(karten[i]) };
}
