/*
 * Den Planer an die eigenen Daten anpassen (core/optimierer.js, 3.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FSRSAlgorithm, generatorParameters, default_w } from "ts-fsrs";
import {
  folgenAusReviews, wiederholungen, bewerten, optimieren, gueltigeParameter, VORGABE, ergebnisInWorten,
} from "../src/core/optimierer.js";
import { parameterSetzen, eigeneParameterAktiv, neuerZustand, bewerteKarte } from "../src/core/fsrs.js";

const TAG = 86400000;
const START = new Date(2026, 0, 5, 12).getTime();

/* Fester Zufall, damit die Prüfung immer gleich ausgeht. */
function zufall(saat) {
  let s = saat >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/*
 * Ein Mensch, der schneller vergisst, als die Vorgaben glauben: Seine
 * wahren Stabilitäten sind ein Drittel so groß. Geplant wird mit den
 * Vorgaben, erinnert wird nach seiner wahren Kurve.
 */
function simuliere(karten, saat = 7) {
  const r = zufall(saat);
  const plan = new FSRSAlgorithm(generatorParameters({ enable_short_term: true }));
  const reviews = [];
  for (let k = 0; k < karten; k++) {
    let zustand = null, tag = Math.floor(k / 10);
    for (let i = 0; i < 8 && tag < 400; i++) {
      let note = 3;
      if (zustand) {
        const t = Math.max(1, Math.round(zustand.stability));
        tag += t;
        const wahr = plan.forgetting_curve(t, zustand.stability / 3);
        note = r() < wahr ? 3 : 1;
      }
      reviews.push({ id: "r" + k + "_" + i, cardId: "k" + k, richtung: "td", bewertung: note,
        flag: "normal", zeit: START + tag * TAG, deleted: false });
      zustand = plan.next_state(zustand, zustand ? Math.max(1, Math.round(zustand.stability)) : 0, note);
    }
  }
  return reviews;
}

test("Folgen: je Abfrage, Lerntage dazwischen, nur echte Abrufe", () => {
  const f = folgenAusReviews([
    { cardId: "a", richtung: "td", bewertung: 3, flag: "normal", zeit: START },
    { cardId: "a", richtung: "td", bewertung: 3, flag: "practice", zeit: START + TAG },
    { cardId: "a", richtung: "td", bewertung: 1, flag: "normal", zeit: START + 3 * TAG },
    { cardId: "a", richtung: "dt", bewertung: 3, flag: "normal", zeit: START },
  ]);
  assert.equal(f.length, 2);
  assert.deepEqual(f.find((x) => x.schluessel === "a:td").schritte, [{ t: 0, note: 3 }, { t: 3, note: 1 }]);
  assert.equal(wiederholungen(f), 1);
});

test("Zu wenig Daten: keine Anpassung, aber die Zahl, die fehlt", async () => {
  const e = await optimieren(simuliere(5));
  assert.equal(e.genug, false);
  assert.match(ergebnisInWorten(e), /Noch \d+ Wiederholungen/);
});

test("Wer schneller vergisst: angepasste Parameter sagen es besser voraus — auch an ungesehenen Abfragen", async () => {
  const reviews = simuliere(400);
  const e = await optimieren(reviews, { runden: 15 });
  assert.equal(e.genug, true);
  assert.ok(e.nachher.anpassen.verlust < e.vorher.anpassen.verlust);
  assert.ok(e.nachher.pruefen.verlust < e.vorher.pruefen.verlust, "auch an der Prüfmenge besser");
  assert.equal(e.empfohlen, true);
  // Vergisst schneller → die Anfangsstabilität für „Gut" sinkt.
  assert.ok(e.w[2] < VORGABE[2]);
  assert.match(ergebnisInWorten(e), /besser voraus/);
  assert.ok(bewerten(e.w, folgenAusReviews(reviews)).rmse < bewerten(VORGABE, folgenAusReviews(reviews)).rmse);
});

test("Eigene Parameter gelten im Planer und lassen sich zurücknehmen", () => {
  const z = neuerZustand("k", "td", "s", "f", START);
  const mitVorgabe = bewerteKarte(z, 3, { zeit: START });
  const w = [...default_w]; w[2] = 0.5;
  parameterSetzen(gueltigeParameter(w));
  assert.ok(eigeneParameterAktiv());
  const mitEigenen = bewerteKarte(z, 3, { zeit: START });
  assert.ok(mitEigenen.stability < mitVorgabe.stability);
  parameterSetzen(null);
  assert.ok(!eigeneParameterAktiv());
  assert.equal(bewerteKarte(z, 3, { zeit: START }).stability, mitVorgabe.stability);
  assert.equal(gueltigeParameter([1, 2]), null);
  assert.equal(gueltigeParameter([...default_w.slice(0, 20), NaN]), null);
});
