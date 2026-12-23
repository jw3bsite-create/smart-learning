/* Die Fachtutoren ohne Oberfläche: wer es ist, was er weiß, wie viel er hilft. */

import { tutorAnweisung } from "../../prompts/index.js";
import { istNeu } from "./fsrs.js";
import { seitenFuer } from "./kartenseiten.js";

/** Der Schlüssel muss zur Datei in prompts/ passen. */
export const TUTOREN = [
  { schluessel: "mathe", name: "Mathematik", sperre: "rechnet nichts aus, prüft nur den Weg", passt: /mathe/ },
  { schluessel: "deutsch", name: "Deutsch", sperre: "deutet nicht, verlangt Textbelege", passt: /deutsch/ },
  { schluessel: "chemie", name: "Chemie", sperre: "formuliert keine Mechanismen", passt: /chem/ },
  { schluessel: "it", name: "Informatik", sperre: "schreibt keine Zeile Code", passt: /informatik|^it$/ },
  { schluessel: "ggk", name: "Gemeinschaftskunde", sperre: "wertet nicht, trennt Fakt und Wertung", passt: /gemeinschaft|ggk|politik/ },
  { schluessel: "gmt", name: "Gestaltung und Medien", sperre: "gibt Kriterien statt Analysen", passt: /gmt|gestalt|medien/ },
];

/** Mehr Karten überfordern kleine Modelle. */
const KARTEN_HOECHSTENS = 60;
const REIF_AB_TAGEN = 21;

export const fachZumTutor = (faecher, schluessel) => {
  const passt = TUTOREN.find((t) => t.schluessel === schluessel)?.passt;
  return (passt && faecher.find((f) => passt.test(String(f.name || "").toLowerCase()))) || null;
};

/** Die eigenen Karten des Fachs als das, woran der Tutor sich hält. */
export function stoffFuer(fach, karten, stapelVon) {
  if (!fach) return "";
  return karten.filter((k) => stapelVon(k.setId)?.subjectId === fach.id).slice(0, KARTEN_HOECHSTENS)
    .map((k) => { const s = seitenFuer(k, "td"); return "- " + s.frage + " — " + s.antwort; }).join("\n");
}

/**
 * Wer einen Stoff kaum kennt, bekommt eher ein ausgearbeitetes Beispiel, wer
 * ihn beherrscht, nur noch Fragen: Hilfe, die Anfängern nützt, bremst andere.
 */
export function hilfsgradFuer(fach, zustaende) {
  if (!fach) return "mittel";
  const eigene = Object.values(zustaende).filter((z) => z.subjectId === fach.id);
  if (eigene.length < 5) return "viel";
  const anteil = eigene.filter((z) => !istNeu(z) && (z.stability || 0) >= REIF_AB_TAGEN).length / eigene.length;
  return anteil > 0.6 ? "wenig" : anteil > 0.25 ? "mittel" : "viel";
}

/** Dieselben Regeln als Text für die Claude-App: Ein Abo lässt sich hier nicht anbinden. */
export function anweisungZumMitnehmen(schluessel, { stoff, hilfsgrad }) {
  const a = tutorAnweisung(schluessel, { stoff, hilfsgrad });
  if (!a) return "";
  return "Du bist ab jetzt mein Fachtutor und hältst dich an die folgenden Regeln, bis ich etwas anderes sage. "
    + "Antworte mir auf Deutsch und beginne, indem du mich nach meiner Aufgabe und meinem bisherigen Versuch fragst.\n\n---\n\n" + a.text;
}
