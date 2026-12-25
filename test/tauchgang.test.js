import { AKZENTE } from "../src/core/aussehen.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACHT, BREITE, HALT, WASSER, wasserRollen, HINTEN, amEnde, aufwachen, auslauf, fahrtDauer, feinheit, feld, istNacht, passen, tauchText, tauchbild, tiefe, tiere, wachAb } from "../src/core/tauchgang.js";
import { kontrast } from "../src/core/farben.js";
import { tageKurz } from "../src/core/rundenende.js";

/* Dieselbe Streuung wie in der Vorlage: wenige sehr feste, viele lockere. */
const misch = (n) => ((n * 9301 + 49297) % 233280) / 233280;
const runde = (n) => Array.from({ length: n }, (_, i) => karte(i, Math.max(1, Math.round(Math.exp(misch(i * 7 + n) ** 2 * 3.7)))));
const karte = (i, neu, mehr = {}) => ({ schluessel: "k" + i, alt: 0, neu, tiefer: neu > 0, haelt: true, gezaehlt: true, wann: tageKurz(neu), ...mehr });
const steigt = (reihe) => reihe.every((y, i) => !i || y >= reihe[i - 1]);

test("Tiefe und Dauer wie in der Vorlage, auch weit unten höchstens 2,15 Sekunden", () => {
  assert.equal(tiefe(0), 70);
  assert.equal(Math.round(tiefe(58)), 682);
  assert.deepEqual([0, 100, 485, 1200].map(fahrtDauer), [1150, 1340, 2071.5, 2150]);
  const bild = tauchbild([12, 4, 58, 31, 1].map((t, i) => karte(i, t)));
  assert.deepEqual(bild.linien.map((l) => l.x), [52, 99, 146, 193, 240]);
  assert.equal(Math.round(bild.ziel), 486);
  assert.equal(tauchbild([karte(0, 0)]).ziel, 0);
});

test("Bis fünf Karten in der Reihenfolge der Runde, alle beschriftet, auch bei langen Texten", () => {
  for (const tage of [[3], [1, 2], [0, 9, 4], [1, 3, 1, 4, 2], [12, 4, 58, 31, 1], [0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [40, 41, 42, 43, 44]]) {
    const alle = tage.map((t, i) => karte(i, t, t ? {} : { wann: "heute noch" })), bild = tauchbild(alle);
    assert.deepEqual(bild.linien.map((l) => l.schluessel), alle.map((l) => l.schluessel));
    /* Was denselben Text auf derselben Höhe trüge, darf wegfallen, wenn es sonst zu eng wird. */
    for (const l of bild.linien) assert.ok(bild.texte.some((t) => t.text === l.text && t.von.y === l.y), tage.join());
    assert.equal(bild.beste.tage, Math.max(...tage));
  }
  assert.equal(tauchbild([1, 3, 1, 4, 2].map((t, i) => karte(i, t))).texte.length, 5);
  assert.equal(tauchbild(Array.from({ length: 5 }, (_, i) => karte(i, 0, { wann: "heute noch" }))).texte.length, 1);
  const schnell = tauchbild([5, 9, 3, 2, 8].map((t, i) => karte(i, t, i % 2 ? { gezaehlt: false, wann: "nicht gezählt" } : {})));
  assert.equal(schnell.texte.length, 5);
});

test("Ab sechs Karten hängt die festeste in der Mitte und alles läuft auf sie zu", () => {
  for (const n of [6, 20, 50, 120, 300]) {
    const { linien, beste } = tauchbild(runde(n)), i = linien.indexOf(beste), y = linien.map((l) => l.y);
    assert.ok(Math.abs(i - (linien.length - 1) / 2) <= 0.5, "Mitte bei " + n);
    assert.ok(steigt(y.slice(0, i + 1)) && steigt(y.slice(i).reverse()), "spitz bei " + n);
    assert.equal(beste.tage, Math.max(...runde(n).map((l) => l.neu)));
  }
});

test("Passen nicht alle nebeneinander, bleibt eine gleichmäßige Auswahl mit der festesten", () => {
  assert.equal(tauchbild(runde(50)).linien.length, 50);
  for (const n of [120, 300]) {
    const alle = runde(n), { linien } = tauchbild(alle);
    assert.equal(linien.length, passen(BREITE));
    assert.equal(new Set(linien.map((l) => l.schluessel)).size, linien.length);
    const mittel = (r) => r.reduce((s, l) => s + (l.tage ?? l.neu), 0) / r.length;
    assert.ok(Math.abs(mittel(linien) - mittel(alle)) < mittel(alle) * 0.25);
  }
  const { linien } = tauchbild(runde(300));
  for (let i = 1; i < linien.length; i += 1) assert.ok(linien[i].x - linien[i - 1].x > 4);
});

test("Linien und Punkte werden ab elf und ab einunddreißig feiner", () => {
  assert.deepEqual([5, 10, 11, 30, 31, 120].map((n) => feinheit(n).strich), [1.6, 1.6, 1.2, 1.2, 1, 1]);
});

test("Viele Karten: höchstens fünf Zahlen, keine doppelt, alle außen und im Feld", () => {
  for (const n of [6, 11, 20, 31, 50, 120, 300]) for (const breite of [BREITE, 460]) for (const schrift of [1, 1.12]) {
    const { texte, beste } = tauchbild(runde(n), { breite, schrift });
    assert.ok(texte.length > 1 && texte.length <= 5, n + ": " + texte.length);
    assert.equal(new Set(texte.map((t) => t.text)).size, texte.length);
    for (const t of texte.filter((x) => x.von !== beste)) assert.equal(t.an, t.x < beste.x ? "end" : "start");
    for (const t of texte) assert.ok(t.x > 30 && t.x < breite - 30);
  }
  const gleich = tauchbild(Array.from({ length: 40 }, (_, i) => karte(i, 1)));
  assert.deepEqual(gleich.texte.map((t) => t.text), ["1 Tag"]);
});

test("Was heute noch einmal kommt, hängt ganz oben und heißt nie „0 Tage“", () => {
  const bild = tauchbild([karte(0, 0, { wann: undefined }), karte(1, -1, { wann: "noch neu" }), karte(2, 6)]);
  assert.deepEqual(bild.linien.slice(0, 2).map((l) => l.y), [70, 70]);
  assert.ok(!bild.texte.some((t) => /^0 |-1/.test(t.text)));
});

test("Den Anker trägt eine Karte, die zählt, und nichts hängt tiefer", () => {
  for (const n of [3, 12]) {
    const alle = [karte("x", 60, { gezaehlt: false, wann: "nicht gezählt" }), ...Array.from({ length: n - 1 }, (_, i) => karte(i, i + 1))];
    const { beste, linien } = tauchbild(alle);
    assert.equal(beste.schluessel, "k" + (n - 2));
    assert.equal(Math.max(...linien.map((l) => l.y)), beste.y);
  }
  assert.equal(tauchbild([karte(0, 4, { gezaehlt: false, wann: "nicht gezählt" })]).texte[0].text, "nicht gezählt");
});

test("Ohne Karten hängt der Anker allein da, ohne Zahl und ohne Fahrt", () => {
  const { linien, texte, ziel, beste } = tauchbild([]);
  assert.deepEqual([linien.length, texte.length, ziel, beste.x, beste.y], [1, 0, 0, 146, HALT]);
});

/* Bildschirme mit der Zeile, in der der Text beginnt, wie in der gebauten App gemessen, und einem längeren Text. */
const SCHIRME = [[360, 780, 376], [375, 667, 304], [390, 844, 481], [390, 844, 420], [430, 932, 569], [430, 932, 500], [1440, 900, 487], [1920, 1080, 640], [1024, 768, 380]];
const TIEF = [0, 1, 2, 3, 6, 12, 19, 30, 55], FLACH = [0, 0, 1, 2, 3];
const lagen = () => SCHIRME.flatMap(([breite, hoehe, textOben]) => [TIEF, FLACH, [0], [15], [300, 1]].flatMap((tage, art) => [1, 2, 3, 5, 20, 50, 120].map((n) => {
  const f = feld({ breite, hoehe, textOben }), oben = (breite < 600 ? 100 : 70) / f.f;
  const alle = Array.from({ length: n }, (_, i) => { const t = tage[Math.floor(misch(i * 13 + n * 3 + art) * tage.length)]; return karte(i, t, t ? {} : { wann: "10 Min." }); });
  const bild = tauchbild(alle, { ...f, oben });
  return { wo: [breite, hoehe, textOben, "Art " + art, n + " Karten"].join(), f, oben, bild, da: tiere(bild, { ...f, oben }), boden: (textOben - 70) / f.f };
})));
/* Wo ein Tier steht, wenn die Fahrt zu Ende ist, samt dem Raum, in dem es treibt. */
const amZiel = (t, ziel) => ({ von: t.x + Math.min(0, t.dx), bis: t.x + t.breite + Math.max(0, t.dx), oben: t.y + Math.min(0, t.dy) - ziel * HINTEN, unten: t.y + t.hoehe + Math.max(0, t.dy) - ziel * HINTEN });
const trifft = (a, b) => a.von < b.bis && b.von < a.bis && a.oben < b.unten && b.oben < a.unten;
const zahl = (t, ziel) => { const b = t.text.length * 6.4, von = t.an === "start" ? t.x : t.an === "end" ? t.x - b : t.x - b / 2; return { von, bis: von + b, oben: t.y - ziel - 9, unten: t.y - ziel + 2 }; };

test("Am Ziel steht jedes Tier frei: nicht im dunklen Rand, nicht hinter Meldung, Zahl, Anker, „···“ oder Linie, nicht auf der Bahn des Fisches", () => {
  let da = 0, alle = 0;
  for (const { wo, f, oben, bild, da: tier, boden } of lagen()) for (const t of tier) {
    alle += 1;
    if (!t.da) continue;
    const k = amZiel(t, bild.ziel), m = wo + " " + t.art + " " + JSON.stringify(k), mitte = f.breite / 2;
    if (k.unten < 0) continue;
    da += 1;
    assert.ok(k.oben >= 0 && k.unten <= boden, "im Rand: " + m);
    assert.ok(k.von >= -f.luft && k.bis <= f.breite + f.luft, "seitlich: " + m);
    assert.ok(!trifft(k, { von: mitte - 122, bis: mitte + 122, oben: f.halt + 66, unten: f.halt + 126 }), "Bahn des Fisches: " + m);
    assert.ok(!trifft(k, { von: bild.beste.x - 18, bis: bild.beste.x + 18, oben: f.halt, unten: f.halt + 45 }), "Anker: " + m);
    for (const x of bild.texte) assert.ok(!trifft(k, zahl(x, bild.ziel)), "hinter „" + x.text + "“: " + m);
    assert.ok(!trifft(k, { von: f.breite + f.luft - 50 / f.f, bis: 1e4, oben: oben - 36 / f.f, unten: oben - 10 / f.f }), "···: " + m);
    for (const l of bild.linien) assert.ok(l.x < t.x || l.x > t.x + t.breite || l.y < t.y, "Linie: " + m);
    for (const u of tier) if (u !== t && u.da) assert.ok(!trifft(k, amZiel(u, bild.ziel)), "aufeinander: " + m);
  }
  assert.ok(da > alle * 0.4, "kaum noch Tiere zu sehen: " + da + " von " + alle);
});

test("Der Fisch bleibt über der Meldung, und Zahlen liegen nie unter „···“", () => {
  for (const { wo, f, oben, bild, boden } of lagen()) {
    assert.ok(f.halt + 72 + 55.6 <= boden, "der Fisch streift die Meldung: " + wo);
    for (const x of bild.texte) assert.ok(!trifft(zahl(x, bild.ziel), { von: f.breite + f.luft - 56 / f.f, bis: 1e4, oben: oben - 48 / f.f, unten: oben }), "„" + x.text + "“ unter „···“: " + wo);
  }
});

test("Ohne Karten ist auch Platz für Tiere", () => {
  const f = feld({ breite: 390, hoehe: 844, textOben: 481 });
  assert.ok(tiere(tauchbild([], f), f).filter((t) => t.da).length >= 2);
});

test("Am Handy wächst das Bild mit der Breite, am PC mit der Höhe; ist unten viel Text, hält die Fahrt früher", () => {
  assert.deepEqual(feld({ breite: 292, hoehe: 590, textOben: 410 }), { f: 1, breite: 292, links: 0, luft: 0, halt: 196, boden: 340 });
  assert.equal(feld({ breite: 390, hoehe: 844, textOben: 560 }).f, 390 / 292);
  const pc = feld({ breite: 1440, hoehe: 900, textOben: 560 });
  assert.equal(pc.breite, 460);
  assert.ok(pc.links > 300 && Math.abs(pc.links * 2 + pc.breite * pc.f - 1440) < 0.01);
  assert.ok(feld({ breite: 360, hoehe: 640, textOben: 320 }).halt < 100);
  const eng = feld({ breite: 360, hoehe: 640, textOben: 220 });
  assert.ok(eng.f < 0.9 && eng.halt >= 58 && eng.breite > 400);
  assert.equal(feld({ breite: 360, hoehe: 640, textOben: 220, textZuerst: 400 }).f, 360 / 292);
});

test("Der Fisch zieht eine geschlossene Acht und wendet an beiden Enden", () => {
  assert.ok(Math.abs(ACHT[0].x - ACHT[96].x) < 1e-9 && Math.abs(ACHT[0].y - ACHT[96].y) < 1e-9);
  assert.ok(ACHT[24].wende === 1 && ACHT[72].wende === -1);
  for (const s of ACHT) assert.ok(s.x + 146 >= 20 && s.x + 146 + 80 <= 272);
});

test("Nachts schläft er bis zwei Drittel der Fahrt, blinzelt einmal und ist bei der Ankunft wach", () => {
  assert.deepEqual([21, 22, 3, 5, 6, 12].map((h) => istNacht(new Date(2026, 11, 24, h, 30))), [false, true, true, true, false, false]);
  for (const ms of [1150, 1600, 2150]) assert.ok(wachAb(ms) + 620 <= ms + 120);
  assert.equal(wachAb(2150), 2150 * 0.66);
  const soll = { licht: 0.9, miene: "strahlt" }, lid = [0, 217, 322, 600].map((t) => aufwachen(t, soll).lid);
  assert.equal(aufwachen(-1, soll).miene, "schlaeft");
  assert.ok(lid[0] > lid[1] && lid[1] < lid[2] && lid[2] > lid[3]);
  assert.deepEqual(aufwachen(620, soll), { licht: 0.9, miene: "strahlt", lid: 0 });
  assert.ok(aufwachen(-1, { licht: 0.2, miene: "froh" }).licht > 0.1, "sonst spränge die Farbe des Ankers");
  assert.equal(aufwachen(-1, { licht: 0.05, miene: "froh" }).licht, 0.05);
});

test("Losgelassen gleitet es aus, steht genau und nie jenseits der Enden", () => {
  const weit = auslauf(300, -1, 500);
  assert.ok(weit.orte.at(-1) < 150 && weit.orte.at(-1) > 0);
  assert.ok(Math.abs(weit.orte[1] - weit.orte[0]) < 18);
  assert.equal(auslauf(100, -4, 500).orte.at(-1), 0);
  assert.equal(auslauf(400, 4, 500).orte.at(-1), 500);
  assert.ok(Math.max(...auslauf(400, 4, 500).orte) < 560);
  assert.equal(auslauf(-30, 0, 500).orte.at(-1), 0);
  assert.equal(auslauf(0, 2, 0).orte.at(-1), 0);
  assert.deepEqual([amEnde(20, 500), amEnde(500, 500)], [20, 500]);
  assert.ok(amEnde(-100, 500) > -60 && amEnde(700, 500) < 620);
});

test("Schrift und Knopf bleiben auf dem Wasser lesbar, bei Tag und Nacht", () => {
  for (const akzentfarbe of Object.keys(AKZENTE)) for (const akzentRegler of [-10, 0, 10]) {
    const w = wasserRollen({ akzentfarbe, akzentRegler, helligkeit: "hell" });
    for (const grund of [WASSER.grund, w["--flaeche"]]) assert.ok(kontrast(w["--akzent-text"], grund) >= 4.5, akzentfarbe + " auf " + grund);
    for (const grund of [...WASSER.tag, ...WASSER.nacht, WASSER.grund, w["--flaeche"]]) for (const farbe of [w["--text"], w["--neben"], WASSER.schrift]) assert.ok(kontrast(farbe, grund) >= 4.5, farbe + " auf " + grund);
    assert.ok(kontrast(w["--auf-akzent"], w["--akzent"]) >= 4.5, akzentfarbe);
  }
});

test("Der Satz fasst zusammen und sagt danach kurz, was noch wartet", () => {
  const n = (k, neu, mehr) => Array.from({ length: k }, (_, i) => karte(i + "." + neu, neu, mehr)), satz = (...a) => tauchText(...a).satz;
  assert.equal(satz([...n(9, 30), ...n(41, 3)]), "50 Karten, 9 halten länger als zwei Wochen.");
  assert.equal(satz([...n(1, 30), ...n(4, 3)], { offen: 3 }), "Fünf Karten, eine hält länger als zwei Wochen. Drei sind heute noch dran.");
  assert.equal(satz(n(5, 30)), "Fünf Karten, alle halten länger als zwei Wochen.");
  assert.equal(satz(n(5, 3), { morgen: 1 }), "Fünf Karten sitzen fester als vorher. Morgen wartet eine.");
  assert.equal(satz([...n(3, 3), ...n(2, 0)]), "Fünf Karten, drei sitzen fester als vorher.");
  assert.equal(satz(n(20, 0)), "20 Karten abgerufen, bald kommen sie wieder.");
  assert.equal(satz(n(1, 58)), "Eine Karte hält jetzt 58 Tage.");
  assert.equal(satz(n(1, 1)), "Eine Karte hält jetzt einen Tag.");
  assert.equal(satz(n(1, 0)), "Eine Karte, sie kommt heute noch einmal.");
  assert.equal(tauchText(n(5, 3)).titel, "Genug für heute.");
});

test("Gelobt wird nur, was zählt", () => {
  const schnell = (k) => Array.from({ length: k }, (_, i) => karte(i, 9, { gezaehlt: false, wann: "nicht gezählt" }));
  assert.deepEqual(tauchText(schnell(2), { offen: 2 }), { titel: "Zu schnell.", satz: "Von den zwei Karten zählt keine. Zwei sind heute noch dran." });
  assert.equal(tauchText(schnell(1)).satz, "Die Karte zählt so nicht.");
  assert.equal(tauchText([...schnell(3), karte("a", 2), karte("b", 2)]).satz, "Zwei Karten sitzen fester als vorher.");
  assert.deepEqual(tauchText(schnell(5), { uebung: true, offen: 3 }), { titel: "Geschafft.", satz: "Fünf Karten geübt. Deine Termine bleiben, wie sie sind." });
  assert.deepEqual(tauchText([], { morgen: 4, uebung: true }), { titel: "Runde zu Ende.", satz: "Beantwortet hast du darin nichts. Morgen warten vier." });
});

test("Jede weitere Runde am Tag: kein „Genug für heute.“, und nicht, was heute noch dran ist", () => {
  const vier = [karte("a", 30), karte("b", 30), karte("c", 3), karte("d", 3)], schnell = [karte("a", 9, { gezaehlt: false })];
  assert.deepEqual(tauchText(vier, { offen: 7, morgen: 3, weitere: true }), { titel: null, satz: "Vier Karten, zwei halten länger als zwei Wochen." });
  assert.equal(tauchText(vier, { morgen: 3, weitere: true }).satz, "Vier Karten, zwei halten länger als zwei Wochen. Morgen warten drei.");
  assert.deepEqual(tauchText(schnell, { offen: 7, weitere: true }), { titel: "Zu schnell.", satz: "Die Karte zählt so nicht." });
});

test("Was oben liegt, verdeckt keinen Punkt", () => {
  const frei = tauchbild([karte(0, 0), karte(1, 5)]), eng = tauchbild([karte(0, 0), karte(1, 5)], { oben: 81 });
  assert.equal(eng.linien[0].y, 93);
  assert.ok(Math.abs(eng.beste.y - frei.beste.y - 23) < 0.02);
  assert.equal(tauchbild([karte(0, 0)], { oben: 40 }).linien[0].y, 70);
});

test("Knöpfe im Wasser tragen den gewählten Akzent, auch bei heller Farbwahl den für dunklen Grund", () => {
  assert.equal(wasserRollen({})["--akzent"], "#a8f0d8");
  assert.equal(wasserRollen({ helligkeit: "hell" })["--akzent"], "#a8f0d8");
  const andere = Object.keys(AKZENTE).find((k) => k !== "mint");
  assert.equal(wasserRollen({ akzentfarbe: andere })["--akzent"], AKZENTE[andere].werte[0]);
});

test("Der Probelauf aus dem Papierkorb hat seinen eigenen Satz und lobt nicht", () => {
  const soll = { titel: "Probe zu Ende.", satz: "Gespeichert wurde nichts. Deine Termine bleiben, wie sie sind." };
  assert.deepEqual(tauchText([karte("a", 30), karte("b", 2)], { probe: true, offen: 9, morgen: 3 }), soll);
  assert.deepEqual(tauchText([], { probe: true, uebung: true }), soll);
});
