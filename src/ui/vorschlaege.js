/* Lernvorschläge (core/vorschlaege.js): welcher Weg lohnt, nie welche Karten. */

import { useMemo } from "react";
import { neueKarten } from "../core/neuekarten.js";
import { lernvorschlaege } from "../core/vorschlaege.js";
import { aktiv } from "../core/massnahmen.js";
import { useDaten } from "../core/store.jsx";

export function useLernvorschlaege() {
  const { reviews, karten, entwuerfe, faecher, stapel, offen, einstellungen } = useDaten();
  return useMemo(() => lernvorschlaege({ reviews, karten, faecher, stapel, offen: offen.gesamt, neu: neueKarten({ karten, entwuerfe, stapel }).length, heftWeg: einstellungen.heftWeg, nachpruefung: aktiv(einstellungen, "m2") }),
    [reviews, karten, entwuerfe, faecher, stapel, offen, einstellungen]);
}
