/* Kleine Helfer, die überall gebraucht werden. */

/** Mischt eine Liste (Fisher–Yates), ohne das Original anzurühren. */
export function mische(liste) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Zieht bis zu `n` zufällige Stücke. */
export function ziehe(liste, n) {
  return mische(liste).slice(0, n);
}

export const klemme = (x, min, max) => Math.max(min, Math.min(max, x));

/** Mit Millisekunden, für die Stoppuhr im Zuordnen: „12,345 s“, „1:02,345“. */
export function zeitGenau(ms) {
  const t = Math.max(0, Math.round(ms));
  const s = Math.floor(t / 1000), rest = String(t % 1000).padStart(3, "0");
  if (s < 60) return s + "," + rest + " s";
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + "," + rest;
}

/** Teilt eine ganze Zahl nach Gewichten in ganze Teile, die zusammen wieder sie ergeben (größter Rest). */
export function aufteilen(zahl, gewichte) {
  const summe = gewichte.reduce((a, b) => a + b, 0);
  if (!(summe > 0)) return gewichte.map((_, i) => (i ? 0 : zahl));
  if (gewichte.length === 1) return [zahl];
  const genau = gewichte.map((g) => (zahl * g) / summe), ganz = genau.map(Math.floor);
  const reste = genau.map((g, i) => ({ i, rest: g - ganz[i] })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (let fehlt = zahl - ganz.reduce((a, b) => a + b, 0), k = 0; k < fehlt; k += 1) ganz[reste[k].i] += 1;
  return ganz;
}

/** Anteile in ganzen Prozent, die zusammen hundert ergeben; ohne Bestand überall 0. */
export const aufHundert = (zahlen) => (zahlen.some(Boolean) ? aufteilen(100, zahlen) : zahlen.map(() => 0));

/** „12,3 s“ oder „4:05 min“; leer unter einer Sekunde, da war nichts zu messen. */
export function zeitLang(ms) {
  const s = Math.round(ms / 100) / 10;
  if (!(s >= 1)) return "";
  if (s < 60) return s.toFixed(1).replace(".", ",") + " s";
  const m = Math.floor(s / 60);
  return m + ":" + String(Math.floor(s % 60)).padStart(2, "0") + " min";
}

const TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

export function datumKurz(ms) {
  if (!ms) return "—";
  const d = new Date(ms);
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const tag = new Date(ms); tag.setHours(0, 0, 0, 0);
  const diff = Math.round((tag - heute) / 86400000);
  if (diff === 0) return "heute";
  if (diff === 1) return "morgen";
  if (diff === -1) return "gestern";
  if (diff > 1 && diff < 7) return "am " + TAGE[d.getDay()];
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

/*
 * Der Lerntag beginnt um 4 Uhr, nicht um Mitternacht.
 *
 * Wer um halb eins noch lernt, lernt für den Tag, der hinter ihm liegt —
 * nicht für den, der gerade begonnen hat. Mit Mitternacht als Grenze fiel
 * die späte Runde auf den neuen Tag: Die Strähne des alten Tages riss, das
 * Tageslimit für neue Karten war am Morgen schon halb verbraucht, die
 * Erinnerung schwieg. Anki rechnet ebenso.
 *
 * Für Lernzahlen gilt darum `tagesSchluessel` und `lerntagBeginn`. Was ein
 * echtes Datum meint (Termine, Dateinamen, „heute“ in Datumsangaben),
 * nimmt weiter den Kalendertag.
 */
export const TAGESWECHSEL = 4;

function lerntagDatum(ms) {
  const d = new Date(ms);
  if (d.getHours() < TAGESWECHSEL) d.setDate(d.getDate() - 1);
  return d;
}

/** Kalendertag „JJJJ-MM-TT“ (Ortszeit), ohne Rücksicht auf den Lerntag. */
export function kalenderSchluessel(ms = Date.now()) {
  const d = new Date(ms);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
    "-" + String(d.getDate()).padStart(2, "0");
}

/** Schlüssel des Lerntags (siehe oben) für Strähne, Statistik, Limits. */
export function tagesSchluessel(ms = Date.now()) {
  return kalenderSchluessel(lerntagDatum(ms).getTime());
}

/** Beginn des Lerntags: 4 Uhr Ortszeit, notfalls des Vortags. */
export function lerntagBeginn(ms = Date.now()) {
  const d = lerntagDatum(ms);
  d.setHours(TAGESWECHSEL, 0, 0, 0);
  return d.getTime();
}

/** Deutsche Mehrzahl in der einfachen Form „1 Karte / 5 Karten“. */
export function anzahl(n, ein, mehr) {
  return n + " " + (n === 1 ? ein : mehr);
}
