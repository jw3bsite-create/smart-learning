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

const GLEICH = 0.55;        // ab diesem Anteil gemeinsamer Wörter ist es dieselbe Karte
const GENUG = 0.4;          // so viel des kleineren Stapels muss doppelt sein
const MINDESTENS = 3;       // … und so viele Karten, außer der Stapel ist kleiner
const SUCHWORTE = 6;        // an so vielen seiner seltensten Wörter wird gesucht
const HAEUFIG = 80;         // Wörter in mehr Karten als hier taugen nicht zum Suchen

const klein = (text) => alsKlartext(String(text || "")).toLocaleLowerCase("de").match(/[\p{L}\p{N}]+/gu) || [];

function zerlegt(karte) {
  const { frage, antwort, frageBild } = seitenFuer(karte, "td");
  const vorn = klein(frage), hinten = klein(antwort);
  const worte = new Set([...vorn, ...hinten]);
  if (frageBild && typeof frageBild === "string") worte.add("bild:" + frageBild);
  return { karte, vorn: vorn.join(" "), hinten: hinten.join(" "), worte };
}

/** „Lobbyismus (2)“, „Lobbyismus 18.12.“ und „Kopie von Lobbyismus“ heißen gleich. */
const titelKern = (titel) => klein(titel).filter((w) => !/^\d+$/.test(w) && !["kopie", "von", "neu", "copy"].includes(w)).join(" ");

/**
 * Alle Paare ähnlicher Stapel, die ähnlichsten zuerst. In jedem Paar steht
 * links der ältere.
 * → [{ a, b, paare: [{ a: Karte, b: Karte, gleich, antwortGleich }], nurA, nurB, anteil }]
 */
export function aehnlicheStapel(stapel, kartenNachStapel) {
  const da = stapel.filter((s) => !s.deleted), nachId = new Map(da.map((s) => [s.id, s]));
  const alle = da.flatMap((s) => (kartenNachStapel.get(s.id) || []).filter((k) => !k.deleted).map(zerlegt)).filter((z) => z.worte.size);

  const in_ = new Map();
  alle.forEach((z, i) => { for (const w of z.worte) { const l = in_.get(w); if (l) l.push(i); else in_.set(w, [i]); } });
  const gewicht = (w) => Math.log(1 + alle.length / in_.get(w).length);
  for (const z of alle) { z.summe = 0; for (const w of z.worte) z.summe += gewicht(w); }

  const treffer = new Map();          // "a|b" → [{ i, j, wert }]
  const merken = (i, j) => {
    const x = alle[i], y = alle[j];
    let gemeinsam = 0;
    for (const w of x.worte) if (y.worte.has(w)) gemeinsam += gewicht(w);
    const gleich = x.vorn !== "" && x.vorn === y.vorn;
    const wert = gemeinsam / (x.summe + y.summe - gemeinsam) + (gleich ? 1 : 0);
    if (wert < GLEICH) return;
    const [p, q, k, l] = x.karte.setId < y.karte.setId ? [i, j, x, y] : [j, i, y, x];
    const name = k.karte.setId + "|" + l.karte.setId;
    if (!treffer.has(name)) treffer.set(name, []);
    treffer.get(name).push({ i: p, j: q, wert, gleich });
  };
  alle.forEach((z, i) => {
    const selten = [...z.worte].filter((w) => in_.get(w).length > 1 && in_.get(w).length <= HAEUFIG)
      .sort((v, w) => in_.get(v).length - in_.get(w).length).slice(0, SUCHWORTE);
    const schon = new Set();
    for (const w of selten) for (const j of in_.get(w)) {
      if (j <= i || schon.has(j) || alle[j].karte.setId === z.karte.setId) continue;
      schon.add(j);
      merken(i, j);
    }
  });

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
    for (const t of liste.sort((x, y) => y.wert - x.wert)) {
      if (vergeben.has(t.i) || vergeben.has(t.j)) continue;
      vergeben.add(t.i); vergeben.add(t.j);
      paare.push({ a: alle[t.i].karte, b: alle[t.j].karte, gleich: t.gleich, antwortGleich: alle[t.i].hinten === alle[t.j].hinten });
    }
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
