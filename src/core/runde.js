/*
 * Die laufende Abrufen-Runde als eigenes Ding — unabhängig vom Bildschirm
 * (UX-Bericht, 27.11.2026, Priorität 1).
 *
 * Vorher lebte die Runde nur im Abrufen selbst: Zurück, ein Reiterwechsel
 * oder Neuladen warfen Reihenfolge, Wiedervorlagen, Balken und die getippte
 * Antwort weg. Bewertetes blieb verbucht, aber die Runde begann neu. Jetzt
 * wird nach jeder Handlung ein Schnappschuss geschrieben; das Abrufen nimmt
 * ihn beim Wiederkommen auf, und über der Navigierleiste steht so lange
 * „Abrufen · 7 von 20 · Fortsetzen“ (Vorbild: der Mini-Player von Spotify).
 *
 * Gespeichert werden nur Schlüssel und Zustände, keine Karten: Die Karten
 * kommen beim Wiederherstellen frisch aus dem Bestand. Fehlt eine (gelöscht,
 * abgehakt), läuft die Runde ohne sie weiter.
 *
 * Am selben Lerntag (ab 4 Uhr) geht es genau dort weiter. An einem späteren
 * Tag kommt zuerst die offene Karte, danach der neue Tagesplan (Entscheidung
 * vom 22.12.2026): Was fällig ist, hat sich über Nacht geändert.
 *
 * Reiner Kern ohne Browser; das Speichern selbst steht in ui/runde.js.
 */

import { istRelevant } from "./model.js";
import { NOTEN } from "./fsrs.js";
import { inStuecke, STUECKE_HOECHSTENS } from "./fortschritt.js";
import { tagesSchluessel } from "./util.js";
import { standGilt } from "./weitermachen.js";

export const RUNDE_FASSUNG = 1;

/** Welche Antwort auf ihre Karte die Runde kennt: die letzte, als die Karte hineinkam. */
const bekannt = (a) => a.bekannt ?? a.zustand?.last_review ?? 0;

/**
 * Wurde die Karte anderswo beantwortet, seit sie in der Runde steht? An der
 * Zeit des Schnappschusses sieht man es nicht: Wer sie erst danach aufdeckt und
 * noch nichts davon weiß, speichert einen jüngeren. Eigene Antworten
 * (`eigene`, die Zeiten der Ergebnisse) sind keine: Ihre Wiedervorlagen bleiben.
 */
const fremdBeantwortet = (vorher, letzte, eigene) => letzte > vorher && !eigene.has(letzte);

const eigeneZeiten = (ergebnisse) => new Set((ergebnisse || []).map((e) => e.zeit));

/** Dasselbe im Schnappschuss `s`. Der Aufgabe `t` eines älteren fehlt `l`, dort gilt nur die Zeit. */
const seitherBeantwortet = (s, t, zustaende, eigene = eigeneZeiten(s.ergebnisse)) => {
  const letzte = zustaende[t.s]?.last_review || 0;
  return letzte > s.zeit || (Number.isFinite(t.l) && fremdBeantwortet(t.l, letzte, eigene));
};

/** Welche noch offenen Karten eines Laufs anderswo beantwortet wurden (Schlüssel). */
export function anderswoBeantwortet(lauf, zustaende) {
  const eigene = eigeneZeiten(lauf.ergebnisse);
  return new Set((lauf.fertig ? [] : lauf.aufgaben.slice(lauf.stelle))
    .filter((a) => fremdBeantwortet(bekannt(a), zustaende[a.schluessel]?.last_review || 0, eigene)).map((a) => a.schluessel));
}

/** Ein Schnappschuss der Runde, wie er gespeichert wird. */
export function rundeSchnappschuss({
  id, basis, weg, titel, sitzung, stelle = 0, phase = "konfidenz", konfidenz = null, eingabe = "",
  schrittNr = 0, schrittErgebnisse = [], ergebnisse = [], groesse = null, cram = false, erinnert = null, beginn = null,
  haken = [], masken = {}, mitHinweis = false, vorsprung = 0, zeit = Date.now(),
}) {
  return {
    fassung: RUNDE_FASSUNG, id, lerntag: tagesSchluessel(zeit), zeit, basis, weg, titel,
    /* v: vorgezogen (Brücke, M4) — muss das Neuladen überstehen, sonst
       würde eine noch nicht fällige Karte doch voll verbucht. */
    aufgaben: sitzung.aufgaben.map((a) => ({ s: a.schluessel, g: a.grund || null, w: a.wiederholung || 0, l: bekannt(a),
      ...(a.vorgezogen ? { v: 1 } : {}) })),
    wv: sitzung.wv || null, zusatz: sitzung.zusatz || null,
    faellig: sitzung.faellig ?? null, neu: sitzung.neu ?? null,
    stelle, phase, konfidenz, eingabe, schrittNr, schrittErgebnisse,
    haken: Array.isArray(haken) ? haken : [],          // abgehakte Kernpunkte (M1)
    masken: masken || {}, mitHinweis: Boolean(mitHinweis),
    /* Nur, was für Balken und Ergebnis zählt — keine Karteninhalte. */
    ergebnisse: ergebnisse.map((e) => ({ ...e })),
    groesse, cram,
    vorsprung: Math.max(0, Number(vorsprung) || 0),   // aus dem Lernsnack geschafft
    /* Die schon gemessene Erinnerungszeit, wenn die Karte aufgedeckt ist —
       sonst mäße die Uhr nach dem Wiederkommen fast nichts. */
    erinnert: phase === "aufgedeckt" ? erinnert : null,
    /* Ebenso, wann die Karte erschien: Wer die Lösung schon gelesen hat und
       nach dem Neuladen gleich bewertet, hat nicht durchgeklickt. */
    beginn: phase === "aufgedeckt" ? beginn : null,
  };
}

/**
 * Ort einer Runde: `weg` führt zu ihr zurück, `basis` erkennt sie wieder.
 * (Die Basis steht in gespeicherten Runden und behält darum ihre Form.)
 */
export function rundenOrt({ fachId = null, faecherIds = null, ordnerAuswahl = null, stapelAuswahl = null, bruecke = null, ganz = false, endspurt = false }) {
  const teil = ordnerAuswahl ? "/ordner/" + ordnerAuswahl.join(",") : stapelAuswahl ? "/stapel/" + stapelAuswahl.join(",") : "";
  return {
    basis: (fachId || "") + "|" + (fachId ? "" : "alle") + "|" + (ordnerAuswahl || []).join(",") + "|" + (stapelAuswahl || []).join(",")
      + (bruecke ? "|bruecke:" + bruecke.join(",") : "") + (ganz ? "|ganz" : "") + (endspurt ? "|endspurt" : "") + (faecherIds ? "|faecher:" + faecherIds.join(",") : ""),
    weg: "/abrufen/" + (fachId ? fachId + teil : "alle" + (faecherIds ? "/faecher/" + faecherIds.join(",") : ""))
      + (bruecke ? "/bruecke/" + bruecke.map(encodeURIComponent).join(",") : "") + (ganz ? "/ganz" : "") + (endspurt ? "/endspurt" : ""),
  };
}

/** Wohin der Anker führt: in seine letzte begonnene Runde, sonst in die über alles. */
export function ankerWeg(liste, zeit = Date.now()) {
  const offen = (Array.isArray(liste) ? liste : []).find((s) => rundeOffen(s, { zeit }) && rundeBegonnen(s) && /^\/abrufen\/alle($|\/faecher\/)/.test(s.weg || ""));
  return offen?.weg || "/abrufen/alle";
}

/** Ist die Runde noch offen? (Fassung, Ort, nicht leer, nicht älter als 30 Lerntage) */
export function rundeOffen(s, { basis = null, zeit = Date.now() } = {}) {
  return Boolean(s && s.fassung === RUNDE_FASSUNG
    && standGilt(s.lerntag, tagesSchluessel(zeit), 30)
    && (basis === null || s.basis === basis)
    && Array.isArray(s.aufgaben) && s.aufgaben.length > 0
    && Number.isInteger(s.stelle) && s.stelle >= 0 && s.stelle < s.aufgaben.length);
}

/** Geht es genau dort weiter? Nur am selben Lerntag. */
export const rundeGilt = (s, wahl = {}) =>
  rundeOffen(s, wahl) && s.lerntag === tagesSchluessel(wahl.zeit ?? Date.now());

/** Begonnen heißt: mindestens eine Karte ist beantwortet. Eine nur geöffnete Runde ist keine unterbrochene. */
export const rundeBegonnen = (s) => Boolean(s?.ergebnisse?.length);

/**
 * Die offene Karte einer Runde von einem früheren Tag, mit dem schon
 * Getippten. null, wenn sie seither (etwa am anderen Gerät) beantwortet wurde.
 */
export function offeneKarte(s, zustaende) {
  const schluessel = s?.aufgaben?.[s.stelle]?.s;
  if (!schluessel || seitherBeantwortet(s, s.aufgaben[s.stelle], zustaende)) return null;
  return { schluessel, eingabe: s.phase === "aufgedeckt" ? "" : s.eingabe || "" };
}

/**
 * Die Sitzung aus dem Schnappschuss zurückbauen — mit den Karten, wie sie
 * jetzt im Bestand stehen. Fehlende Karten fallen heraus, `stelle` rückt nach;
 * `aktuelleFehlt` sagt, ob es die gerade offene traf. null, wenn von der
 * Stelle an nichts mehr übrig ist.
 * Stillgelegte Karten bleiben drin: Sie können in dieser Runde gerade erst
 * stillgelegt worden sein und stehen noch als Wiedervorlage an.
 */
export function rundeWiederherstellen(s, { karten, zustaende, stapelVon }) {
  const nachId = new Map(karten.map((k) => [k.id, k])), eigene = eigeneZeiten(s.ergebnisse);
  const alle = s.aufgaben.map((t, i) => {
    /* Inzwischen anderswo abgerufen (andere Runde, anderes Gerät): nicht noch
       einmal am selben Tag, sonst wüchse der Abstand doppelt. */
    if (i >= s.stelle && seitherBeantwortet(s, t, zustaende, eigene)) return null;
    const trenner = String(t.s).lastIndexOf(":");
    const karte = nachId.get(String(t.s).slice(0, trenner));
    const stapel = karte && istRelevant(karte) ? stapelVon(karte.setId) : null;
    return stapel && {
      karte, stapel, richtung: String(t.s).slice(trenner + 1), zustand: zustaende[t.s],
      ...(Number.isFinite(t.l) ? { bekannt: t.l } : {}),
      fachId: stapel.subjectId || null, schluessel: t.s,
      ...(t.g ? { grund: t.g } : {}), ...(t.w ? { wiederholung: t.w } : {}), ...(t.v ? { vorgezogen: true } : {}),
    };
  });
  const aufgaben = alle.filter(Boolean);
  const stelle = alle.slice(0, s.stelle).filter(Boolean).length;
  if (stelle >= aufgaben.length) return null;
  /* Die Folge der Wiedervorlage läuft Karte für Karte neben den Aufgaben her. */
  const wv = s.wv && s.wv.folge?.length === alle.length
    ? { ...s.wv, folge: s.wv.folge.filter((_, i) => alle[i]) } : s.wv || undefined;
  return {
    aufgaben, wv, stelle, aktuelleFehlt: !alle[s.stelle],
    ...(s.zusatz ? { zusatz: s.zusatz } : {}),
    faellig: s.faellig ?? 0, neu: s.neu ?? 0,
  };
}

/**
 * Wie viele Karten noch offen sind, von wie vielen. Eine Karte, die nach
 * einem Fehler wiederkommt, zählt nur einmal.
 */
export function rundeRest(s) {
  const verschieden = (liste) => new Set(liste.map((a) => a.s)).size;
  return { offen: verschieden(s.aufgaben.slice(s.stelle)), gesamt: verschieden(s.aufgaben) };
}

/**
 * Was die Leiste „Fortsetzen“ nennt. `geschafft` zählt wie die vollen Punkte
 * des Balkens: Karten, die einmal saßen, auch wenn sie noch wiederkommen.
 */
export function rundeFortschritt(s) {
  const sitzt = new Set((s.ergebnisse || []).filter((e) => e.note !== NOTEN.NOCHMAL).map((e) => e.schluessel));
  return { geschafft: sitzt.size, noch: rundeRest(s).offen };
}

/** Für die Seitenleiste: „noch 4 von 6“ und dazu ein Balken, der genau das zeigt. */
export function rundeBalken(s) {
  const { offen: noch, gesamt } = rundeRest(s);
  return { noch, gesamt, stuecke: inStuecke(gesamt - noch, gesamt, STUECKE_HOECHSTENS) };
}

/**
 * Wie die Runde heißt: nach dem, was man gestartet hat, nicht nach dem Fach
 * darüber. Ohne passenden Namen (Fehler von gestern, Gelöschtes) gilt ihr Titel.
 */
export function rundenName(s, { stapel = [], ordner = [], faecher = [] } = {}) {
  const titel = String(s.titel || "Abrufen").replace(/^Abrufen — /, "").replace(/^alle Fächer$/, "Alle Fächer");
  const [, fach, art, ids = ""] = String(s.weg || "").split("/").filter(Boolean);
  const name = (liste, id) => { const x = liste.find((e) => e.id === id && !e.deleted); return x?.title || x?.name || null; };
  const alle = ids.split(",").filter(Boolean);
  if (art === "bruecke") return titel;
  if (fach === "alle") {
    if (art !== "faecher") return "Alle Fächer";
    const namen = alle.map((id) => name(faecher, id)).filter(Boolean);
    return namen.length === 0 ? titel : namen.length > 2 ? namen.length + " Fächer" : namen.join(", ");
  }
  if (art === "stapel" || art === "ordner") {
    if (alle.length > 1) return alle.length + (art === "stapel" ? " Stapel" : " Ordner");
    return name(art === "stapel" ? stapel : ordner, alle[0]) || titel;
  }
  return name(faecher, fach) || titel;
}

/** Was nach „Runde beenden“ gesagt wird. Nachrückende sind älter; bei gleichem Namen sagt nur das, welche es ist. */
export const beendetSatz = (name, naechster, noch) => "„" + name + "“ beendet. Jetzt unten: "
  + (naechster === name ? "die ältere Runde, noch " + noch : "„" + naechster + "“");

/*
 * Mehrere Runden nebeneinander (17.12.2026, Nutzer: eine Runde mit 95 Karten
 * war weg, nachdem eine 5er-Runde begonnen hatte). Vorher gab es nur einen
 * Platz; die neue Runde überschrieb die alte, und war sie fertig, löschte sie
 * den Platz. Jetzt liegen alle offenen je Kennung in einer Liste, die neueste
 * vorn; abgelaufene fallen heraus.
 */
export const RUNDEN_HOECHSTENS = 30;

/** Speichert einen Schnappschuss: ersetzt den mit derselben Kennung, vorn. */
export function rundenEinfuegen(liste, s) {
  const rest = (Array.isArray(liste) ? liste : []).filter((x) => x && x.id !== s.id);
  return [s, ...rest].sort((a, b) => (b.zeit || 0) - (a.zeit || 0)).slice(0, RUNDEN_HOECHSTENS);
}

/** Nimmt die Runde mit dieser Kennung heraus. */
export function rundenOhne(liste, id) {
  return (Array.isArray(liste) ? liste : []).filter((x) => x && x.id !== id);
}

/** Alle offenen Runden, in denen etwas beantwortet ist, die neueste vorn. */
export const rundenBegonnen = (liste, zeit = Date.now()) =>
  (Array.isArray(liste) ? liste : []).filter((s) => rundeBegonnen(s) && rundeOffen(s, { zeit }));

/** Die jüngste offene Runde (für einen Ort, wenn `basis` gesetzt). */
export function rundeAusListe(liste, { basis = null, zeit = Date.now() } = {}) {
  return (Array.isArray(liste) ? liste : []).find((s) => rundeOffen(s, { basis, zeit })) || null;
}
