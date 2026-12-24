/*
 * Wo die laufenden Abrufen-Runden liegen (Rechnung in core/runde.js).
 *
 * Zuerst im Gerät (localStorage), nach jeder Handlung und synchron: So
 * übersteht auch ein abrupt beendetes iPhone-Fenster den letzten Stand. Von
 * dort geht sie über ui/stellen.js in den Bestand und zu den anderen Geräten. Wer zuhört (die Leiste „Fortsetzen“), erfährt jede
 * Änderung über ein Ereignis.
 *
 * Seit dem 17.12.2026 mehrere Runden (`kk:abrufRunden`, Liste, neueste
 * vorn); der alte Einzelplatz `kk:abrufRunde` wird beim Lesen übernommen.
 */

import { useEffect, useSyncExternalStore } from "react";
import { gleicheStelle } from "../core/stellen.js";
import { stelleMerken, STELLEN_EREIGNIS } from "./stellen.js";
import { rundenEinfuegen, rundenOhne, rundeAusListe, rundenBegonnen } from "../core/runde.js";

const SCHLUESSEL = "kk:abrufRunden";
const ALT = "kk:abrufRunde";
const EREIGNIS = "kk-runde";

const melden = () => window.dispatchEvent(new Event(EREIGNIS));

/** Alle gemerkten Runden, die neueste vorn. */
export function rundenLaden() {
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

/** Die jüngste offene Runde — für einen Ort, wenn `basis` gesetzt ist. */
export function rundeLaden(basis = null) {
  return rundeAusListe(rundenLaden(), { basis });
}

/** Erkennt, ob sich die Runde eines Orts geändert hat; leer, wenn es keine gibt. */
export function rundenMerkmal(basis) {
  const r = rundeLaden(basis);
  return r ? r.id + "@" + r.zeit : "";
}

export function rundeSpeichern(schnappschuss) {
  const liste = rundenLaden();
  /* Nur wieder geöffnet, nichts getan: Der Stand behält seine Zeit, sonst
     gälte er als jünger als das, was am anderen Gerät inzwischen geschah. */
  if (gleicheStelle(liste.find((x) => x?.id === schnappschuss.id), schnappschuss)) return;
  listeSchreiben(rundenEinfuegen(liste, schnappschuss));
  stelleMerken("runde:" + schnappschuss.id, schnappschuss, schnappschuss.zeit);
}

/** Löscht die Runde mit dieser Kennung (ohne Kennung: die jüngste). */
export function rundeLoeschen(id = null) {
  const liste = rundenLaden();
  const ziel = id ?? liste[0]?.id;
  if (!ziel || !liste.some((s) => s?.id === ziel)) return;
  listeSchreiben(rundenOhne(liste, ziel));
  stelleMerken("runde:" + ziel, null);
}

/* Gleicher Text im Speicher, dieselbe Liste: Sonst zeichnete die Leiste mit jedem Blick neu. */
let gelesen = { roh: undefined, liste: [] };
function begonnene() {
  let roh = null;
  try { roh = localStorage.getItem(SCHLUESSEL) ?? localStorage.getItem(ALT); } catch (e) { /* gesperrt */ }
  if (gelesen.roh !== roh) gelesen = { roh, liste: rundenBegonnen(rundenLaden()) };
  return gelesen.liste;
}
const hoeren = (fn) => {
  window.addEventListener(EREIGNIS, fn);
  window.addEventListener(STELLEN_EREIGNIS, fn);
  return () => { window.removeEventListener(EREIGNIS, fn); window.removeEventListener(STELLEN_EREIGNIS, fn); };
};

/** Die unterbrochenen Runden, die jüngste vorn, stets aktuell, auch auf einer Seite, die verborgen im Speicher lag. */
export const useRunden = () => useSyncExternalStore(hoeren, begonnene);

/*
 * Welche Runden die sichtbare Seite selbst schon mit „Runde fortsetzen“
 * anbietet. Verborgene Seiten melden sich ab, weil ihre Effekte ruhen (245).
 */
let dort = [];
const dortHoerer = new Set();
const dortSetzen = (neu) => { dort = neu; dortHoerer.forEach((fn) => fn()); };
const dortHoeren = (fn) => { dortHoerer.add(fn); return () => dortHoerer.delete(fn); };

/** Die Seite meldet, dass sie die Runde `basis` anbietet (null: keine). */
export function useRundeHier(basis) {
  useEffect(() => {
    if (!basis) return undefined;
    dortSetzen([...dort, basis]);
    return () => { const i = dort.indexOf(basis); dortSetzen(dort.filter((_, j) => j !== i)); };
  }, [basis]);
}
export const useRundenDort = () => useSyncExternalStore(dortHoeren, () => dort);
