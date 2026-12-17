/*
 * Die Übungsmodi: Name, Sinnbild, Farbton (ui/basis.jsx, `Sinnbild`) und ein
 * Satz, was sie tun.
 *
 * Eigene Datei, damit die Modi selbst ihren Satz nachschlagen können, ohne
 * die ganze App einzubinden. Der Satz steht nicht mehr auf den Kacheln der
 * Stapelansicht, sondern hinter dem „?“ im Kopf des Modus.
 */

export const MODI = [
  { id: "karten", name: "Karteikarten", symbol: "stapel", ton: "blau",
    text: "Durchblättern und umdrehen, mit Vorlesen und Selbsteinschätzung." },
  { id: "lernen", name: "Lernen", symbol: "ziel", ton: "lila",
    text: "Erst erkennen, dann schreiben, in Runden, bis jede Karte sitzt." },
  { id: "schreiben", name: "Schreiben", symbol: "schreiben", ton: "gruen",
    text: "Antwort tippen. Verzeiht Tippfehler, nicht aber Unwissen." },
  { id: "buchstabieren", name: "Buchstabieren", symbol: "buchstaben", ton: "tuerkis",
    text: "Anhören und schreiben, für Vokabeln und Rechtschreibung." },
  { id: "test", name: "Test", symbol: "papier", ton: "orange",
    text: "Klassenarbeit im Kleinen: gemischte Aufgaben, Note am Ende." },
  { id: "zuordnen", name: "Zuordnen", symbol: "raster", ton: "gelb",
    text: "Paare finden, auf Zeit. Die Bestzeit wird festgehalten." },
  { id: "meteor", name: "Meteor", symbol: "rakete", ton: "rot",
    text: "Begriffe fallen, du tippst die Antwort. Wird schneller." },
  /* M6 (1.12.2026): ein Thema zusammenhängend aus dem Gedächtnis, dann die
     Kernpunkte des Stapels abhaken. Ohne Wirkung auf den Plan. */
  { id: "thema", name: "Thema abrufen", symbol: "buch", ton: "lila", nurMitKernpunkten: true,
    text: "Nur der Titel steht da: alles aufschreiben oder sagen, was dazugehört, dann die Kernpunkte abhaken." },
  /* M9 (1.12.2026): Prüfungsaufgaben mit Zeit und Erwartungshorizont. */
  { id: "aufgaben", name: "Aufgaben", symbol: "papier", ton: "orange", nurMitAufgaben: true,
    text: "Prüfungsaufgabe mit Operator und Zeitvorgabe, auf Papier bearbeiten, dann den Erwartungshorizont abhaken." },
];

/** Welche Modi ein Stapel zeigt: „Thema abrufen“ nur mit Kernpunkten, „Aufgaben“ nur mit Aufgaben. */
export function modiFuer(karten) {
  const lebende = (karten || []).filter((k) => k && !k.deleted);
  const mitAufgaben = lebende.some((k) => k.art === "aufgabe");
  const mitKernpunkten = lebende.some((k) => k.art !== "aufgabe" && /^\s*•/m.test(k.definition || ""));
  return MODI.filter((m) => (!m.nurMitAufgaben || mitAufgaben) && (!m.nurMitKernpunkten || mitKernpunkten));
}

/*
 * Nach Wirkung geordnet (17.12.2026, Auftrag „Tiefe“): Was zum freien
 * Abrufen zwingt, steht vorn — Schreiben, Test, Thema abrufen, Aufgaben.
 * Wiedererkennen (Karteikarten, Zuordnen …) nützt weniger und steht unter
 * „Weitere Übungen“. Keiner fällt weg.
 */
/* Seit dem 17.12.2026 (Auftrag „ruhiger und einheitlicher“): vorn die drei,
   die der Nutzer täglich braucht; alle übrigen hinter der Zeile „Alle Modi“. */
export const VORN = ["karten", "lernen", "schreiben"];
export const WEITERE = ["test", "thema", "aufgaben", "zuordnen", "buchstabieren", "meteor"];

export function modiNachWirkung(karten) {
  const da = modiFuer(karten);
  const nach = (ids) => ids.map((id) => da.find((m) => m.id === id)).filter(Boolean);
  const vorn = nach(VORN);
  const weitere = nach(WEITERE);
  /* Was in keiner Liste steht, geht nicht verloren. */
  const rest = da.filter((m) => !vorn.includes(m) && !weitere.includes(m));
  return { vorn, weitere: [...weitere, ...rest] };
}

/** Der Eintrag zu einem Namen, wie er im Kopf eines Modus steht. */
export function modusNachName(name) {
  return MODI.find((m) => m.name === name) || null;
}
