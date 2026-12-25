/*
 * Den Planer an die eigenen Daten anpassen (3.12.2026).
 *
 * FSRS rechnet mit 21 Parametern. Die Vorgaben stammen aus Millionen fremder
 * Wiederholungen; wie schnell *dieser* Mensch *diesen* Stoff vergisst, wissen
 * sie nicht. Hier werden die Parameter so verschoben, dass sie die eigene
 * Historie besser vorhersagen:
 *
 *   Für jede Wiederholung an einem späteren Lerntag sagt FSRS eine
 *   Abrufwahrscheinlichkeit R voraus. Gewusst (nicht „Nochmal") oder nicht
 *   ist das, was tatsächlich geschah. Gemessen wird der Log-Verlust
 *   −[y·ln R + (1−y)·ln(1−R)], gemittelt.
 *
 * Gesucht wird ohne Ableitungen (Mustersuche je Parameter, mit wachsender und
 * schrumpfender Schrittweite) — langsam, aber ohne neue Abhängigkeit und mit
 * genau der Rechnung von ts-fsrs (`next_state`, `forgetting_curve`).
 *
 * Drei Sicherungen gegen Überanpassung bei wenigen Daten:
 * 1. Mindestens `MINDEST_WIEDERHOLUNGEN` Wiederholungen, sonst nichts.
 * 2. Ein Zug zurück zu den Vorgaben (`ZUG`): Abweichen kostet, je weniger
 *    Daten, desto mehr.
 * 3. Geprüft wird an Abfragen, die beim Anpassen nicht mitrechneten (jede
 *    fünfte, fest nach Kennung). Nur wenn der Verlust *dort* sinkt, heißt es
 *    „empfohlen". Übernommen wird nie von selbst — das entscheidet der Mensch.
 *
 * Regel 2 der App bleibt unberührt: Der Kalibrierungsaufschlag wirkt
 * weiterhin nur auf das Ergebnis. Die Historie (`reviews`) wird nur gelesen.
 * Bestehende Lernstände werden nicht neu gerechnet; die neuen Parameter
 * gelten ab der nächsten Bewertung jeder Karte.
 */

import { FSRSAlgorithm, generatorParameters, default_w, CLAMP_PARAMETERS } from "ts-fsrs";
import { lerntagBeginn } from "./util.js";

export const MINDEST_WIEDERHOLUNGEN = 1000;
/**
 * So viele Standardfehler muss der Vorsprung an den Prüfabfragen betragen. Jede noch so
 * kleine Verbesserung zu empfehlen hieß in vier von zehn Fällen, Zufall zu empfehlen.
 */
const DEUTLICH = 2;
/** Der mittlere Vorsprung je Abfrage, gemessen an seiner Streuung. */
function vorsprung(alt, neu) {
  const d = alt.map((x, i) => x - neu[i]), n = d.length, m = d.reduce((a, b) => a + b, 0) / n;
  const streuung = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1) / n);
  return streuung > 0 ? m / streuung : 0;
}
export const VORGABE = [...default_w];
const GRENZEN = CLAMP_PARAMETERS(2, true);
const ZUG = 2;
const TAG = 86400000;

/** Ganze Lerntage zwischen zwei Zeitpunkten (4-Uhr-Grenze, siehe util.js). */
function lerntage(von, bis) {
  return Math.max(0, Math.round((lerntagBeginn(bis) - lerntagBeginn(von)) / TAG));
}

/** Eine feste Zahl je Kennung — teilt Abfragen in Anpassen und Prüfen. */
function streuwert(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Die Historie als Folgen je Abfrage: [{ t, note }], t in Lerntagen seit
 * dem vorigen echten Abruf derselben Karte und Richtung.
 */
export function folgenAusReviews(reviews) {
  const nach = new Map();
  const echte = (reviews || [])
    .filter((r) => r && !r.deleted && r.flag === "normal" && r.bewertung >= 1 && r.bewertung <= 4)
    .sort((a, b) => a.zeit - b.zeit);
  for (const r of echte) {
    const s = r.cardId + ":" + (r.richtung || "td");
    if (!nach.has(s)) nach.set(s, []);
    nach.get(s).push(r);
  }
  const folgen = [];
  for (const [schluessel, liste] of nach) {
    const schritte = liste.map((r, i) => ({
      t: i === 0 ? 0 : lerntage(liste[i - 1].zeit, r.zeit), note: r.bewertung,
    }));
    folgen.push({ schluessel, schritte, pruefen: streuwert(schluessel) % 5 === 0 });
  }
  return folgen;
}

/** Wie viele Wiederholungen (an einem späteren Lerntag) in den Folgen stecken. */
export function wiederholungen(folgen) {
  let n = 0;
  for (const f of folgen) for (let i = 1; i < f.schritte.length; i++) if (f.schritte[i].t >= 1) n++;
  return n;
}

const klemmen = (w) => w.map((x, i) => Math.min(GRENZEN[i][1], Math.max(GRENZEN[i][0], x)));

function algorithmus(w) {
  return new FSRSAlgorithm(generatorParameters({ w: klemmen(w), enable_short_term: true }));
}

/**
 * Wie gut Parameter die Folgen vorhersagen.
 * → { verlust, n, rmse } — rmse über zehn Eimer der vorhergesagten R.
 * `je` sammelt den Verlust jeder einzelnen Vorhersage.
 */
export function bewerten(w, folgen, je = null) {
  const alg = algorithmus(w);
  let summe = 0, n = 0;
  const eimer = Array.from({ length: 10 }, () => ({ r: 0, y: 0, n: 0 }));
  for (const f of folgen) {
    let zustand = null;
    for (let i = 0; i < f.schritte.length; i++) {
      const { t, note } = f.schritte[i];
      if (zustand && t >= 1) {
        const r = Math.min(1 - 1e-6, Math.max(1e-6, alg.forgetting_curve(t, zustand.stability)));
        const y = note > 1 ? 1 : 0;
        const v = -(y * Math.log(r) + (1 - y) * Math.log(1 - r));
        summe += v; je?.push(v);
        n += 1;
        const e = eimer[Math.min(9, Math.floor(r * 10))];
        e.r += r; e.y += y; e.n += 1;
      }
      try {
        zustand = alg.next_state(zustand, i === 0 ? 0 : t, note);
      } catch {
        zustand = null;   // ungültiger Zwischenstand: Folge neu beginnen
      }
    }
  }
  let quadrat = 0;
  for (const e of eimer) if (e.n) quadrat += e.n * ((e.r - e.y) / e.n) ** 2;
  return { verlust: n ? summe / n : null, n, rmse: n ? Math.sqrt(quadrat / n) : null };
}

/** Zug zu den Vorgaben: Abstand je Parameter in Zehnteln seines Bereichs. */
function zug(w, n) {
  let s = 0;
  for (let i = 0; i < w.length; i++) {
    const sigma = (GRENZEN[i][1] - GRENZEN[i][0]) / 10;
    s += ((w[i] - VORGABE[i]) / sigma) ** 2;
  }
  return (ZUG / Math.max(1, n)) * s;
}

const pause = () => new Promise((fertig) => setTimeout(fertig, 0));

/**
 * Passt die Parameter an. Asynchron und in Häppchen, damit die Oberfläche
 * nicht steht; `fortschritt(anteil)` meldet sich nach jeder Runde.
 *
 * → { genug, wiederholungen, w, vorher: {anpassen, pruefen}, nachher: {…},
 *     empfohlen, runden }
 */
export async function optimieren(reviews, { runden = 40, fortschritt = () => {}, mindestens = MINDEST_WIEDERHOLUNGEN } = {}) {
  const folgen = folgenAusReviews(reviews);
  const anzahl = wiederholungen(folgen);
  if (anzahl < mindestens) return { genug: false, wiederholungen: anzahl, mindestens };

  const anpassen = folgen.filter((f) => !f.pruefen);
  const pruefen = folgen.filter((f) => f.pruefen);
  const nAnpassen = wiederholungen(anpassen);
  const ziel = (w) => {
    const b = bewerten(w, anpassen);
    return (b.verlust ?? Infinity) + zug(w, nAnpassen);
  };

  let w = [...VORGABE];
  let bester = ziel(w);
  const schritt = GRENZEN.map(([lo, hi]) => (hi - lo) / 50);
  const fein = GRENZEN.map(([lo, hi]) => (hi - lo) / 5000);
  let gelaufen = 0;
  for (let runde = 0; runde < runden; runde++) {
    let bewegt = false;
    for (let i = 0; i < w.length; i++) {
      if (schritt[i] < fein[i]) continue;
      let getroffen = false;
      for (const richtung of [1, -1]) {
        const probe = klemmen(w.map((x, j) => (j === i ? x + richtung * schritt[i] : x)));
        if (probe[i] === w[i]) continue;
        const wert = ziel(probe);
        if (wert < bester - 1e-9) { w = probe; bester = wert; getroffen = true; break; }
      }
      schritt[i] *= getroffen ? 1.5 : 0.5;
      bewegt = bewegt || getroffen || schritt[i] >= fein[i];
    }
    gelaufen = runde + 1;
    fortschritt(gelaufen / runden);
    await pause();
    if (!bewegt) break;
  }

  const jeVorher = [], jeNachher = [];
  const vorher = { anpassen: bewerten(VORGABE, anpassen), pruefen: bewerten(VORGABE, pruefen, jeVorher) };
  const nachher = { anpassen: bewerten(w, anpassen), pruefen: bewerten(w, pruefen, jeNachher) };
  // Empfohlen nur mit genug Prüfdaten und wenn es *dort* deutlich besser wird.
  const empfohlen = nachher.pruefen.n >= 30 && vorher.pruefen.verlust !== null
    && vorsprung(jeVorher, jeNachher) >= DEUTLICH;
  return {
    genug: true, wiederholungen: anzahl, w: w.map((x) => Math.round(x * 10000) / 10000),
    vorher, nachher, empfohlen, runden: gelaufen,
  };
}

/** Gültige eigene Parameter? Sonst null (dann gelten die Vorgaben). */
export function gueltigeParameter(w) {
  if (!Array.isArray(w) || w.length !== VORGABE.length) return null;
  if (!w.every((x) => typeof x === "number" && Number.isFinite(x))) return null;
  return klemmen(w);
}

/** Was sich an der Vorhersage ändert, in Worten — für die Oberfläche. */
export function ergebnisInWorten(e) {
  if (!e) return "";
  if (!e.genug) return "Noch " + (e.mindestens - e.wiederholungen) + " Wiederholungen an späteren Tagen, dann lässt sich der Planer anpassen.";
  const v = e.vorher.pruefen.verlust, n = e.nachher.pruefen.verlust;
  if (v === null || e.nachher.pruefen.n < 30) return "Die Prüfmenge ist noch zu klein für ein Urteil.";
  const rel = (v - n) / v;
  if (rel <= 0) return "Die angepassten Parameter sagen deine Antworten nicht besser voraus als die Vorgaben. Bleib bei den Vorgaben.";
  if (!e.empfohlen) return "Die angepassten Parameter treffen deine Antworten etwas besser, aber das kann Zufall sein. Bleib bei den Vorgaben.";
  return "Die angepassten Parameter sagen deine Antworten um " + String(Math.round(rel * 1000) / 10).replace(".", ",") + " % besser voraus (an Abfragen, die beim Anpassen nicht mitrechneten).";
}
