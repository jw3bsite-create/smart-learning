/*
 * Die Probeadresse: Anchor mit erfundenem Bestand, zum Ausprobieren neuer
 * Oberflächen, ehe etwas veröffentlicht wird. `npx vite build --mode probe`
 * baut sie nach dist-probe; im gewöhnlichen Bau kommt hiervon nichts vor.
 *
 * Eingespielt wird nur in eine leere Datenbank. Was man in der Probe tut,
 * bleibt also in diesem Browser stehen. `#neu` beginnt von vorn.
 */
import * as db from "../../src/core/db.js";
import { probebestand } from "./bestand.js";
import { rohSchreiben } from "./einspielen.js";

export async function vorbereiten() {
  const neu = window.location.hash === "#neu";
  if (neu) {
    for (const ablage of db.STORES) await db.clear(ablage);
    try { localStorage.clear(); } catch { /* gesperrt */ }
  }
  if (!(await db.all("sets", { mitGeloeschten: true })).length) await rohSchreiben(probebestand({ schwierig: true, neue: true, doppelt: true }));
  if (neu || !window.location.hash.startsWith("#/")) window.location.hash = "#/start";
}
