/* Wo ein Sprachmodell läuft, und ob es von hier aus überhaupt antworten kann. */

/**
 * Lohnt es sich, nach dem Modell zu fragen? "nie":
 * Unter dieser Adresse antwortet hier niemand, weil „localhost“ am Telefon das
 * Telefon ist und eine sichere Seite nichts Ungesichertes im Heimnetz abruft.
 */
export function modellOrt(zugang, { telefon = false, sicher = false } = {}) {
  const hier = /^https?:\/\/(localhost|127\.|\[::1\])/i.test(zugang.adresse);
  return hier ? (telefon ? "nie" : "fragen") : sicher && /^http:/i.test(zugang.adresse) ? "nie" : "fragen";
}

/** Was vor dem Schreiben dasteht, wenn kein Modell antwortet; `lage` ist "aus" | "nie" | "weg" | "da". */
export function ohneModell(zugang, lage) {
  if (lage === "nie") return "Von hier aus ist kein Sprachmodell erreichbar. Schreiben kannst du trotzdem. Läuft eines auf deinem PC, lässt du die Erklärung dort prüfen.";
  if (lage !== "weg") return "";
  return (zugang.anbieter === "lmstudio" ? "Das Sprachmodell läuft auf deinem PC und ist gerade nicht erreichbar." : "Das Sprachmodell ist gerade nicht erreichbar.")
    + " Schreiben kannst du trotzdem, prüfen geht, sobald es wieder antwortet.";
}
