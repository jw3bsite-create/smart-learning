/* Dasselbe am PC: Dort stehen die Lerntage nie oben, sondern bleiben unten. */
import * as handy from "./weitere-runde.mjs";

export const lage = { ...handy.lage, pc: true };
export const { pruefen } = handy;
