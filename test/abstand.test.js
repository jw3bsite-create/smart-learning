/*
 * Der Abstand auf dem Knopf ist der Abstand, der gespeichert wird.
 *
 * Dieselbe Karte zeigte bei „Leicht“ innerhalb von drei Minuten 22, 17 und
 * 20 Tage, und gespeichert wurde eine vierte Zahl: Die Streuung hing an der
 * Millisekunde des Aufrufs, und der Kalibrierungsaufschlag fehlte auf dem Knopf.
 */

import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { default_w } from "ts-fsrs";
import { bewerteKarte, neuerZustand, parameterSetzen, NOTEN, KONFIDENZ } from "../src/core/fsrs.js";
import { nachrechnen, standNachAntwort, vorschau } from "../src/core/lernstand.js";
import { neuesReview } from "../src/core/model.js";
import { erzeugeBestand } from "../src/core/bestand.js";

const TAG = 86400000, SEKUNDE = 1000;
const ALLE = Object.values(NOTEN);
const tage = (ms) => Math.round(ms / TAG);
const eigene = () => { const w = [...default_w]; w[2] *= 1.3; w[8] *= 1.1; return w; };

afterEach(() => parameterSetzen(null));

const antwort = (zeit, bewertung, mehr = {}) =>
  neuesReview({ cardId: "k1", richtung: "td", bewertung, konfidenz: KONFIDENZ.SICHER, antwortzeit: 5000, zeit, ...mehr });

/** Eine Karte mit Vorgeschichte: `noten` im Abstand von `alle` Tagen, zuletzt vor zwölf Tagen. */
function karte(jetzt, noten, { id = "k1", fach = null, alle = 5 } = {}) {
  let stand = neuerZustand(id, "td", "s1", "f1", jetzt - 100 * TAG);
  const historie = [];
  noten.forEach((n, i) => {
    const r = { ...antwort(jetzt - (12 + (noten.length - 1 - i) * alle) * TAG, n), cardId: id };
    historie.push(r);
    stand = standNachAntwort({ basis: stand, review: r, historie, fach });
  });
  return { stand, historie };
}

for (const [name, noten, aufschlag] of [["ohne Aufschlag", [3, 3, 3], 1], ["mit Aufschlag", [3, 1, 3, 1, 3, 3], 0.9]])
  for (const w of [null, eigene()])
    test("Zehn Aufrufe über drei Minuten zeigen denselben Abstand, und genau der wird gespeichert: " + name
      + (w ? ", eigene Werte" : ""), () => {
      parameterSetzen(w);
      const start = new Date(2027, 0, 10, 16, 0, 0).getTime(), fach = { zielRetention: 0.88 };
      const { stand, historie } = karte(start, noten, { fach });
      assert.ok(Math.abs(stand.aufschlag - aufschlag) < 0.05, "Aufschlag " + stand.aufschlag);
      let erste = null;
      for (let i = 0; i < 10; i++) {
        const zeit = start + i * 20 * SEKUNDE + i * 137;
        const v = vorschau({ basis: stand, review: antwort(zeit, null), historie, fach });
        erste ??= v;
        assert.deepEqual(v, erste, "nach " + i * 20 + " Sekunden");
        for (const note of ALLE) {
          const r = antwort(zeit + 3456, note);
          const neu = standNachAntwort({ basis: stand, review: r, historie: [...historie, r], fach });
          assert.equal(neu.due - r.zeit, v[note], "gespeichert nach Note " + note);
        }
      }
      for (const note of [2, 3, 4]) assert.equal(erste[note] % TAG, 0, "ganze Tage: " + erste[note] / TAG);
      assert.ok(tage(erste[NOTEN.LEICHT]) > tage(erste[NOTEN.GUT]) && tage(erste[NOTEN.GUT]) > 3, JSON.stringify(erste));
    });

test("Was die Einschätzung dieser Antwort am Aufschlag ändert, steht schon auf dem Knopf", () => {
  const start = new Date(2027, 0, 10, 16).getTime();
  const { stand, historie } = karte(start, [3, 3, 1, 3, 3], { alle: 12 });
  const gut = (konfidenz) => vorschau({ basis: stand, review: antwort(start, null, { konfidenz }), historie })[NOTEN.GUT];
  const neu = [KONFIDENZ.SICHER, KONFIDENZ.UNSICHER].map((konfidenz) => {
    const r = antwort(start, NOTEN.GUT, { konfidenz });
    return standNachAntwort({ basis: stand, review: r, historie: [...historie, r] }).due - start;
  });
  assert.deepEqual([gut(KONFIDENZ.SICHER), gut(KONFIDENZ.UNSICHER)], neu);
  assert.ok(neu[0] > neu[1], "ein weiteres „Sicher“, das stimmt, kürzt weniger");
});

test("Innerhalb eines Lerntags bleibt der Abstand gleich, auch über Mitternacht in Weltzeit", () => {
  const abend = new Date(2027, 6, 10, 21).getTime();
  const { stand, historie } = karte(abend, [3, 3, 3]);
  const um = (std, min = 0) => vorschau({ basis: stand, review: antwort(new Date(2027, 6, 10, std, min).getTime(), null), historie });
  for (const [std, min] of [[4, 1], [12, 0], [23, 59], [24, 1], [25, 1], [26, 1], [27, 59]]) assert.deepEqual(um(std, min), um(21), std + " Uhr");
});

test("Naht die Klausur und ist der Klausur-Takt aus, springt der Abstand innerhalb des Tages nicht", () => {
  const start = new Date(2027, 0, 10, 8).getTime(), fach = { zielRetention: 0.85, pruefungsdatum: start + 12 * TAG };
  const { stand, historie } = karte(start, [3, 3, 3, 3]);
  const um = (std) => vorschau({ basis: stand, review: antwort(start + std * 3600e3, null), historie, fach, einstellungen: { klausurTakt: false } });
  for (const std of [1, 5, 9, 14]) assert.deepEqual(um(std), um(0), std + " Stunden später");
});

test("Über viele Karten bleibt die Streuung", () => {
  const start = new Date(2027, 0, 10, 16).getTime(), gezaehlt = new Map();
  const { stand } = karte(start, [3, 3, 3]);
  for (let i = 0; i < 2000; i++) {
    const t = tage(bewerteKarte({ ...stand, id: "k" + i + ":td" }, NOTEN.GUT, { zeit: start, fest: true }).due - start);
    gezaehlt.set(t, (gezaehlt.get(t) || 0) + 1);
  }
  const werte = [...gezaehlt.keys()].sort((a, b) => a - b);
  assert.ok(werte.length >= 9, "nur " + werte.length + " verschiedene Abstände");
  assert.equal(werte.at(-1) - werte[0] + 1, werte.length, "keine Lücken: " + werte);
  for (const [t, n] of gezaehlt) assert.ok(n > 2000 / werte.length * 0.6 && n < 2000 / werte.length * 1.4, t + " Tage: " + n + " Karten");
});

test("Jede Wiederholung derselben Karte streut anders, beide Richtungen auch", () => {
  const start = new Date(2027, 0, 10, 16).getTime();
  const { stand } = karte(start, [3, 3, 3]);
  const gut = (z) => tage(bewerteKarte(z, NOTEN.GUT, { zeit: start, fest: true }).due - start);
  assert.ok(new Set([3, 4, 5, 6, 7, 8].map((reps) => gut({ ...stand, reps }))).size > 2);
  assert.ok(new Set(["a", "b", "c", "d", "e"].map((k) => gut({ ...stand, id: k + ":td" }) - gut({ ...stand, id: k + ":dt" }))).size > 2);
});

/* Die Zahlen stammen aus der App vor der festen Streuung. Verschieben sie sich,
   rechnen zwei Geräte alte Antworten verschieden nach (Regel 216). */
test("Antworten von früher ergeben beim Nachrechnen denselben Termin wie bisher", () => {
  const S = Date.UTC(2026, 8, 1, 14), konfidenz = [1, 1, 1, 2, 1, 1, 1, 1], nach = [0, 2, 9, 9.01, 14, 33, 70, 120.4];
  const antworten = [3, 3, 1, 3, 4, 3, 2, 3].map((bewertung, i) => ({
    id: "alt" + i, cardId: "k1", richtung: "td", zeit: S + Math.round(nach[i] * TAG), bewertung, konfidenz: konfidenz[i],
    antwortzeit: 5000, flag: "normal", ...(i < 2 ? {} : { fassung: 2 }),
  }));
  const stand = { cardId: "k1", richtung: "td", setId: "s1", subjectId: "f1", reps: 8 };
  const rechne = (fach, einstellungen) => { const z = nachrechnen({ stand, antworten, fach, einstellungen }); return [z.due, z.stability, z.difficulty]; };
  assert.deepEqual(rechne({ zielRetention: 0.88, maximalTage: 365 }), [1811233851428.5715, 116.90353015, 7.6351292]);
  assert.deepEqual(rechne({ zielRetention: 0.88, pruefungsdatum: S + 130 * TAG }, { klausurTakt: false }),
    [1802070514285.7144, 116.90353015, 7.6351292]);
  parameterSetzen(eigene());
  assert.deepEqual(rechne(null), [1809969942857.1428, 143.67237081, 7.6351292]);
});

test("Neue Antworten auf alte: Das andere Gerät rechnet denselben Termin nach", () => {
  const S = new Date(2026, 8, 1, 16).getTime();
  const alt = [3, 3, 3].map((n, i) => ({ ...antwort(S + i * 6 * TAG, n), fassung: 2 }));
  let grund = neuerZustand("k1", "td", "s1", "f1", S);
  alt.forEach((r, i) => { grund = standNachAntwort({ basis: grund, review: r, historie: alt.slice(0, i + 1) }); });
  const neu = [antwort(S + 40 * TAG, 3), antwort(S + 70 * TAG, 2)];
  let hier = grund;
  neu.forEach((r, i) => { hier = standNachAntwort({ basis: hier, review: r, historie: [...alt, ...neu.slice(0, i + 1)] }); });
  const dort = { ...grund };
  for (const g of [grund, null]) {
    const z = nachrechnen({ stand: { ...dort, reps: 5 }, grund: g, antworten: [...alt, ...neu] });
    assert.deepEqual([z.due, z.stability, z.reps], [hier.due, hier.stability, hier.reps], g ? "vom gemeinsamen Stand" : "von vorn");
  }
});

test("Verbucht im Bestand: der Termin ist der vom Knopf", async () => {
  let uhr = new Date(2027, 0, 10, 16).getTime();
  const b = erzeugeBestand({ jetzt: () => uhr });
  await b.aktionen.laden();
  const s = await b.aktionen.stapelAnlegen("S"), k = await b.aktionen.karteAnlegen(s.id, "a", "b");
  for (let i = 0; i < 4; i++) { await b.aktionen.abrufVerbuchen({ karte: k, stapel: s, bewertung: i === 1 ? 1 : 3, konfidenz: 1, antwortzeit: 5000 }); uhr += 9 * TAG; }
  const { zustaende, reviews, einstellungen } = b.lesen(), gezeigt = vorschau({
    basis: zustaende[k.id + ":td"], review: antwort(uhr, null, { cardId: k.id }), historie: reviews, einstellungen });
  uhr += 47 * SEKUNDE;
  const { zustand } = await b.aktionen.abrufVerbuchen({ karte: k, stapel: s, bewertung: 4, konfidenz: 1, antwortzeit: 5000 });
  assert.ok(zustand.aufschlag < 1);
  assert.equal(zustand.due - uhr, gezeigt[4]);
});
