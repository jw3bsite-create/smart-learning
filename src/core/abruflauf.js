/*
 * Der Ablauf einer Runde im Abrufen, ohne Oberfläche.
 *
 *   Frage → (tippen) → einschätzen, das deckt auf → bewerten → nächste Karte
 *
 * Ein Lauf ist ein unveränderlicher Wert; jede Funktion gibt einen neuen
 * zurück. „Rückgängig“ ist darum nur der Lauf von davor. Welche Karten eine
 * Runde hat, steht in rundenbau.js, die Reihenfolge der Schritte in ablauf.js,
 * das Wiederkommen in wiedervorlage.js. Verbucht wird in bestand.js.
 *
 * Die Bewertung wählt immer der Mensch (Regel 1). Hier steht nur, was danach
 * geschieht.
 */

import { startPhase, nachTippen, nachKonfidenz, eingabeWiederOffen } from "./ablauf.js";
import { NOTEN, KONFIDENZ, istNeu } from "./fsrs.js";
import { fortschrittAnteil, inStuecke, KURZE_RUNDE } from "./fortschritt.js";
import { gleichwertig } from "./text.js";
import { schrittBilanz } from "./model.js";
import { sitzungBeginnen, antworten, zeitlichVorziehen, wannWieder } from "./wiedervorlage.js";

/** So lange steht die Lösung allein, wenn „Sicher“ falsch war (f8). */
export const INNEHALTEN_MS = 1500;

const leereAntwort = { konfidenz: null, eingabe: "", schrittNr: 0, schrittErgebnisse: [], haken: [], masken: {}, mitHinweis: false,
  innehalten: null };

export function neuerLauf(sitzung, { danach = false, cram = false, groesse = null, eingabe = "" } = {}) {
  const aufgaben = sitzung?.aufgaben || [];
  return {
    aufgaben, wv: sitzung?.wv || null, zusatz: sitzung?.zusatz || null, faellig: sitzung?.faellig ?? 0, neu: sitzung?.neu ?? 0,
    cram, groesse, stelle: 0, ergebnisse: [], fertig: false,
    ...leereAntwort, eingabe, phase: startPhase({ danach, wiederholung: aufgaben[0]?.wiederholung }),
  };
}

/** Eine gespeicherte Runde (runde.js): `sitzung` aus rundeWiederherstellen, `s` der Schnappschuss. */
export function laufAusRunde(sitzung, s, { danach = false } = {}) {
  const lauf = { ...neuerLauf(sitzung, { danach, cram: Boolean(s.cram), groesse: s.groesse || null }),
    stelle: sitzung.stelle, ergebnisse: s.ergebnisse || [] };
  if (sitzung.aktuelleFehlt) return { ...lauf, phase: startPhase({ danach, wiederholung: sitzung.aufgaben[sitzung.stelle]?.wiederholung }) };
  return { ...lauf, phase: s.phase || lauf.phase, konfidenz: s.konfidenz ?? null, eingabe: s.eingabe || "",
    haken: s.haken || [], masken: s.masken || {}, mitHinweis: Boolean(s.mitHinweis), schrittNr: s.schrittNr || 0, schrittErgebnisse: s.schrittErgebnisse || [] };
}

/** Was an der offenen Karte schon geschah, aus einem anderen Lauf derselben Runde. */
export const antwortUebernehmen = (lauf, von) => ({ ...lauf, phase: von.phase,
  ...Object.fromEntries(Object.keys(leereAntwort).map((k) => [k, von[k]])) });

export const aktuelle = (lauf) => lauf?.aufgaben[lauf.stelle] || null;

/** Steht die Einschätzung gleich bei der Frage und deckt mit einem Tipp auf (f1)? */
export function einTippOffen(lauf, { danach, einTipp, rechenweg = false }) {
  return Boolean(danach && einTipp && lauf.phase === "tippen" && !rechenweg && !aktuelle(lauf)?.wiederholung);
}

export function einschaetzen(lauf, wert, { danach, einTipp = false, rechenweg = false }) {
  if (einTippOffen(lauf, { danach, einTipp, rechenweg })) return { ...lauf, konfidenz: wert, phase: "aufgedeckt" };
  return lauf.phase === "konfidenz" ? { ...lauf, konfidenz: wert, phase: nachKonfidenz({ danach }) } : lauf;
}

/** Antwort fertig: zur Einschätzung oder, wo es keine gibt, gleich zur Lösung. */
export const antwortFertig = (lauf, { danach }) => (lauf.phase !== "tippen" ? lauf
  : { ...lauf, phase: nachTippen({ danach, wiederholung: aktuelle(lauf)?.wiederholung }) });

/** Von der Einschätzung zurück zum Schreiben; die Lösung war noch nicht zu sehen. */
export const weiterschreiben = (lauf, { danach, rechenweg = false }) =>
  (eingabeWiederOffen(lauf.phase, { danach, mehrschritt: rechenweg }) ? { ...lauf, phase: "tippen" } : lauf);

/** Einen Zwischenschritt prüfen; nach dem letzten geht es weiter wie nach jeder Antwort. */
export function schrittPruefen(lauf, schritte, { danach }) {
  const schritt = schritte[lauf.schrittNr];
  if (!schritt || lauf.phase !== "tippen") return lauf;
  const neu = { ...lauf, eingabe: "", schrittErgebnisse: [...lauf.schrittErgebnisse, gleichwertig(lauf.eingabe, schritt.antwort)] };
  return lauf.schrittNr + 1 >= schritte.length ? antwortFertig(neu, { danach }) : { ...neu, schrittNr: lauf.schrittNr + 1 };
}

export const hakenUm = (lauf, i) => ({ ...lauf,
  haken: lauf.haken.includes(i) ? lauf.haken.filter((x) => x !== i) : [...lauf.haken, i] });

/** Stimmt die getippte Antwort genau? Wird gemeldet, bewertet wird trotzdem von Hand. */
export function stimmtGenau(lauf, teile) {
  if (!teile) return false;
  return teile.art === "mehrschritt" ? schrittBilanz(lauf.schrittErgebnisse).alleRichtig : gleichwertig(lauf.eingabe, teile.loesung);
}

/** Muss diese Note erst innehalten (f8: „Sicher“ gesagt, nicht gewusst)? */
export const haeltInne = (lauf, note, an) => Boolean(an && !lauf.cram && !lauf.innehalten
  && note === NOTEN.NOCHMAL && lauf.konfidenz === KONFIDENZ.SICHER);

/**
 * Wie eine Antwort zählt. Endspurt, Vorgezogenes und die zweite Runde einer
 * nur langsam gewussten Karte sind Übung; ist diese dann falsch, ist das ein
 * echter Fehler.
 */
export function flagFuer(lauf, note) {
  const a = aktuelle(lauf);
  if (lauf.cram) return "cram";
  if (lauf.zusatz === "vorziehen" || a?.vorgezogen) return "practice";
  return a?.grund === "langsam" && note !== NOTEN.NOCHMAL ? "practice" : "normal";
}

/** Weiter zur Stelle, mit leerer Antwort; hinter der letzten ist die Runde fertig. */
function zurStelle(lauf, stelle, { danach }) {
  return { ...lauf, ...leereAntwort, stelle: Math.min(stelle, Math.max(0, lauf.aufgaben.length - 1)), fertig: stelle >= lauf.aufgaben.length,
    phase: startPhase({ danach, wiederholung: lauf.aufgaben[stelle]?.wiederholung }) };
}

/**
 * Nach einer Bewertung: Ergebnis merken, Wiedervorlage einreihen, nächste
 * Karte. `angaben` ist, was verbucht wird (für „Bewertungen dieser Runde“).
 */
export function nachBewertung(lauf, note, { angaben = {}, zeitMs = 0, stapelMs, referenzMs, jetzt = Date.now(), werte, danach }) {
  const a = aktuelle(lauf);
  const wv = zeitlichVorziehen(antworten(lauf.wv || sitzungBeginnen(lauf.aufgaben.map((x) => x.schluessel)), lauf.stelle,
    { richtig: note !== NOTEN.NOCHMAL, zeitMs, stapelMs, jetzt, referenzMs }, werte).sitzung, lauf.stelle + 1, jetzt, werte);
  /* Die Aufgaben laufen Karte für Karte neben der Folge her. */
  const vorlage = new Map();
  for (const x of lauf.aufgaben) if (!vorlage.has(x.schluessel)) vorlage.set(x.schluessel, x);
  const aufgaben = wv.folge.map((e, i) => {
    const alt = lauf.aufgaben[i];
    return alt?.schluessel === e.id && (alt.grund || "erst") === e.grund ? alt
      : { ...vorlage.get(e.id), grund: e.grund, wiederholung: e.grund === "erst" ? 0 : 1 };
  });
  const ergebnis = { ...angaben, schluessel: a.schluessel, note, konfidenz: lauf.konfidenz, wiederholung: a.wiederholung || 0, zeit: jetzt };
  return zurStelle({ ...lauf, aufgaben, wv, ergebnisse: [...lauf.ergebnisse, ergebnis] }, lauf.stelle + 1, { danach });
}

/**
 * Kommt die Karte nach dieser Note in dieser Runde noch einmal? → „in 8 Karten“,
 * „am Ende“, „1 Min.“ …, sonst null. Gefragt wird die Bewertung selbst, damit
 * der Knopf nichts anderes sagt, als danach geschieht. `opt` wie dort.
 */
export function wiederInRunde(lauf, note, opt) {
  const danach = nachBewertung(lauf, note, opt), { schluessel } = aktuelle(lauf);
  const ziel = danach.aufgaben.findIndex((a, i) => i > lauf.stelle && a.schluessel === schluessel);
  return ziel < 0 ? null : wannWieder(danach.wv, lauf.stelle, ziel, opt.stapelMs, opt.werte);
}

/** Was sich an einer Antwort erst später ergibt, etwa `verbucht`: Die nächste Frage wartet nicht aufs Speichern. */
export const ergebnisNachtragen = (lauf, zeit, was) => ({ ...lauf,
  ergebnisse: lauf.ergebnisse.map((e) => (e.zeit === zeit ? { ...e, ...was } : e)) });

/** Kam die Karte dieses Ergebnisses danach noch einmal dran? Dann ist es fest. */
export const spaeterErneut = (lauf, i) =>
  lauf.ergebnisse.slice(i + 1).some((x) => x.schluessel === lauf.ergebnisse[i].schluessel);

/** Eine Karte samt Wiedervorlagen herausnehmen; schon Beantwortetes bleibt. */
export const karteHeraus = (lauf, kartenId, opt) => heraus(lauf, (a) => a.karte.id === kartenId, opt);

/** Dasselbe für mehrere Schlüssel. */
export const schluesselHeraus = (lauf, schluessel, opt) => heraus(lauf, (a) => schluessel.has(a.schluessel), opt);

/**
 * Welche noch offenen Karten seit Beginn der Runde anderswo beantwortet
 * wurden. `davor` sind die Lernstände zu Beginn. Eigene Antworten erkennt man
 * an ihrer Zeit: Ihre Wiedervorlagen bleiben.
 */
export function anderswoBeantwortet(lauf, zustaende, davor) {
  const eigene = new Set(lauf.ergebnisse.map((e) => e.zeit)), zuletzt = (x, s) => x[s]?.last_review || 0;
  return new Set((lauf.fertig ? [] : lauf.aufgaben.slice(lauf.stelle)).map((a) => a.schluessel)
    .filter((s) => zuletzt(zustaende, s) > zuletzt(davor, s) && !eigene.has(zuletzt(zustaende, s))));
}

function heraus(lauf, trifft, { danach }) {
  const behalten = lauf.aufgaben.map((a, i) => i < lauf.stelle || !trifft(a));
  const war = Boolean(aktuelle(lauf)) && trifft(aktuelle(lauf));
  const neu = { ...lauf, aufgaben: lauf.aufgaben.filter((_, i) => behalten[i]),
    wv: lauf.wv ? { ...lauf.wv, folge: lauf.wv.folge.filter((_, i) => behalten[i]) } : null };
  return war ? zurStelle(neu, lauf.stelle, { danach }) : neu;
}

const schluesselVon = (liste) => new Set(liste.map((a) => a.schluessel));

/** Wie viele verschiedene Karten der Runde schon beantwortet sind. */
export const beantwortet = (lauf) => schluesselVon(lauf.aufgaben.slice(0, lauf.stelle)).size;

/**
 * Was der Plan über diese Runde hinaus noch hergibt. `sitzung` ist die Runde
 * mit allem, was heute ansteht (rundeBauen). Neue Karten zieht sie jedes Mal
 * anders; die noch offenen neuen dieser Runde zählen darum vom Tageslimit ab.
 */
export function nochDazu(lauf, sitzung) {
  const drin = schluesselVon(lauf.aufgaben);
  const alle = sitzung?.aufgaben || [];
  const istNeue = (a) => istNeu(a.zustand);
  const offeneNeue = lauf.aufgaben.slice(lauf.stelle).filter((a) => !a.wiederholung && istNeue(a)).length;
  let frei = Math.max(0, alle.filter(istNeue).length - offeneNeue);
  return alle.filter((a) => !drin.has(a.schluessel) && (!istNeue(a) || frei-- > 0));
}

/**
 * Die Runde mitten darin auf `zahl` Karten bringen. Beantwortetes zählt mit,
 * die offene Karte und was noch einmal kommt bleiben. Wird sie größer, kommt
 * das Übrige aus `dazu` ans Ende; wird sie kleiner, fallen die letzten weg.
 */
export function umfangSetzen(lauf, zahl, dazu = [], groesse = lauf.groesse) {
  let frei = Math.max(0, zahl - beantwortet(lauf));
  const bleibt = lauf.aufgaben.map((a, i) => i < lauf.stelle || a.wiederholung > 0 || frei-- > 0 || i === lauf.stelle);
  const neue = frei > 0 ? dazu.slice(0, frei) : [];
  const wv = lauf.wv && { ...lauf.wv, folge: [...lauf.wv.folge.filter((_, i) => bleibt[i]), ...neue.map((a) => ({ id: a.schluessel, grund: "erst" }))] };
  return { ...lauf, groesse, wv, aufgaben: [...lauf.aufgaben.filter((_, i) => bleibt[i]), ...neue] };
}

/** Eine bearbeitete Karte überall in der Runde erneuern. */
export const karteErneuern = (lauf, karte) => ({ ...lauf,
  aufgaben: lauf.aufgaben.map((a) => (a.karte.id === karte.id ? { ...a, karte: { ...a.karte, ...karte } } : a)) });

/**
 * Der Balken oben. In kurzen Runden steht ein Stück für eine Karte, in langen
 * für fünf (bei sehr langen für mehr). Gefüllt wird nach dem, was sitzt: Ein
 * Fehlversuch zählt halb, eine Wiedervorlage ist dieselbe Karte.
 */
export function balkenStuecke(lauf) {
  const verschieden = (liste) => new Set(liste.map((a) => a.schluessel)).size;
  const gesamt = verschieden(lauf.aufgaben);
  const geschafft = gesamt * fortschrittAnteil(lauf.ergebnisse.map((e) => ({ schluessel: e.schluessel, richtig: e.note !== NOTEN.NOCHMAL })), gesamt);
  return { lang: gesamt > KURZE_RUNDE, gesamt, noch: lauf.fertig ? 0 : verschieden(lauf.aufgaben.slice(lauf.stelle)),
    stuecke: inStuecke(geschafft, gesamt) };
}
