/*
 * Der Zustand des Probelaufs aus dem Papierkorb (ui/KorbLauf.jsx), den
 * entfernte Stellen kennen müssen. Eigene kleine Datei ohne Abhängigkeiten,
 * damit auch basis.jsx sie lesen kann.
 */

import { createContext } from "react";

/** Wahr in einem Probelauf: nichts wird gespeichert, Bearbeiten entfällt. */
export const NurAnsehen = createContext(false);

export const korb = {
  stapel: null,          // Kennung des Stapels, der gerade probeweise läuft
  erlaubt: new Set(),    // „Nein, trotzdem weiter“ — gilt, solange man bei ihm bleibt
};

/**
 * Wege eines laufenden Probelaufs bleiben im Papierkorb: Ein Modus, der
 * „zum Stapel“ oder „Schwache üben“ geht, landete sonst bei einem Stapel,
 * den es dort nicht gibt.
 */
export function umgeleitet(weg) {
  const s = korb.stapel;
  if (s && (weg === "/stapel/" + s || weg.startsWith("/stapel/" + s + "/"))) return "/papierkorb" + weg;
  return weg;
}

/** Merker im Gerät, die zum Probestapel gehören, werden nicht gespeichert. */
export const nurImKopf = (schluessel) => Boolean(korb.stapel && schluessel.endsWith(":" + korb.stapel));
