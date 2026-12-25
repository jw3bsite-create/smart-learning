/*
 * Die Notsicherung: alles aus der Datenbank in eine Datei, ohne Umweg.
 *
 * Gebraucht, wenn die App selbst nicht mehr steht — ein Absturz der Anzeige
 * oder ein Laden, das scheitert. Darum liest sie unmittelbar aus der
 * Datenbank und nicht aus dem Bestand der App; der könnte gerade der sein,
 * der nicht funktioniert. Bilder bleiben außen vor, damit die Datei auch
 * dann entsteht, wenn der Speicher knapp ist.
 */

import * as db from "./db.js";
import { FASSUNG } from "./sicherung.js";
import { herunterladen } from "./datei.js";

/** `lesen(ablage)` → alle Sätze samt Gelöschtem. Was sich nicht lesen lässt, steht unter `fehlt`. */
export async function notsicherungInhalt(lesen) {
  const daten = { fassung: FASSUNG, erzeugt: Date.now(), notsicherung: true, ohneMedien: true };
  for (const [ablage, feld] of Object.entries(db.SICHERUNG_FELDER)) {
    try { daten[feld] = await lesen(ablage); }
    /* Weglassen, nicht leer hinschreiben: Beim Einlesen mit „Alles ersetzen“ hieße leer „alles löschen“. */
    catch { (daten.fehlt ||= []).push(feld); }
  }
  return daten;
}

export async function notsicherungHerunterladen() {
  const daten = await notsicherungInhalt((ablage) => db.all(ablage, { mitGeloeschten: true }));
  try { daten.einstellungen = await db.getSetting("einstellungen", null); } catch (e) { /* ohne */ }
  const name = "anchor-notsicherung-"
    + new Date().toISOString().slice(0, 16).replace(":", "") + ".json";
  herunterladen(name, JSON.stringify(daten), "application/json");
}
