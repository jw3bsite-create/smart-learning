/*
 * „Zuletzt gelernt“ auf der Startseite: nur Stapel, die man bewusst geöffnet
 * hat — die Stapelansicht, ein Übungsmodus, das Abrufen eines einzelnen
 * Stapels. Wer ein Fach oder „alle Fächer“ abruft, öffnet keinen Stapel; vorher
 * füllte sich die Liste mit Stapeln, deren Karten dort zufällig dran waren
 * (vom Nutzer gemeldet, 01.12.2026).
 *
 * Im Gerät gemerkt. Dazu zählen auf der Startseite die Übungsantworten aus
 * der Historie, die auch von anderen Geräten kommen.
 */

const SCHLUESSEL = "kk:zuletztStapel";
const EREIGNIS = "kk-zuletzt";
const HOECHSTENS = 20;

export function zuletztLesen() {
  try {
    const liste = JSON.parse(localStorage.getItem(SCHLUESSEL));
    return Array.isArray(liste) ? liste : [];
  } catch (e) {
    return [];
  }
}

export function stapelGeoeffnet(setId, zeit = Date.now()) {
  if (!setId) return;
  const neu = [{ setId, zeit }, ...zuletztLesen().filter((x) => x.setId !== setId)].slice(0, HOECHSTENS);
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(neu)); } catch (e) { /* voll oder gesperrt */ }
  try { window.dispatchEvent(new Event(EREIGNIS)); } catch (e) { /* ohne Fenster */ }
}

/** Modi, deren Antworten kein bewusstes Öffnen eines Stapels bedeuten. */
export const NICHT_GEOEFFNET = new Set(["abrufen", "endspurt", "fragen", "pretest"]);
