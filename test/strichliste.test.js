/* Die Lerntage als Strichliste (core/strichliste.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { ANKERLISTE, OFFEN, ankerliste, ankerlisteBild, strichSatz, strichStand, strichliste } from "../src/core/strichliste.js";
import { AKZENTE, GRUENDE, aussehenAus, aussehenInForm, farbenFuer } from "../src/core/aussehen.js";
import { SCHAFT } from "../src/core/ankerbild.js";
import { kontrast } from "../src/core/farben.js";
import { einstellungenInForm } from "../src/core/form.js";

const anzahl = (d) => (d.match(/M/g) || []).length;
const striche = (l) => anzahl(l.da) + anzahl(l.kreuz) + (l.letzter ? 1 : 0);

test("je Tag ein Strich, der fünfte quer, der Rest des Bündels blass", () => {
  assert.deepEqual([striche(strichliste(0)), anzahl(strichliste(0).offen)], [0, 4]);
  assert.deepEqual([striche(strichliste(3)), anzahl(strichliste(3).offen)], [3, 1]);
  const vier = strichliste(4), fuenf = strichliste(5);
  assert.deepEqual([striche(vier), anzahl(vier.offen), vier.letzter.quer], [4, 0, false]);
  assert.deepEqual([striche(fuenf), anzahl(fuenf.offen), fuenf.letzter.quer], [5, 0, true]);
  assert.equal(striche(strichliste(12)), 12);
  assert.equal(anzahl(strichliste(12).offen), 2);
});

test("zu sehen sind die vier jüngsten Bündel; die Striche wackeln nicht", () => {
  assert.deepEqual([striche(strichliste(20)), strichliste(20).mehr], [20, false]);
  const l = strichliste(23);
  assert.deepEqual([striche(l), anzahl(l.offen), l.mehr], [18, 1, true]);
  assert.equal(strichliste(400).breite, strichliste(20).breite);
  assert.ok(strichliste(11).da.startsWith(strichliste(9).da), "ein neuer Tag verschiebt die alten nicht");
  assert.equal(striche(strichliste(undefined)), 0);
});

/* Tagesnummern einer Reihe: `n` Tage, der letzte ist heute. */
const reihe = (n, heute = 20800) => Array.from({ length: n }, (_, i) => heute - n + 1 + i);
const formen = (l) => l.striche.map((s) => s.d);

test("mit Anker: die Striche der Vorlage, der fünfte quer", () => {
  assert.deepEqual(ankerliste([0, 1, 2, 3, 4]).striche.map((s) => s.d + " " + s.dicke), [
    "M58.7 18.3Q57.8 36 56.3 52.6 2.98", "M68.3 17.4Q67.7 36 68.6 53.8 2.98", "M81.1 18.9Q81.0 36 80.7 52.5 2.77",
    "M91.9 18.0Q92.1 36 91.8 53.6 2.65", "M53.6 43.2Q76.8 35.0 99.9 26.4 2.84"]);
  assert.deepEqual(ankerliste(reihe(11)).striche.map((s, i) => (s.quer ? i + 1 : 0)).filter(Boolean), [5, 10]);
});

test("mit Anker: höchstens 25 Striche, nur ganze Bündel fallen links weg, die Zeichnung wird nie breiter", () => {
  assert.deepEqual([1, 14, 25, 26, 30, 31, 101].map((n) => ankerliste(reihe(n)).striche.length), [1, 14, 25, 21, 25, 21, 21]);
  assert.deepEqual([25, 26].map((n) => ankerliste(reihe(n)).mehr), [false, true]);
  for (let n = 1; n < 80; n += 1) {
    const l = ankerliste(reihe(n));
    assert.ok(l.breite <= ANKERLISTE.breite, n + " Tage: " + l.breite);
    assert.deepEqual(l.striche.map((s) => s.quer), Array.from({ length: l.striche.length }, (_, i) => i % 5 === 4), "vorn steht immer ein ganzes Bündel");
    for (const [, x, y] of l.striche.flatMap((s) => [...s.d.matchAll(/([\d.]+) ([\d.]+)/g)])) assert.ok(x > 50 && x < 330 && y > 14 && y < 58, n + " Tage: " + x + " " + y);
  }
});

test("mit Anker: Derselbe Tag sieht immer gleich aus, auch morgen, wenn links welche wegfallen und in einer kürzeren Reihe", () => {
  const zahlen = (s) => s.d.match(/[\d.]+/g).map(Number);
  const heute = ankerliste(reihe(13)), morgen = ankerliste(reihe(14, 20801));
  assert.deepEqual(formen(morgen).slice(0, 13), formen(heute));
  const vor = ankerliste(reihe(25)), nach = ankerliste(reihe(26, 20801)), buendel = 4 * 11.2 + 9;
  for (let i = 0; i < 20; i += 1) {
    const a = zahlen(vor.striche[i + 5]), b = zahlen(nach.striche[i]);
    a.forEach((z, k) => assert.ok(Math.abs(z - (k % 2 ? 0 : buendel) - b[k]) < 0.11, "Tag " + i + ": " + a + " / " + b));
  }
  /* Eine Reihe, die später begann: Wieder dieselben Dicken, sie hängen nur am Tag. */
  assert.deepEqual(ankerliste(reihe(3)).striche.map((s) => s.dicke), ankerliste(reihe(13)).striche.slice(-3).map((s) => s.dicke));
});

const jetzt = new Date(2026, 10, 20, 15).getTime();
const lernte = (...vor) => vor.flatMap((v) => Array.from({ length: 5 }, (_, i) => ({ id: v + "_" + i, flag: "normal", zeit: new Date(2026, 10, 20 - v, 12).getTime() + i })));

test("Stand: heute steht immer als letzter da, Ruhetage bekommen keinen Strich, eine gerissene Reihe beginnt neu", () => {
  const stand = (...vor) => { const s = strichStand(lernte(...vor), { jetzt }); return [s.tage, s.heute, s.nummern.map((n) => s.nummern.at(-1) - n)]; };
  assert.deepEqual(stand(1, 2, 3), [3, false, [3, 2, 1, 0]]);
  assert.deepEqual(stand(0, 1, 2, 3), [4, true, [3, 2, 1, 0]]);
  assert.deepEqual(stand(0, 2, 3), [3, true, [3, 2, 0]], "gestern war ein Ruhetag");
  assert.deepEqual(stand(), [0, false, [0]]);
  assert.deepEqual(stand(5, 6, 7), [0, false, [0]], "gerissen");
  assert.deepEqual(stand(0, 5, 6, 7), [1, true, [0]]);
});

test("Stand: Solange ältere Antworten laden, gibt es keinen, sonst stünde dort eine zu kurze Reihe", () => {
  assert.equal(strichStand(lernte(0, 1), { jetzt, verlaufDa: false }), null);
  assert.equal(strichStand(lernte(0, 1), { jetzt, verlaufDa: true }).tage, 2);
});

test("Stand: Um vier Uhr beginnt der neue Tag, und heute ist wieder offen", () => {
  const nachts = new Date(2026, 10, 21, 3, 59).getTime(), r = lernte(0, 1, 2);
  const vor = strichStand(r, { jetzt: nachts }), nach = strichStand(r, { jetzt: nachts + 60000 });
  assert.deepEqual([vor.tag, vor.heute, vor.tage], ["2026-11-20", true, 3]);
  assert.deepEqual([nach.tag, nach.heute, nach.tage], ["2026-11-21", false, 3]);
});

test("Ein Satz für Vorleseprogramme", () => {
  assert.equal(strichSatz({ tage: 13, heute: false }), "13 Tage am Stück, heute noch offen");
  assert.equal(strichSatz({ tage: 1, heute: true }), "1 Tag am Stück, heute gelernt");
});

test("An und aus sind bei jeder Farbwahl klar zu unterscheiden, und auch aus ist zu sehen", () => {
  const gemischt = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, "0")).join("");
  for (const hell of [false, true]) for (const grundfarbe of Object.keys(GRUENDE)) for (const akzentfarbe of Object.keys(AKZENTE)) for (const grundRegler of [-10, 0, 10]) for (const akzentRegler of [-10, 0, 10]) {
    const f = farbenFuer(aussehenAus({ grundfarbe, akzentfarbe, grundRegler, akzentRegler }), hell), wo = [hell ? "hell" : "dunkel", grundfarbe, akzentfarbe, grundRegler, akzentRegler].join(" ");
    for (const [auf, unterschied, sichtbar] of [[f.grund, 2.5, 2.1], [f.leiste, 2, 1.9]])           // auf der Seite und im Blatt
      for (const aus of [gemischt(f.akzentText, auf, OFFEN.striche), gemischt(f.neben, auf, OFFEN.anker)]) {
        assert.ok(kontrast(f.akzentText, aus) >= unterschied, "an gegen aus, " + wo);
        assert.ok(kontrast(aus, auf) >= sichtbar, "aus gegen den Grund, " + wo);
      }
  }
});

test("Fürs Widget: dasselbe Bild als Text, aus ohne Schein, mit dem einen Anker", () => {
  const farben = { an: "#a8f0d8", aus: "#a9c9c3" }, an = ankerlisteBild(reihe(14), true, farben), aus = ankerlisteBild(reihe(14), false, farben);
  assert.ok(an.includes("<circle cx=") && !aus.includes("<circle cx="));
  for (const bild of [an, aus]) {
    assert.ok(bild.includes(SCHAFT));
    for (const d of formen(ankerliste(reihe(14)))) assert.ok(bild.includes(d));
  }
});

test("die gespeicherte Wahl „haengend“ (heute „Mit Anker“) kommt durch Sicherung und Abgleich, Fremdes fällt auf die Striche zurück", () => {
  assert.equal(einstellungenInForm({ lerntage: "haengend" }).lerntage, "haengend");
  assert.equal(aussehenInForm({ lerntage: "haengend" }).lerntage, "haengend");
  assert.equal(aussehenAus({ lerntage: "wellen" }).lerntage, "striche");
  assert.equal(aussehenAus({}).lerntage, "striche");
});
