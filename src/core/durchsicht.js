/*
 * Griffe für die Durchsicht eingelesener Karten (ui/einlesen/Durchsicht.jsx).
 *
 * Beim Lesen aus Quizlet, Text oder Foto geht immer wieder dasselbe schief:
 * Vorder- und Rückseite vertauscht, eine lange Definition in zwei Karten
 * zerfallen, oder ab einer Stelle alles um eine Zeile verrutscht (eine
 * Definition über zwei Zeilen beim abwechselnden Lesen). Jede Funktion gibt
 * eine neue Liste zurück und lässt die alte unberührt.
 */

const t = (x) => String(x ?? "").trim();
const verbinden = (...teile) => teile.map(t).filter(Boolean).join(" ");

/** Eine Seite leer, die andere nicht — dort ist meist etwas verrutscht. */
export const halbleer = (p) => !t(p.term) !== !t(p.definition);

/** Vorder- und Rückseite einer Zeile tauschen. */
export function seitenTauschen(paare, i) {
  return paare.map((p, j) => (j === i ? { ...p, term: p.definition, definition: p.term } : p));
}

/** Bei allen Zeilen tauschen. */
export const alleTauschen = (paare) => paare.map((p) => ({ ...p, term: p.definition, definition: p.term }));

/** Die ganze Zeile an die Rückseite der Karte darüber hängen. */
export function anVorigeHaengen(paare, i) {
  if (i <= 0 || i >= paare.length) return paare;
  const vorige = paare[i - 1], diese = paare[i];
  const neu = { ...vorige, definition: verbinden(vorige.definition, diese.term, diese.definition) };
  return [...paare.slice(0, i - 1), neu, ...paare.slice(i + 1)];
}

/**
 * Ab Zeile i eine Zeile weiter: Die Texte ab hier werden der Reihe nach neu
 * zu Paaren gelegt, und das erste Stück wandert an die Karte darüber (in der
 * ersten Zeile wird es eine eigene Karte ohne Rückseite). Bleibt am Ende ein
 * Stück übrig, wird es eine Karte ohne Rückseite — die Durchsicht zeigt sie.
 */
export function abHierVersetzen(paare, i) {
  if (i < 0 || i >= paare.length) return paare;
  const stuecke = paare.slice(i).flatMap((p) => [t(p.term), t(p.definition)]).filter(Boolean);
  if (!stuecke.length) return paare;
  const vorher = paare.slice(0, i).map((p) => ({ ...p }));
  const erstes = stuecke.shift();
  if (vorher.length) {
    const letzte = vorher[vorher.length - 1];
    letzte.definition = verbinden(letzte.definition, erstes);
  } else vorher.push({ term: erstes, definition: "" });
  const neu = [];
  for (let k = 0; k < stuecke.length; k += 2) neu.push({ term: stuecke[k], definition: stuecke[k + 1] ?? "" });
  return [...vorher, ...neu];
}
