/* Lernvorschläge (core/vorschlaege.js): welcher Weg lohnt, nie welche Karten. */

import { useMemo } from "react";
import { doppeltVorschlag } from "../core/aehnlich.js";
import { heuteEingefuehrt } from "../core/warteschlange.js";
import { VORSCHLAG_AB, dosisVorschlag, neueJeFach } from "../core/neuedosis.js";
import { neueKarten } from "../core/neuekarten.js";
import { VORSCHLAG } from "../core/stellen.js";
import { lernvorschlaege } from "../core/vorschlaege.js";
import { aktiv } from "../core/massnahmen.js";
import { useDaten } from "../core/store.jsx";
import { doppelteFunde } from "./doppelte.js";
import { STELLEN_EREIGNIS, stelleMerken, useStellenStand } from "./stellen.js";

/** Was über einen weggetippten Vorschlag gemerkt ist, oder null. */
export function vorschlagWeg(id) {
  try { return JSON.parse(localStorage.getItem(VORSCHLAG + id)); } catch { return null; }
}

/** Wegtippen: sofort hier, mit dem Abgleich auch auf den anderen Geräten. */
export function vorschlagWegtippen(id, angaben = {}) {
  const inhalt = { ...angaben, zeit: Date.now() };
  try { localStorage.setItem(VORSCHLAG + id, JSON.stringify(inhalt)); } catch { /* gesperrt: kommt nach dem Neuladen wieder */ }
  stelleMerken("vorschlag:" + id, inhalt, inhalt.zeit);
  window.dispatchEvent(new CustomEvent(STELLEN_EREIGNIS, { detail: ["vorschlag:" + id] }));
}

/** Nur hier erledigt: Einstellungen gelten je Gerät, das andere soll noch fragen. Zeit 0 bleibt im Gerät. */
export function vorschlagErledigt(id) {
  try { localStorage.setItem(VORSCHLAG + id, JSON.stringify({ zeit: 0 })); } catch { /* gesperrt */ }
}

/** Was ein Limit für neue Karten bedeutet: die Angaben für `dosisSatz` und `dosisVorschlag`. */
export function useNeueDosis(an = true) {
  const { karten, zustaende, stapelVon, faecher, stapel, ordner, offen, einstellungen } = useDaten();
  return useMemo(() => an && {
    jeFach: neueJeFach({ karten, zustaende, stapelVon, faecher }), limit: einstellungen.neuGesamtProTag || 0,
    schon: heuteEingefuehrt(Object.values(zustaende)), heuteNeu: offen.neu, stapel, ordner,
  }, [an, karten, zustaende, stapelVon, faecher, stapel, ordner, offen, einstellungen.neuGesamtProTag]);
}

export function useLernvorschlaege() {
  const { reviews, karten, entwuerfe, faecher, stapel, offen, einstellungen, fachVon } = useDaten();
  const stand = useStellenStand();
  /* Einmal gefragt genügt; gerechnet wird nur, wenn es etwas vorzuschlagen gibt. */
  const fragen = useMemo(() => !einstellungen.neuGesamtProTag && offen.ungesehen > VORSCHLAG_AB && !vorschlagWeg("neuedosis"),
    [einstellungen.neuGesamtProTag, offen, stand]);
  const angaben = useNeueDosis(fragen);
  const dosis = useMemo(() => (angaben ? dosisVorschlag(angaben) : null), [angaben]);
  /* Ein neuer Fund kommt zu den weggetippten dazu, sonst stünden die alten wieder da. */
  const doppelt = useMemo(() => {
    const weg = vorschlagWeg("doppelt")?.namen;
    const v = doppeltVorschlag(doppelteFunde(), { stapel, fachVon, weg: Array.isArray(weg) ? weg : [] });
    return v && { ...v, merken: { namen: [...(Array.isArray(weg) ? weg : []), ...v.namen].slice(-500) } };
  }, [stapel, fachVon, stand]);
  return useMemo(() => lernvorschlaege({ reviews, karten, faecher, stapel, dosis, doppelt, offen: offen.gesamt, neu: neueKarten({ karten, entwuerfe, stapel }).length, heftWeg: einstellungen.heftWeg, nachpruefung: aktiv(einstellungen, "m2") }),
    [reviews, karten, entwuerfe, faecher, stapel, dosis, doppelt, offen, einstellungen]);
}
