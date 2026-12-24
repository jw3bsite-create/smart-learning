/* Stapelliste, Suche und Stapelseite (core/stapelliste.js, core/stapelseite.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { heuteDran, stapelAngaben, filterFuer, stapelGruppen, stapelZusatz, vorlesText, unterordner, stapelImOrdner, ordnerPfad, suche, trefferText } from "../src/core/stapelliste.js";
import { kartenFolge, anfangDavon, abrufKnopf, knopfSatz, gesunken, karteBei, kartenTage } from "../src/core/stapelseite.js";

const TAG = 86400000;
const zeit = new Date(2026, 11, 22, 12).getTime();
const faecher = [{ id: "m", name: "Mathe", neueProTag: 10, zielRetention: 0.9 }, { id: "d", name: "Deutsch", neueProTag: 10, zielRetention: 0.9 }];
const stapel = [
  { id: "a", title: "Ableitung", subjectId: "m", updatedAt: 3, createdAt: 1 },
  { id: "k", title: "Kettenregel", subjectId: "m", updatedAt: 9, createdAt: 2, folderId: "u" },
  { id: "l", title: "Lyrik", subjectId: "d", updatedAt: 5, createdAt: 3 },
  { id: "o", title: "Ohne", subjectId: null, updatedAt: 1, createdAt: 4, folderId: "w" },
  { id: "r", title: "Ruhend", subjectId: "m", updatedAt: 2, createdAt: 5, ruht: { seit: zeit - TAG, tage: 30 } },
];
const karte = (id, setId, mehr = {}) => ({ id, setId, term: "Frage " + id, definition: "Antwort " + id, order: 1, ...mehr });
const karten = [karte("a1", "a"), karte("a2", "a"), karte("k1", "k"), karte("l1", "l"), karte("o1", "o"), karte("r1", "r")];
const kartenVon = (id) => karten.filter((k) => k.setId === id);
const gesehen = (tage) => ({ due: zeit + tage * TAG, stability: 5, difficulty: 5, reps: 3, lapses: 0, state: 2, last_review: zeit - 3 * TAG, eingefuehrt: zeit - 9 * TAG });
const zustaende = { "a1:td": gesehen(-1), "a2:td": gesehen(-1), "k1:td": gesehen(-2), "l1:td": gesehen(5), "r1:td": gesehen(-3), "o1:td": gesehen(-3) };
const ordner = [{ id: "w", name: "Wurzel", parentId: null }, { id: "u", name: "Unten", parentId: "w" }, { id: "fo", name: "Analysis", parentId: null, subjectId: "m" }];
const reviews = [{ id: "x", setId: "a", cardId: "a1", zeit: zeit - TAG }, { id: "y", setId: "l", cardId: "l1", zeit: zeit - 2 * TAG }, { id: "z", setId: "k", cardId: "k1", zeit: 5, deleted: true }];
const heute = heuteDran({ stapel, kartenVon, zustaende, faecher, zeit });
const angaben = stapelAngaben({ stapel, kartenVon, faecher, ordner, reviews, heute, zeit });

test("Heute dran: das Meiste zuerst, ohne Ruhende und ohne Stapel ohne Fach", () => {
  assert.deepEqual(heute.map((x) => [x.stapel.id, x.heute, x.faellig, x.neu]), [["a", 2, 2, 0], ["k", 1, 1, 0]]);
});

test("Filter: nur Fächer mit Stapeln, Aufräumen nur bei Bedarf", () => {
  assert.deepEqual(filterFuer({ stapel, faecher: [...faecher, { id: "leer", name: "Leer" }], angaben }).map((f) => f.id),
    ["alle", "fach:m", "fach:d", "ohneFach", "nieGelernt"]);
  const nurGelernte = stapel.filter((s) => s.id === "a");
  assert.deepEqual(filterFuer({ stapel: nurGelernte, faecher, angaben }).map((f) => f.id), ["alle", "fach:m"]);
});

test("Nach Fach steht jedes Fach mit Überschrift, Stapel ohne Fach zuletzt", () => {
  const g = stapelGruppen({ stapel, faecher, angaben });
  assert.deepEqual(g.map((x) => [x.name, x.stapel.map((s) => s.id)]), [["Mathe", ["a", "k", "r"]], ["Deutsch", ["l"]], ["Ohne Fach", ["o"]]]);
});

test("Jede andere Sortierung und jeder Filter ist eine Liste ohne Überschrift", () => {
  assert.deepEqual(stapelGruppen({ stapel, faecher, angaben, sortierung: "geaendert" })[0].stapel.map((s) => s.id), ["k", "l", "a", "r", "o"]);
  assert.deepEqual(stapelGruppen({ stapel, faecher, angaben, sortierung: "faellig" })[0].stapel.map((s) => s.id).slice(0, 2), ["a", "k"]);
  const g = stapelGruppen({ stapel, faecher, angaben, filter: "fach:m" });
  assert.equal(g[0].name, null);
  assert.deepEqual(g[0].stapel.map((s) => s.id), ["a", "k", "r"]);
  assert.deepEqual(stapelGruppen({ stapel, faecher, angaben, filter: "nieGelernt" })[0].stapel.map((s) => s.id), ["k", "o", "r"]);
  assert.deepEqual(stapelGruppen({ stapel, faecher, angaben, filter: "fach:weg" }), []);
});

test("Ein gelöschter Stapel steht nirgends", () => {
  const mit = [...stapel, { id: "weg", title: "Weg", subjectId: "m", deleted: true }];
  assert.ok(!stapelGruppen({ stapel: mit, faecher, angaben }).some((g) => g.stapel.some((s) => s.id === "weg")));
  assert.ok(!suche("weg", { stapel: mit, karten, faecher, ordner }).stapel.length);
});

test("Die kleine Zeile nennt, wonach sortiert ist, und immer Klausur und Ruhe", () => {
  const f = [{ ...faecher[0], klausuren: [{ id: "q", name: "Klausur", datum: zeit + 5 * TAG, ordnerIds: [], stapelIds: ["a"] }] }, faecher[1]];
  const mit = stapelAngaben({ stapel, kartenVon, faecher: f, ordner, reviews, heute, zeit });
  assert.equal(stapelZusatz(stapel[0], mit.get("a"), "fach"), "Klausur in 5 Tagen");
  assert.equal(stapelZusatz(stapel[4], mit.get("r"), "fach"), "Ruht im Abrufen");
  assert.equal(stapelZusatz(stapel[1], mit.get("k"), "fach"), "");
  assert.equal(stapelZusatz(stapel[1], mit.get("k"), "karten"), "Eine Karte");
  assert.equal(stapelZusatz(stapel[1], mit.get("k"), "faellig"), "1 fällig");
  assert.equal(stapelZusatz(stapel[3], mit.get("o"), "gelernt"), "Noch nie gelernt");
});

test("Vorgelesen wird dieselbe Zahl, die auch zu sehen ist", () => {
  const stapel = { id: "b", subjectId: "f", title: "Vokabeln", richtungen: ["td", "dt"] };
  const karten = [1, 2, 3].map((i) => ({ id: "v" + i, setId: "b", term: "a", definition: "b" }));
  const dran = { reps: 2, state: 2, stability: 3, due: 1 };
  const zustaende = { "v1:td": dran, "v1:dt": dran, "v2:td": dran };   // v2 in der einen Richtung nie gesehen, v3 in keiner
  const [x] = heuteDran({ stapel: [stapel], kartenVon: () => karten, zustaende, faecher: [{ id: "f", name: "Spanisch", neuProTag: 0 }] });
  assert.equal(x.faellig, 3);
  assert.equal(vorlesText({ stapel, karten, zustaende }), "3 Karten, 3 fällig");
  assert.equal(vorlesText({ stapel, karten, zustaende, zusatz: "3 fällig, 2 neu" }), "3 Karten", "nicht zweimal");
  assert.equal(vorlesText({ stapel: { ...stapel, ruht: { seit: 1, tage: 9 } }, karten, zustaende }), "3 Karten", "Ruhendes kommt nicht dran");
  assert.equal(vorlesText({ stapel, karten: karten.slice(2), zustaende }), "eine Karte");
});

test("Ordner: Fachordner fehlen oben, Unterordner zählen mit", () => {
  assert.deepEqual(unterordner({ ordner, stapel, faecher }).map((x) => [x.ordner.id, x.stapel]), [["w", 2]]);
  assert.deepEqual(unterordner({ ordner, stapel, faecher, ordnerId: "w" }).map((x) => [x.ordner.id, x.stapel]), [["u", 1]]);
  assert.deepEqual(stapelImOrdner({ ordner, stapel, ordnerId: "w", sortierung: "name" }).map((s) => s.id), ["o"]);
  assert.deepEqual(stapelImOrdner({ ordner, stapel, ordnerId: "w", sortierung: "faellig" }).map((s) => s.id), ["k", "o"]);
  assert.deepEqual(ordnerPfad(ordner, "u").map((o) => o.id), ["w", "u"]);
  assert.deepEqual(ordnerPfad([{ id: "x", parentId: "y" }, { id: "y", parentId: "x" }], "x").length, 2, "ein Kreis endet");
});

test("Suche: alle Wörter, egal wo sie stehen, auch in Formeln", () => {
  const mehr = [...karten, karte("f", "a", { term: "Ableitung von $\\frac{1}{x}$", definition: "minus eins durch x Quadrat" }),
    karte("w", "a", { term: "Tangente aufstellen", definition: "", art: "mehrschritt", schritte: [{ frage: "Steigung", antwort: "$f'(2)$ berechnen" }] })];
  const s = (b) => suche(b, { stapel, karten: mehr, faecher, ordner });
  assert.equal(s("   "), null);
  assert.deepEqual(s("ableitung").stapel.map((x) => x.id), ["a"]);
  assert.deepEqual(s("quadrat ableitung").karten.map((k) => k.id), ["f"]);
  assert.deepEqual(s("1/x").karten.map((k) => k.id), ["f"], "die Formel wird gelesen");
  assert.deepEqual(s("steigung berechnen").karten.map((k) => k.id), ["w"], "auch die Schritte eines Rechenwegs");
  assert.deepEqual(s("mathe").faecher.map((f) => f.id), ["m"]);
  assert.deepEqual(s("analysis").ordner.map((o) => o.id), ["fo"]);
});

test("Suche verzeiht einen Tippfehler je Wort, Umlaute und Betonungszeichen", () => {
  const mehr = [karte("e", "a", { term: "Echokammer im Netz", definition: "Straße, Café" }),
    karte("g", "a", { term: "Änderungsrate", definition: "Steigung" }),
    karte("j", "a", { term: "Sturm auf die Bastille", definition: "1789" }),
    karte("i", "a", { term: "IT und pH", definition: "kurz" }),
    karte("x", "a", { term: "Echokamer", definition: "falsch geschrieben" })];
  const s = (b) => suche(b, { stapel, karten: mehr, faecher, ordner }).karten.map((k) => k.id);
  assert.deepEqual(s("echokamer"), ["x", "e"], "genaue Treffer zuerst");
  assert.deepEqual(s("echokammer"), ["e", "x"]);
  for (const wort of ["ekhokammer", "echokammmer", "echkammer", "ehcokammer"]) assert.ok(s(wort).includes("e"), wort);
  assert.deepEqual(s("ekhokamer"), ["x"], "zwei Fehler sind zu viel");
  assert.deepEqual(s("Aenderungsrate"), ["g"]);
  assert.deepEqual(s("anderungsrate"), ["g"]);
  assert.deepEqual(s("strasse cafe"), ["e"]);
  assert.deepEqual(s("echokamer steigung"), [], "jedes Wort muss treffen");
  assert.deepEqual(s("1789"), ["j"]);
  assert.deepEqual(s("1798"), [], "Zahlen vertragen keinen Tippfehler");
  assert.deepEqual(s("pk"), [], "kurze Wörter auch nicht");
  assert.deepEqual(suche("lyrick", { stapel, karten: mehr, faecher, ordner }).stapel.map((x) => x.id), ["l"]);
});

test("Gezählt wird in ganzen Wörtern, Nullen fehlen", () => {
  const t = (f, o, s, k) => trefferText({ faecher: Array(f), ordner: Array(o), stapel: Array(s), karten: Array(k) });
  assert.equal(t(0, 0, 0, 1), "1 Karte");
  assert.equal(t(1, 0, 2, 3), "3 Karten, 2 Stapel, 1 Fach");
  assert.equal(t(2, 1, 0, 0), "2 Fächer, 1 Ordner");
});

/* ------------------------------ Stapelseite ---------------------------- */

const der = { id: "a", abschnitte: [{ id: "eins", titel: "Eins" }, { id: "zwei", titel: "Zwei" }] };
const viele = [
  karte("1", "a", { order: 1 }), karte("2", "a", { order: 2, abschnitt: "eins" }), karte("3", "a", { order: 3, abschnitt: "eins", starred: true }),
  karte("4", "a", { order: 4, abschnitt: "zwei", nichtRelevant: true }), karte("5", "a", { order: 5, abschnitt: "zwei" })];
const stand = { "1:td": gesehen(9), "2:td": gesehen(-1), "5:td": gesehen(2) };

test("Eigene Folge mit Überschriften; Abgehaktes steht für sich", () => {
  const f = kartenFolge({ karten: viele, abschnitte: der.abschnitte, zustaende: stand, stapel: der, zeit });
  assert.deepEqual(f.eintraege.map((e) => (e.art === "karte" ? e.karte.id : e.abschnitt.id)), ["1", "eins", "2", "3", "zwei", "5"]);
  assert.deepEqual(f.heraus.map((k) => k.id), ["4"]);
  assert.equal(f.gegliedert, true);
});

test("Schwächste zuerst: fällig, dann ungesehen, dann nach Tagen", () => {
  const f = kartenFolge({ karten: viele, folge: "schwach", zustaende: stand, stapel: der, zeit });
  assert.deepEqual(f.karten.map((k) => k.id), ["2", "3", "5", "1"]);
  assert.equal(kartenTage(viele[2], stand, der, zeit), -1);
  assert.equal(kartenTage({ id: "auf", art: "aufgabe" }, stand, der, zeit), null, "Aufgaben haben keinen Termin");
});

test("Nur Markierte und alphabetisch sind schlichte Listen", () => {
  assert.deepEqual(kartenFolge({ karten: viele, nurMarkierte: true, abschnitte: der.abschnitte, stapel: der }).karten.map((k) => k.id), ["3"]);
  assert.equal(kartenFolge({ karten: viele, folge: "alphabetisch", stapel: der }).gegliedert, false);
});

test("Der Anfang der Liste endet nie auf einer Überschrift", () => {
  const { eintraege } = kartenFolge({ karten: viele, abschnitte: der.abschnitte, stapel: der });
  assert.deepEqual(anfangDavon(eintraege, 1).length, 1);
  assert.deepEqual(anfangDavon(eintraege, 2).map((e) => e.art), ["karte", "abschnitt", "karte"]);
  assert.equal(anfangDavon(eintraege, 9), eintraege);
});

test("Der große Knopf hält, was er sagt", () => {
  /* Darunter steht, woraus die Zahl besteht, sobald neue dabei sind. */
  assert.equal(knopfSatz({ heute: 12, faellig: 8, neu: 4 }), "8 fällig, 4 neu");
  assert.equal(knopfSatz({ heute: 8, faellig: 8, neu: 0 }), "");
  assert.equal(knopfSatz({ heute: 0, faellig: 0, neu: 0, naechste: zeit + TAG }, zeit), "Heute ist hier nichts fällig. Die nächste Karte kommt morgen.");
  assert.deepEqual(abrufKnopf(0), { text: "Noch eine Runde", menge: null });
  assert.deepEqual(abrufKnopf(1), { text: "Eine Karte abrufen", menge: "frei" });
  assert.deepEqual(abrufKnopf(6), { text: "6 Karten abrufen", menge: "frei" });
  assert.deepEqual(abrufKnopf(64), { text: "20 von 64 Karten abrufen", menge: "gross" });
});

test("Gesunken sind nur Linien, die jetzt tiefer hängen", () => {
  const vorher = new Map([["1", 0.24], ["2", 0.5], ["3", 0.4]]);
  assert.deepEqual(gesunken(vorher, [{ id: "1", laenge: 0.6 }, { id: "2", laenge: 0.24 }, { id: "3", laenge: 0.4 }, { id: "4", laenge: 0.9 }]), ["1"]);
  assert.deepEqual(gesunken(null, [{ id: "1", laenge: 1 }]), []);
});

test("Der Finger trifft immer eine Karte", () => {
  assert.deepEqual([-1, 0, 0.5, 1, 7].map((a) => karteBei(a, 5)), [0, 0, 2, 4, 4]);
  assert.equal(karteBei(0.9, 1), 0);
});
