/*
 * Der erste Start: Willkommen, Abiturjahr, Fächer, erste Karten, eine Karte zur
 * Probe, am Telefon der Home-Bildschirm, fünf Hinweise. Hier steht, wann er erscheint, was angelegt wird und
 * wann später ein Konto angeboten wird. Gezeichnet wird in ui/erststart/.
 *
 * Der Stand `{ schritt, abi, faecher, eigene, probe, hinweis }` liegt im Gerät
 * (`kk:erststart`): Wer mittendrin schließt, macht dort weiter. In den Bestand
 * kommt bis zum Ende der Einrichtung nichts, darum verliert Zurück auch nichts.
 */

import { KONFIDENZ, NOTEN } from "./fsrs.js";

/** Die Schritte der Einrichtung. Danach kommen "home", "hinweise" und "fertig". */
const EINRICHTUNG = ["willkommen", "schon", "konto", "abi", "faecher", "karten", "probe"];
/** Die drei, die der Balken oben zählt. */
export const GEZAEHLT = ["abi", "faecher", "karten"];
const DAVOR = { schon: "willkommen", konto: "schon", abi: "willkommen", faecher: "abi", karten: "faecher", probe: "karten" };
export const schrittDavor = (schritt) => DAVOR[schritt] || null;

/**
 * Was beim Öffnen zu zeigen ist: null | "warten" | "einrichten" | "home" | "hinweise".
 * `stand`     der gemerkte Stand oder null
 * `abi`       ob nach dem Abitur schon gefragt wurde: null (ja) | "fragen" | "warten"
 * `leer`      nichts angelegt und nie gelernt
 * `stapelDa`  es gibt einen Stapel, etwa nach dem Anmelden über einen Link
 * `laeuft`    die Einrichtung ist gerade zu sehen und legt vielleicht selbst einen an
 * `alsApp`    Anchor läuft schon vom Home-Bildschirm
 */
export function erststartLage({ stand, abi, leer, stapelDa, laeuft = false, alsApp = false }) {
  if (stand?.schritt === "fertig") return null;
  /* Auf Android teilen sich Browser und App den Speicher: Wer sie von hier aus öffnet, hat es getan. */
  if (stand?.schritt === "home") return alsApp ? "hinweise" : "home";
  if (stand?.schritt === "hinweise") return "hinweise";
  if (EINRICHTUNG.includes(stand?.schritt)) return stapelDa && !laeuft ? null : "einrichten";
  if (!abi || !leer) return null;
  return abi === "warten" ? "warten" : "einrichten";
}

/** Was nach der Einrichtung kommt: am Telefon und Tablet einmal der Home-Bildschirm, solange Anchor im Browser läuft. */
export const nachEinrichtung = ({ amHandy, alsApp }) => (amHandy && !alsApp ? "home" : "hinweise");

/** Zum Antippen, mit den Farben, die sie auch sonst haben. */
export const FACHVORSCHLAEGE = [
  ["Mathematik", "#5b8bff"], ["Deutsch", "#a97bf0"], ["Englisch", "#f08a5b"], ["Spanisch", "#e36bb3"],
  ["Chemie", "#3fbf7f"], ["Biologie", "#9ccc65"], ["Physik", "#8b97a8"], ["Geschichte", "#c79a6b"],
  ["GGK", "#ef5b6b"], ["Ethik", "#7d8cf5"], ["GMT", "#e8b84b"], ["Informatik", "#4bc6d8"],
].map(([name, farbe]) => ({ name, farbe }));

const GLEICH = { mathe: "mathematik", bio: "biologie", info: "informatik", gemeinschaftskunde: "ggk", gk: "ggk", geo: "geographie", geografie: "geographie", reli: "religion" };
/** Woran dasselbe Fach zu erkennen ist: „Mathe“ und „mathematik “ sind eines. */
export function fachSchluessel(name) {
  const s = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  return GLEICH[s] || s;
}
export const gleichesFach = (a, b) => fachSchluessel(a) === fachSchluessel(b);

/** Die gewählten Namen, die es noch nicht gibt, jeder einmal. */
export function fehlendeFaecher(gewaehlt, vorhandene) {
  const da = new Set(vorhandene.filter((f) => !f.deleted).map((f) => fachSchluessel(f.name)));
  return gewaehlt.map((n) => String(n).trim()).filter((n) => {
    const s = fachSchluessel(n);
    if (!s || da.has(s)) return false;
    da.add(s);
    return true;
  });
}

/** Ein eigenes Fach in die Auswahl: Gibt es die Kachel schon, wird sie nur gewählt. */
export function fachDazu({ faecher = [], eigene = [] }, name) {
  const n = String(name || "").trim().replace(/\s+/g, " ").slice(0, 60);
  if (!n) return { faecher, eigene };
  const kachel = [...FACHVORSCHLAEGE.map((f) => f.name), ...eigene].find((k) => gleichesFach(k, n));
  const wer = kachel || n;
  return { faecher: faecher.includes(wer) ? faecher : [...faecher, wer], eigene: kachel ? eigene : [...eigene, n] };
}

/* --------------------------- Die Karte zur Probe -------------------------- */

export const PROBEKARTE = { frage: "Was heißt „to become“ auf Deutsch?", antwort: "werden", zusatz: "Nicht „bekommen“, das heißt „to get“." };

const WAR = { [KONFIDENZ.SICHER]: "Du warst dir sicher. Stimmte das?", [KONFIDENZ.UNSICHER]: "Du warst dir unsicher. Stimmte es trotzdem?",
  [KONFIDENZ.KEINE_AHNUNG]: "Du hattest keine Ahnung. Und jetzt?" };
export const probeNachfrage = (konfidenz) => WAR[konfidenz] || "";

export function probeSatz({ konfidenz, note }) {
  const sicher = konfidenz === KONFIDENZ.SICHER, falsch = note === NOTEN.NOCHMAL;
  if (sicher) return falsch ? "Sicher, aber falsch: Solche Karten zeigen dir am meisten." : "Sicher und richtig: Dein Gefühl hat gestimmt.";
  return falsch ? "Nicht gewusst und nicht sicher: Dein Gefühl hat gestimmt." : "Unsicher und doch gewusst: Trau dir mehr zu.";
}

/* ------------------------------ Die Hinweise ------------------------------ */

/** Der Weg einer Karte. `reiter`: Platz in der Leiste (ui/Leiste.jsx). */
export const HINWEISE = [
  { reiter: 3, titel: "Hier entstehen deine Karten", text: "Über das Plus legst du einen Stapel an, auch aus Fotos oder Quizlet." },
  { reiter: 1, titel: "Hier ordnest du sie", text: "Jeder Stapel kommt zu einem Fach. So findest du alles wieder." },
  { reiter: 2, titel: "Hier fragt Anchor sie ab", text: "Eine Runde sind nur ein paar Karten. Was dran ist, sucht Anchor aus." },
  { reiter: 0, titel: "Hier geht es jeden Tag los", text: "Sobald du Karten hast, wartet oben eine Frage. Darunter machst du weiter, wo du aufgehört hast.", hell: true },
  { reiter: 4, titel: "Hier siehst du, was sitzt", text: "Fortschritt und Fehlerheft. Hier findest du auch die Einstellungen." },
];

/* ---------------------------- Das Konto später ---------------------------- */

export const RUNDEN_BIS_KONTO = 3;
/** Abgeschlossene Runden Abrufen; die der Beispieldaten zählen nicht. */
export const rundenGeschafft = (sitzungen) => sitzungen.filter((s) => !s.deleted && !s.beispiel && s.modus === "abrufen").length;
/** Ob jetzt ein Konto angeboten wird: einmal, und nie, solange eine Runde begonnen ist. */
export const kontoAnbieten = ({ sitzungen, gefragt, angemeldet, rundeOffen }) =>
  !gefragt && angemeldet === false && !rundeOffen && rundenGeschafft(sitzungen) >= RUNDEN_BIS_KONTO;
