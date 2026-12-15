/*
 * Wie weit die Seite rollen muss, damit bei offener Tastatur die Knopfzone
 * unter dem Feld zu sehen ist (15.12.2026, Abrufen am Telefon).
 *
 * Gerechnet wird einmal, nicht bei jedem Rollen: Wer bei jedem Rollen
 * nachrollt, löst damit selbst das nächste Rollen aus, und mit Safaris
 * eigenem Rollen zur Schreibmarke schaukelt sich das auf.
 *
 * Alle Werte in Punkten relativ zum Fenster (getBoundingClientRect,
 * visualViewport). Die Zone wird nur so weit geholt, dass das Feld nicht
 * unter den Kopf rutscht — das Feld ist wichtiger als der Knopf, absenden
 * geht auch mit der Eingabetaste.
 */
export function zoneNachholen({ zoneUnten, feldOben, sichtUnten, sichtOben = 0, kopfHoehe = 0, rand = 8 }) {
  const fehlt = zoneUnten + rand - sichtUnten;
  if (!(fehlt > 0)) return 0;
  const luft = feldOben - (sichtOben + kopfHoehe + rand);
  const weg = Math.min(fehlt, luft);
  return weg > 2 ? Math.round(weg) : 0;
}
