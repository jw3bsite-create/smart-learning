/*
 * Der Stand der kleinen Abruf-Kachel („Lernsnack“, ui/AbrufEinstieg.jsx),
 * als reine Rechnung. Es gibt sie auf der Startseite und seit dem 28.11.2026
 * auch oben in jedem Stapel.
 *
 * Bewertetes gilt je Lerntag und für **alle** Kacheln zugleich: Eine eben
 * mit „Nochmal“ bewertete Karte soll nicht an der anderen Stelle sofort
 * wieder auftauchen. Der Zähler „x von 5“ gilt je Kachel (Bereich) und eine
 * halbe Stunde nach der letzten Bewertung.
 */

export const SNACK_GILT = 30 * 60000;
export const BEREICH_START = "start";

/** Aus dem gemerkten Eintrag: Zähler dieses Bereichs und das Bewertete. */
export function snackStand(gemerkt, bereich, { jetzt, lerntag }) {
  if (!gemerkt || gemerkt.lerntag !== lerntag) return { geschafft: 0, erledigt: [] };
  /* Bis zum 28.11.2026 gab es nur die Startseite, ihr Zähler stand oben. */
  const z = gemerkt.zaehler?.[bereich] ?? (bereich === BEREICH_START ? gemerkt : null);
  const gilt = z && jetzt - (z.zeit || 0) < SNACK_GILT;
  return { geschafft: gilt ? z.geschafft || 0 : 0, erledigt: gemerkt.erledigt || [] };
}

/** Der neue Eintrag; die Zähler der anderen Bereiche bleiben. */
export function snackEintrag(gemerkt, bereich, { geschafft, erledigt }, { jetzt, lerntag }) {
  const alt = gemerkt && gemerkt.lerntag === lerntag ? gemerkt : null;
  const zaehler = { ...(alt?.zaehler || {}) };
  if (alt && !alt.zaehler && alt.geschafft) zaehler[BEREICH_START] = { geschafft: alt.geschafft, zeit: alt.zeit };
  zaehler[bereich] = { geschafft, zeit: jetzt };
  return { lerntag, erledigt: [...new Set([...(alt?.erledigt || []), ...erledigt])], zaehler };
}
