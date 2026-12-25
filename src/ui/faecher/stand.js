import { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { fachAngabe, fachPunkteStand } from "../../core/faecherseite.js";
import { ausVorlage, laufendesHalbjahr, uebernahmeVorschlaege } from "../../core/noten.js";
import { gehe } from "../wege.js";

/** Je Fach: Karten, Termine und Punkte, für alle Ansichten dieselben. */
export function useFaecherStand() {
  const { faecher, stapel, kartenVon, kartenNachStapel, zustaende, notenfaecher, einstellungen } = useDaten();
  const angaben = useMemo(() => faecher.map((fach) => fachAngabe({ fach, stapel, kartenVon, zustaende, faecher })),
    [faecher, stapel, kartenNachStapel, zustaende]);
  const halbjahr = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id;
  const punkte = useMemo(() => new Map(faecher.map((f) => [f.id, fachPunkteStand({ notenfaecher, faecher, fachId: f.id, halbjahr, ziele: einstellungen.ziele || {} })])),
    [faecher, notenfaecher, halbjahr, einstellungen.ziele]);
  /* Fächer ohne Karten liegen hinter dem Kalender — außer es gibt nur solche. */
  const mitKarten = angaben.filter((a) => a.zahl > 0);
  return { angaben, punkte, mitKarten, ohneKarten: mitKarten.length ? angaben.filter((a) => a.zahl === 0) : [] };
}

/** „Punkte eintragen“ am Fach: Steht es noch nicht bei den Punkten, kommt es ins laufende Halbjahr, mit Sorten und Gewichten vom letzten Mal. */
export function usePunkteEintragen(fach, notenfachId) {
  const { faecher, notenfaecher, einstellungen, notenfachAnlegen } = useDaten();
  return async () => {
    if (notenfachId) return gehe("/punkte/fach/" + notenfachId);
    const halbjahr = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id;
    const v = uebernahmeVorschlaege(notenfaecher, halbjahr, faecher).find((x) => x.subjectId === fach.id);
    const n = await notenfachAnlegen(v ? ausVorlage(halbjahr, v) : { halbjahr, fach: fach.name, subjectId: fach.id });
    return gehe("/punkte/fach/" + n.id);
  };
}
