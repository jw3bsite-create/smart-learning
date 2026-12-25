/*
 * Was die Befehle des Bestands gemeinsam haben: einen Eintrag ändern,
 * entfernen, hinzufügen, Lernstände und Tonaufnahmen mitnehmen.
 */

import { naechsteStelle } from "../auswahl.js";
import { tonAdresseVergessen, tonSchluessel } from "../ton.js";

/** Aus einer Liste ein Verzeichnis Kennung → Eintrag. */
export const verzeichnis = (liste) => Object.fromEntries(liste.map((x) => [x.id, x]));

/** Dieselbe Liste, darin die neuen Fassungen an ihrer Stelle. */
export function ersetzeIn(liste, neue) {
  if (!neue.length) return liste;
  const nach = new Map(neue.map((r) => [r.id, r]));
  return liste.map((r) => nach.get(r.id) || r);
}

export function muster(kern) {
  const { lesen, setze, schreibe, melde, jetzt, db } = kern;

  const tot = (r, zeit = jetzt()) => ({ ...r, deleted: true, updatedAt: zeit });

  /** Allgemeines Muster: einen Eintrag einer Liste ändern und schreiben. */
  async function aendereIn(feld, ablage, kennung, aendern) {
    const alt = lesen()[feld].find((x) => x.id === kennung);
    if (!alt) return null;
    const neu = { ...aendern(alt), updatedAt: jetzt() };
    setze({ [feld]: ersetzeIn(lesen()[feld], [neu]) });
    await schreibe({ [ablage]: [neu] });
    melde();
    return neu;
  }
  async function entferneAus(feld, ablage, kennung, vermerk = {}) {
    const alt = lesen()[feld].find((x) => x.id === kennung);
    if (!alt) return;
    setze({ [feld]: lesen()[feld].filter((x) => x.id !== kennung) });
    await schreibe({ [ablage]: [{ ...tot(alt), ...vermerk }] });
    melde();
  }
  async function fuegeHinzu(feld, ablage, neue) {
    const liste = Array.isArray(neue) ? neue : [neue];
    if (!liste.length) return liste;
    setze({ [feld]: [...lesen()[feld], ...liste] });
    await schreibe({ [ablage]: liste });
    melde();
    return neue;
  }

  /** Die nächste freie Stelle am Ende eines Stapels. */
  const naechste = (setId) => naechsteStelle(lesen().karten, setId);

  /*
   * Kartenzustaende tragen Stapel und Fach mit sich, und Tageslimit, Pensum
   * und Balken der Faecher lesen genau diese Felder. Wechselt eine Karte den
   * Stapel oder ein Stapel das Fach, muessen die Zustaende nachziehen — sonst
   * zaehlt die Karte stillschweigend weiter fuer das alte Fach.
   */
  function zustaendeMit(passt, aenderung, zeit) {
    return Object.values(lesen().zustaende).filter(passt)
      .map((z) => ({ ...z, ...aenderung, updatedAt: zeit }));
  }

  /* Tonaufnahmen haengen an der Kennung der Karte. Eine Kopie bekaeme ohne
     diesen Schritt die eigene Stimme nicht mit. Nachgesehen wird gezielt je
     Karte und Seite, statt alle Aufnahmen samt Inhalt zu laden. */
  async function toeneMitnehmen(paare) {
    const kopien = [];
    for (const { alt, neu } of paare) {
      for (const seite of ["t", "d"]) {
        const rec = await db.get("media", tonSchluessel(alt, seite)).catch(() => null);
        if (!rec?.blob || rec.deleted) continue;
        kopien.push({ ...rec, id: tonSchluessel(neu, seite), cardId: neu, updatedAt: jetzt() });
      }
    }
    if (kopien.length) await schreibe({ media: kopien });
  }

  /* Mit den Seiten einer Karte wechseln auch ihre Aufnahmen die Seite. Wo
     danach keine mehr ist, bleibt ein Grabstein, wie in ton.js. */
  async function toeneTauschen(kartenIds) {
    const neu = [];
    for (const cardId of kartenIds) {
      const [t, d] = await Promise.all(["t", "d"].map((seite) => db.get("media", tonSchluessel(cardId, seite)).catch(() => null)));
      if (!t?.blob && !d?.blob) continue;
      for (const [seite, rec] of [["t", d], ["d", t]]) {
        const id = tonSchluessel(cardId, seite);
        neu.push(rec?.blob ? { ...rec, id, seite, updatedAt: jetzt() } : { id, ton: true, cardId, seite, blob: null, deleted: true, updatedAt: jetzt() });
        tonAdresseVergessen(id);
      }
    }
    if (neu.length) await schreibe({ media: neu });
  }

  return {
    tot, aendereIn, entferneAus, fuegeHinzu, naechste, zustaendeMit, toeneMitnehmen, toeneTauschen,
  };
}
