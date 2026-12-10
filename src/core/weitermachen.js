/*
 * „Weitermachen“ auf der Startseite (10.12.2026, Wunsch des Nutzers): der
 * Stapel, der zuletzt in den Karteikarten offen war, mit der Stelle, an der
 * man aufgehört hat. Reine Rechnung; gelesen wird im Gerät (localStorage).
 */

export const LETZTE_KARTEIKARTEN = "kk:letzteKarteikarten";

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
    if (!s || s.lerntag !== lerntag) return null;
    const gesamt = s.wv?.folge?.length || 0;
    const stelle = Math.max(0, Math.min(s.stelle || 0, gesamt));
    if (!gesamt || stelle >= gesamt) return null;
    return { setId: letzte.setId, stelle, gesamt, zeit: letzte.zeit || 0 };
  } catch (e) {
    return null;
  }
}
