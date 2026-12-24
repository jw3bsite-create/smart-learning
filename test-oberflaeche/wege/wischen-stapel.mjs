/* „Heute dran“ unter Stapel rastet links am Seitenrand ein. */
import { reihePruefen } from "../hilfen.mjs";

export const lage = { bestand: { doppelt: true } };
export const pruefen = (w) => reihePruefen(w, { name: "Heute dran", weg: "/", reiheWahl: ".heute-reihe", karteWahl: ".heute-karte", mittig: false });
