/* Der Umzug von Fenster zu Fenster (Regel 314): zwei nachgebaute Fenster, zwei echte Bestände. */
import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { darfSchicken, entgegennehmen, hinueberschicken, inStuecke, mitnahmeLesen, mitnahmeLink, zufallswert } from "../src/core/umzugspost.js";

const ALT = "https://jw3bsite-create.github.io/smart-learning/", NEU = "https://neu.example.com/";
const altU = new URL(ALT).origin, neuU = new URL(NEU).origin;
const kurz = { oeffnen: 1500, stueck: 1500, uebernehmen: 3000 };

/** Zwei Fenster, die sich wie im Browser schreiben: mit Absender, Zieladresse und eigener Kopie der Daten. */
function fensterpaar() {
  const bau = (u) => { const h = new Set(); return { u, closed: false, h, addEventListener: (_, f) => h.add(f), removeEventListener: (_, f) => h.delete(f) }; };
  const alt = bau(altU), neu = bau(neuU);
  const griff = (ziel, von) => { const g = { get closed() { return ziel.closed; }, postMessage: (d, an) => {
    if (an !== ziel.u) return;
    const data = structuredClone(d);
    setImmediate(() => { for (const f of [...ziel.h]) f({ data, origin: von.u, source: von.griff }); });
  } }; return g; };
  neu.griff = griff(neu, alt); alt.griff = griff(alt, neu);
  return { alt, neu };
}
const lauf = ({ alt, neu }, { zufall = zufallswert(), zufallNeu = zufall, ablagen = { cards: [{ id: "a" }] }, uebernehmen = async () => ({ stimmt: true, zahlen: {} }), pruefeKopf } = {}) => Promise.allSettled([
  hinueberschicken({ hier: alt, fenster: neu.griff, adresse: NEU, zufall, paket: async () => ({ kopf: { fassung: 8 }, ablagen }), fristen: kurz }),
  entgegennehmen({ hier: neu, fenster: alt.griff, von: altU, zufall: zufallNeu, erlaubt: ["cards", "media"], pruefeKopf, uebernehmen, fristen: kurz }),
]);

test("Umzugspost: alles kommt in Stücken an, auch sehr viel, und in derselben Reihenfolge", async () => {
  const cards = Array.from({ length: 60_000 }, (_, i) => ({ id: "k" + i, term: "x" })), media = Array.from({ length: 5 }, (_, i) => ({ id: "b" + i, blob: new Blob([new Uint8Array(5_000_000)]) }));
  assert.ok(inStuecke({ cards }).every((s) => s.saetze.length <= 500));
  assert.equal(inStuecke({ media }).length, 5, "große Bilder einzeln");
  let da = null;
  const [a, n] = await lauf(fensterpaar(), { ablagen: { cards, media }, uebernehmen: async (p) => { da = p; return { stimmt: true, zahlen: { karten: 60_000 } }; } });
  assert.equal(n.status, "fulfilled", String(n.reason)); assert.deepEqual(a.value, { stimmt: true, zahlen: { karten: 60_000 } });
  assert.deepEqual(da.ablagen.cards, cards); assert.equal(da.ablagen.media[4].blob.size, 5_000_000);
});

test("Umzugspost: eine fremde Seite, ein fremdes Fenster und ein falscher Zufallswert erreichen nichts", async () => {
  const p = fensterpaar(); let geschrieben = 0;
  const zufall = zufallswert();
  const stoerer = setInterval(() => {
    for (const art of ["kopf", "teil", "da", "fertig", "bereit"]) {
      const d = { wer: "anchor-umzug", zufall, art, nr: 0, ablage: "cards", saetze: [{ id: "boese" }], kopf: { fassung: 8, stuecke: 1 }, stimmt: true };
      for (const f of [...p.neu.h]) { f({ data: d, origin: "https://boese.example.com", source: p.alt.griff }); f({ data: d, origin: altU, source: {} }); f({ data: { ...d, zufall: zufallswert() }, origin: altU, source: p.alt.griff }); }
      for (const f of [...p.alt.h]) f({ data: d, origin: "https://boese.example.com", source: p.neu.griff });
    }
  }, 1);
  const [a, n] = await lauf(p, { zufall, uebernehmen: async ({ ablagen }) => { geschrieben += 1; assert.deepEqual(ablagen, { cards: [{ id: "a" }] }); return { stimmt: true, zahlen: {} }; } });
  clearInterval(stoerer);
  assert.equal(a.status + n.status, "fulfilledfulfilled"); assert.equal(geschrieben, 1);
  const [x, y] = await lauf(fensterpaar(), { zufallNeu: zufallswert(), uebernehmen: async () => assert.fail("geschrieben") });
  assert.equal(x.reason.message, "still"); assert.equal(y.reason.message, "still");
});

test("Umzugspost: reißt es ab, wird nichts übernommen, und ein zweiter Anlauf gelingt", async () => {
  const cards = Array.from({ length: 5000 }, (_, i) => ({ id: "k" + i }));
  const p = fensterpaar(); let n = 0;
  const echt = p.neu.griff.postMessage; p.neu.griff.postMessage = (d, an) => { if (d.art === "teil" && ++n === 4) { p.alt.closed = true; p.neu.closed = true; return; } echt(d, an); };
  const [a, e] = await lauf(p, { ablagen: { cards }, uebernehmen: async () => assert.fail("halb übernommen") });
  assert.equal(a.reason.message, "zu"); assert.equal(e.reason.message, "zu");
  const [b] = await lauf(fensterpaar(), { ablagen: { cards } }); assert.equal(b.value.stimmt, true);
});

test("Umzugspost: der Grund einer Ablehnung kommt an, und Unbekanntes wird nicht angenommen", async () => {
  const [a] = await lauf(fensterpaar(), { pruefeKopf: () => "aelter" }); assert.equal(a.reason.message, "aelter");
  const [b] = await lauf(fensterpaar(), { ablagen: { settings: [{ id: "x" }] } }); assert.equal(b.reason.message, "unlesbar");
  const [c] = await lauf(fensterpaar(), { uebernehmen: async () => { throw new Error("Platte voll"); } }); assert.equal(c.reason.message, "schreiben");
});

test("Umzugspost: nur die alte Adresse darf schicken", () => {
  const z = zufallswert(), lies = (link) => mitnahmeLesen(new URL(link).hash, NEU, ALT);
  assert.deepEqual(lies(mitnahmeLink(NEU, z, ALT + "#/start")), { zufall: z, von: altU });
  assert.equal(lies(mitnahmeLink(NEU, z, "https://boese.example.com/")), null);
  assert.equal(lies(mitnahmeLink(NEU, z, "http://localhost:5180/")), null, "der eigene Rechner nur untereinander");
  assert.equal(lies(NEU + "#mitnahme=kurz," + encodeURIComponent(altU)), null);
  assert.equal(darfSchicken("http://localhost:1", "http://localhost:2/", ALT), true);
  assert.equal(darfSchicken("http://localhost.boese.example.com", "http://localhost:2/", ALT), false);
});
