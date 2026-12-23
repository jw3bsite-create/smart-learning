/*
 * Rechenwege als Text und zurück: eine Zeile je Schritt.
 *
 * „ableiten: f'(x) = 2x" wird Frage und Antwort, eine Zeile ohne Doppelpunkt
 * nur Antwort. Stand vorher im Editor; das Bearbeiten im Modus braucht
 * dieselbe Regel, also liegt sie jetzt hier.
 */

const alsZeilen = (s) => (s.frage ? s.frage + ": " + (s.antwort ?? "") : String(s.antwort ?? ""));
const zeilenVon = (text) => String(text || "").split("\n").map((z) => z.trim()).filter(Boolean);

/** Die Schritte eines Rechenwegs als Text, eine Zeile je Schritt. */
export const schritteAlsText = (schritte) => (schritte || []).map(alsZeilen).join("\n");

/**
 * Zeilen zu Schritten. Was an `bisher` unverändert blieb, bleibt derselbe
 * Schritt: Eine Antwort über zwei Zeilen oder eine Frage, die auf eine Formel
 * endet, ließe sich aus dem Text allein nicht zurückgewinnen und zerfiele,
 * sobald man nur die Aufgabe darüber ändert.
 */
export function textAlsSchritte(text, bisher = []) {
  const zeilen = zeilenVon(text);
  const alte = (bisher || []).map((s) => ({ s, z: zeilenVon(alsZeilen(s)) })).filter((a) => a.z.length).sort((a, b) => b.z.length - a.z.length);
  const schritte = [];
  for (let i = 0; i < zeilen.length;) {
    const alt = alte.find((a) => a.z.every((z, j) => z === zeilen[i + j]));
    schritte.push(alt ? alt.s : zerlegt(zeilen[i]));
    i += alt ? alt.z.length : 1;
  }
  return schritte;
}

function zerlegt(z) {
  const stelle = z.indexOf(":");
  /* Nur trennen, wenn vorn eine Anweisung steht und kein Verhältnis wie „3:4“
     oder „a^2 : b“: ein Buchstabe davor, oder der Doppelpunkt hängt am Text
     und danach kommt ein Zwischenraum. */
  if (stelle > 2 && (/[a-zäöüß]\s*$/i.test(z.slice(0, stelle)) || /^\S:\s/.test(z.slice(stelle - 1))))
    return { frage: z.slice(0, stelle).trim(), antwort: z.slice(stelle + 1).trim() };
  return { frage: "", antwort: z };
}
