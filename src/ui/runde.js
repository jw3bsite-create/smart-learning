/*
 * Wo die laufenden Abrufen-Runden liegen (Rechnung in core/runde.js).
 *
 * Im Gerät (localStorage), nicht im Abgleich: Eine Runde gehört zu dem
 * Gerät, auf dem man gerade lernt. Geschrieben wird nach jeder Handlung —
 * synchron, darum übersteht auch ein abrupt beendetes iPhone-Fenster den
 * letzten Stand. Wer zuhört (die Leiste „Fortsetzen“), erfährt jede
 * Änderung über ein Ereignis.
 *
 * Seit dem 17.12.2026 mehrere Runden (`kk:abrufRunden`, Liste, neueste
 * vorn); der alte Einzelplatz `kk:abrufRunde` wird beim Lesen übernommen.
 */

import { useEffect, useState } from "react";
import { rundenEinfuegen, rundenOhne, rundeAusListe } from "../core/runde.js";

const SCHLUESSEL = "kk:abrufRunden";
const ALT = "kk:abrufRunde";
const EREIGNIS = "kk-runde";

const melden = () => window.dispatchEvent(new Event(EREIGNIS));

function listeLaden() {
  try {
    const roh = localStorage.getItem(SCHLUESSEL);
    if (roh) return JSON.parse(roh) || [];
    const alt = localStorage.getItem(ALT);
    return alt ? [JSON.parse(alt)].filter(Boolean) : [];
  } catch (e) {
    return [];
  }
}

function listeSchreiben(liste) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(liste));
    localStorage.removeItem(ALT);
  } catch (e) { /* voll oder gesperrt */ }
  melden();
}

/** Die jüngste gültige Runde — für einen Ort, wenn `basis` gesetzt ist. */
export function rundeLaden(basis = null) {
  return rundeAusListe(listeLaden(), { basis });
}

export function rundeSpeichern(schnappschuss) {
  listeSchreiben(rundenEinfuegen(listeLaden(), schnappschuss));
}

/** Löscht die Runde mit dieser Kennung (ohne Kennung: die jüngste). */
export function rundeLoeschen(id = null) {
  const liste = listeLaden();
  const ziel = id ?? liste[0]?.id;
  if (!ziel || !liste.some((s) => s?.id === ziel)) return;
  listeSchreiben(rundenOhne(liste, ziel));
}

/** Die jüngste gültige Runde, stets aktuell. */
export function useRunde() {
  const [runde, setRunde] = useState(() => rundeLaden());
  useEffect(() => {
    const neu = () => setRunde(rundeLaden());
    window.addEventListener(EREIGNIS, neu);
    return () => window.removeEventListener(EREIGNIS, neu);
  }, []);
  return runde;
}
