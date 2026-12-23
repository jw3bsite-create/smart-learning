/* Alles Eingelesene gilt als feindlich: zu groß, zu tief, nie zu Ende. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { ENTPACKT_MAX, FELD_MAX, KARTEN_MAX, ZuGross, begrenztLesen, dateiPruefen, fehlerSatz, paareBegrenzen } from "../src/core/grenzen.js";
import { elemente, elementeErsetzen, innen, kopfVon, ohneKommentare } from "../src/core/auszeichnung.js";
import { folienBausteine, htmlBausteine, odfBausteine, tabellenBausteine, wordBausteine, zipText } from "../src/core/dateitext.js";
import { bplistLesen } from "../src/core/quizletdatei.js";
import { listeLesen, gelesenSatz } from "../src/core/einlesen.js";
import { stapeldateiLesen } from "../src/core/stapeldatei.js";

/* Vorher brauchten solche Eingaben Minuten; ein Vielfaches des Nötigen bleibt Luft. */
const schnell = (was, tun) => {
  const t = performance.now();
  tun();
  const ms = performance.now() - t;
  assert.ok(ms < 1500, was + " brauchte " + Math.round(ms) + " ms");
};

test("Elemente: verschachtelt, leer, ohne Ende, groß und klein", () => {
  assert.deepEqual(elemente("<a>1</a><b/><a x='2'>3</a><A>4</a >", "a", "b"), ["<a>1</a>", "<b/>", "<a x='2'>3</a>", "<A>4</a >"]);
  assert.deepEqual(elemente("<ab>1</ab><a>2</a><a>3", "a"), ["<a>2</a>"]);
  assert.equal(innen("<a x>1<b>2</b></a>"), "1<b>2</b>");
  assert.equal(kopfVon("<a x>1</a>"), "<a x>");
  assert.equal(elementeErsetzen("eins<s>weg</s>zwei<s>nie zu", ["s"]), "einszwei<s>nie zu");
  assert.equal(ohneKommentare("a<!-- b -->c<!-- d"), "ac<!-- d");
});

test("Lauter Anfänge ohne Ende halten nichts an", () => {
  const n = 200_000;
  schnell("Word ohne Ende", () => wordBausteine("<w:body>" + "<w:p>".repeat(n)));
  schnell("Word ohne Klammer", () => wordBausteine("<w:body>" + "<w:p ".repeat(n) + "</w:p>"));
  schnell("Word, Zeile voller Zellen", () => wordBausteine("<w:body><w:tr>" + "<w:tc>".repeat(n) + "</w:tr>"));
  schnell("Folie", () => folienBausteine("<p:sp>" + "<a:p>".repeat(n) + "</p:sp>" + "<p:sp>".repeat(n), 1));
  schnell("Tabelle", () => tabellenBausteine("<row>" + "<c>".repeat(n) + "</row>" + "<row>".repeat(n)));
  schnell("OpenDocument", () => odfBausteine("<office:body>" + "<text:note>".repeat(n) + "<text:p>".repeat(n)));
  schnell("Webseite", () => htmlBausteine("<script>".repeat(n) + "<!--".repeat(n) + "<h1>".repeat(n) + "<b ".repeat(n)));
});

test("Eine Zelle weit rechts legt keine Tausende leere an", () => {
  const [zeile] = tabellenBausteine('<row><c r="A1"><v>1</v></c><c r="XFD1"><v>2</v></c></row>');
  assert.deepEqual(zeile.zellen, ["1"]);
});

test("Ein Archiv darf sich nicht beliebig aufblähen", async () => {
  const gepackt = deflateRawSync(Buffer.alloc(4 * 1024 * 1024));
  const kopf = Buffer.alloc(30); kopf.writeUInt32LE(0x04034b50, 0);
  const bytes = new Uint8Array(Buffer.concat([kopf, gepackt]));
  const verzeichnis = new Map([["a", { methode: 8, gepackt: gepackt.length, versatz: 0 }]]);
  assert.equal((await zipText(bytes, verzeichnis, "a")).length, 4 * 1024 * 1024);
  assert.equal(verzeichnis.rest, ENTPACKT_MAX - 4 * 1024 * 1024, "der Rest zählt für alle zusammen");
  verzeichnis.rest = 1024 * 1024;
  await assert.rejects(zipText(bytes, verzeichnis, "a"), ZuGross);
  await assert.rejects(begrenztLesen(new Blob(["12345"]).stream(), 4), ZuGross);
});

test("Zu große Dateien: ein Satz, der sagt, was los ist", () => {
  assert.throws(() => dateiPruefen({ size: 60 * 1024 * 1024 }), /größer als 50 MB/);
  assert.equal(dateiPruefen({ size: 10 }).size, 10);
  assert.equal(fehlerSatz(new Error("intern"), "Sonst."), "Sonst.");
});

test("Webarchiv: eine Liste, die sich selbst vervielfacht, wird abgebrochen", () => {
  /* 40 Listen, jede zeigt zweimal auf die nächste: ausgeschrieben 2^40. */
  const objekte = Array.from({ length: 40 }, (_, i) => (i < 39 ? [0xA2, i + 1, i + 1] : [0x09]));
  const kopf = [...Buffer.from("bplist00")];
  const versaetze = []; const koerper = [];
  for (const o of objekte) { versaetze.push(kopf.length + koerper.length); koerper.push(...o); }
  const ende = new Array(32).fill(0);
  ende[6] = 1; ende[7] = 1; ende[15] = objekte.length; ende[31] = kopf.length + koerper.length;
  const b = new Uint8Array([...kopf, ...koerper, ...versaetze, ...ende]);
  schnell("Webarchiv", () => assert.throws(() => bplistLesen(b)));
});

test("Zu viele Karten: die Liste sagt es, die Stapeldatei lehnt ab", () => {
  const zeilen = Array.from({ length: KARTEN_MAX + 5 }, (_, i) => "Frage " + i + "\tAntwort " + i).join("\n");
  const g = listeLesen(zeilen);
  assert.equal(g.paare.length, KARTEN_MAX);
  assert.match(gelesenSatz(g), /mehr als 5000/);
  assert.match(stapeldateiLesen(zeilen).fehler[0], /Mehr als 5000/);
  assert.match(stapeldateiLesen(JSON.stringify({ karten: new Array(KARTEN_MAX + 1).fill({ vorderseite: "a", rueckseite: "b" }) })).fehler[0], /Mehr als 5000/);
});

test("Überlange Felder werden gekürzt, kurze bleiben dieselben", () => {
  const kurz = [{ term: "a", definition: "b" }];
  assert.equal(paareBegrenzen(kurz), kurz);
  assert.equal(paareBegrenzen([{ term: "a".repeat(FELD_MAX * 2), definition: "" }])[0].term.length, FELD_MAX);
  const { stapel, hinweise } = stapeldateiLesen(JSON.stringify({ karten: [{ vorderseite: "a", rueckseite: "b".repeat(FELD_MAX + 9) }] }));
  assert.equal(stapel.karten[0].definition.length, FELD_MAX);
  assert.match(hinweise[0], /gekürzt/);
});
