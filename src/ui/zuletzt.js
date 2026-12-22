/*
 * „Zuletzt gelernt“ auf der Startseite: nur Stapel, die man bewusst geöffnet
 * hat — die Stapelansicht, ein Übungsmodus, das Abrufen eines einzelnen
 * Stapels. Wer ein Fach oder „alle Fächer“ abruft, öffnet keinen Stapel; vorher
 * füllte sich die Liste mit Stapeln, deren Karten dort zufällig dran waren
 * (vom Nutzer gemeldet, 01.12.2026).
 *
 * Im Gerät gemerkt und über ui/stellen.js mit abgeglichen. Dazu zählen auf der Startseite die Übungsantworten aus
 * der Historie, die auch von anderen Geräten kommen.
 */

import { stelleMerken } from "./stellen.js";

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
  stapelStelle(setId, {}, zeit);
}

/*
 * Wo man im Stapel zuletzt war (15.12.2026, „Weitermachen“ auf der
 * Startseite, core/weitermachen.js): `modus` (karteikarten | abrufen),
 * `karteId` und beim Abrufen der `weg` zurück. Ein bloßes Öffnen (leere
 * Angaben) behält, was schon gemerkt war — sonst löschte ein Blick in die
 * Stapelansicht die Stelle in den Karteikarten.
 */
export function stapelStelle(setId, angaben = {}, zeit = Date.now()) {
  if (!setId) return;
  const liste = zuletztLesen();
  const alt = liste.find((x) => x.setId === setId) || {};
  const eintrag = { ...alt, ...angaben, setId, zeit };
  const neu = [eintrag, ...liste.filter((x) => x.setId !== setId)].slice(0, HOECHSTENS);
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(neu)); } catch (e) { /* voll oder gesperrt */ }
  stelleMerken("zuletzt:" + setId, eintrag, zeit);
  try { window.dispatchEvent(new Event(EREIGNIS)); } catch (e) { /* ohne Fenster */ }
}

/** Die Liste, stets aktuell (React). */
export const ZULETZT_EREIGNIS = EREIGNIS;

/** Modi, deren Antworten kein bewusstes Öffnen eines Stapels bedeuten. */
export const NICHT_GEOEFFNET = new Set(["abrufen", "endspurt", "fragen", "pretest"]);
