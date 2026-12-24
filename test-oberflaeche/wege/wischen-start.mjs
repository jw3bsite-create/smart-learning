/* „Weitermachen“ auf der Startseite rastet mittig ein. */
import { reihePruefen } from "../hilfen.mjs";

export const lage = { bestand: { doppelt: true } };
export const pruefen = (w) => reihePruefen(w, { name: "Weitermachen", weg: "/start", reiheWahl: ".weiter-reihe", karteWahl: ".weiter-karte", mittig: true });
