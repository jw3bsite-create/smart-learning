/*
 * Zwei Fächer zusammenlegen: Nichts geht verloren, nichts wird still
 * entschieden, und „Zurücknehmen“ stellt alles wieder her.
 */

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import * as db from "../src/core/db.js";
import { erzeugeBestand } from "../src/core/bestand.js";
import { aehnlichHeissen, aehnlichesFach } from "../src/core/fachnamen.js";
import { eintragZu, vorschau, zusammenlegbar, zusammenlegen } from "../src/core/faecherzusammen.js";
import { fachWohin, mitHeutigemFach, verweiseRichten } from "../src/core/fachverweis.js";
import { heuteAnstehend } from "../src/core/warteschlange.js";
import { abiStand, fachPunkte } from "../src/core/noten.js";
import { inhaltGleich } from "../src/core/feldzeit.js";

const TAG = 86400000;
let uhr;
beforeEach(async () => { await db._zuruecksetzen(); globalThis.indexedDB = new IDBFactory(); uhr = Date.now(); });

async function oeffnen(optionen = {}) {
  const b = erzeugeBestand({ jetzt: () => (uhr += 1), ...optionen });
  await b.aktionen.laden();
  return b;
}
async function stapelIn(A, fach, titel, karten = 3) {
  const s = await A.stapelAnlegen(titel);
  await A.stapelAendern(s.id, { subjectId: fach.id });
  const k = [];
  for (let i = 0; i < karten; i++) k.push(await A.karteAnlegen(s.id, titel + i, "x"));
  return { s, k };
}
const mittag = (tage) => new Date(new Date(uhr + tage * TAG).setHours(12, 0, 0, 0)).getTime();
const klausur = (id, name, datum, stapelIds = []) => ({ id, name, datum, ordnerIds: [], stapelIds });

/** „Inf“ mit Stapeln und Punkten, „IT“ ebenso, dazu ein Seminarkurs, der mit „IT“ verknüpft ist. */
async function zweiFaecher(b) {
  const A = b.aktionen;
  const inf = await A.fachAnlegen("Inf", "#336699", { neuProTag: 5 }), it = await A.fachAnlegen("IT", "#993366", { neuProTag: 9 });
  const x = await stapelIn(A, inf, "Netze"), y = await stapelIn(A, it, "Java", 4);
  const o = await A.ordnerAnlegen("Programmieren", null, it.id);
  await A.stapelAendern(y.s.id, { folderId: o.id });
  await A.fachAendern(inf.id, { klausuren: [klausur("k1", "Klausur 1", mittag(9), [x.s.id])] });
  await A.fachAendern(it.id, { klausuren: [klausur("k2", "Projekt", mittag(9), [y.s.id]), klausur("k3", "Klausur 2", mittag(30))] });
  await A.karteAendern(y.k[0].id, { zweck: "klausur", zweckKlausur: "k2" });
  for (const [stapel, karte] of [[x.s, x.k[0]], [y.s, y.k[0]], [y.s, y.k[1]]])
    await A.abrufVerbuchen({ karte, stapel: b.lesen().stapel.find((s) => s.id === stapel.id), richtung: "td", bewertung: 3, flag: "normal" });
  const n = {};
  for (const [name, fach, hj, punkte] of [["Inf", inf, "12.1", [9]], ["IT", it, "12.1", [11, 13]], ["Inf", inf, "12.2", [8]], ["Seminarkurs", it, "12.2", [14]]]) {
    n[name + hj] = await A.notenfachAnlegen({ fach: name, halbjahr: hj, subjectId: fach.id });
    for (const p of punkte) await A.leistungAnlegen(n[name + hj].id, { punkte: p });
  }
  return { A, inf, it, x, y, o, n };
}
const alleSaetze = async () => {
  const roh = await db.lesenMehrere(["subjects", "sets", "folders", "cards", "cardstates", "reviews", "noten", "explanations", "exams"], { mitGeloeschten: true });
  return new Map(Object.entries(roh).flatMap(([a, l]) => l.map((r) => [a + "|" + r.id, r])));
};
const plan = (f, mehr = {}) => ({ eins: "fach:" + f.inf.id, zwei: "fach:" + f.it.id, name: "Informatik", kurz: "IT", ...mehr });
const zaehlung = (b) => {
  const z = b.lesen(), stapel = new Map(z.stapel.map((s) => [s.id, s]));
  const { gesamt, faellig, neu, ungesehen } = heuteAnstehend({ karten: z.karten, zustaende: z.zustaende, stapelVon: (id) => stapel.get(id), faecherVon: () => z.faecher, zeit: uhr + 400 * TAG });
  return { gesamt, faellig, neu, ungesehen };
};

test("ähnliche Namen: Anfang ab drei Buchstaben, Satzzeichen, übliche Paare", () => {
  for (const [a, b] of [["Inf", "Informatik"], ["IT", "Informatik"], ["it", "I.T."], ["Mathe", "Mathematik"], ["GGK", "Gemeinschaftskunde"], ["Bio", "Biologie"], ["Reli", "Religion"]])
    assert.ok(aehnlichHeissen(a, b) && aehnlichHeissen(b, a), a + " und " + b);
  for (const [a, b] of [["Deutsch", "Englisch"], ["Ge", "Geographie"], ["Ge", "GGK"], ["", "Mathe"], ["Ch", "Physik"], ["Wi", "Wirkung"]])
    assert.ok(!aehnlichHeissen(a, b), a + " und " + b);
  const da = [{ name: "Informatik", kurz: "TI" }, { name: "Mathe Leistungsfach" }, { name: "Mathe" }];
  assert.equal(aehnlichesFach("mathe", da).name, "Mathe", "der gleiche Name geht vor");
  assert.equal(aehnlichesFach("TI", da).name, "Informatik", "auch das eingetragene Kürzel zählt");
  assert.equal(aehnlichesFach("Sport", da), null);
});

test("Zwei Lernfächer mit Punkten werden eines, in Summe bleibt alles gleich", async () => {
  const b = await oeffnen(), f = await zweiFaecher(b);
  const vorher = zaehlung(b), reviews = b.lesen().reviews;
  const v = vorschau(b.lesen(), plan(f));
  assert.deepEqual([v.name, v.kurz, v.offen, v.besetzt], ["Informatik", "IT", false, false]);
  assert.deepEqual(v.lernfaecher.map((l) => [l.name, l.stapel, l.karten, l.klausuren]), [["Inf", 1, 3, 1], ["IT", 1, 4, 2]]);
  assert.deepEqual([v.amSelbenTag, v.ganzesFach], [true, true]);
  assert.deepEqual(v.halbjahre.map((h) => [h.id, h.teile.map((t) => t.punkte)]), [["12.1", [9, 12]], ["12.2", [8]]], "der Seminarkurs steht nicht darin");
  assert.ok(await b.aktionen.faecherZusammenlegen(plan(f)));

  const z = b.lesen();
  assert.deepEqual(z.faecher.map((x) => [x.id, x.name, x.farbe, x.neuProTag, x.frueher]), [[f.inf.id, "Informatik", "#336699", 5, [f.it.id]]]);
  assert.ok(z.stapel.every((s) => s.subjectId === f.inf.id) && z.ordner.every((o) => o.subjectId === f.inf.id));
  assert.ok(Object.values(z.zustaende).every((s) => s.subjectId === f.inf.id));
  assert.equal(z.stapel.find((s) => s.id === f.y.s.id).folderId, f.o.id, "die Ordner bleiben");
  assert.equal(z.reviews, reviews, "die Antworten bleiben, wie sie sind (Regel 3)");
  assert.ok(mitHeutigemFach(z.reviews, fachWohin(z.faecher)).every((r) => r.subjectId === f.inf.id), "gezählt werden sie im neuen Fach");
  assert.deepEqual(zaehlung(b), vorher);

  /* Am selben Tag ist es dieselbe Klausur: Namen und Stoff kommen zusammen, die Karte folgt. */
  assert.deepEqual(z.faecher[0].klausuren.map((k) => [k.id, k.name, k.stapelIds]), [["k1", "Klausur 1, Projekt", [f.x.s.id, f.y.s.id]], ["k3", "Klausur 2", []]]);
  assert.equal(z.karten.find((k) => k.id === f.y.k[0].id).zweckKlausur, "k1");

  const hj1 = z.notenfaecher.filter((n) => n.halbjahr === "12.1");
  assert.equal(hj1.length, 1);
  assert.deepEqual(hj1[0].leistungen.map((l) => l.punkte).sort((p, q) => p - q), [9, 11, 13]);
  assert.equal(fachPunkte(hj1[0]).genau, 11);
  assert.deepEqual([hj1[0].fach, hj1[0].kurz, hj1[0].subjectId], ["Informatik", "IT", f.inf.id]);
  const sem = z.notenfaecher.find((n) => n.id === f.n["Seminarkurs12.2"].id);
  assert.deepEqual([sem.fach, sem.subjectId], ["Seminarkurs", f.inf.id], "ein anderes Fach, das nur verknüpft war, zieht mit um und behält seinen Namen");

  const alles = await alleSaetze(), alt = alles.get("subjects|" + f.it.id);
  assert.deepEqual([alt.deleted, alt.vereintMit], [true, f.inf.id], "das alte Fach bleibt als Grabstein");
  assert.ok((await db.sicherungen()).some((s) => s.grund === "zusammenlegen"), "vorher lag eine Kopie");
});

test("Zurücknehmen stellt jedes Feld wieder her, auch in der Datenbank", async () => {
  const b = await oeffnen(), f = await zweiFaecher(b);
  await b.aktionen.notenfachAendern(f.n["Inf12.1"].id, { endpunkte: 9 });
  await b.aktionen.notenfachAendern(f.n["IT12.1"].id, { endpunkte: 12, eingeklammert: true });
  const vorher = await alleSaetze(), zahlen = zaehlung(b);
  const wahl = Object.fromEntries(vorschau(b.lesen(), plan(f)).halbjahre.flatMap((h) => h.fragen).map((q) => [q.id, q.wahl[1].wert]));
  const zurueck = await b.aktionen.faecherZusammenlegen(plan(f, { wahl }));
  assert.equal(await zurueck(), true);
  const pruefen = (jetzt) => {
    assert.equal(jetzt.size, vorher.size);
    for (const [k, r] of vorher) {
      /* Was heimkehrte und wann eine Klausur geändert wurde, ist Buchführung für den Abgleich, kein Inhalt. */
      const ohne = (x) => { const { heimgekehrt, ...rest } = x; return { ...rest, deleted: Boolean(x.deleted), klausuren: x.klausuren?.map((k) => ({ ...k, geaendert: undefined })), heimgekehrt: heimgekehrt && null }; };
      assert.ok(inhaltGleich({ ...ohne(jetzt.get(k)), heimgekehrt: null }, { ...ohne(r), heimgekehrt: null }), k);
    }
  };
  pruefen(await alleSaetze());
  assert.deepEqual(zaehlung(b), zahlen);
  assert.equal(fachWohin(b.lesen().faecher).size, 0);
  /* Noch einmal zusammenlegen geht danach auch. */
  await b.aktionen.faecherZusammenlegen(plan(f, { wahl }));
  assert.deepEqual(b.lesen().notenfaecher.find((n) => n.halbjahr === "12.1").leistungen.map((l) => l.punkte).sort((p, q) => p - q), [9, 11, 13]);
});

test("Was nach dem Zusammenlegen dazukam, übersteht das Zurücknehmen", async () => {
  const b = await oeffnen(), f = await zweiFaecher(b);
  const zurueck = await b.aktionen.faecherZusammenlegen(plan(f)), ziel = b.lesen().notenfaecher.find((n) => n.halbjahr === "12.1");
  await b.aktionen.leistungAnlegen(ziel.id, { punkte: 2 });
  await b.aktionen.fachAendern(f.inf.id, { farbe: "#000000" });
  await zurueck();
  const je = Object.fromEntries(b.lesen().notenfaecher.filter((n) => n.halbjahr === "12.1").map((n) => [n.fach, n.leistungen.map((l) => l.punkte)]));
  assert.deepEqual([...je.Inf, ...je.IT].sort((p, q) => p - q), [2, 9, 11, 13]);
  assert.deepEqual(b.lesen().faecher.map((x) => x.name).sort(), ["IT", "Inf"]);
  assert.equal(b.lesen().faecher.find((x) => x.id === f.inf.id).farbe, "#000000");
});

test("Widersprüche entscheidet der Mensch, ohne Antwort geschieht nichts", async () => {
  const b = await oeffnen(), A = b.aktionen, n = {};
  for (const [name, arten, endpunkte] of [["Inf", { schriftlich: 1, muendlich: 1, praktisch: 1 }, 10], ["IT", { schriftlich: 3, muendlich: 1, praktisch: 1 }, 12]]) {
    n[name] = await A.notenfachAnlegen({ fach: name, halbjahr: "12.1", artGewicht: arten });
    await A.notenfachAendern(n[name].id, { endpunkte, artGewichtEigen: true, ausstehend: { anzahl: name === "IT" ? 1 : 0, sorte: null } });
    await A.leistungAnlegen(n[name].id, { punkte: endpunkte });
  }
  const p = { eins: "name:inf", zwei: "name:it", name: "Informatik", kurz: "" }, v = vorschau(b.lesen(), p);
  assert.deepEqual(v.halbjahre[0].fragen.map((q) => [q.id, q.gewaehlt, q.wahl.map((w) => w.von).sort()]),
    [["12.1:gewichte", null, ["IT", "Inf"]], ["12.1:zeugnis", null, ["IT", "Inf"]]]);
  assert.ok(v.offen);
  assert.equal(zusammenlegen(b.lesen(), p), null);
  assert.equal(await A.faecherZusammenlegen(p), null);
  assert.equal(b.lesen().notenfaecher.length, 2, "nichts geschah");
  const wahl = { "12.1:gewichte": n.IT.id, "12.1:zeugnis": n.Inf.id };
  assert.equal(vorschau(b.lesen(), { ...p, wahl }).offen, false);
  await A.faecherZusammenlegen({ ...p, wahl });
  const [neu, ...rest] = b.lesen().notenfaecher;
  assert.equal(rest.length, 0);
  assert.deepEqual([neu.fach, neu.endpunkte, neu.artGewicht.schriftlich, neu.artGewichtEigen, neu.ausstehend.anzahl], ["Informatik", 10, 3, true, 1]);
});

test("Der Abi-Balken bleibt gleich, wenn die Punkte in verschiedenen Halbjahren stehen", async () => {
  const b = await oeffnen(), A = b.aktionen;
  for (const [fach, halbjahr, punkte] of [["Inf", "12.1", 9], ["IT", "12.2", 12], ["Mathe", "12.1", 5]])
    await A.leistungAnlegen((await A.notenfachAnlegen({ fach, halbjahr })).id, { punkte });
  const vorher = abiStand(b.lesen().notenfaecher);
  await A.faecherZusammenlegen({ eins: "name:inf", zwei: "name:it", name: "Informatik" });
  assert.equal(b.lesen().notenfaecher.length, 3);
  assert.deepEqual(abiStand(b.lesen().notenfaecher), vorher);
});

test("Gleich heißende Sorten werden eine, eigene kommen dazu", async () => {
  const b = await oeffnen(), A = b.aktionen;
  const eins = await A.notenfachAnlegen({ fach: "Inf", halbjahr: "12.1", sorten: [{ id: "s", name: "Klausur", art: "schriftlich", gewicht: 1 }] });
  const zwei = await A.notenfachAnlegen({ fach: "IT", halbjahr: "12.1", sorten: [{ id: "x", name: "klausur", art: "schriftlich", gewicht: 1 }, { id: "s", name: "Projekt", art: "praktisch", gewicht: 2 }] });
  await A.leistungAnlegen(eins.id, { punkte: 5, sorte: "s" });
  await A.leistungAnlegen(zwei.id, { punkte: 7, sorte: "x" });
  await A.leistungAnlegen(zwei.id, { punkte: 9, sorte: "s", art: "praktisch" });
  await A.faecherZusammenlegen({ eins: "name:inf", zwei: "name:it", name: "Informatik" });
  const [n] = b.lesen().notenfaecher, name = (l) => n.sorten.find((s) => s.id === l.sorte).name.toLowerCase();
  assert.deepEqual(n.sorten.map((s) => s.name.toLowerCase()).sort(), ["klausur", "projekt"]);
  assert.deepEqual(n.leistungen.map((l) => [l.punkte, name(l)]).sort((p, q) => p[0] - q[0]), [[5, "klausur"], [7, "klausur"], [9, "projekt"]]);
});

test("Ein Lernfach ohne Punkte und ein Fach, das es nur bei den Punkten gibt", async () => {
  const b = await oeffnen(), A = b.aktionen;
  const inf = await A.fachAnlegen("Informatik");
  await stapelIn(A, inf, "Netze");
  const it = await A.notenfachAnlegen({ fach: "Technik", halbjahr: "12.1" }), andere = await A.notenfachAnlegen({ fach: "Sport", halbjahr: "12.1" });
  const eintraege = zusammenlegbar(b.lesen());
  assert.deepEqual(eintraege.map((e) => e.name), ["Informatik", "Technik", "Sport"]);
  assert.equal(eintragZu(eintraege, it.id).id, "name:technik");
  const zurueck = await A.faecherZusammenlegen({ eins: "name:technik", zwei: "fach:" + inf.id, name: "Informatik" });
  assert.deepEqual(b.lesen().faecher.map((f) => [f.id, f.name, f.frueher]), [[inf.id, "Informatik", undefined]]);
  assert.deepEqual(b.lesen().notenfaecher.map((n) => [n.fach, n.subjectId]), [["Informatik", inf.id], ["Sport", null]]);
  await zurueck();
  assert.deepEqual(b.lesen().notenfaecher.map((n) => [n.fach, n.subjectId]), [["Technik", null], ["Sport", null]]);
  assert.equal(vorschau(b.lesen(), { eins: "name:technik", zwei: "fach:" + inf.id, name: " sport " }).besetzt, true, "der Name eines dritten Fachs");
  assert.equal(await A.faecherZusammenlegen({ eins: "name:technik", zwei: "fach:" + inf.id, name: "Sport" }), null);
  assert.ok(andere);
});

test("Misslingt das Speichern, steht alles wie vorher da", async () => {
  const kaputt = { an: false };
  const b = await oeffnen({ db: { ...db, schreibeMehrere: (...x) => (kaputt.an ? Promise.reject(new Error("voll")) : db.schreibeMehrere(...x)) } });
  const f = await zweiFaecher(b), vorher = b.lesen();
  kaputt.an = true;
  assert.equal(await b.aktionen.faecherZusammenlegen(plan(f)), null);
  const nach = b.lesen(), sortiert = (l) => [...l].sort((p, q) => (p.id < q.id ? -1 : 1));
  assert.ok(nach.speicherfehler);
  for (const feld of ["faecher", "stapel", "ordner", "notenfaecher", "karten"]) assert.deepEqual(sortiert(nach[feld]), sortiert(vorher[feld]), feld);
  /* Ohne Kopie geschieht gar nichts. */
  kaputt.an = false;
  const ohne = await oeffnen({ db: { ...db, sicherungAnlegen: () => Promise.reject(new Error("kein Platz")) } });
  await assert.rejects(ohne.aktionen.faecherZusammenlegen(plan(f)));
  assert.equal(ohne.lesen().faecher.length, 2);
});

test("Der Verweis hält, wenn der Grabstein weggeräumt ist, und über zwei Schritte", () => {
  const faecher = [{ id: "c", name: "C", frueher: ["b", "a"] }];
  assert.deepEqual([...fachWohin(faecher)], [["b", "c"], ["a", "c"]]);
  assert.deepEqual([...fachWohin([{ id: "a", deleted: true, vereintMit: "b" }, { id: "b", deleted: true, vereintMit: "c" }, { id: "c" }])], [["a", "c"], ["b", "c"]]);
  assert.equal(fachWohin([{ id: "a" }, { id: "b", frueher: ["a"] }]).size, 0, "was lebt, wird nicht umgeleitet");
  /* Im Kreis zeigen: Es lebt das mit der kleineren Kennung auf. */
  const [a, ...rest] = verweiseRichten([{ id: "b", deleted: true, vereintMit: "a" }, { id: "a", deleted: true, vereintMit: "b" }]);
  assert.deepEqual([a.id, a.deleted, a.frueher, rest.length], ["a", false, ["b"], 0]);
});

test("Aus dem Papierkorb kommt ein Stapel ins neue Fach", async () => {
  const b = await oeffnen(), f = await zweiFaecher(b);
  await b.aktionen.stapelLoeschen(f.y.s.id);
  await b.aktionen.faecherZusammenlegen(plan(f));
  await b.aktionen.wiederherstellen("stapel", f.y.s.id);
  assert.equal(b.lesen().stapel.find((s) => s.id === f.y.s.id).subjectId, f.inf.id);
});

test("Ausstehendes derselben Art zählt zusammen, bei verschiedener wird gefragt", async () => {
  const b = await oeffnen(), A = b.aktionen, n = {};
  for (const [name, anzahl] of [["Inf", 2], ["IT", 1]]) {
    n[name] = await A.notenfachAnlegen({ fach: name, halbjahr: "12.1" });
    await A.notenfachAendern(n[name].id, { ausstehend: { anzahl, sorte: "klassenarbeit" } });
  }
  const p = { eins: "name:inf", zwei: "name:it", name: "Informatik" };
  assert.deepEqual(vorschau(b.lesen(), p).halbjahre[0].fragen, []);
  assert.deepEqual(zusammenlegen(b.lesen(), p).noten.find((x) => !x.deleted).ausstehend, { anzahl: 3, sorte: "klassenarbeit" });
  await A.notenfachAendern(n.IT.id, { ausstehend: { anzahl: 1, sorte: "test" } });
  assert.deepEqual(vorschau(b.lesen(), p).halbjahre[0].fragen.map((f) => f.id), ["12.1:ausstehend"]);
});

test("Wird eine Klausur eine andere, folgen nur die Karten des Fachs, das aufgeht", async () => {
  const b = await oeffnen(), f = await zweiFaecher(b);
  const dritte = await stapelIn(b.aktionen, await b.aktionen.fachAnlegen("Sport"), "Regeln", 1);
  await b.aktionen.karteAendern(dritte.k[0].id, { zweck: "klausur", zweckKlausur: "k2" });
  await b.aktionen.faecherZusammenlegen(plan(f));
  const nach = (k) => b.lesen().karten.find((x) => x.id === k.id).zweckKlausur;
  assert.deepEqual([nach(f.y.k[0]), nach(dritte.k[0])], ["k1", "k2"]);
});

test("Als Name schlägt die Vorschau den ausgeschriebenen vor, solange kein drittes Fach so heißt", async () => {
  const b = await oeffnen(), A = b.aktionen;
  const name = (x, y) => vorschau(b.lesen(), { eins: "name:" + x, zwei: "name:" + y }).name;
  for (const fach of ["Inf", "IT", "Ma", "Mathe"]) await A.notenfachAnlegen({ fach, halbjahr: "12.1" });
  assert.deepEqual([name("inf", "it"), name("ma", "mathe"), name("inf", "ma")], ["Informatik", "Mathematik", "Inf"]);
  await A.notenfachAnlegen({ fach: "Informatik", halbjahr: "12.2" });
  assert.equal(name("inf", "it"), "Inf");
});
