/*
 * Der Umzug am Rechner: von localhost in die veröffentlichte Fassung.
 *
 * Am Rechner lief Anchor bisher über einen kleinen Server auf dem eigenen
 * Gerät (`localhost`, aus „Anchor starten“). Das hat drei Nachteile: Er muss
 * jedes Mal mitlaufen, es gibt dort keinen Dienst-Arbeiter (also kein
 * Offline und kein Push), und die Daten liegen getrennt von der
 * veröffentlichten Seite — der Browser hält je Adresse einen eigenen
 * Speicher.
 *
 * Besser ist die veröffentlichte Seite, in Edge als App installiert. Dahin
 * müssen die Daten umziehen, und zwar nachprüfbar:
 *
 *   1. In der alten Fassung: abgleichen (oder eine Sicherung herunterladen).
 *   2. Die neue Fassung öffnen — über einen Link, der den Zugang zur Wolke
 *      und die Zahl der Stapel und Karten mitbringt.
 *   3. Dort anmelden; nach dem Abgleich vergleicht die App die Zahlen und
 *      sagt, ob alles angekommen ist.
 *
 * Die alte Fassung bleibt, bis man sich selbst überzeugt hat.
 */

import { zugangAlsLink } from "./cloud.js";

export const VEROEFFENTLICHT = "https://jw3bsite-create.github.io/smart-learning/";
/**
 * Die künftige eigene Adresse, mit Schrägstrich am Ende. Solange hier null steht, geschieht nichts.
 * Eingetragen bietet jede andere Adresse den Umzug dorthin an. Weitergeleitet wird nie: Die
 * Daten liegen je Adresse getrennt, und hinter einer Weiterleitung käme niemand mehr an sie heran.
 */
export const NEUE_ADRESSE = null;

/*
 * Der versteckte Schalter: `?umzugsprobe=an` zeigt den Umzug nur auf diesem Gerät, `?umzugsprobe=aus`
 * nimmt ihn zurück. Am eigenen Rechner darf statt „an“ eine andere Adresse dort stehen, für den Klicktest.
 */
const KUENFTIG = "https://anchor-abi.web.app/", PROBE = "anchor-umzugsprobe";
export function probeAusLink(suche, hier) {
  const w = new URLSearchParams(String(suche || "")).get("umzugsprobe");
  if (w === "an") return KUENFTIG;
  if (w === "aus") return "";
  const lokal = /^http:\/\/localhost:\d+\//;
  return w && lokal.test(w) && lokal.test(hier) ? w : null;
}
/** Derselbe Schalter für die App auf dem iPhone, die keine Adresszeile hat: Ziel, das ein Umlegen ergibt ("" heißt aus), oder null, wo es nichts zu proben gibt. */
export function probeUmgelegt(hier, jetzt = neueAdresse()) {
  if (NEUE_ADRESSE || String(hier).startsWith(KUENFTIG)) return null;
  return jetzt ? "" : KUENFTIG;
}
export function probeMerken(ziel) { try { if (ziel) localStorage.setItem(PROBE, ziel); else localStorage.removeItem(PROBE); } catch { /* ohne Speicher keine Probe */ } }
/** Die neue Adresse, wenn sie für dieses Gerät gilt, sonst null. */
export function neueAdresse() {
  if (NEUE_ADRESSE) return NEUE_ADRESSE;
  try { return localStorage.getItem(PROBE) || null; } catch { return null; }
}

/**
 * Was die alte Adresse beim Öffnen zeigt: null | "fragen" | "umgezogen" | "leer".
 * `umgezogen`, `spaeter`: gemerkter Stand, `spaeter` als Lerntag. Nie mitten in einer Runde.
 */
export function umzugslage({ ziel, umgezogen = null, spaeter = "", heute, rundeOffen = false, leer = false }) {
  if (!ziel || rundeOffen) return null;
  if (umgezogen) return "umgezogen";
  if (leer) return "leer";
  return spaeter === heute ? null : "fragen";
}
const FELD = "umzug";
const MERKER = "anchor-umzug";

/** Läuft diese Fassung über den eigenen Rechner? */
export function laeuftLokal() {
  return typeof location !== "undefined"
    && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
}

/** Wohin diese Fassung umziehen soll, oder null: vom eigenen Rechner ins Netz, von der alten Adresse zur neuen. */
export function umzugsziel(hier = typeof location === "undefined" ? "" : location.href, neu = neueAdresse()) {
  if (neu) return String(hier).startsWith(neu) ? null : neu;
  return /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(hier) ? VEROEFFENTLICHT : null;
}

/** Was mitgezählt wird: Stapel und Karten, ohne Gelöschtes. */
export function zaehlen({ stapel = [], karten = [] }) {
  return {
    stapel: stapel.filter((s) => !s.deleted).length,
    karten: karten.filter((k) => !k.deleted).length,
  };
}

/** Der Link in die neue Fassung — mit Zugang zur Wolke, wenn es einen gibt. */
export function umzugLink(zugang, stand, ziel = VEROEFFENTLICHT) {
  const mitZugang = zugang ? zugangAlsLink(zugang, ziel) : "";
  const url = new URL(mitZugang || ziel);
  url.searchParams.set(FELD, stand.stapel + "-" + stand.karten + "-" + (stand.zeit || Date.now()));
  return url.href;
}

/** Dieselben Zahlen aus eingefügtem Text, oder null. */
export const umzugAusText = (text) => umzugAusLink(/[?&](umzug=[^&#\s]+)/.exec(String(text || ""))?.[1]);

/** Liest die mitgebrachten Zahlen aus der Adresse, oder null. */
export function umzugAusLink(suche) {
  const roh = new URLSearchParams(String(suche || "").replace(/^\?/, "")).get(FELD);
  const m = /^(\d+)-(\d+)-(\d+)$/.exec(roh || "");
  return m ? { stapel: Number(m[1]), karten: Number(m[2]), zeit: Number(m[3]) } : null;
}

export function umzugMerken(soll) {
  try { localStorage.setItem(MERKER, JSON.stringify(soll)); } catch (e) { /* egal */ }
}

export function umzugLesen() {
  try { return JSON.parse(localStorage.getItem(MERKER) || "null"); } catch (e) { return null; }
}

export function umzugVergessen() {
  try { localStorage.removeItem(MERKER); } catch (e) { /* egal */ }
}

/**
 * Ist alles angekommen? Mehr ist nicht schlimm (auf diesem Gerät lag schon
 * etwas); weniger heißt, dass noch etwas fehlt.
 */
export function umzugPruefen(soll, ist) {
  if (!soll) return null;
  return {
    ...soll,
    stapelDa: ist.stapel, kartenDa: ist.karten,
    vollstaendig: ist.stapel >= soll.stapel && ist.karten >= soll.karten,
  };
}
