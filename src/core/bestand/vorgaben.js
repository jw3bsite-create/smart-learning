/*
 * Womit der Bestand beginnt: die Einstellungen ab Werk und welche Ablage in
 * welches Feld gelesen wird.
 */

import { STANDARD_AUSSEHEN } from "../aussehen.js";

export const STANDARD_EINSTELLUNGEN = {
  /* Das Aussehen (core/aussehen.js) liegt bei den übrigen Einstellungen,
     damit es mit gesichert wird. */
  ...STANDARD_AUSSEHEN,
  schriftGross: false,           // aus Fassung 1, siehe Umstellung 2
  tippfehlerErlauben: true,
  ohneArtikel: true,
  zeichenEgal: true,
  satzzeichenEgal: true,
  rundenGroesse: 7,
  vorlesenAutomatisch: false,
  eigeneStimmeAutomatisch: false,   // eigene Aufnahme abspielen, sobald die Loesung steht
  sprechTempo: 1,
  ocrSprache: "deu+eng",
  zuletztStapel: null,
  punkteAnzeige: "beide",            // Fachpunkte: "beide" (Zeugnis + genau) | "gerundet" | "genau"
  tippSchutz: "normal",          // Tipps nach Zustandswechsel ignorieren: "aus" | "kurz" | "normal" | "lang" (ui/bedienung.js)
  faecherAngelegt: false,        // ob der Vorschlag der sechs Fächer schon kam
  /* Maßnahmen der Recherche vom 1.12.2026 (core/massnahmen.js): je ein
     Schalter, Vorgabe an, mit Stichtag in `massnahmenSeit`. */
  klausurTakt: true,
  einschaetzungDanach: true,
  kernpunkte: true,
  bruecke: true,
  spaeteWiedervorlage: true,
  umbauFrage: true,
  kiNurFragen: true,
  reaktionAufStart: true,        // Reaktionsgleichung des Tages auf der Startseite (nur mit Fach Chemie)
  reaktionStufe: "alle",         // alle | leicht | mittel | schwer
  massnahmenSeit: {},
  /* Eigene FSRS-Parameter (core/optimierer.js): { w, seit, … } oder null. */
  planerParameter: null,
  neuGesamtProTag: 0,            // gemeinsames Tageslimit neuer Karten, 0 = aus (M3)
  mindesttagAbrufe: 5,           // so viele echte Abrufe halten die Strähne (M4)
  letzteSicherung: 0,            // wann zuletzt eine Sicherungsdatei geschrieben wurde
  eigeneErscheinungsbilder: [],  // aus der Zeit vor dem neuen Aussehen, bleiben in der Sicherung
};

/** Was beim Start und nach jedem Abgleich gelesen wird — Ablage → Feld. */
export const LADEN = {
  folders: "ordner", sets: "stapel", cards: "karten", progress: "staende",
  sessions: "sitzungen", subjects: "faecher", cardstates: "zustaende",
  reviews: "reviews", drafts: "entwuerfe", explanations: "erklaerungen",
  exams: "pruefungen", noten: "notenfaecher",
};
