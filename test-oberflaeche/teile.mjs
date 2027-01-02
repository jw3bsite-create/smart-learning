/*
 * Der Klicktest in Teilen: Beim Veröffentlichen laufen sie auf mehreren
 * Rechnern gleichzeitig, `lauf.mjs --teil 2/4`. Jeder Bereich kommt in genau
 * einen Teil. Verteilt wird nach Dauer, der längste zuerst.
 */

export const ZUGLEICH = 3;

/* Was deutlich vom Üblichen (45 Sekunden) abweicht, Stand 1.1.2027. Nur zum Verteilen: Ist eine Zahl
   veraltet, dauert ein Teil länger, geprüft wird trotzdem alles. */
const DAUER = { "abrufen-nachziehen": 221, "abrufen-geraete": 173, tauchgang: 124, einfuehrung: 125, "pc-breiten": 105, seitenleiste: 130, "abrufen-bewertung": 103, rueckblick: 100, "abrufen-schnell": 98,
  abrufen: 83, "abrufen-gross": 80, punkte: 78, stapel: 74, uebungen: 15, "uebungen-frei": 15, meldungen: 13, "erklaeren-pruefen": 16, "rueckblick-pc": 16 };
const dauer = (name) => DAUER[name] ?? 45;

/** Der längste zuerst, sonst wartet am Ende alles auf ihn. */
export const nachDauer = (bereiche) => [...bereiche].sort((a, b) => dauer(b) - dauer(a) || (a < b ? -1 : 1));

export function teilen(bereiche, von) {
  const bahnen = Array.from({ length: von * ZUGLEICH }, (_, i) => ({ teil: i % von, summe: 0 }));
  const teile = Array.from({ length: von }, () => []);
  for (const name of nachDauer(bereiche)) {
    const bahn = bahnen.reduce((a, b) => (b.summe < a.summe ? b : a));
    bahn.summe += dauer(name);
    teile[bahn.teil].push(name);
  }
  return teile;
}

/** „2/4“ → die Bereiche des zweiten Teils. Ein falscher oder leerer Teil ist ein Fehler, sonst wäre er grün, ohne zu prüfen. */
export function teilLesen(angabe, bereiche) {
  const [, nr, von] = /^(\d+)\/(\d+)$/.exec(angabe || "") || [];
  const teil = nr >= 1 && Number(nr) <= Number(von) ? teilen(bereiche, Number(von))[nr - 1] : null;
  if (!teil?.length) throw new Error("Kein Teil des Klicktests: " + angabe);
  return teil;
}
