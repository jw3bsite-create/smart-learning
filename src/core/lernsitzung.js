/*
 * Der Modus „Lernen“ nach Art von Quizlet: in einer Sitzung, bis alles sitzt.
 *
 * Vom Nutzer gewünscht am 19. November 2026, an Stelle des alten „Lernen“,
 * das den Stoff über Tage verteilte (dafür ist das Abrufen da). Jede Karte
 * durchläuft drei Stufen:
 *
 *   0  neu         gefragt wird zum Wiedererkennen (Auswahl, wahr oder falsch)
 *   1  bekannt     einmal richtig erkannt — jetzt muss sie geschrieben werden
 *   2  gemeistert  auch geschrieben richtig; kommt in dieser Sitzung nicht mehr
 *
 * Falsch heißt eine Stufe zurück, und die Karte kommt am Ende der Runde noch
 * einmal. Gelernt wird in Runden (sieben Fragen, einstellbar): erst die schon
 * begonnenen Karten, dann neue — so wird ein Stück fertig, ehe das nächste
 * kommt. Zwischen den Runden steht, wie weit man ist.
 *
 * Ein Übungsmodus: Die Antworten tragen `practice` und verschieben keine
 * Termine (siehe CLAUDE.md, die zwei Wege).
 */

export const NEU = 0;
export const BEKANNT = 1;
export const GEMEISTERT = 2;

const stufeVon = (stufen, id) => Math.max(NEU, Math.min(GEMEISTERT, Number(stufen?.[id]) || 0));

/**
 * Welche Frage eine Karte auf ihrer Stufe bekommt. `arten`: welche der
 * Fragearten eingeschaltet sind. Fehlt die passende, nimmt sie die nächste.
 */
export function frageArtFuer(stufe, arten = {}, zufall = Math.random) {
  if (stufe >= BEKANNT) {
    if (arten.schreiben) return "schreiben";
    return arten.auswahl ? "auswahl" : "wahrFalsch";
  }
  const erkennen = [arten.auswahl && "auswahl", arten.wahrFalsch && "wahrFalsch"].filter(Boolean);
  if (!erkennen.length) return "schreiben";
  return erkennen[Math.floor(zufall() * erkennen.length) % erkennen.length];
}

/**
 * Die nächste Runde, bis zur Rundengröße.
 *
 * Bis zum 01.12.2026 kam Begonnenes zuerst. Nach einer Runde mit lauter
 * richtigen Antworten waren das genau ihre Karten — „Nächste Runde“ brachte
 * dieselben noch einmal (vom Nutzer als Fehler gemeldet). Jetzt kommt zuerst
 * Neues; aus früheren Runden Begonnenes füllt bis zu ein Drittel der Runde,
 * damit das Schreiben nicht bis zum Schluss wartet. Was eben dran war
 * (`zuletzt`), kommt erst, wenn sonst nichts übrig ist.
 */
export function rundeBauen(karten, stufen, {
  groesse = 7, arten = { auswahl: true, schreiben: true }, zufall, zuletzt = [],
} = {}) {
  const platz = Math.max(1, groesse);
  const eben = new Set(zuletzt);
  const offen = karten.filter((k) => stufeVon(stufen, k.id) < GEMEISTERT);
  const begonnen = offen.filter((k) => stufeVon(stufen, k.id) === BEKANNT);
  const neu = offen.filter((k) => stufeVon(stufen, k.id) === NEU);
  const frueher = (liste) => liste.filter((k) => !eben.has(k.id));
  const gerade = (liste) => liste.filter((k) => eben.has(k.id));
  const anteil = frueher(begonnen).slice(0, Math.floor(platz / 3));
  const reihe = [...anteil, ...frueher(neu), ...frueher(begonnen), ...gerade(begonnen), ...gerade(neu)];
  const gewaehlt = [...new Set(reihe)].slice(0, platz);
  /* Leichteres Ende (Flow-Recherche Nr. 5, 16.12.2026): Eine schon
     bekannte Karte rückt ans Ende der Runde, sofern es eine gibt. Nur die
     Reihenfolge — Übung, ohne Terminwirkung. */
  const leicht = gewaehlt.map((k) => stufeVon(stufen, k.id)).lastIndexOf(BEKANNT);
  if (leicht >= 0 && leicht < gewaehlt.length - 1) gewaehlt.push(gewaehlt.splice(leicht, 1)[0]);
  return gewaehlt
    .map((karte) => ({ karte, art: frageArtFuer(stufeVon(stufen, karte.id), arten, zufall) }));
}

/** Die Stufen nach einer Antwort. */
export function nachAntwort(stufen, kartenId, richtig) {
  const alt = stufeVon(stufen, kartenId);
  return { ...stufen, [kartenId]: richtig ? Math.min(GEMEISTERT, alt + 1) : Math.max(NEU, alt - 1) };
}

/** Wie weit die Sitzung ist — für den Balken und die Zahlen. */
export function fortschritt(karten, stufen) {
  let neu = 0, bekannt = 0, gemeistert = 0;
  for (const k of karten) {
    const s = stufeVon(stufen, k.id);
    if (s === GEMEISTERT) gemeistert += 1; else if (s === BEKANNT) bekannt += 1; else neu += 1;
  }
  return { neu, bekannt, gemeistert, gesamt: karten.length, fertig: karten.length > 0 && gemeistert === karten.length };
}
