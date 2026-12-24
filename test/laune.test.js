/*
 * Prüfungen für Rekord, Licht und Laune (core/straehne.js, core/laune.js).
 * Beides hängt an der Strähne: Zählte hier etwas anders als dort, stünde im
 * Logbuch „9 Tage am Stück, längste Reihe 5“.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { straehne, laengsteStraehne, rekordHeute } from "../src/core/straehne.js";
import { laune, launeAmEnde, licht, lichtVon, muede, wasserFarbe } from "../src/core/laune.js";

/* Ein Tag mit fester Uhrzeit, damit weder die Zeitumstellung noch die Grenze um 4 Uhr stört. */
const jetzt = new Date(2026, 10, 20, 15).getTime();
const um = (vor, stunde = 12, minute = 0) => new Date(2026, 10, 20 - vor, stunde, minute).getTime();
let nr = 0;
const tag = (vor, n = 15, mehr = {}) => Array.from({ length: n }, (_, i) => ({ cardId: "k" + (nr += 1), flag: "normal", bewertung: 3, zeit: um(vor) + i * 1000, ...mehr }));
const tage = (...liste) => liste.flatMap((vor) => tag(vor));
/** `n` Tage am Stück, der letzte vor `bis` Tagen. */
const amStueck = (n, bis = 0) => tage(...Array.from({ length: n }, (_, i) => bis + i));

test("Der Rekord zählt wie die Strähne: Ein Ruhetag reißt auch ihn nicht", () => {
  const mitLuecke = tage(0, 1, 2, 4, 5, 6, 7);
  assert.equal(straehne(mitLuecke, { jetzt }).laenge, 7);
  assert.equal(laengsteStraehne(mitLuecke), 7, "vorher stand hier 4, kürzer als die Reihe, die gerade läuft");
  /* Drei Tage Pause hält auch der Rekord nicht aus. */
  assert.equal(laengsteStraehne(tage(0, 1, 5, 6, 7, 8)), 4);
});

test("Der Rekord ist nie kürzer als die Strähne, an jedem Tag, bei jedem Muster", () => {
  let samen = 7;
  const zufall = () => { samen = (samen * 16807) % 2147483647; return samen / 2147483647; };
  for (let lauf = 0; lauf < 40; lauf += 1) {
    const dicht = 0.6 + zufall() * 0.38;
    const r = Array.from({ length: 150 }, (_, vor) => vor).filter(() => zufall() < dicht).flatMap((vor) => tag(vor, zufall() < 0.3 ? 5 : 15));
    let hoechste = 0;
    for (let vor = 149; vor >= 0; vor -= 1) {
      const bis = um(vor, 23), da = r.filter((x) => x.zeit <= bis), s = straehne(da, { jetzt: bis });
      hoechste = Math.max(hoechste, s.laenge);
      if (vor % 10 === 0) assert.equal(laengsteStraehne(da), hoechste, "die längste je gezeigte Reihe, Muster " + lauf + ", vor " + vor + " Tagen");
    }
  }
});

test("Nach einem Ruhetag sagt mitHeute, wie lang die Reihe weitergeht", () => {
  const s = straehne(tage(2, 3, 4, 5), { jetzt });
  assert.deepEqual([s.laenge, s.mitHeute], [0, 5], "bis heute gelernt ist, steht die Reihe auf null, verloren ist sie nicht");
  assert.equal(straehne(tage(4, 5, 6), { jetzt }).mitHeute, 1, "nach drei leeren Tagen beginnt sie neu");
  assert.equal(straehne(amStueck(3), { jetzt }).mitHeute, 3);
});

test("Ruhetage übrig: Nach einem verpassten Tag zählen die mit, an denen die Reihe jetzt hängt", () => {
  /* Heute ist der 20.: gestern, vor 6 und vor 11 Tagen nichts. */
  const s = straehne(tage(2, 3, 4, 5, 7, 8, 9, 10, 12, 13, 14, 15, 16), { jetzt });
  assert.deepEqual([s.laenge, s.mitHeute, s.ruhetageUebrig], [0, 9, 0], "beide sind verbraucht, noch ein Tag Pause und die Reihe ist weg");
  assert.equal(straehne(tage(2, 3, 4, 5), { jetzt }).ruhetageUebrig, 1);
  assert.equal(straehne(tage(2, 3, 4, 5, 7, 8), { jetzt }).ruhetageUebrig, 0);
  const verloren = straehne(tage(4, 5, 7, 8), { jetzt });
  assert.deepEqual([verloren.mitHeute, verloren.ruhetageUebrig], [1, 2], "eine neue Reihe beginnt mit beiden");
  /* Lernt er dann, steht dort dieselbe Zahl. */
  const r = tage(2, 3, 4, 5, 7, 8);
  assert.equal(straehne([...r, ...tag(0)], { jetzt }).ruhetageUebrig, straehne(r, { jetzt }).ruhetageUebrig);
});

test("Ein Rekord ist nur der Tag, an dem die alte Reihe überholt wird, und erst ab drei Tagen", () => {
  const heuteNeu = (r) => rekordHeute(r, { jetzt });
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => heuteNeu(amStueck(n))), [false, false, true, false, false], "am Anfang der dritte Tag");
  const alt = amStueck(5, 60);
  assert.deepEqual([4, 5, 6, 7].map((n) => heuteNeu([...alt, ...amStueck(n)])), [false, false, true, false], "gleich lang ist noch kein Rekord");
  assert.equal(heuteNeu([...alt, ...amStueck(5, 1)]), false, "heute noch nichts gelernt");
  assert.equal(heuteNeu([...alt, ...amStueck(5, 1), ...tag(0, 4)]), false, "vier Karten halten den Tag nicht");
  assert.equal(heuteNeu([...alt, ...amStueck(5, 1), ...tag(0, 5)]), true);
  assert.equal(heuteNeu([]), false);
});

const nah = (a, b, was) => assert.ok(Math.abs(a - b) < 1e-9, was + ": " + a + " statt " + b);

test("Licht: am Stück genau die Kurve", () => {
  for (const [n, soll] of [[1, 0.215], [7, 0.545], [30, 0.944], [100, 1]]) {
    nah(lichtVon(amStueck(n), { jetzt }), licht(n), n + " Tage");
    assert.equal(Math.round(licht(n) * 1000) / 1000, soll);
  }
  assert.equal(lichtVon([], { jetzt }), 0.06, "ohne jede Antwort");
  assert.equal(licht(0), 0.06);
});

test("Licht: Ein verpasster Tag nimmt ein Drittel, ganz aus geht es nie, danach geht es von dort weiter", () => {
  const nachPause = (n) => lichtVon(amStueck(20, n + 1), { jetzt });
  nah(nachPause(0), licht(20), "heute ist noch nicht verpasst");
  nah(nachPause(1), (licht(20) * 2) / 3, "ein Tag Pause");
  nah(nachPause(3), licht(20) * (2 / 3) ** 3, "drei Tage Pause");
  assert.equal(nachPause(60), 0.06, "sechzig Tage Pause");
  nah(lichtVon([...amStueck(20, 61), ...tag(0)], { jetzt }), licht(1), "danach beginnt es wie am ersten Tag");
  /* Der Ruhetag hält die Strähne, das Licht wird trotzdem kleiner und steigt danach wieder. */
  const ruhe = [...amStueck(20, 2), ...tag(0)], danach = lichtVon(ruhe, { jetzt });
  assert.equal(straehne(ruhe, { jetzt }).laenge, 21);
  assert.ok(danach > (licht(20) * 2) / 3 && danach < licht(20), "es steht bei " + danach);
  nah(danach, 1 - (1 - (licht(20) * 2) / 3) * Math.exp(-1 / 11), "ein Schritt auf der Kurve");
});

test("Licht zählt den Tag wie die Strähne: ab vier Uhr, ab dem Mindesttag, nichts Unechtes", () => {
  const abends = [...tag(1), ...tag(2)], spaet = tag(0).map((r, i) => ({ ...r, zeit: um(0, 1) + i * 1000 }));
  nah(lichtVon([...abends, ...spaet], { jetzt: um(0, 2) }), licht(2), "um ein Uhr nachts zählt noch der Vortag");
  nah(lichtVon([...abends, ...tag(0, 5)], { jetzt }), licht(3), "ein gehaltener Tag");
  nah(lichtVon([...abends, ...tag(0, 5)], { jetzt, mindest: 8 }), licht(2), "eigene Schwelle");
  nah(lichtVon([...abends, ...tag(0, 30, { flag: "implausible" })], { jetzt }), licht(2), "Durchgeklicktes");
});

/* Drei gewöhnliche Tage ohne Fest, dazu nichts von heute. */
const alltag = [...amStueck(9, 40), ...amStueck(3, 1)];
const miene = (stunde, minute = 0, mehr = {}) => laune({ jetzt: um(0, stunde, minute), reviews: alltag, offen: 12, ...mehr });
const eben = (n, stunde, minute = 0) => Array.from({ length: n }, (_, i) => ({ cardId: "e" + i, flag: "normal", bewertung: 3, zeit: um(0, stunde, minute) - i * 60000 }));

test("Laune folgt der Uhr", () => {
  assert.deepEqual([[5, 59], [6, 0], [9, 59], [10, 0], [18, 29], [18, 30], [21, 59], [22, 0], [2, 0]].map(([h, m]) => miene(h, m).miene),
    ["schlaeft", "neugierig", "neugierig", "froh", "froh", "muede", "muede", "schlaeft", "schlaeft"]);
  nah(miene(18, 30).lid, 0.2, "am frühen Abend fast offen");
  assert.ok(miene(20).lid > miene(19).lid && miene(21, 59).lid < 0.69, "die Lider fallen langsam");
  assert.deepEqual([muede(12), muede(18.5), muede(23)], [0, 0.25, 1]);
});

test("Er schläft, wenn nichts mehr wartet, und leuchtet dabei schwächer", () => {
  assert.equal(miene(14, 0, { offen: 0 }).miene, "schlaeft");
  nah(miene(14, 0, { offen: 0 }).licht, miene(14).licht * 0.55, "schlafend");
  assert.equal(miene(14, 0, { offen: null }).miene, "froh", "ohne die Zahl wird nichts behauptet");
});

test("Lernen weckt ihn: jede Karte ein Fünftel, nach fünf ist er ganz da, nach einer Stunde gilt die Uhr", () => {
  const nachts = (n, h = 23, m = 0) => miene(h, m, { reviews: [...alltag, ...eben(n, 23)], offen: 0 });
  assert.deepEqual([1, 2, 3, 4, 5, 9].map((n) => nachts(n).miene), ["muede", "muede", "muede", "muede", "froh", "froh"]);
  nah(nachts(1).lid, 0.64, "nach einer Karte");
  assert.ok(nachts(1).licht > nachts(1, 23, 59).licht * 0.99, "wach leuchtet er ganz");
  assert.equal(nachts(5, 23, 59).miene, "froh");
  assert.equal(laune({ jetzt: um(-1, 0, 1), reviews: [...alltag, ...eben(5, 23)], offen: 0 }).miene, "schlaeft", "eine Stunde später");
  /* Dieselbe Karte fünfmal ist eine Karte, und was vor der Pause war, zählt nicht mehr. */
  assert.equal(miene(23, 0, { reviews: [...alltag, ...eben(5, 23).map((r) => ({ ...r, cardId: "x" }))] }).miene, "muede");
  assert.equal(miene(23, 0, { reviews: [...alltag, ...eben(1, 23), ...eben(6, 21, 30)] }).miene, "muede");
  assert.equal(miene(14, 0, { reviews: [...alltag, ...eben(1, 14)], offen: 0 }).miene, "froh", "tagsüber ist er gleich wach");
});

test("Er strahlt am 7. und 30. Tag und bei einem Rekord, nur an diesem Tag und erst, wenn der Tag zählt", () => {
  const alt = amStueck(40, 60), am = (n, mehr = {}, h = 13, m = 30) => laune({ jetzt: um(0, h, m), reviews: [...alt, ...amStueck(n)], offen: 12, ...mehr }).miene;
  assert.deepEqual([6, 7, 8, 29, 30, 31].map((n) => am(n)), ["froh", "strahlt", "froh", "froh", "strahlt", "froh"]);
  assert.equal(laune({ jetzt, reviews: [...alt, ...amStueck(7, 1)], offen: 12 }).miene, "froh", "am Tag danach, noch nicht gelernt");
  assert.equal(laune({ jetzt, reviews: amStueck(3), offen: 12 }).miene, "strahlt", "der erste Rekord");
  assert.equal(am(7, {}, 12, 30), "strahlt", "auch gleich nach der Runde");
  assert.equal(am(7, { offen: 0 }, 12, 30), "strahlt", "wach gewinnt das Fest");
  assert.equal(am(7, { offen: 0 }, 15), "schlaeft", "alles erledigt und die Stunde vorbei");
  assert.equal(am(7, {}, 19), "strahlt", "auch abends");
  assert.equal(am(7, {}, 23), "schlaeft");
});

test("Am Rundenende ist er froh oder strahlt, auch nachts, mit vollem Licht", () => {
  const alt = amStueck(40, 60), um23 = um(0, 23);
  assert.deepEqual(launeAmEnde({ jetzt: um23, reviews: [...alt, ...amStueck(6)] }), { miene: "froh", lid: 0, licht: lichtVon([...alt, ...amStueck(6)], { jetzt: um23 }) });
  assert.equal(launeAmEnde({ jetzt: um23, reviews: [...alt, ...amStueck(7)] }).miene, "strahlt");
  assert.deepEqual(launeAmEnde({ jetzt }), { miene: "froh", lid: 0, licht: 0.06 });
});

test("Das Wasser ist nachts fast schwarz und mittags am hellsten", () => {
  assert.equal(wasserFarbe(um(0, 23)), "rgb(3, 17, 24)");
  assert.equal(wasserFarbe(um(0, 13, 45)), "rgb(7, 44, 55)");
});
