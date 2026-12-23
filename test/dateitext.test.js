/*
 * Lernmaterial aus Dateien (core/dateitext.js). Die Office-Dateien werden
 * hier selbst gebaut: ein ZIP mit dem nötigen XML, gepackt wie von Word.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { deflateRawSync, crc32 } from "node:zlib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  textAusDatei, zipVerzeichnis, zipText, wordBausteine, folienBausteine, tabellenBausteine,
  markdownBausteine, htmlBausteine, pdfBausteine, ausBausteinen, entschluesseln, stapelNameAus,
  wegVorschlagen,
} from "../src/core/dateitext.js";
import { zerlege, rateTrenner } from "../src/core/importer.js";
import { inHaeppchen } from "../src/core/generator.js";

pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(
  new URL("../node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).pathname
).href;

/* Ein kleines ZIP, wie es Office schreibt (gepackt, mit zentralem Verzeichnis). */
function zip(dateien, { packen = true } = {}) {
  const teile = [], verzeichnis = [];
  let versatz = 0;
  for (const [name, inhalt] of Object.entries(dateien)) {
    const roh = Buffer.from(inhalt, "utf8");
    const daten = packen ? deflateRawSync(roh) : roh;
    const n = Buffer.from(name, "utf8");
    const kopf = Buffer.alloc(30);
    kopf.writeUInt32LE(0x04034b50, 0); kopf.writeUInt16LE(20, 4); kopf.writeUInt16LE(0x0800, 6);
    kopf.writeUInt16LE(packen ? 8 : 0, 8); kopf.writeUInt32LE(crc32(roh), 14);
    kopf.writeUInt32LE(daten.length, 18); kopf.writeUInt32LE(roh.length, 22); kopf.writeUInt16LE(n.length, 26);
    teile.push(kopf, n, daten);
    const z = Buffer.alloc(46);
    z.writeUInt32LE(0x02014b50, 0); z.writeUInt16LE(20, 4); z.writeUInt16LE(20, 6); z.writeUInt16LE(0x0800, 8);
    z.writeUInt16LE(packen ? 8 : 0, 10); z.writeUInt32LE(crc32(roh), 16);
    z.writeUInt32LE(daten.length, 20); z.writeUInt32LE(roh.length, 24); z.writeUInt16LE(n.length, 28);
    z.writeUInt32LE(versatz, 42);
    verzeichnis.push(z, n);
    versatz += 30 + n.length + daten.length;
  }
  const vz = Buffer.concat(verzeichnis);
  const ende = Buffer.alloc(22);
  ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(Object.keys(dateien).length, 8);
  ende.writeUInt16LE(Object.keys(dateien).length, 10); ende.writeUInt32LE(vz.length, 12); ende.writeUInt32LE(versatz, 16);
  return new Uint8Array(Buffer.concat([...teile, vz, ende]));
}

const datei = (bytes, name) => ({ name, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
const textDatei = (s, name) => datei(new Uint8Array(Buffer.from(s, "utf8")), name);

const W = (innen) => `<?xml version="1.0"?><w:document xmlns:w="x"><w:body>${innen}<w:sectPr/></w:body></w:document>`;
const wp = (text, stil = "", extra = "") =>
  `<w:p w:rsidR="00A1"><w:pPr>${stil ? `<w:pStyle w:val="${stil}"/>` : ""}${extra}<w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr>`
  + `<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
const wtr = (...zellen) => `<w:tr>${zellen.map((z) => `<w:tc><w:tcPr/>${wp(z)}</w:tc>`).join("")}</w:tr>`;

test("ZIP: Verzeichnis lesen, gepackt und ungepackt entpacken", async () => {
  for (const packen of [true, false]) {
    const b = zip({ "a.txt": "Hallo Ärger", "ordner/b.xml": "<x/>" }, { packen });
    const v = zipVerzeichnis(b);
    assert.deepEqual([...v.keys()], ["a.txt", "ordner/b.xml"]);
    assert.equal(await zipText(b, v, "a.txt"), "Hallo Ärger");
    assert.equal(await zipText(b, v, "fehlt.xml"), null);
  }
  assert.throws(() => zipVerzeichnis(new Uint8Array(40)), /ZIP/);
});

test("Zeichen: benannte und gezählte Entitäten", () => {
  assert.equal(entschluesseln("a &amp; b &lt;c&gt; &#228;&#x00FC; &quot;"), "a & b <c> äü \"");
  assert.equal(entschluesseln("&unbekannt;"), "&unbekannt;");
});

test("Word: Überschriften, Listen, Tabellen, Tabulatoren der Formatierung bleiben draußen", async () => {
  const xml = W(
    wp("Zellbiologie", "Titel")
    + wp("Die Zelle", "berschrift1")
    + wp("Die Zelle ist die kleinste Einheit des Lebens.")
    + wp("Zellkern", "", "<w:numPr><w:ilvl w:val=\"0\"/></w:numPr>")
    + wp("Mitochondrien", "ListParagraph")
    + `<w:tbl><w:tblPr/>${wtr("Ribosom", "Proteinsynthese")}${wtr("Lysosom", "Verdauung")}</w:tbl>`
    + wp("Photosynthese", "Heading2")
    + `<w:p><w:r><w:t>6 CO</w:t></w:r><w:r><w:t>2 + Licht</w:t></w:r><w:r><w:tab/><w:t>&amp; mehr</w:t></w:r></w:p>`
    + "<w:p/>",
  );
  const b = wordBausteine(xml);
  assert.deepEqual(b.filter((x) => x.art === "titel").map((x) => [x.stufe, x.text]),
    [[0, "Zellbiologie"], [1, "Die Zelle"], [2, "Photosynthese"]]);
  assert.deepEqual(b.filter((x) => x.punkt).map((x) => x.text), ["Zellkern", "Mitochondrien"]);
  assert.deepEqual(b.filter((x) => x.art === "zeile").map((x) => x.zellen), [["Ribosom", "Proteinsynthese"], ["Lysosom", "Verdauung"]]);
  assert.ok(b.some((x) => x.text === "6 CO2 + Licht\t& mehr"));

  const e = await textAusDatei(datei(zip({ "[Content_Types].xml": "<Types/>", "word/document.xml": xml }), "Zelle.docx"));
  assert.equal(e.art, "docx");
  assert.equal(e.artName, "Word");
  assert.match(e.text, /Ribosom\tProteinsynthese\nLysosom\tVerdauung/);
  assert.match(e.text, /• Zellkern\n• Mitochondrien/);
  // Leerzeile zwischen Absätzen: Daran schneidet inHaeppchen.
  assert.match(e.text, /Die Zelle\n\nDie Zelle ist/);
  assert.deepEqual(e.abschnitte.map((a) => a.titel), ["Die Zelle", "Photosynthese"]);
  assert.match(e.abschnitte[0].text, /kleinste Einheit/);
  assert.match(e.abschnitte[0].text, /Ribosom – Proteinsynthese/);
  assert.ok(inHaeppchen(e.text, 60).length > 1);
});

test("PowerPoint: Folientitel als Überschrift, Text darunter, Fußzeile und Nummer nicht", async () => {
  const folie = (titel, ...punkte) => `<p:sld><p:cSld><p:spTree>`
    + (titel ? `<p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>${titel}</a:t></a:r></a:p></p:txBody></p:sp>` : "")
    + `<p:sp><p:nvSpPr><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr><p:txBody>${punkte.map((p) => `<a:p><a:pPr lvl="0"/><a:r><a:t>${p}</a:t></a:r></a:p>`).join("")}</p:txBody></p:sp>`
    + `<p:sp><p:nvSpPr><p:nvPr><p:ph type="sldNum"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:fld><a:t>7</a:t></a:fld></a:p></p:txBody></p:sp>`
    + `<p:sp><p:nvSpPr><p:nvPr/></p:nvSpPr><p:txBody><a:p><a:pPr><a:buNone/></a:pPr><a:r><a:t>Freier Text</a:t></a:r><a:br/><a:r><a:t>zweite Zeile</a:t></a:r></a:p></p:txBody></p:sp>`
    + `</p:spTree></p:cSld></p:sld>`;
  const b = folienBausteine(folie("Gewaltenteilung", "Legislative", "Exekutive"), 1);
  assert.deepEqual(b[0], { art: "titel", stufe: 1, text: "Gewaltenteilung" });
  assert.deepEqual(b.filter((x) => x.punkt).map((x) => x.text), ["Legislative", "Exekutive"]);
  assert.ok(!b.some((x) => x.text === "7"));
  assert.ok(b.some((x) => x.text === "Freier Text zweite Zeile" && !x.punkt));

  const e = await textAusDatei(datei(zip({
    "ppt/presentation.xml": "<p:presentation/>",
    "ppt/slides/slide10.xml": folie("Zehn", "später"),
    "ppt/slides/slide2.xml": folie(null, "ohne Titel"),
    "ppt/slides/slide1.xml": folie("Eins", "zuerst"),
  }), "Vortrag.pptx"));
  assert.equal(e.art, "pptx");
  assert.equal(e.seiten, 3);
  assert.deepEqual(e.abschnitte.map((a) => a.titel), ["Eins", "Folie 2", "Zehn"]);
});

test("Excel: Zeilen mit Tabulator, gemeinsame Texte, Lücken in Spalten", async () => {
  const blatt = `<worksheet><sheetData>`
    + `<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>`
    + `<row r="2"><c r="A2" t="inlineStr"><is><t>la mesa</t></is></c><c r="C2"><v>3</v></c></row>`
    + `</sheetData></worksheet>`;
  const gemeinsam = ["el perro", "der Hund"];
  assert.deepEqual(tabellenBausteine(blatt, gemeinsam).map((z) => z.zellen), [["el perro", "der Hund"], ["la mesa", "", "3"]]);
  const e = await textAusDatei(datei(zip({
    "xl/workbook.xml": "<workbook/>",
    "xl/sharedStrings.xml": `<sst><si><t>el perro</t></si><si><r><t>der </t></r><r><t>Hund</t></r></si></sst>`,
    "xl/worksheets/sheet1.xml": blatt,
  }), "Vokabeln.xlsx"));
  assert.equal(e.art, "xlsx");
  const paare = zerlege(e.text, { spalte: rateTrenner(e.text) }).paare;
  assert.deepEqual(paare[0], { term: "el perro", definition: "der Hund" });
});

test("OpenDocument-Text: Überschrift, Liste, Tabelle", async () => {
  const xml = `<office:document-content><office:body><office:text>`
    + `<text:h text:outline-level="2">Kant</text:h>`
    + `<text:p text:style-name="P1">Der kategorische<text:s/>Imperativ<text:note><text:note-body><text:p>Fußnote</text:p></text:note-body></text:note>.</text:p>`
    + `<text:list><text:list-item><text:p>Pflicht</text:p></text:list-item></text:list>`
    + `<table:table><table:table-row><table:table-cell><text:p>a priori</text:p></table:table-cell><table:table-cell><text:p>vor der Erfahrung</text:p></table:table-cell></table:table-row></table:table>`
    + `</office:text></office:body></office:document-content>`;
  const e = await textAusDatei(datei(zip({ mimetype: "application/vnd.oasis.opendocument.text", "content.xml": xml }, { packen: false }), "Kant.odt"));
  assert.equal(e.art, "odt");
  assert.match(e.text, /^Kant\n\nDer kategorische Imperativ\.\n\n• Pflicht\n\na priori\tvor der Erfahrung$/);
  assert.equal(e.abschnitte[0].titel, "Kant");
});

test("Markdown und Text: Überschriften, Listen, Tabellen; eine Vokabelliste bleibt Zeile für Zeile", async () => {
  const b = markdownBausteine("# Titel\n\nErster Satz\nzweite Zeile\n\n- Punkt eins\n* Punkt zwei\n\n| A | B |\n|---|---|\n| x | y |");
  assert.deepEqual(b.map((x) => x.art), ["titel", "absatz", "absatz", "absatz", "zeile", "zeile"]);
  assert.equal(b[1].text, "Erster Satz\nzweite Zeile");
  assert.deepEqual(b[5].zellen, ["x", "y"]);

  const liste = await textAusDatei(textDatei("Haus - maison\r\nBaum - arbre\r\n- Strich - tiret\n", "liste.txt"));
  assert.equal(liste.art, "text");
  assert.equal(liste.text, "Haus - maison\nBaum - arbre\n- Strich - tiret");

  const md = await textAusDatei(textDatei("## Satz des Pythagoras\n\n$a^2 + b^2 = c^2$\n", "notizen.md"));
  assert.equal(md.art, "markdown");
  assert.deepEqual(md.abschnitte, [{ titel: "Satz des Pythagoras", stufe: 2, text: "$a^2 + b^2 = c^2$" }]);
});

test("Text in alter Windows-Kodierung wird richtig gelesen", async () => {
  const ansi = new Uint8Array([0x47, 0x72, 0xfc, 0xdf, 0x65]);   // „Grüße“ in Windows-1252
  const e = await textAusDatei(datei(ansi, "alt.txt"));
  assert.equal(e.text, "Grüße");
});

test("Webseite: Überschriften, Absätze, Tabellen, keine Skripte", () => {
  const b = htmlBausteine(`<html><head><title>x</title><style>p{}</style></head><body>
    <h2>Die <b>Zelle</b></h2><p>Ein Satz&nbsp;hier.</p><script>alert(1)</script>
    <ul><li>eins</li><li>zwei</li></ul>
    <table><tr><td>Herz</td><td>Pumpe</td></tr><tr><th>Lunge</th><th>Atmung</th></tr></table></body></html>`);
  const { text, abschnitte } = ausBausteinen(b);
  assert.doesNotMatch(text, /alert|p\{\}/);
  assert.match(text, /^Die Zelle\n\nEin Satz hier\.\n\n• eins\n• zwei\n\nHerz\tPumpe\nLunge\tAtmung$/);
  assert.equal(abschnitte[0].titel, "Die Zelle");
});

test("PDF-Zeilen: große Schrift wird Überschrift, Spalten werden Tabellenzeilen, Abstand trennt Absätze", () => {
  const z = (seite, y, h, ...teile) => ({ seite, y, h, teile: teile.map((text, i) => ({ text, x: i * 200, ende: i * 200 + 50 })) });
  const b = pdfBausteine([
    z(1, 50, 18, "Die Zelle"),
    z(1, 80, 10, "Die Zelle ist die kleinste"),
    z(1, 92, 10, "Einheit des Lebens."),
    z(1, 130, 10, "• Zellkern"),
    z(1, 160, 10, "Ribosom", "Proteinsynthese"),
    z(1, 800, 10, "3"),
    z(2, 50, 10, "Neue Seite, neuer Absatz."),
  ]);
  assert.deepEqual(b.map((x) => x.art), ["titel", "absatz", "absatz", "zeile", "absatz"]);
  assert.equal(b[1].text, "Die Zelle ist die kleinste\nEinheit des Lebens.");
  assert.equal(b[2].punkt, true);
  const { abschnitte } = ausBausteinen(b);
  assert.equal(abschnitte[0].text.split("\n")[0], "Die Zelle ist die kleinste Einheit des Lebens.");
});

test("PDF: eine echte Datei liefert Text mit Tabulatoren", async () => {
  const bytes = new Uint8Array(readFileSync(new URL("./daten/quizlet-tabelle.pdf", import.meta.url)));
  const e = await textAusDatei(datei(bytes, "tabelle.pdf"), { pdfjs });
  assert.equal(e.art, "pdf");
  assert.ok(e.seiten >= 1);
  assert.ok(zerlege(e.text, { spalte: "tab" }).paare.length >= 5);
});

test("Erkennt Stapeldateien, alte Office-Dateien, Apple-Dateien und leere PDFs nicht als Lernmaterial", async () => {
  const stapel = await textAusDatei(textDatei(JSON.stringify({ format: "anchor-stapel", karten: [] }), "s.json"));
  assert.equal(stapel.art, "stapeldatei");
  assert.ok(stapel.roh.includes("anchor-stapel"));
  const json = await textAusDatei(textDatei("{\"a\": 1}", "x.json"));
  assert.equal(json.art, "text");

  const alt = await textAusDatei(datei(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0, 0]), "alt.doc"));
  assert.equal(alt.art, "alt");
  assert.match(alt.hinweis, /docx/);

  const apple = await textAusDatei(datei(zip({ "Index/Document.iwa": "x" }), "Notiz.pages"));
  assert.equal(apple.art, "apple");
  assert.match(apple.hinweis, /als Word/);

  const leer = await textAusDatei(datei(zip({ "word/document.xml": W("<w:p/>") }), "leer.docx"));
  assert.match(leer.hinweis, /Aus einem Foto/);
});

test("Name des Stapels aus dem Dateinamen", () => {
  assert.equal(stapelNameAus("Bio_Zelle Kapitel 3.docx"), "Bio Zelle Kapitel 3");
  assert.equal(stapelNameAus(""), "Neuer Stapel");
  assert.equal(stapelNameAus("Skript.v2.pdf"), "Skript.v2");
});

test("Vorgeschlagene Lesart: Liste, Überschriften oder Sprachmodell", () => {
  assert.equal(wegVorschlagen(20, 22, 3), "liste");        // Vokabeltabelle
  assert.equal(wegVorschlagen(4, 40, 5), "abschnitte");    // Skript mit ein paar Doppelpunkten
  assert.equal(wegVorschlagen(4, 40, 0), "liste");
  assert.equal(wegVorschlagen(0, 30, 1), "abschnitte");
  assert.equal(wegVorschlagen(0, 30, 0), "ki");            // reiner Fließtext
});
