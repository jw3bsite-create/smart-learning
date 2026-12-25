/*
 * Zu welchem Konto die Daten auf diesem Gerät gehören (2.12.2026).
 *
 * Die Daten liegen im Browser, nicht je Konto. Bis zu dieser Fassung merkte
 * sich der Abgleich nur, *bis wann* er geholt und geschickt hatte, nicht *für
 * wen*. Meldete man sich mit einem anderen Konto an (Nutzer: zum Ausprobieren,
 * für eine zweite Person), blieben die alten Daten stehen, und was zuletzt
 * geändert war, ging ins neue Konto hinaus.
 *
 * Jetzt trägt das Gerät eine Bindung (`einstellung wolkeKonto = { id, email }`).
 * Der Abgleich läuft nur, wenn das angemeldete Konto dazu passt:
 *
 *   passt   dasselbe Konto                       → abgleichen
 *   binden  noch nie abgeglichen, keine Bindung  → binden, abgleichen
 *   unklar  schon abgeglichen, aber ohne Bindung (Geräte von vor dieser
 *           Fassung), oder ein Link hat angemeldet und nicht jemand am
 *           Gerät                                → einmal fragen
 *   fremd   anderes Konto                        → nicht abgleichen, fragen
 *
 * Gelöst wird „fremd“ durch „Für dieses Konto neu beginnen“: sichern, die
 * Daten auf dem Gerät leeren, das angemeldete Konto ganz holen.
 */

export const KONTO_SCHLUESSEL = "wolkeKonto";

export function kontoLage({ gebunden = null, aktuell = null, schonAbgeglichen = false, ausLink = false } = {}) {
  if (!aktuell?.id) return "passt";
  if (gebunden?.id === aktuell.id) return "passt";
  if (!gebunden?.id) return schonAbgeglichen || ausLink ? "unklar" : "binden";
  return "fremd";
}

/** Was beim Neubeginn im Gerät aufgeräumt wird: Stände, die zur Person gehören. */
export const PERSOENLICHE_MERKER = ["kk:abrufRunde", "kk:abrufRunden", "kk:schrittNotizen", "kk:snack", "kk:zuletztStapel", "kk:abitur", "kk:halbjahre", "kk:reaktion", "kk:punkteProbe", "kk:doppelte"];
export const PERSOENLICHE_VORSAETZE = ["kk:karteikarten:", "kk:lernen:", "kk:vorschlagWeg:"];

export function istPersoenlicherMerker(schluessel) {
  return PERSOENLICHE_MERKER.includes(schluessel) || PERSOENLICHE_VORSAETZE.some((v) => String(schluessel).startsWith(v));
}

/** Ein lesbarer Name für ein Konto (die E-Mail, sonst ein Kürzel der Kennung). */
export const kontoName = (k) => (k?.email || (k?.id ? "Konto " + String(k.id).slice(0, 8) : "ein anderes Konto"));
