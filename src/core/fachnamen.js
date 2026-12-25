/*
 * Heißen zwei Fächer ähnlich genug, um dasselbe zu sein? „Inf“ und
 * „Informatik“, „IT“ und „Informatik“. Reine Vermutung: Gefragt wird immer
 * der Mensch, von selbst wird nichts gleichgesetzt.
 */

const kern = (name) => String(name || "").toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]/gu, "");

/* Was an der Schule nebeneinander üblich ist und sich nicht am Anfang erkennen lässt, vorn ausgeschrieben. */
const UEBLICH = [
  ["Informatik", "it", "inf", "informationstechnik"], ["Mathematik", "ma", "mathe"], ["Deutsch", "de"], ["Englisch", "en"], ["Französisch", "fr", "franz"],
  ["Gemeinschaftskunde", "ggk", "gk", "geschichtemitgemeinschaftskunde"], ["Geschichte", "ge"], ["Geographie", "geo", "geografie", "erdkunde"], ["Biologie", "bio"], ["Chemie", "ch"], ["Physik", "ph"],
  ["Religion", "reli", "rel", "religionslehre", "evangelischereligion", "katholischereligion"], ["Wirtschaft", "wi", "wirtschaftslehre"], ["Gestaltungs- und Medientechnik", "gmt"], ["Seminarkurs", "sem"],
].map(([name, ...rest]) => ({ name, alle: [kern(name), ...rest] }));

/** Gleich ohne Satzzeichen, das eine der Anfang des anderen ab drei Buchstaben, oder ein übliches Paar. */
export function aehnlichHeissen(a, b) {
  const x = kern(a), y = kern(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (Math.min(x.length, y.length) >= 3 && (x.startsWith(y) || y.startsWith(x))) return true;
  return UEBLICH.some((p) => p.alle.includes(x) && p.alle.includes(y));
}

/** Sind es lauter Kürzel für dasselbe Fach: sein ganzer Name, sonst null. */
export const ausgeschrieben = (namen) => (namen.every((n) => kern(n).length <= 5)
  && UEBLICH.find((p) => namen.every((n) => p.alle.includes(kern(n))))?.name) || null;

/**
 * Das Fach aus `vorhandene` ([{ name, kurz? }]), das vielleicht schon dasselbe
 * ist, oder null. Gleiche Namen gehen vor, auch das eingetragene Kürzel zählt.
 */
export const aehnlichesFach = (name, vorhandene) => vorhandene.find((f) => kern(f.name) === kern(name) && kern(name))
  || vorhandene.find((f) => aehnlichHeissen(name, f.name) || (f.kurz && kern(f.kurz) === kern(name))) || null;
