/*
 * Nach den Karteikarten: was man wusste, und womit es weitergehen kann.
 * Je Karte zählt ihre letzte Antwort, nicht jeder Versuch.
 */

import { nichtGewusst, mitMuehe, mehrmalsFalsch } from "./wiedervorlage.js";

const plural = (n, eine, mehrere) => (n === 1 ? eine : mehrere.replace("#", n));

/**
 * `verlauf` der Sitzung, `da(id)` ob es die Karte noch gibt, `fehlerliste`
 * die über Tage falschen (wiedervorlage.js, fehlerlisteStapel).
 * Ergebnis: `karten` [{ id, stand }] in ihrer Folge, `gruppen` [{ id, name, ids }]
 * zum Weiterüben, die wichtigste zuerst.
 */
export function karteikartenEnde({ verlauf = [], da = () => true, fehlerliste = [] }) {
  const offen = nichtGewusst(verlauf).filter(da);
  const muehsam = mitMuehe(verlauf).filter(da);
  /* Mehrmals falsch, zuletzt aber gewusst: Die stehen in „offen“ nicht. */
  const wackelig = mehrmalsFalsch(verlauf).filter((id) => da(id) && !offen.includes(id));
  const frueher = fehlerliste.filter((id) => da(id) && !offen.includes(id));
  const gruppen = [
    { id: "offen", name: plural(offen.length, "Die nicht gewusste", "Die # nicht gewussten"), ids: offen },
    { id: "muehe", name: plural(muehsam.length, "Die mit Mühe", "Die # mit Mühe"), ids: muehsam },
    offen.length && muehsam.length && { id: "beide", name: "Beide zusammen", ids: [...offen, ...muehsam] },
    wackelig.length && { id: "wackelig", name: offen.length ? "Dazu die mehrmals falschen" : "Die mehrmals falschen", ids: [...offen, ...wackelig] },
    frueher.length && { id: "frueher", name: "Alle falschen der letzten Wochen", ids: [...offen, ...frueher] },
  ].filter((g) => g && g.ids.length);
  return {
    karten: [...new Set(verlauf.map((v) => v.id))]
      .map((id) => ({ id, stand: offen.includes(id) ? "falsch" : muehsam.includes(id) ? "muehe" : "gut" })),
    gewusst: new Set(verlauf.map((v) => v.id)).size - nichtGewusst(verlauf).length,
    gruppen,
  };
}
