/* Der Umzug am Ziel (Regel 314), mit dem echten Code und zwei getrennten Datenbanken. */
import test from "node:test";
import assert from "node:assert/strict";
import { mitGeraeten } from "./hilfen/geraete.mjs";

/* Blob übersteht den Weg zwischen den Threads, darum ist das Paket hier ganz echt. */
const fuellen = async () => {
  const f = await A.fachAnlegen("Mathe", "#5b8bff"), s = await A.stapelAnlegen("Analysis", null);
  await A.stapelAendern(s.id, { subjectId: f.id });
  const k = { id: "karte1", setId: s.id, term: "1+1", def: "2", updatedAt: Date.now() };
  await db.schreibeMehrere({
    cards: [k, { ...k, id: "karte2", term: "weg", deleted: true }],
    reviews: Array.from({ length: wert || 3 }, (_, i) => ({ id: "r" + i, cardId: "karte1", richtung: "td", setId: s.id, subjectId: f.id, zeit: Date.now() - i * 1000, note: 3, flag: "normal", updatedAt: Date.now() })),
    noten: [{ id: "n1", halbjahr: "12.1", fach: "Mathe", leistungen: [{ id: "l1", art: "schriftlich", punkte: 11, zeit: 5 }], updatedAt: Date.now() }],
    sessions: [{ id: "s1", setId: s.id, modus: "abrufen", zeit: 5, updatedAt: 5 }],
  });
  await db.put("media", { id: "bild1", type: "image/png", updatedAt: 5, blob: new Blob([new Uint8Array(50)], { type: "image/png" }) });
  await db.setSetting("ki", { schluessel: "GEHEIM" });
  await A.neuLaden(); await A.setzeEinstellung("letzteSicherung", 77);
  return s.id;
};
const packen = () => A.umzugspaket();
const aufnehmen = () => A.umzugAufnehmen(wert);
const stand = async () => {
  const d = await db.lesenMehrere(["subjects", "sets", "cards", "reviews", "noten", "sessions", "media", "stellen"]);
  return { ...Object.fromEntries(Object.entries(d).map(([a, l]) => [a, l.length])), titel: d.sets.map((s) => s.title).sort(), karten: d.cards.map((k) => k.term).sort(),
    gesichert: (await db.sicherungen()).filter((k) => k.grund === "vor-umzug").length, ki: await db.getSetting("ki", null), sicher: b.lesen().einstellungen.letzteSicherung };
};

test("Umzug ins Leere: alles ist da, auch Punkte, Bilder und Einstellungen, aber kein Schlüssel", () => mitGeraeten(async ({ handy, pc }) => {
  await handy(fuellen);
  const paket = await handy(packen);
  assert.ok(!JSON.stringify(paket).includes("GEHEIM"));
  const e = await pc(aufnehmen, paket);
  assert.equal(e.stimmt, true); assert.deepEqual(e.zahlen, { stapel: 1, karten: 1, antworten: 3, bilder: 1 });
  const s = await pc(stand);
  assert.deepEqual([s.subjects, s.sets, s.cards, s.reviews, s.noten, s.sessions, s.media, s.gesichert, s.ki, s.sicher], [1, 1, 1, 3, 1, 1, 1, 1, null, 77]);
}));

test("Umzug zu eigenen Karten, zweimal und mit Nachzüglern: nichts überschrieben, nichts verdoppelt", () => mitGeraeten(async ({ handy, pc }) => {
  const id = await handy(fuellen);
  await pc(async () => { await A.stapelAnlegen("Eigener", null); await A.setzeEinstellung("letzteSicherung", 5); });
  assert.equal((await pc(aufnehmen, await handy(packen))).stimmt, true);
  let s = await pc(stand);
  assert.deepEqual(s.titel, ["Analysis", "Eigener"]); assert.equal(s.sicher, 5, "eigene Einstellungen bleiben");
  /* Am Ziel geändert, an der alten Adresse weitergelernt: Beides gilt. */
  await pc(async () => A.stapelAendern(wert, { title: "Analysis neu" }), id);
  await handy(async () => { await db.schreibeMehrere({ reviews: [{ id: "r99", cardId: "karte1", richtung: "td", zeit: Date.now(), note: 3, flag: "normal", updatedAt: Date.now() }], cards: [{ id: "karte3", setId: wert, term: "neu", def: "x", updatedAt: Date.now() }] }); await A.neuLaden(); }, id);
  for (let i = 0; i < 2; i += 1) assert.equal((await pc(aufnehmen, await handy(packen))).stimmt, true);
  s = await pc(stand);
  assert.deepEqual(s.titel, ["Analysis neu", "Eigener"]); assert.deepEqual(s.karten, ["1+1", "neu"]);
  assert.deepEqual([s.subjects, s.reviews, s.noten, s.media], [1, 4, 1, 1]);
}));

test("Umzug mit kaputten Sätzen: Gutes kommt an, und es heißt nicht, alles sei da", () => mitGeraeten(async ({ handy, pc }) => {
  await handy(fuellen);
  const paket = await handy(packen);
  paket.ablagen.cards.push({ term: "ohne Kennung" }); paket.ablagen.media.push({ id: "x", blob: new Blob(["<script>"], { type: "text/html" }) });
  const e = await pc(aufnehmen, paket);
  assert.equal(e.stimmt, false); assert.equal(e.fehlt, 2);
  assert.equal((await pc(stand)).cards, 1);
}));

test("Umzug mit 60.000 Antworten bleibt vollständig", () => mitGeraeten(async ({ handy, pc }) => {
  await handy(fuellen, 60_000);
  const e = await pc(aufnehmen, await handy(packen));
  assert.equal(e.stimmt, true); assert.equal(e.zahlen.antworten, 60_000);
}));
