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

/** Dieselbe Kennung, oder dieselbe Adresse nach dem Löschen und Neuanlegen des Kontos. */
export const gleichesKonto = (a, b) => Boolean((a?.id && a.id === b?.id)
  || (a?.email && a.email.toLowerCase() === b?.email?.toLowerCase()));

/*
 * Wem eine Kopie auf diesem Gerät gehört und wer sie sieht. `besitzer` ist ein
 * Konto, { id: null, ausser: Konto } (Vorgänger unbekannt, nur dieses nicht)
 * oder null (ohne Angabe, noch kam kein anderes Konto). Ohne Konto am Gerät
 * ist alles zu sehen: Die Kopien sind auch die Rettung.
 */
export function kopieSichtbar(besitzer, konto) {
  if (!besitzer || !konto?.id) return true;
  return besitzer.ausser ? !gleichesKonto(besitzer.ausser, konto) : gleichesKonto(besitzer, konto);
}

/*
 * Was die Oberfläche sich im Gerät merkt (`kk:…`), gehört zur Person: offene
 * Runden, angefangene Texte, Bestzeiten. Hier stehen die Ausnahmen, reine
 * Vorlieben der Anzeige. Ein neuer Merker gilt damit von selbst als persönlich.
 */
const ANZEIGE_MERKER = new Set(["abrufGroesse", "abrufZeichen", "fokusAnsicht", "formelGruppe", "heftZeitraum",
  "lernenArten", "lernenRichtung", "lernzeitEinheit", "lernzeitFach", "quizletWegWahl", "stapelSortierung",
  "zeichenGruppe", "zeichenleisteOffen"].map((m) => "kk:" + m));

export function istPersoenlicherMerker(schluessel) {
  const s = String(schluessel);
  return s === "anchor-umzug" || (s.startsWith("kk:") && !s.startsWith("kk:hinweis:") && !ANZEIGE_MERKER.has(s));
}

/** Einträge der Ablage `settings`, die zur Person gehören. */
export const PERSOENLICHE_EINTRAEGE = ["ki", "kurzbefehl", "erinnerung", "wolkeEingabe"];
/** Und in den Einstellungen das, was aus den Karten und Antworten folgt. */
export const PERSOENLICHE_EINSTELLUNGEN = ["planerParameter", "zuletztStapel", "letzteSicherung"];

/** Ein lesbarer Name für ein Konto (die E-Mail, sonst ein Kürzel der Kennung). */
export const kontoName = (k) => (k?.email || (k?.id ? "Konto " + String(k.id).slice(0, 8) : "ein anderes Konto"));
