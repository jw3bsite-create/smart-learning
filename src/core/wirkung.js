/*
 * Wirken die Maßnahmen der Recherche? (3.12.2026)
 *
 * Jede Antwort im Abrufen trägt seit dem 1.12.2026 die Liste der Maßnahmen,
 * die gerade galten (`reviews.massnahmen`, core/massnahmen.js). Hier wird je
 * Maßnahme verglichen: Antworten, in denen sie galt, gegen Antworten, in
 * denen sie nicht galt (davor oder abgeschaltet).
 *
 * Was diese Rechnung nicht kann, und darum auch nicht behauptet:
 * - Sie ist ein Vorher-Nachher-Vergleich, kein Experiment. Karten reifen,
 *   Klausuren rücken näher, die Laune schwankt — all das ändert die Zahlen
 *   mit. Sauber getrennt wäre es nur, wenn man Maßnahmen für eine Weile
 *   abwechselnd ab- und anschaltet; die Schalter dafür gibt es.
 * - Ein Urteil gibt es erst ab `MINDESTENS` Antworten je Seite. Darunter
 *   steht „zu wenig Daten", auch wenn die Zahlen schon auseinanderliegen.
 * - „Besser" heißt: Die Vertrauensbereiche (Wilson, 95 %) überlappen sich
 *   nicht. Überlappen sie, steht „kein klarer Unterschied" da — auch das
 *   ist ein Ergebnis.
 *
 * Gezählt werden nur echte Abrufe (`flag: "normal"`) und nichts Gelöschtes.
 * Reine Rechnung ohne Browser: läuft in der App und im Werkzeug
 * `werkzeug/auswertung.mjs` gegen eine Sicherungsdatei.
 */

import { tagesSchluessel } from "./util.js";
import { MASSNAHMEN } from "./massnahmen.js";

export const MINDESTENS = 30;

const NOCHMAL = 1, GUT = 3;
const SICHER = 1;

/* ------------------------------------------------------------ Statistik */

/** Wilson-Intervall (95 %) für k Treffer aus n; null ohne Daten. */
export function wilson(k, n, z = 1.96) {
  if (!n) return null;
  const p = k / n;
  const nenner = 1 + (z * z) / n;
  const mitte = (p + (z * z) / (2 * n)) / nenner;
  const breite = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / nenner;
  return { anteil: p, unten: Math.max(0, mitte - breite), oben: Math.min(1, mitte + breite) };
}

/** Eine Quote mit Bereich: { k, n, anteil, unten, oben }. */
function quote(k, n) {
  const w = wilson(k, n);
  return { k, n, anteil: w ? w.anteil : null, unten: w ? w.unten : null, oben: w ? w.oben : null };
}

/**
 * Das Urteil über zwei Quoten. `hoeherBesser` sagt, in welche Richtung es
 * gut wäre.
 */
export function urteil(mit, ohne, { hoeherBesser = true, mindestens = MINDESTENS } = {}) {
  if (!mit || !ohne || mit.n < mindestens || ohne.n < mindestens) return "zu-wenig";
  if (mit.unten > ohne.oben) return hoeherBesser ? "besser" : "schlechter";
  if (mit.oben < ohne.unten) return hoeherBesser ? "schlechter" : "besser";
  return "gleich";
}

export const URTEIL_TEXT = {
  "zu-wenig": "zu wenig Daten",
  besser: "wirkt",
  schlechter: "wirkt eher dagegen",
  gleich: "kein klarer Unterschied",
};

/* ------------------------------------------------------------ Vorbereiten */

/** Echte Abrufe, zeitlich geordnet. */
export function echteAbrufe(reviews) {
  return (reviews || [])
    .filter((r) => r && !r.deleted && r.flag === "normal" && r.bewertung >= 1 && r.bewertung <= 4)
    .sort((a, b) => a.zeit - b.zeit);
}

const galt = (r, id) => Array.isArray(r.massnahmen) && r.massnahmen.includes(id);

/**
 * Jeder Abruf mit dem, was davor mit derselben Abfrage geschah:
 * `vorige` ist der letzte echte Abruf derselben Karte und Richtung,
 * `wiederholung` sagt, ob er an einem früheren Lerntag lag (sonst ist es
 * ein Lernschritt am selben Tag und sagt über das Behalten nichts).
 */
export function mitVorgeschichte(reviews) {
  const letzter = new Map();
  const aus = [];
  for (const r of echteAbrufe(reviews)) {
    const schluessel = r.cardId + ":" + (r.richtung || "td");
    const vorige = letzter.get(schluessel) || null;
    aus.push({
      r, vorige, schluessel,
      wiederholung: Boolean(vorige) && tagesSchluessel(vorige.zeit) !== tagesSchluessel(r.zeit),
    });
    letzter.set(schluessel, r);
  }
  return aus;
}

/** Teilt eine Liste nach einer Bedingung in { mit, ohne }. */
function teilen(liste, gilt) {
  const mit = [], ohne = [];
  for (const x of liste) (gilt(x) ? mit : ohne).push(x);
  return { mit, ohne };
}

/* ------------------------------------------------------------ Messgrößen */

/**
 * Behaltensquote: Anteil der Wiederholungen (früherer Lerntag), die nicht
 * „Nochmal" waren. Das ist die Zahl, auf die FSRS zielt — sie soll nahe an
 * der Zielbehaltung liegen.
 */
function behalten(eintraege) {
  const w = eintraege.filter((e) => e.wiederholung);
  return quote(w.filter((e) => e.r.bewertung !== NOCHMAL).length, w.length);
}

/** Wenn „sicher" gesagt wurde: wie oft gewusst (Gut oder Leicht). */
function sicherStimmt(eintraege) {
  const s = eintraege.filter((e) => e.r.konfidenz === SICHER);
  return quote(s.filter((e) => e.r.bewertung >= GUT).length, s.length);
}

/** Anteil „sicher, aber Nochmal" an allen eingeschätzten Antworten. */
function sicherAberFalsch(eintraege) {
  const e = eintraege.filter((x) => x.r.konfidenz);
  return quote(e.filter((x) => x.r.konfidenz === SICHER && x.r.bewertung === NOCHMAL).length, e.length);
}

/** Echte Abrufe je Lerntag, an dem überhaupt abgerufen wurde. */
function jeTag(eintraege) {
  const tage = new Map();
  for (const e of eintraege) {
    const t = tagesSchluessel(e.r.zeit);
    tage.set(t, (tage.get(t) || 0) + 1);
  }
  const werte = [...tage.values()];
  if (!werte.length) return { tage: 0, schnitt: null, spitze: null, schwankung: null };
  const schnitt = werte.reduce((a, b) => a + b, 0) / werte.length;
  const varianz = werte.reduce((a, b) => a + (b - schnitt) ** 2, 0) / werte.length;
  return {
    tage: werte.length, schnitt, spitze: Math.max(...werte),
    // Variationskoeffizient: 0 = jeden Tag gleich viel.
    schwankung: schnitt ? Math.sqrt(varianz) / schnitt : null,
  };
}

/**
 * Nach einem „Nochmal": Hält es beim nächsten Mal an einem späteren
 * Lerntag? Daran misst sich, ob die spätere Wiedervorlage (M5) mehr ist als
 * kurzes Nachsprechen.
 */
function nachFehlerGehalten(liste, id) {
  const mit = [], ohne = [];
  for (const e of liste) {
    if (!e.wiederholung || !e.vorige || e.vorige.bewertung !== NOCHMAL) continue;
    (galt(e.vorige, id) ? mit : ohne).push(e.r.bewertung !== NOCHMAL);
  }
  const q = (a) => quote(a.filter(Boolean).length, a.length);
  return { mit: q(mit), ohne: q(ohne) };
}

/** Kernpunkte (M1): Wie oft blieb die Vorbelegung stehen? */
function kernpunktAbgleich(eintraege) {
  const k = eintraege.filter((e) => e.r.kernpunkte && e.r.kernpunkte.vorbelegt);
  const gleich = k.filter((e) => e.r.kernpunkte.gewaehlt === e.r.kernpunkte.vorbelegt).length;
  const hoeher = k.filter((e) => e.r.kernpunkte.gewaehlt > e.r.kernpunkte.vorbelegt).length;
  return { n: k.length, gleich, hoeher, tiefer: k.length - gleich - hoeher };
}

/* ------------------------------------------------------------ Auswertung */

/** Eine Zeile der Auswertung: Name, beide Quoten, Urteil. */
function zeile(name, mit, ohne, opt = {}) {
  return { name, mit, ohne, urteil: urteil(mit, ohne, opt), hoeherBesser: opt.hoeherBesser !== false };
}

/**
 * Die ganze Auswertung.
 * → { gesamt, massnahmen: [{ id, titel, seit, zeilen, hinweis, zusatz }] }
 */
export function wirkungAuswerten(reviews, einstellungen = {}, { mindestens = MINDESTENS } = {}) {
  const liste = mitVorgeschichte(reviews);
  const seit = einstellungen.massnahmenSeit || {};
  const opt = { mindestens };

  // Insgesamt: alles mit irgendeiner Maßnahme gegen alles ohne.
  const g = teilen(liste, (e) => Array.isArray(e.r.massnahmen) && e.r.massnahmen.length > 0);
  const gesamt = {
    n: { mit: g.mit.length, ohne: g.ohne.length },
    zeilen: [
      zeile("Behaltensquote bei Wiederholungen", behalten(g.mit), behalten(g.ohne), opt),
    ],
    tag: { mit: jeTag(g.mit), ohne: jeTag(g.ohne) },
  };

  const auswertung = MASSNAHMEN.map((m) => {
    const t = teilen(liste, (e) => galt(e.r, m.id));
    const aus = { id: m.id, titel: m.titel, seit: seit[m.id] || null,
      n: { mit: t.mit.length, ohne: t.ohne.length }, zeilen: [], hinweis: "", zusatz: null };

    if (m.id === "m2") {
      aus.zeilen.push(zeile("„Sicher“ stimmt", sicherStimmt(t.mit), sicherStimmt(t.ohne), opt));
      aus.zeilen.push(zeile("Sicher, aber falsch", sicherAberFalsch(t.mit), sicherAberFalsch(t.ohne),
        { ...opt, hoeherBesser: false }));
      aus.hinweis = "Nach dem Antworten einzuschätzen ist leichter als vorherzusagen. Dass „sicher“ dann öfter stimmt, ist erwartbar; wichtig ist, dass sicher, aber falsch seltener wird.";
    } else if (m.id === "m1") {
      aus.zusatz = { kernpunkte: kernpunktAbgleich(t.mit) };
      aus.zeilen.push(zeile("Behaltensquote bei Wiederholungen", behalten(t.mit), behalten(t.ohne), opt));
      aus.hinweis = "Bleibt die Vorbelegung fast immer stehen, ersetzt das Abhaken die eigene Bewertung. Wird sie oft nach oben korrigiert, sind die Kernpunkte zu streng formuliert.";
    } else if (m.id === "m3") {
      aus.zeilen.push(zeile("Behaltensquote bei Wiederholungen", behalten(t.mit), behalten(t.ohne), opt));
      aus.zusatz = { tag: { mit: jeTag(t.mit), ohne: jeTag(t.ohne) } };
      aus.hinweis = "Der Klausur-Takt soll die Last gleichmäßiger verteilen, ohne dass das Behalten leidet. Die Schwankung der Tageslast sollte sinken.";
    } else if (m.id === "m4") {
      const log = Array.isArray(einstellungen.brueckenLog) ? einstellungen.brueckenLog : [];
      aus.zusatz = {
        bruecke: { angeboten: log.length, angenommen: log.filter((x) => x.angenommen).length },
        tag: { mit: jeTag(t.mit), ohne: jeTag(t.ohne) },
      };
      aus.hinweis = "Die Brücke soll aus Übungsrunden echte Abrufe machen. Maßstab: wie oft sie angenommen wird und ob die echten Abrufe je Tag steigen.";
    } else if (m.id === "m5") {
      const n = nachFehlerGehalten(liste, m.id);
      aus.zeilen.push(zeile("Nach einem Fehler beim nächsten Mal gewusst", n.mit, n.ohne, opt));
      aus.hinweis = "Gezählt wird die nächste Wiederholung an einem späteren Tag nach einem „Nochmal“ — nicht das Nachsprechen in derselben Runde.";
    } else if (m.id === "m5b") {
      aus.hinweis = "Ob eine Karte umgebaut wurde, wird nicht festgehalten. Sichtbar wird die Wirkung erst daran, dass Problemkarten im Fehlerheft weniger werden.";
    } else if (m.id === "m8") {
      aus.hinweis = "Wirkt beim Erstellen, nicht beim Abrufen. Messbar erst über die Behaltensquote der Karten, die so entstanden sind — dafür fehlt die Kennzeichnung an der Karte.";
    }
    return aus;
  });

  return { gesamt, massnahmen: auswertung };
}

/* ------------------------------------------------------------ Als Text */

const prozent = (x) => (x === null || x === undefined ? "—" : Math.round(x * 100) + " %");

function quoteText(q) {
  if (!q || !q.n) return "— (0)";
  return prozent(q.anteil) + " (" + q.k + "/" + q.n + ", " + prozent(q.unten) + "–" + prozent(q.oben) + ")";
}

/** Dieselbe Auswertung als Markdown — für Notizen und das Werkzeug. */
export function wirkungAlsText(a) {
  const z = [];
  z.push("| Messgröße | mit | ohne | Urteil |", "|---|---|---|---|");
  const zeileText = (name, x) =>
    z.push("| " + name + " | " + quoteText(x.mit) + " | " + quoteText(x.ohne) + " | " + URTEIL_TEXT[x.urteil] + " |");
  for (const x of a.gesamt.zeilen) zeileText("Alle Maßnahmen · " + x.name, x);
  for (const m of a.massnahmen) for (const x of m.zeilen) zeileText(m.titel + " · " + x.name, x);
  z.push("");
  const tag = (t) => t.schnitt === null ? "—"
    : t.schnitt.toFixed(1).replace(".", ",") + " je Tag an " + t.tage + " Tagen, Schwankung "
      + (t.schwankung === null ? "—" : t.schwankung.toFixed(2).replace(".", ","));
  z.push("Echte Abrufe mit Maßnahmen: " + tag(a.gesamt.tag.mit));
  z.push("Echte Abrufe ohne Maßnahmen: " + tag(a.gesamt.tag.ohne));
  for (const m of a.massnahmen) {
    if (m.zusatz?.kernpunkte) {
      const k = m.zusatz.kernpunkte;
      z.push("Kernpunkte: " + k.n + " Antworten mit Vorbelegung, stehen gelassen " + k.gleich
        + ", höher gewählt " + k.hoeher + ", tiefer gewählt " + k.tiefer);
    }
    if (m.zusatz?.bruecke) {
      const b = m.zusatz.bruecke;
      z.push("Brücke: " + b.angeboten + " angeboten, " + b.angenommen + " angenommen");
    }
  }
  return z.join("\n");
}
