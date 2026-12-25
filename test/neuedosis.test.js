/* Neue Karten am Tag: was ein Limit bedeutet und welches sich vorschlagen lässt (core/neuedosis.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dosisSatz, dosisVorschlag, durchlauf, neueDosis, neueJeFach, wannEtwa } from "../src/core/neuedosis.js";
import { baueSitzung, heuteAnstehend } from "../src/core/warteschlange.js";
import { mitKlausurTermin } from "../src/core/klausuren.js";

const TAG = 86400000;
const jetzt = new Date(2026, 11, 25, 15, 0).getTime();       // 25. Dezember 2026

/* `faecher`: [Kennung, ungesehene Karten, Limit, mehr] */
function bestand(...liste) {
  const faecher = liste.map(([id, , neuProTag = 15, mehr = {}]) => mitKlausurTermin({ id, name: id.toUpperCase(), neuProTag, zielRetention: 0.9, ...mehr }, jetzt));
  const stapel = liste.map(([id]) => ({ id: "s" + id, subjectId: id, termLang: "de" }));
  const karten = liste.flatMap(([id, n]) => Array.from({ length: n }, (_, i) => ({ id: id + i, setId: "s" + id, term: "a" + i, definition: "b" })));
  return { faecher, stapel, karten, zustaende: {}, stapelVon: (id) => stapel.find((s) => s.id === id) || null, faecherVon: () => faecher, zeit: jetzt };
}
const lage = (b) => ({ jeFach: neueJeFach(b), stapel: b.stapel, zeit: jetzt });

test("ungesehen ist, was der Plan neu nennt: dieselbe Zahl wie überall", () => {
  const b = bestand(["m", 30], ["d", 12], ["leer", 0]);
  b.stapel.push({ id: "ruht", subjectId: "m", ruht: { seit: 1, tage: 9 } }, { id: "beide", subjectId: "d", richtungen: ["td", "dt"] }, { id: "los", subjectId: null }, { id: "weg", subjectId: "gibtsnicht" });
  for (const s of ["ruht", "beide", "los", "weg"]) b.karten.push({ id: "x" + s, setId: s, term: "a", definition: "b" });
  b.karten[0].nichtRelevant = true;
  b.karten[1].deleted = true;
  b.zustaende["m2:td"] = { reps: 1, state: 2, due: jetzt + TAG, last_review: jetzt, eingefuehrt: jetzt, subjectId: "m" };
  b.zustaende["m3:td"] = { reps: 0, state: 0, gesperrt: true, subjectId: "m" };
  const je = neueJeFach({ ...b, karten: b.karten.filter((k) => !k.deleted) });
  assert.equal(je.reduce((n, f) => n + f.rest, 0), heuteAnstehend({ ...b, karten: b.karten.filter((k) => !k.deleted) }).ungesehen);
  assert.deepEqual(je.map((f) => [f.fach.id, f.rest, f.schon]), [["m", 26, 1], ["d", 14, 0]]);
});

test("der Durchlauf endet, wann auch der Plan fertig wäre", () => {
  /* Der Plan selbst, Tag für Tag: Er zieht zufällig, darum darf er zwei Tage abweichen. */
  const nachPlan = (b, neuGesamt) => {
    const zustaende = {};
    for (let tag = 0; ; tag += 1) {
      const zeit = jetzt + tag * TAG;
      const { aufgaben, neu } = baueSitzung({ ...b, zustaende: { ...zustaende }, umfang: Infinity, zeit, neuGesamt });
      const heute = aufgaben.filter((a) => !zustaende[a.schluessel]);
      if (neu === heute.length) return tag;
      for (const a of heute) zustaende[a.schluessel] = { reps: 1, state: 2, due: zeit + 9000 * TAG, last_review: zeit, eingefuehrt: zeit, subjectId: a.fachId };
    }
  };
  for (const [b, limits] of [[bestand(["m", 120], ["d", 60, 5], ["e", 9, 2]), [5, 10, 20, 0]], [bestand(["m", 40, 4], ["d", 300, 30]), [15, 30]]])
    for (const gesamt of limits) {
      const plan = nachPlan(b, gesamt), hier = durchlauf(neueJeFach(b), { gesamt }).ende;
      assert.ok(Math.abs(plan - hier) <= 2, "Limit " + gesamt + ": der Plan braucht " + plan + ", gerechnet sind " + hier);
    }
});

test("genau aufgeteilt: 600 bei 10 am Tag sind sechzig Tage, was heute schon kam, zählt mit", () => {
  const je = neueJeFach(bestand(["m", 300], ["d", 300]));
  assert.equal(durchlauf(je, { gesamt: 10 }).ende, 59);
  assert.equal(durchlauf(je, { gesamt: 10, schon: 10 }).ende, 60);
  assert.equal(durchlauf(neueJeFach(bestand(["m", 20])), { gesamt: 0 }).ende, 1, "das Limit des Fachs gilt auch ohne das gemeinsame");
  assert.equal(durchlauf([], {}).ende, null);
});

test("die Folge in einem Satz", () => {
  const je = neueJeFach(bestand(["m", 300], ["d", 300]));
  assert.equal(dosisSatz({ jeFach: je, limit: 10, zeit: jetzt }), "Bei 10 am Tag hast du alles bis Ende Februar gesehen.");
  assert.equal(dosisSatz({ jeFach: je, limit: 1, zeit: jetzt }), "Bei 1 am Tag hast du alles bis Mitte August 2028 gesehen.");
  assert.equal(dosisSatz({ jeFach: je, limit: 0, heuteNeu: 74, zeit: jetzt }), "So kommen heute 74 neue Karten auf einmal dazu.");
  assert.equal(dosisSatz({ jeFach: je, limit: 0, heuteNeu: 1, zeit: jetzt }), "So kommt heute eine neue Karte dazu.");
  assert.match(dosisSatz({ jeFach: je, limit: 0, heuteNeu: 0, zeit: jetzt }), /Heute kommt nichts Neues mehr dazu\.$/);
  assert.equal(dosisSatz({ jeFach: [], limit: 10, zeit: jetzt }), "Gerade ist jede Karte schon einmal dran gewesen.");
  const klein = neueJeFach(bestand(["m", 8], ["alt", 50, 0], ["uralt", 3, 0]));
  assert.equal(dosisSatz({ jeFach: klein, limit: 10, zeit: jetzt }), "Bei 10 am Tag hast du alles außer ALT und URALT heute gesehen.");
  assert.equal(dosisSatz({ jeFach: klein, limit: 5, zeit: jetzt }), "Bei 5 am Tag hast du alles außer ALT und URALT morgen gesehen.");
  assert.match(dosisSatz({ jeFach: klein.slice(1), limit: 5, zeit: jetzt }), /nichts Neues dazukommt/);
  assert.deepEqual([10, 25, 40].map((t) => wannEtwa(t, jetzt)), ["Anfang Januar", "Mitte Januar", "Anfang Februar"]);
});

test("Vorschlag: der kleinste Wert für zwölf Wochen, nur bei „frei“ und über hundert Ungesehenen", () => {
  const wert = (n, mehr) => dosisVorschlag({ ...lage(bestand(["m", Math.ceil(n / 2)], ["d", Math.floor(n / 2)])), ...mehr })?.wert ?? null;
  assert.deepEqual([100, 101, 400, 600, 900, 1500, 2300].map((n) => wert(n)), [null, 5, 5, 10, 15, 20, 30]);
  assert.equal(wert(600, { limit: 20 }), null, "wer schon gewählt hat, wird nicht gefragt");
  assert.equal(wert(9000), 30, "reicht keiner, dann der, der am weitesten kommt");
  assert.equal(dosisVorschlag(lage(bestand(["m", 900, 3]))).wert, 5, "bremst das Fach, hilft ein höheres Limit nicht");
  assert.equal(dosisVorschlag(lage(bestand(["m", 900, 0]))), null);
  assert.equal(dosisVorschlag(lage(bestand(["m", 300], ["d", 300]))).satz, "Bei 10 am Tag hast du alles bis Ende Februar gesehen.");
});

test("Vorschlag: Der Stoff der nächsten Klausur soll vorher dran gewesen sein, soweit das geht", () => {
  const mit = (tage, mehr = {}) => dosisVorschlag(lage(bestand(["m", 300], ["d", 60, 15, { klausuren: [{ id: "k", name: "", datum: new Date(2026, 11, 25 + tage).getTime(), ordnerIds: [], stapelIds: [], ...mehr }] }])));
  assert.deepEqual([mit(60).wert, mit(60).klausur.reicht], [5, true]);
  assert.deepEqual([30, 29, 15, 14, 9, 8].map((t) => mit(t).wert), [5, 10, 10, 15, 15, 20], "am Tag der Klausur ist es zu spät");
  const eng = mit(3);
  assert.deepEqual([eng.wert, eng.klausur.reicht, eng.klausur.fach.id], [5, false, "d"], "nicht zu schaffen: dann zählen nur die zwölf Wochen");
  assert.equal(mit(14, { stapelIds: ["gibtsnicht"] }).klausur, null, "ohne ungesehenen Stoff zählt die Klausur nicht");
});

test("„frei“ nennt, was ohne Limit käme, auch wenn gerade eines gilt", () => {
  const b = bestand(["m", 30, 4], ["d", 30, 5]);
  const d = neueDosis({ ...b, limit: 5 });
  assert.deepEqual([d.limit, d.heuteNeu, d.rueckstau], [5, 9, false]);
  assert.equal(neueDosis(b).heuteNeu, heuteAnstehend({ ...b, neuGesamt: 0 }).neu, "bei „frei“ dieselbe Zahl wie überall");
});

test("Rückstau: Der Satz verspricht nichts, was die Pause für Neues verhindert", () => {
  const b = bestand(["m", 320], ["d", 5]);
  for (let i = 0; i < 20; i += 1) b.zustaende["m" + i + ":td"] = { reps: 3, state: 2, due: jetzt - 3 * TAG, last_review: jetzt - 9 * TAG, eingefuehrt: jetzt - 30 * TAG, subjectId: "m" };
  const d = neueDosis({ ...b, rueckstauPause: true });
  assert.equal(d.rueckstau, true);
  for (const limit of [0, 5]) assert.match(dosisSatz({ ...d, limit }), /\. Solange viel Überfälliges wartet, pausiert Neues\.$/);
  assert.equal(dosisVorschlag(d).rueckstau, true);
  assert.equal(neueDosis({ ...b, rueckstauPause: false }).rueckstau, false, "die Lernregel ist aus");
  assert.equal(neueDosis({ ...b, karten: b.karten.filter((k) => k.setId === "sd" || b.zustaende[k.id + ":td"]), rueckstauPause: true }).rueckstau, false, "im Fach mit Rückstau wartet nichts Neues");
});
