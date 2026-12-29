/*
 * Der Weg der Daten, einmal ganz: anlegen, ändern, speichern, neu laden,
 * sichern, einlesen — gegen den echten Speichercode, mit einer Datenbank im
 * Arbeitsspeicher statt der des Browsers.
 *
 * Genau hier lagen die schwersten Fehler, und keiner war geprüft: Das
 * Dazulegen einer Sicherung setzte den Lernstand zurück, ein misslungenes
 * Speichern blieb unbemerkt, Antwort und Termin wurden getrennt geschrieben.
 */

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import * as db from "../src/core/db.js";
import { erzeugeBestand } from "../src/core/bestand.js";
import { LETZTE } from "../src/core/migrationen.js";
import { neuerZustand } from "../src/core/fsrs.js";
import { nachrechnen } from "../src/core/lernstand.js";

const TAG = 86400000;
let uhr = Date.now();
const jetzt = () => uhr;

beforeEach(async () => {
  await db._zuruecksetzen();
  globalThis.indexedDB = new IDBFactory();
  uhr = Date.now();
});

/** Ein Bestand wie beim Öffnen der App. */
async function oeffnen(optionen = {}) {
  const b = erzeugeBestand({ jetzt, ...optionen });
  await b.aktionen.laden();
  return b;
}

/** Wie ein Neustart: Verbindung zu, neuer Bestand, alles neu gelesen. */
async function neustart() {
  await db._zuruecksetzen();
  return oeffnen();
}

async function stapelMitKarte(b, term = "Haus", definition = "house") {
  const s = await b.aktionen.stapelAnlegen("Englisch");
  const k = await b.aktionen.karteAnlegen(s.id, term, definition);
  return { s, k };
}

test("eine Karte übersteht den Neustart, samt Änderung", async () => {
  const b = await oeffnen();
  const { k } = await stapelMitKarte(b);
  uhr += 1000;
  await b.aktionen.karteAendern(k.id, { definition: "the house" });
  const nachher = await neustart();
  const karte = nachher.lesen().karten.find((x) => x.id === k.id);
  assert.equal(karte.definition, "the house");
  assert.equal(nachher.lesen().speicherfehler, null);
});

test("Umlaute, Sonderzeichen, Formeln und sehr lange Texte kommen heil zurück", async () => {
  const b = await oeffnen();
  const lang = "Ä".repeat(20000);
  const term = "Ärger ß € 😀 „Zitat“\nzweite Zeile $\\frac{1}{2}$ <b>kein HTML</b>";
  const { k } = await stapelMitKarte(b, term, lang);
  const nachher = await neustart();
  const karte = nachher.lesen().karten.find((x) => x.id === k.id);
  assert.equal(karte.term, term);
  assert.equal(karte.definition.length, 20000);
});

test("ein Abruf schreibt Antwort und Termin zusammen", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const { zustand } = await b.aktionen.abrufVerbuchen({
    karte: k, stapel: s, bewertung: 3, antwortzeit: 5000, eingabeLeer: true, zeit: uhr,
  });
  assert.ok(zustand, "der neue Zustand kommt zurück");
  const nachher = await neustart();
  const z = nachher.lesen().zustaende[k.id + ":td"];
  const r = nachher.lesen().reviews.filter((x) => x.cardId === k.id);
  assert.equal(r.length, 1);
  assert.equal(r[0].flag, "normal", "im Kopf beantwortet zählt");
  assert.equal(r[0].ohneEingabe, true);
  assert.equal(z.reps, 1);
  assert.ok(z.due > uhr);
});

test("zu schnell zählt nicht; doch gezählt steht alles da, als wäre es eine gewöhnliche Antwort gewesen", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const angaben = { karte: k, stapel: s, bewertung: 3, konfidenz: 1, zeit: uhr };
  await b.aktionen.abrufVerbuchen({ ...angaben, antwortzeit: 5000, zeit: uhr - 3 * TAG });
  const davor = b.lesen().zustaende[k.id + ":td"];

  const schnell = await b.aktionen.abrufVerbuchen({ ...angaben, antwortzeit: 900 });
  assert.equal(schnell.review.flag, "implausible");
  assert.equal(b.lesen().zustaende[k.id + ":td"].due, davor.due);

  uhr += 4000;
  await b.aktionen.abrufZuruecknehmen(schnell);
  const { review, zustand } = await b.aktionen.abrufVerbuchen({ ...angaben, antwortzeit: 900, zaehlt: true });
  assert.deepEqual([review.flag, review.zeit, review.antwortzeit], ["normal", schnell.review.zeit, 900], "der Zeitpunkt und die gemessene Zeit bleiben");
  await b.aktionen.abrufZuruecknehmen({ review, schluessel: k.id + ":td", vorher: davor });
  const gewoehnlich = (await b.aktionen.abrufVerbuchen({ ...angaben, antwortzeit: 5000 })).zustand;
  assert.ok(zustand.due > davor.due);
  assert.deepEqual([zustand.due, zustand.stability, zustand.reps], [gewoehnlich.due, gewoehnlich.stability, gewoehnlich.reps]);

  /* Alle bleiben im Speicher, Zurückgenommenes mit Löschvermerk (Regel 3). */
  const alle = (await db.all("reviews", { mitGeloeschten: true })).filter((r) => r.zeit === review.zeit && r.cardId === k.id);
  assert.deepEqual(alle.map((r) => [r.flag, r.deleted]).sort(), [["implausible", true], ["normal", false], ["normal", true]]);
});

test("eine Antwort ändern, nach der dieselbe Karte schon wieder dran war: Der Stand kennt danach beide, in ihrer Reihenfolge", async () => {
  const spalten = (z) => [z.reps, z.lapses, z.state, z.due, z.stability, z.difficulty, z.last_review, z.spur];
  for (const [name, alt] of [["zählt doch", { antwortzeit: 900 }], ["andere Note", { antwortzeit: 5000 }], ["zurückgenommen", { antwortzeit: 5000 }]]) {
    const b = await oeffnen();
    const { s, k } = await stapelMitKarte(b), beginn = uhr, id = k.id + ":td";
    const angaben = { karte: k, stapel: s, konfidenz: 1 };
    for (const tag of [-12, -9]) await b.aktionen.abrufVerbuchen({ ...angaben, bewertung: 3, antwortzeit: 5000, zeit: beginn + tag * TAG });
    const erste = await b.aktionen.abrufVerbuchen({ ...angaben, bewertung: 3, ...alt, zeit: beginn });
    uhr = beginn + 600000;
    const zweite = await b.aktionen.abrufVerbuchen({ ...angaben, bewertung: 1, antwortzeit: 7000 });
    uhr += 60000;
    if (name === "zurückgenommen") await b.aktionen.abrufZuruecknehmen(erste);
    else {
      const neu = await b.aktionen.abrufVerbuchen({ ...angaben, bewertung: name === "andere Note" ? 2 : 3, ...alt, zaehlt: true, zeit: beginn, statt: erste });
      assert.equal(neu.review.zeit, beginn);
    }
    const z = b.lesen().zustaende[id], alle = b.lesen().reviews.filter((r) => r.cardId === k.id);
    assert.equal(alle.length, name === "zurückgenommen" ? 3 : 4, name);
    assert.deepEqual([z.reps, z.lapses, z.last_review], [alle.length, 1, zweite.review.zeit], name + ": der Fehler danach zählt weiter");
    assert.deepEqual(spalten(z), spalten(nachrechnen({ stand: { ...z, reps: 0 }, antworten: alle })), name + ": wie von vorn gerechnet");
    assert.deepEqual(spalten((await neustart()).lesen().zustaende[id]), spalten(z), name + ": so steht es auch im Speicher");
  }
});

test("reicht die Historie zum Nachrechnen nicht, bleibt die Antwort, wie sie ist", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  /* Ein Stand von früher: zwanzig Antworten, von denen keine mehr da ist. */
  await db.schreibeMehrere({ cardstates: [{ ...neuerZustand(k.id, "td", s.id, null, uhr - 30 * TAG), state: 2, stability: 20, difficulty: 5, reps: 20, last_review: uhr - 9 * TAG, due: uhr, spur: { n: 20, x: 7 } }] });
  await b.aktionen.neuLaden();
  const angaben = { karte: k, stapel: s, bewertung: 3 };
  const erste = await b.aktionen.abrufVerbuchen({ ...angaben, antwortzeit: 900, zeit: uhr });
  uhr += 600000;
  await b.aktionen.abrufVerbuchen({ ...angaben, antwortzeit: 5000 });
  const davor = b.lesen();
  assert.equal(await b.aktionen.abrufVerbuchen({ ...angaben, antwortzeit: 900, zaehlt: true, zeit: erste.review.zeit, statt: erste }), null);
  assert.deepEqual([b.lesen().zustaende, b.lesen().reviews], [davor.zustaende, davor.reviews]);
});

test("eine lange Historie kommt in zwei Teilen, und keine Antwort geht dabei verloren", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const antwort = (id, vorTagen, mehr = {}) => ({ id, cardId: k.id, setId: s.id, richtung: "td", bewertung: 3, flag: "normal",
    zeit: uhr - vorTagen * TAG, updatedAt: uhr - vorTagen * TAG, ...mehr });
  await db.schreibeMehrere({ reviews: [antwort("alt", 200), antwort("ohne-zeit", 0, { zeit: undefined }), antwort("neu", 3)] });
  await db._zuruecksetzen();

  const c = erzeugeBestand({ jetzt, sofort: 2 });
  const staende = [];
  c.abonnieren(() => staende.push(c.lesen()));
  await c.aktionen.laden();
  const erster = staende.find((z) => z.bereit);
  assert.deepEqual([erster.verlaufDa, erster.reviews.map((r) => r.id)], [false, ["neu"]]);
  // Mitten im Nachladen bewertet: Der Termin rechnet mit allen Antworten.
  const { review } = await c.aktionen.abrufVerbuchen({ karte: k, stapel: s, bewertung: 3, antwortzeit: 4000 });
  assert.equal(c.lesen().verlaufDa, true);
  assert.deepEqual(c.lesen().reviews.map((r) => r.id).sort(), ["alt", "neu", "ohne-zeit", review.id].sort());
  await c.aktionen.neuLaden();
  assert.equal(c.lesen().reviews.length, 4);
});

test("ein misslungenes Speichern wird gemeldet, nicht verschluckt", async () => {
  const kaputt = {
    ...db,
    schreibeMehrere: async () => {
      const e = new Error("voll"); e.name = "QuotaExceededError"; throw e;
    },
  };
  const b = await oeffnen({ db: kaputt });
  await b.aktionen.stapelAnlegen("Mathe");
  const f = b.lesen().speicherfehler;
  assert.ok(f, "der Fehler steht im Bestand");
  assert.match(f.text, /Speicher des Browsers ist voll/);
});

test("Schreiben über mehrere Ablagen gelingt ganz oder gar nicht", async () => {
  const b = await oeffnen();
  const { k } = await stapelMitKarte(b);
  await assert.rejects(db.ersetzeUndSchreibe({
    leeren: ["cards"], schreiben: { cards: [{ ohneKennung: true }] },
  }));
  const nachher = await neustart();
  assert.ok(nachher.lesen().karten.some((x) => x.id === k.id),
    "das Leeren wurde mit dem misslungenen Schreiben zurückgenommen");
});

test("Sicherung hin und zurück ergibt denselben Bestand", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  await b.aktionen.abrufVerbuchen({ karte: k, stapel: s, bewertung: 3, antwortzeit: 5000, zeit: uhr });
  await b.aktionen.setzeEinstellung("eigeneErscheinungsbilder", [{ id: "eb_1", name: "Abends", werte: {} }]);
  const datei = JSON.parse(JSON.stringify(await b.aktionen.alsSicherung({ mitMedien: false })));

  // Ein anderes Gerät, leer.
  await db._zuruecksetzen();
  globalThis.indexedDB = new IDBFactory();
  const neu = await oeffnen();
  await neu.aktionen.ausSicherung(datei, true);
  const z = neu.lesen();
  assert.ok(z.karten.some((x) => x.id === k.id));
  assert.equal(z.zustaende[k.id + ":td"].reps, 1);
  assert.equal(z.reviews.length, 1);
  assert.equal(z.einstellungen.eigeneErscheinungsbilder[0].name, "Abends",
    "eigene Erscheinungsbilder kommen mit zurück");
});

test("Dazulegen einer alten Sicherung setzt den Lernstand nicht zurück", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const alt = JSON.parse(JSON.stringify(await b.aktionen.alsSicherung({ mitMedien: false })));

  uhr += TAG;
  await b.aktionen.karteAendern(k.id, { definition: "home" });
  await b.aktionen.abrufVerbuchen({ karte: k, stapel: s, bewertung: 3, antwortzeit: 5000, zeit: uhr });
  const bericht = await b.aktionen.ausSicherung(alt, false);

  const z = (await neustart()).lesen();
  assert.equal(z.karten.find((x) => x.id === k.id).definition, "home", "die neuere Karte bleibt");
  assert.equal(z.zustaende[k.id + ":td"].reps, 1, "der Lernstand bleibt");
  assert.ok(bericht.aelter >= 1);
});

test("Ersetzen legt das Bisherige in den Papierkorb statt es zu vernichten", async () => {
  const b = await oeffnen();
  const { k: behalten } = await stapelMitKarte(b, "alt", "old");
  const datei = JSON.parse(JSON.stringify(await b.aktionen.alsSicherung({ mitMedien: false })));
  uhr += TAG;
  const spaeter = await b.aktionen.karteAnlegen(behalten.setId, "neu", "new");

  await b.aktionen.ausSicherung(datei, true);
  const z = b.lesen();
  assert.ok(z.karten.some((x) => x.id === behalten.id));
  assert.ok(!z.karten.some((x) => x.id === spaeter.id), "die spätere Karte ist weg …");
  const korb = await b.aktionen.papierkorbLesen();
  assert.ok(korb.karten.some((x) => x.id === spaeter.id), "… aber im Papierkorb");
  assert.ok((await db.sicherungen()).some((x) => x.grund === "vor-ersetzen"),
    "davor liegt eine Kopie im Browser");
});

test("eine unbrauchbare Datei ändert nichts", async () => {
  const b = await oeffnen();
  await stapelMitKarte(b);
  await assert.rejects(b.aktionen.ausSicherung({ fassung: 8 }, true));
  assert.equal((await neustart()).lesen().karten.length, 1);
});

test("die erste Umstellung gibt nach alter Regel gesperrte Karten frei, mit Kopie davor", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  // Ein Stand wie vor der Umstellung: gesperrt nach sechsmal Nochmal, ohne echte Rückfälle.
  const alt = { ...neuerZustand(k.id, "td", s.id, null, uhr), gesperrt: true, reps: 6,
    lapses: 1, nochmalGesamt: 6, state: 1 };
  await db.schreibeMehrere({ cardstates: [alt], settings: [{ key: "datenFassung", value: 0 }] });

  const nachher = await neustart();
  assert.equal(nachher.lesen().zustaende[k.id + ":td"].gesperrt, false);
  assert.equal(await db.getSetting("datenFassung", 0), LETZTE);
  assert.ok((await db.sicherungen()).some((x) => String(x.grund).startsWith("vor-umstellung")));
  assert.equal(nachher.lesen().umgestellt.length, LETZTE);

  // Ein zweiter Start stellt nichts mehr um.
  assert.deepEqual((await neustart()).lesen().umgestellt, []);
});

test("ein neuer, leerer Speicher braucht keine Umstellung und keine Kopie", async () => {
  await oeffnen();
  assert.equal(await db.getSetting("datenFassung", 0), LETZTE);
  assert.equal((await db.sicherungen()).length, 0);
});

test("eine automatische Kopie lässt sich wieder einlesen", async () => {
  const b = await oeffnen();
  const { k } = await stapelMitKarte(b);
  await db.sicherungAnlegen("hand");
  uhr += TAG;
  await b.aktionen.karteLoeschen(k.id);
  const [kopie] = await db.sicherungen();
  const datei = await db.kopieAlsSicherung(kopie.id);
  await b.aktionen.ausSicherung(datei, true);
  assert.ok(b.lesen().karten.some((x) => x.id === k.id));
});

test("eine überarbeitete Karte ist nicht mehr gesperrt", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const gesperrt = { ...neuerZustand(k.id, "td", s.id, null, uhr), gesperrt: true, lapses: 9, reps: 20 };
  await db.schreibeMehrere({ cardstates: [gesperrt] });
  const neu = await neustart();
  assert.equal(neu.lesen().zustaende[k.id + ":td"].gesperrt, true);
  await neu.aktionen.karteAendern(k.id, { starred: true });
  assert.equal(neu.lesen().zustaende[k.id + ":td"].gesperrt, true, "Markieren ist kein Überarbeiten");
  await neu.aktionen.karteAendern(k.id, { definition: "a house, a home" });
  assert.equal((await neustart()).lesen().zustaende[k.id + ":td"].gesperrt, false);
});

test("verschobene Karten nehmen ihren Lernstand mit, auch nach dem Neustart", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const fach = await b.aktionen.fachAnlegen("Spanisch");
  const ziel = await b.aktionen.stapelAnlegen("Vokabeln");
  await b.aktionen.stapelAendern(ziel.id, { subjectId: fach.id });
  await b.aktionen.abrufVerbuchen({ karte: k, stapel: s, bewertung: 3, antwortzeit: 5000, zeit: uhr });
  await b.aktionen.kartenVerschieben([k.id], ziel.id);
  const z = (await neustart()).lesen().zustaende[k.id + ":td"];
  assert.equal(z.setId, ziel.id);
  assert.equal(z.subjectId, fach.id);
});

test("zusammengeführte Stapel: Karten und Lernstand ziehen um, die Quelle geht", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const ziel = await b.aktionen.stapelAnlegen("Sammlung");
  await b.aktionen.abrufVerbuchen({ karte: k, stapel: s, bewertung: 3, antwortzeit: 5000, zeit: uhr });
  assert.equal(await b.aktionen.stapelZusammenfuehren(ziel.id, [s.id]), 1);
  const neu = (await neustart()).lesen();
  assert.equal(neu.karten.find((x) => x.id === k.id).setId, ziel.id);
  assert.equal(neu.zustaende[k.id + ":td"].setId, ziel.id);
  assert.ok(!neu.stapel.some((x) => x.id === s.id), "Quelle im Papierkorb");
  const z = neu.stapel.find((x) => x.id === ziel.id);
  assert.equal(z.abschnitte.length, 1);
  assert.equal(neu.karten.find((x) => x.id === k.id).abschnitt, z.abschnitte[0].id);
});

test("ein zurückgeholter Stapel bringt nur die Karten mit, die mit ihm gingen", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  const frueher = await b.aktionen.karteAnlegen(s.id, "weg", "gone");
  uhr += 1000;
  await b.aktionen.karteLoeschen(frueher.id);
  uhr += 1000;
  await b.aktionen.stapelLoeschen(s.id);
  await b.aktionen.wiederherstellen("stapel", s.id);
  const z = (await neustart()).lesen();
  assert.ok(z.stapel.some((x) => x.id === s.id));
  assert.ok(z.karten.some((x) => x.id === k.id));
  assert.ok(!z.karten.some((x) => x.id === frueher.id), "die vorher gelöschte bleibt im Papierkorb");
});

test("ein zurückgeholter Ordner bringt seine Stapel und Karten mit", async () => {
  const b = await oeffnen();
  const o = await b.aktionen.ordnerAnlegen("Abitur");
  const s = await b.aktionen.stapelAnlegen("Chemie", o.id);
  const k = await b.aktionen.karteAnlegen(s.id, "H2O", "Wasser");
  uhr += 1000;
  await b.aktionen.ordnerLoeschen(o.id);
  assert.equal(b.lesen().karten.length, 0);
  await b.aktionen.wiederherstellen("ordner", o.id);
  const z = (await neustart()).lesen();
  assert.ok(z.ordner.some((x) => x.id === o.id));
  assert.ok(z.stapel.some((x) => x.id === s.id));
  assert.ok(z.karten.some((x) => x.id === k.id));
});

test("Zurückholen lässt sich rückgängig machen, mit der alten Frist", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  uhr += 1000;
  await b.aktionen.stapelLoeschen(s.id);
  const geloescht = (await b.aktionen.papierkorbLesen()).stapel.find((x) => x.id === s.id).geloescht;
  uhr += 5000;
  const teil = await b.aktionen.wiederherstellen("stapel", s.id);
  uhr += 1000;
  await b.aktionen.zurueckInKorb(teil);
  assert.ok(!b.lesen().stapel.some((x) => x.id === s.id) && !b.lesen().karten.some((x) => x.id === k.id));
  const korb = await (await neustart()).aktionen.papierkorbLesen();
  assert.equal(korb.stapel.find((x) => x.id === s.id).geloescht, geloescht);
  await b.aktionen.wiederherstellen("stapel", s.id);
  assert.ok(b.lesen().karten.some((x) => x.id === k.id), "und noch einmal zurückholen bringt alles");
});

test("Endgültig gelöscht ist aus dem Papierkorb weg, der Grabstein bleibt für die anderen Geräte", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  uhr += 1000;
  await b.aktionen.stapelLoeschen(s.id);
  uhr += 1000;
  await b.aktionen.endgueltigLoeschen("stapel", s.id);
  const korb = await b.aktionen.papierkorbLesen();
  assert.ok(!korb.stapel.some((x) => x.id === s.id) && !korb.karten.some((x) => x.id === k.id));
  const { sets, cards } = await db.lesenMehrere(["sets", "cards"], { mitGeloeschten: true });
  assert.ok(sets.find((x) => x.id === s.id).deleted && cards.find((x) => x.id === k.id).deleted);
});

test("ein kopierter Stapel behält Reihenfolge und Fach", async () => {
  const b = await oeffnen();
  const fach = await b.aktionen.fachAnlegen("Mathe");
  const s = await b.aktionen.stapelAnlegen("Ableitungen");
  await b.aktionen.stapelAendern(s.id, { subjectId: fach.id });
  const k1 = await b.aktionen.karteAnlegen(s.id, "eins", "1");
  const k2 = await b.aktionen.karteAnlegen(s.id, "zwei", "2");
  await b.aktionen.kartenOrdnen([k2.id, k1.id]);
  const kopie = await b.aktionen.stapelVervielfaeltigen(s.id);
  const z = (await neustart()).lesen();
  const karten = z.karten.filter((x) => x.setId === kopie.id).sort((a, c) => a.order - c.order);
  assert.deepEqual(karten.map((x) => x.term), ["zwei", "eins"]);
  assert.equal(z.stapel.find((x) => x.id === kopie.id).subjectId, fach.id);
});

/* Safari schließt die Verbindung, wenn die App im Hintergrund lag. Vorher
   misslang danach jedes Speichern bis zum Neuladen (23.12.2026). */
async function verbindungenFangen(tun) {
  const auf = globalThis.indexedDB.open.bind(globalThis.indexedDB), alle = [];
  globalThis.indexedDB.open = (...a) => {
    const req = auf(...a);
    req.addEventListener("success", () => alle.push(req.result));
    return req;
  };
  try { await tun(alle); } finally { globalThis.indexedDB.open = auf; }
}

test("Verbindung im Hintergrund verloren: Speichern und Lesen gehen weiter", async () => {
  await verbindungenFangen(async (verbindungen) => {
    const b = await oeffnen();
    const { k } = await stapelMitKarte(b);
    verbindungen.at(-1).close();                       // ohne Nachricht, wie nach „server lost“
    uhr += 1000;
    await b.aktionen.karteAendern(k.id, { definition: "the house" });
    assert.equal(b.lesen().speicherfehler, null);
    verbindungen.at(-1).close();
    assert.equal((await db.lesenMehrere(["cards"])).cards[0].definition, "the house");
    verbindungen.at(-1).onclose?.();                   // mit Nachricht
    assert.equal((await db.get("cards", k.id)).definition, "the house");
  });
});

test("Verbindung mitten im Schreiben verloren: Es wird einmal wiederholt", async () => {
  const b = await oeffnen();
  const { k } = await stapelMitKarte(b);
  await db.setSetting("wolkeKonto", "k");
  const proto = Object.getPrototypeOf(await new Promise((f) => {
    const r = globalThis.indexedDB.open("karteikasten"); r.onsuccess = () => { f(r.result); r.result.close(); }; }));
  const echt = proto.transaction;
  let abbrueche = 0;
  proto.transaction = function abbrechend(...a) {
    const t = echt.apply(this, a);
    if (a[1] === "readwrite" && !abbrueche) {
      abbrueche += 1;
      t.commit = undefined;
      const ablage = t.objectStore.bind(t);
      let schon = false;
      t.objectStore = (n) => {
        if (!schon) { schon = true; setTimeout(() => { Object.defineProperty(t, "error", { value: new DOMException("Connection to Indexed Database server lost", "UnknownError") }); try { t.abort(); } catch { /* fertig */ } }, 0); }
        return ablage(n);
      };
    }
    return t;
  };
  uhr += 1000;
  try { await b.aktionen.karteAendern(k.id, { definition: "the house" }); } finally { proto.transaction = echt; }
  assert.equal(abbrueche, 1);
  assert.equal(b.lesen().speicherfehler, null);
  assert.equal((await db.get("cards", k.id)).definition, "the house");
  assert.equal((await db.ausgangLesen()).filter((e) => e.satz === k.id).length, 1);
});

test("zweimal zurückgeholt gibt es den Stapel und seine Karten nur einmal", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  await b.aktionen.stapelLoeschen(s.id);
  await Promise.all([b.aktionen.wiederherstellen("stapel", s.id), b.aktionen.wiederherstellen("stapel", s.id)]);
  await b.aktionen.wiederherstellen("stapel", s.id);
  await b.aktionen.wiederherstellen("karte", k.id);
  assert.equal(b.lesen().stapel.filter((x) => x.id === s.id).length, 1);
  assert.equal(b.lesen().karten.filter((x) => x.id === k.id).length, 1);
});

test("die Kopie eines Stapels behält seine Abschnitte", async () => {
  const b = await oeffnen();
  const { s } = await stapelMitKarte(b);
  const a = await b.aktionen.abschnittAnlegen(s.id, "Romantik");
  await b.aktionen.karteAnlegen(s.id, "Novalis", "Blaue Blume", a.id);
  const kopie = await b.aktionen.stapelVervielfaeltigen(s.id);
  const drin = b.lesen().stapel.find((x) => x.id === kopie.id);
  assert.deepEqual(drin.abschnitte.map((x) => x.titel), ["Romantik"]);
  assert.equal(b.lesen().karten.find((k) => k.setId === kopie.id && k.term === "Novalis").abschnitt, drin.abschnitte[0].id);
});

test("Seiten tauschen: Lückentext und Rechenweg bleiben, Sprache und Aufnahme gehen mit", async () => {
  const b = await oeffnen();
  const { s, k } = await stapelMitKarte(b);
  await b.aktionen.stapelAendern(s.id, { termLang: "de", defLang: "en", termLabel: "Deutsch", defLabel: "Englisch" });
  await b.aktionen.kartenAnlegenViele(s.id, [{ term: "Die {{Kettenregel}} gilt.", definition: "" },
    { art: "mehrschritt", term: "Leite ab.", definition: "", schritte: [{ frage: "", antwort: "2x" }] }]);
  await db.put("media", { id: "ton_" + k.id + "_t", ton: true, cardId: k.id, seite: "t", blob: new Blob(["ton"]), sekunden: 2, updatedAt: 1 });
  await b.aktionen.seitenTauschen(s.id);
  const karten = b.lesen().karten.filter((x) => x.setId === s.id);
  assert.deepEqual(karten.map((x) => x.term), ["house", "Die {{Kettenregel}} gilt.", "Leite ab."]);
  const neu = b.lesen().stapel.find((x) => x.id === s.id);
  assert.deepEqual([neu.termLang, neu.defLang, neu.termLabel, neu.defLabel], ["en", "de", "Englisch", "Deutsch"]);
  assert.equal((await db.get("media", "ton_" + k.id + "_d")).sekunden, 2);
  assert.equal((await db.get("media", "ton_" + k.id + "_t")).deleted, true);
});

test("gemischt wird innerhalb der Abschnitte", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Deutsch");
  const a = await b.aktionen.abschnittAnlegen(s.id, "A"), c = await b.aktionen.abschnittAnlegen(s.id, "C");
  const k = [];
  for (const [t, ab] of [["1", a], ["2", a], ["3", c], ["4", c]]) k.push(await b.aktionen.karteAnlegen(s.id, t, t, ab.id));
  await b.aktionen.kartenOrdnen([k[3], k[1], k[2], k[0]].map((x) => x.id));
  const folge = b.lesen().karten.filter((x) => x.setId === s.id).sort((x, y) => x.order - y.order).map((x) => x.term).join("");
  assert.equal(folge, "2143");
});

test("ein unveränderter Rechenweg gibt eine gesperrte Karte nicht frei", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Mathe");
  const [k] = await b.aktionen.kartenAnlegenViele(s.id, [{ art: "mehrschritt", term: "Leite ab.", schritte: [{ frage: "", antwort: "2x" }] }]);
  const id = k.id + ":td";
  await db.put("cardstates", { ...neuerZustand(k.id, "td", s.id, null, uhr), gesperrt: true, lapses: 9, reps: 20 });
  const c = await neustart();
  await c.aktionen.karteAendern(k.id, { hint: "Kettenregel", schritte: [{ frage: "", antwort: "2x" }] });
  assert.equal(c.lesen().zustaende[id].gesperrt, true);
  await c.aktionen.karteAendern(k.id, { schritte: [{ frage: "", antwort: "3x" }] });
  assert.notEqual(c.lesen().zustaende[id].gesperrt, true);
});

test("sitzungMerken: dieselbe Kennung ersetzt den Eintrag, statt einen zweiten anzulegen", async () => {
  const b = await oeffnen();
  await b.aktionen.sitzungMerken({ id: "runde-1", modus: "abrufen", gesamt: 3 });
  await b.aktionen.sitzungMerken({ id: "runde-1", modus: "abrufen", gesamt: 5 });
  const da = await db.all("sessions");
  assert.equal(da.length, 1);
  assert.equal(da[0].gesamt, 5);
});

test("eine Sicherung von vor dem 9.12. kommt in der heutigen Kartenform an", async () => {
  const b = await oeffnen();
  const { k } = await stapelMitKarte(b);
  const datei = JSON.parse(JSON.stringify(await b.aktionen.alsSicherung({ mitMedien: false })));
  assert.equal(datei.datenFassung, LETZTE);
  const alt = { ...datei.karten.find((x) => x.id === k.id), art: "frei", term: "Die {{Sonne}} scheint", definition: "Sonne" };
  delete datei.datenFassung;
  datei.karten = [alt, { ...alt, id: "k_neu" }];

  /* Dazulegen: Was hier gleich alt ist, bleibt; die umgestellte Form macht die Datei nicht jünger. */
  uhr += TAG;
  await b.aktionen.ausSicherung(datei, false);
  const karte = (id) => b.lesen().karten.find((x) => x.id === id);
  assert.equal(karte(k.id).term, k.term);
  assert.deepEqual([karte("k_neu").art, karte("k_neu").definition, karte("k_neu").updatedAt], ["cloze", "", alt.updatedAt]);

  await b.aktionen.ausSicherung(datei, true);
  assert.equal(karte(k.id).art, "cloze");
});
