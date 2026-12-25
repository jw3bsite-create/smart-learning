/*
 * Ähnliche Stapel finden, zum Vergleichen. Dasselbe Arbeitsblatt zweimal
 * eingelesen ergibt zwei Stapel, deren Karten sich gleichen, aber selten
 * Zeichen für Zeichen. Diese Datei findet sie und stellt sie nebeneinander;
 * gelöscht oder verschoben wird nichts, das entscheidet der Mensch.
 *
 * Verglichen wird Karte mit Karte, an ihren Wörtern auf beiden Seiten. Seltene
 * Wörter wiegen mehr: „Was ist ein …“ steht überall und macht nichts ähnlich.
 */

import { alsKlartext } from "./formel.js";
import { seitenFuer } from "./kartenseiten.js";
import { ruht } from "./model.js";
import { gross, zahlwort } from "./startseite.js";

const GLEICH = 0.55;        // ab diesem Anteil gemeinsamer Wörter ist es dieselbe Karte
const GENUG = 0.4;          // so viel des kleineren Stapels muss doppelt sein
const MINDESTENS = 3;       // … und so viele Karten, außer der Stapel ist kleiner
const SUCHWORTE = 6;        // an so vielen seiner seltensten Wörter wird gesucht
const STUECK = 20;          // nach so vielen Karten hält die Suche an, wenn sie im Hintergrund läuft
const HAEUFIG = 80;         // Wörter in mehr Karten als hier taugen nicht zum Suchen

const klein = (text) => alsKlartext(String(text || "")).toLocaleLowerCase("de").match(/[\p{L}\p{N}]+/gu) || [];

/*
 * Zahlen und Formeln einer Seite in ihrer Folge. Aufgaben nach einer Vorlage
 * haben dieselben Wörter und andere Zahlen, manchmal nur ein anderes
 * Vorzeichen: Das sind zwei Aufgaben. Buchstaben zählen nur neben einem
 * Rechenzeichen, ein Strich nur zwischen Teilen einer Formel; Aufzählung,
 * Bindestrich und „z. B.“ ändern nichts.
 */
const MATHE = /(?:\d+|(?<!\p{L})(?:arc)?(?:sin|cos|tan|ln|log|lg|exp|lim)(?!\p{L})|(?<!\p{L})\p{L}(?!\p{L})|[\p{Sm}\-*/^·:√∛'′()[\]{}|.,;_\s])+/gu;
function formelzeichen(text) {
  const t = alsKlartext(String(text || "")).normalize("NFKC").replace(/[−–]/g, "-").replace(/[·⋅×]/g, "*").replace(/^\s*[-*•]\s+/gm, "");
  return (t.match(MATHE) || []).map((lauf) => {
    const eng = lauf.replace(/[\s()[\]{}|.,;:_^]/g, "").replace(/^\*+|[-*/]+$/g, "");
    return /[\p{Sm}\-*/√∛]|sin|cos|tan|ln|log|lg|exp|lim/u.test(eng) ? eng : eng.replace(/\D/g, "");
  }).join("");
}

function zerlegt(karte) {
  const { frage, antwort, frageBild } = seitenFuer(karte, "td");
  const vorn = klein(frage), hinten = klein(antwort);
  const worte = new Set([...vorn, ...hinten]);
  if (frageBild && typeof frageBild === "string") worte.add("bild:" + frageBild);
  let zeichen = null;
  return { karte, vorn: vorn.join(" "), hinten: hinten.join(" "), worte,
    get zeichen() { return (zeichen ??= formelzeichen(frage) + "¦" + formelzeichen(antwort)); } };
}

/** „Lobbyismus (2)“, „Lobbyismus 18.12.“ und „Kopie von Lobbyismus“ heißen gleich. */
const titelKern = (titel) => klein(titel).filter((w) => !/^\d+$/.test(w) && !["kopie", "von", "neu", "copy"].includes(w)).join(" ");

/**
 * Alle Paare ähnlicher Stapel, die ähnlichsten zuerst. In jedem Paar steht
 * links der ältere.
 * → [{ a, b, paare: [{ a: Karte, b: Karte, gleich, naehe, formel, antwortGleich }], nurA, nurB, anteil }]
 */
export function aehnlicheStapel(stapel, kartenNachStapel) {
  const suche = aehnlichSuche(stapel, kartenNachStapel);
  for (;;) { const { done, value } = suche.next(); if (done) return value; }
}

/** Dieselbe Suche in Stücken: hält nach je ein paar Karten an und gibt am Ende die Paare. */
export function* aehnlichSuche(stapel, kartenNachStapel) {
  const da = stapel.filter((s) => !s.deleted), nachId = new Map(da.map((s) => [s.id, s]));
  const alle = [];
  let n = 0;
  for (const s of da) for (const k of kartenNachStapel.get(s.id) || []) {
    if (k.deleted) continue;
    const z = zerlegt(k);
    if (z.worte.size) alle.push(z);
    if (++n % STUECK === 0) yield;
  }

  const in_ = new Map();
  for (let i = 0; i < alle.length; i += 1) {
    for (const w of alle[i].worte) { const l = in_.get(w); if (l) l.push(i); else in_.set(w, [i]); }
    if (i % (STUECK * 5) === 0) yield;
  }
  const gewicht = (w) => Math.log(1 + alle.length / in_.get(w).length);
  for (let i = 0; i < alle.length; i += 1) {
    alle[i].summe = 0;
    for (const w of alle[i].worte) alle[i].summe += gewicht(w);
    if (i % (STUECK * 5) === 0) yield;
  }

  const treffer = new Map();          // "a|b" → [{ i, j, wert }]
  const merken = (i, j) => {
    const x = alle[i], y = alle[j];
    let gemeinsam = 0;
    for (const w of x.worte) if (y.worte.has(w)) gemeinsam += gewicht(w);
    const gleich = x.vorn !== "" && x.vorn === y.vorn;
    const naehe = gemeinsam / (x.summe + y.summe - gemeinsam), wert = naehe + (gleich ? 1 : 0);
    if (wert < GLEICH) return;
    const [p, q, k, l] = x.karte.setId < y.karte.setId ? [i, j, x, y] : [j, i, y, x];
    const name = k.karte.setId + "|" + l.karte.setId;
    if (!treffer.has(name)) treffer.set(name, []);
    treffer.get(name).push({ i: p, j: q, wert, gleich, naehe, formel: x.zeichen === y.zeichen });
  };
  for (let i = 0; i < alle.length; i += 1) {
    const z = alle[i];
    const selten = [...z.worte].filter((w) => in_.get(w).length > 1 && in_.get(w).length <= HAEUFIG)
      .sort((v, w) => in_.get(v).length - in_.get(w).length).slice(0, SUCHWORTE);
    const schon = new Set();
    for (const w of selten) for (const j of in_.get(w)) {
      if (j <= i || schon.has(j) || alle[j].karte.setId === z.karte.setId) continue;
      schon.add(j);
      merken(i, j);
    }
    if (i % STUECK === 0) yield;
  }

  /* Gleicher Name im selben Fach genügt, auch wenn keine Karte passt. */
  const jeTitel = new Map();
  for (const s of da) {
    const kern = titelKern(s.title);
    if (!kern || !(kartenNachStapel.get(s.id) || []).length) continue;
    const k = (s.subjectId || "") + "|" + kern;
    for (const t of jeTitel.get(k) || []) {
      const name = t.id < s.id ? t.id + "|" + s.id : s.id + "|" + t.id;
      if (!treffer.has(name)) treffer.set(name, []);
      treffer.get(name).namensgleich = true;
    }
    jeTitel.set(k, [...(jeTitel.get(k) || []), s]);
  }

  const raus = [];
  for (const [name, liste] of treffer) {
    const [eins, zwei] = name.split("|").map((id) => nachId.get(id));
    const vergeben = new Set(), paare = [];
    for (const t of liste.sort((x, y) => y.wert - x.wert || y.formel - x.formel)) {
      if (vergeben.has(t.i) || vergeben.has(t.j)) continue;
      vergeben.add(t.i); vergeben.add(t.j);
      paare.push({ a: alle[t.i].karte, b: alle[t.j].karte, gleich: t.gleich, naehe: t.naehe, formel: t.formel, antwortGleich: alle[t.i].hinten === alle[t.j].hinten });
    }
    yield;
    const [ka, kb] = [eins, zwei].map((s) => (kartenNachStapel.get(s.id) || []).filter((k) => !k.deleted));
    const kleiner = Math.min(ka.length, kb.length), anteil = paare.length / Math.max(1, kleiner);
    if (!liste.namensgleich && (paare.length < Math.min(MINDESTENS, kleiner) || anteil < GENUG)) continue;
    const paarig = new Set(paare.flatMap((p) => [p.a.id, p.b.id]));
    const rest = (karten) => karten.filter((k) => !paarig.has(k.id));
    const folge = new Map(ka.map((k, i) => [k.id, i]));
    paare.sort((x, y) => folge.get(x.a.id) - folge.get(y.a.id));
    raus.push((eins.createdAt || 0) <= (zwei.createdAt || 0)
      ? { a: eins, b: zwei, paare, nurA: rest(ka), nurB: rest(kb), anteil }
      : { a: zwei, b: eins, paare: paare.map((p) => ({ ...p, a: p.b, b: p.a })), nurA: rest(kb), nurB: rest(ka), anteil });
  }
  return raus.sort((x, y) => y.anteil - x.anteil || y.paare.length - x.paare.length);
}

/* ----------------------- Wirklich doppelt, nicht nur verwandt ----------------------- */

const DOPPELT_KLEIN = 0.8;     // so viel des kleineren Stapels steht auch im anderen
const DOPPELT_GROSS = 0.6;     // … und so viel des größeren, sonst ist einer nur ein Auszug

/**
 * Ist es dasselbe Blatt, zweimal eingelesen? Hier zählen nur Karten, deren
 * beide Seiten sich gleichen: „Übersetze.“ mit zwei verschiedenen Antworten
 * sind zwei Karten, ebenso dieselbe Aufgabe mit anderen Zahlen (`formel`), und
 * der gleiche Name allein sagt nichts.
 */
export function istDoppelt(p) {
  const gleiche = p.paare.filter((x) => x.naehe >= GLEICH && x.formel).length;
  const a = p.paare.length + p.nurA.length, b = p.paare.length + p.nurB.length;
  return gleiche >= MINDESTENS && gleiche >= DOPPELT_KLEIN * Math.min(a, b) && gleiche >= DOPPELT_GROSS * Math.max(a, b);
}

/** Der Name eines Fundes, in welcher Reihenfolge die beiden auch stehen. */
export const fundName = (a, b) => (a < b ? a + "|" + b : b + "|" + a);

/** Woran man merkt, dass sich an Stapeln oder Karten etwas geändert hat. */
export function bestandsMarke(stapel, karten) {
  let summe = 0, neueste = 0;
  for (const liste of [stapel, karten]) for (const x of liste) {
    const t = Number(x.updatedAt) || 0;
    summe = (summe + t) % 1e12;
    if (t > neueste) neueste = t;
  }
  return [stapel.length, karten.length, neueste, summe].join(":");
}

/**
 * Der eine Vorschlag zu allen Funden: { titel, text, weg, namen } oder null.
 * `funde`: [[a, b]] aus dem Gerät, darum wird geprüft, was noch da ist. Ruht
 * einer von beiden, ist schon entschieden. `weg`: Namen weggetippter Funde.
 */
export function doppeltVorschlag(funde, { stapel, fachVon = () => null, weg = [] }) {
  const da = new Map(stapel.filter((s) => !s.deleted && !ruht(s)).map((s) => [s.id, s]));
  const fort = new Set(weg);
  const offen = (Array.isArray(funde) ? funde : []).filter((p) => Array.isArray(p) && da.has(p[0]) && da.has(p[1]) && !fort.has(fundName(p[0], p[1])));
  if (!offen.length) return null;

  /* Dreimal dasselbe Blatt sind drei Paare, aber ein Stapel, den es mehrmals gibt. */
  const gruppen = [];
  for (const p of offen) {
    const dabei = gruppen.filter((g) => p.some((id) => g.has(id)));
    const eine = new Set([...p, ...dabei.flatMap((g) => [...g])]);
    for (const g of dabei) gruppen.splice(gruppen.indexOf(g), 1);
    gruppen.push(eine);
  }
  const n = gruppen.length, oft = Math.max(...gruppen.map((g) => g.size));
  const wieOft = oft === 2 ? "zweimal" : "mehrmals";
  const faecher = [...new Set(gruppen.flatMap((g) => [...g].map((id) => fachVon(da.get(id).subjectId)?.name || "")))];
  const wo = faecher.length === 1 && faecher[0] ? " in " + faecher[0] : "";
  const eins = da.get(offen[0][0]);
  return {
    titel: n === 1 ? "Einen Stapel gibt es " + wieOft : gross(zahlwort(n)) + " Stapel" + wo + " gibt es " + wieOft,
    text: n === 1 ? "„" + (eins.title || "Ohne Titel") + "“" + wo + ". Vergleich, welcher bleiben soll."
      : "Vergleich sie, sonst lernst du dasselbe " + wieOft + ".",
    weg: offen.length === 1 ? "/aehnlich/" + offen[0].join("/") : "/aehnlich",
    namen: offen.map(([a, b]) => fundName(a, b)),
  };
}
