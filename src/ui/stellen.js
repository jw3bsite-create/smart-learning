/*
 * Die Stellen zwischen Gerätespeicher und Bestand hin und her tragen
 * (Regeln in core/stellen.js).
 *
 * Geschrieben wird zuerst ins Gerät, sofort. In den Bestand geht es, wenn
 * zwei Sekunden Ruhe ist oder die App in den Hintergrund tritt.
 */

import { createContext, useContext, useEffect, useState } from "react";
import { ABITUR, HALBJAHRE, KARTEIKARTEN, RUNDEN, VORSCHLAG, ZULETZT, stellenImGeraet, stellenVergleich } from "../core/stellen.js";
import { rundenEinfuegen } from "../core/runde.js";

export const STELLEN_EREIGNIS = "anchor-stellen";
const RUHE = 2000;

/* Zählt mit, wenn sich im Gerätespeicher etwas ändert, was Seiten zeigen.
   Seiten, die im Speicher ruhen, hören davon nichts; daran erkennt die Bühne
   (Buehne.jsx), dass sie nachziehen müssen. */
let geraeteNr = 0;
export const geraeteStand = () => geraeteNr;
export const geraetGeaendert = () => { geraeteNr++; };
/** Mit welchem Gerätestand diese Seite gezeichnet ist. */
export const Geraetestand = createContext(0);

let aktionen = null;
const offen = new Map();
let uhr = null;

const lies = (s) => { try { return JSON.parse(localStorage.getItem(s)); } catch (e) { return null; } };
const setze = (s, wert) => { try { localStorage.setItem(s, JSON.stringify(wert)); } catch (e) { /* voll oder gesperrt */ } };
const liste = (s) => { const w = lies(s); return Array.isArray(w) ? w : []; };

function wegschreiben() {
  clearTimeout(uhr);
  if (!aktionen || !offen.size) return;
  const alle = [...offen].map(([id, w]) => ({ id, ...w }));
  offen.clear();
  aktionen.stellenSchreiben(alle);
}

/** Eine Stelle weitergeben; `inhalt: null`, wenn sie vorbei ist. */
export function stelleMerken(id, inhalt, zeit = Date.now()) {
  offen.set(id, { inhalt, zeit });
  geraetGeaendert();
  clearTimeout(uhr);
  uhr = setTimeout(wegschreiben, RUHE);
}

let einmalGelesen = false;
/** Ist der Bestand seit dem Start schon einmal gelesen? */
export const stellenGelesen = () => einmalGelesen;

/** Nach dem Laden und nach jedem Abgleich: Neueres ins Gerät holen. */
async function uebernehmen() {
  if (!aktionen) return;
  const eintraege = (await aktionen.stellenLesen()).filter((e) => !offen.has(e.id));
  let schluessel = [];
  try { schluessel = Object.keys(localStorage); } catch (e) { return; }
  const { setzen, entfernen, fehlen } = stellenVergleich(stellenImGeraet(schluessel, lies), eintraege);
  let runden = null, zuletzt = null, halbjahre = null;
  for (const { id, inhalt } of setzen) {
    if (id.startsWith("karteikarten:")) setze(KARTEIKARTEN + id.slice(13), inhalt);
    else if (id.startsWith("runde:")) runden = rundenEinfuegen(runden || liste(RUNDEN), inhalt);
    else if (id === "abitur") setze(ABITUR, inhalt);
    else if (id.startsWith("vorschlag:")) setze(VORSCHLAG + id.slice(10), inhalt);
    else if (id.startsWith("halbjahr:")) halbjahre = { ...(halbjahre || lies(HALBJAHRE)), [id]: inhalt };
    else if (id.startsWith("zuletzt:")) {
      zuletzt = [...(zuletzt || liste(ZULETZT)).filter((x) => x?.setId !== inhalt.setId), inhalt];
    }
  }
  for (const id of entfernen) {
    if (id.startsWith("karteikarten:")) { try { localStorage.removeItem(KARTEIKARTEN + id.slice(13)); } catch (e) { /* egal */ } }
    else if (id.startsWith("runde:")) runden = (runden || liste(RUNDEN)).filter((r) => r?.id !== id.slice(6));
    else if (id.startsWith("zuletzt:")) zuletzt = (zuletzt || liste(ZULETZT)).filter((x) => x?.setId !== id.slice(8));
    else if (id.startsWith("halbjahr:")) { halbjahre = { ...(halbjahre || lies(HALBJAHRE)) }; delete halbjahre[id]; }
  }
  if (runden) setze(RUNDEN, runden);
  if (halbjahre) setze(HALBJAHRE, halbjahre);
  if (zuletzt) setze(ZULETZT, zuletzt.sort((a, b) => (b.zeit || 0) - (a.zeit || 0)).slice(0, 20));
  for (const f of fehlen) if (!offen.has(f.id)) stelleMerken(f.id, f.inhalt, f.zeit);
  const geaendert = [...setzen.map((s) => s.id), ...entfernen];
  if (geaendert.length) geraetGeaendert();
  const erstes = !einmalGelesen;
  einmalGelesen = true;
  if (geaendert.length || erstes) window.dispatchEvent(new CustomEvent(STELLEN_EREIGNIS, { detail: geaendert }));
}

/** Einmal beim Start: an den Bestand hängen. → Funktion zum Lösen */
export function stellenVerbinden(neueAktionen) {
  aktionen = neueAktionen;
  const weg = aktionen.beiNeuGeladen(uebernehmen);
  const verborgen = () => { if (document.visibilityState === "hidden") wegschreiben(); };
  document.addEventListener("visibilitychange", verborgen);
  window.addEventListener("pagehide", wegschreiben);
  return () => {
    wegschreiben();
    weg();
    aktionen = null;
    document.removeEventListener("visibilitychange", verborgen);
    window.removeEventListener("pagehide", wegschreiben);
  };
}

/** Ändert sich, wenn hier oder am anderen Gerät eine Stelle dazukam: als Abhängigkeit fürs Neulesen. */
export function useStellenStand() {
  const hier = useContext(Geraetestand);
  const [stand, setStand] = useState(0);
  useEffect(() => {
    const neu = () => setStand((n) => n + 1);
    window.addEventListener(STELLEN_EREIGNIS, neu);
    return () => window.removeEventListener(STELLEN_EREIGNIS, neu);
  }, []);
  return hier + ":" + stand;
}
