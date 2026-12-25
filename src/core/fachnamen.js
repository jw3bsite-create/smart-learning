/*
 * Heißen zwei Fächer ähnlich genug, um dasselbe zu sein? „Inf“ und
 * „Informatik“, „IT“ und „Informatik“. Reine Vermutung: Gefragt wird immer
 * der Mensch, von selbst wird nichts gleichgesetzt.
 */

const kern = (name) => String(name || "").toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]/gu, "");

/* Was an der Schule nebeneinander üblich ist und sich nicht am Anfang erkennen lässt. */
const UEBLICH = [
  ["it", "inf", "informatik", "informationstechnik"], ["ma", "mathe", "mathematik"], ["de", "deutsch"], ["en", "englisch"], ["fr", "franz", "französisch"],
  ["ggk", "gk", "gemeinschaftskunde", "geschichtemitgemeinschaftskunde"], ["ge", "geschichte"], ["geo", "geographie", "geografie", "erdkunde"], ["bio", "biologie"], ["ch", "chemie"], ["ph", "physik"],
  ["reli", "rel", "religion", "religionslehre", "evangelischereligion", "katholischereligion"], ["wi", "wirtschaft", "wirtschaftslehre"], ["gmt", "gestaltungsundmedientechnik"], ["sem", "seminarkurs"],
];

/** Gleich ohne Satzzeichen, das eine der Anfang des anderen ab drei Buchstaben, oder ein übliches Paar. */
export function aehnlichHeissen(a, b) {
  const x = kern(a), y = kern(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (Math.min(x.length, y.length) >= 3 && (x.startsWith(y) || y.startsWith(x))) return true;
  return UEBLICH.some((p) => p.includes(x) && p.includes(y));
}

/**
 * Das Fach aus `vorhandene` ([{ name, kurz? }]), das vielleicht schon dasselbe
 * ist, oder null. Gleiche Namen gehen vor, auch das eingetragene Kürzel zählt.
 */
export const aehnlichesFach = (name, vorhandene) => vorhandene.find((f) => kern(f.name) === kern(name) && kern(name))
  || vorhandene.find((f) => aehnlichHeissen(name, f.name) || (f.kurz && kern(f.kurz) === kern(name))) || null;
