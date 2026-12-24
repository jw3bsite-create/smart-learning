import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ankerBild, ansatzWeg } from "../src/core/ankerbild.js";
import { MIENEN, fisch, fischEinfarbig, logoAndroid, logoAnker, logoFisch } from "../src/core/fischbild.js";

const alle = (ordner) => readdirSync(ordner, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? alle(join(ordner, d.name)) : [join(ordner, d.name)]));

test("Den Anker gibt es nur in einer Zeichnung, die alte Form und die alte Angel nirgends mehr", () => {
  const texte = ["src", "werkzeug", "public"].flatMap(alle).filter((d) => /\.(jsx?|mjs|css|html|svg)$/.test(d)).map((d) => [d, readFileSync(d, "utf8")]);
  assert.deepEqual(texte.filter(([, t]) => t.includes("-6.8 16 -4 18.6")).map(([d]) => d), [join("src", "core", "ankerbild.js")]);
  for (const alt of ["5.7V19", "9.2h6.8", "M94 41C90 16", "M96 42C92 8"]) assert.deepEqual(texte.filter(([, t]) => t.includes(alt)).map(([d]) => d), [], alt);
});

test("Die Angel endet senkrecht mitten auf der Ringoberkante, in der Farbe des Ankers, hell wie dunkel", () => {
  for (const miene of MIENEN) for (const l of [0.05, 0.3, 1]) {
    const bild = fisch({ l, miene });
    const farbe = /class="koeder"><g transform="translate\(36 36\)[^>]*stroke="(#\w+)"/.exec(bild)[1];
    assert.match(bild, new RegExp(`<stop offset="1" stop-color="${farbe}"/></linearGradient>`));
    const punkte = /<path d="M([^"]*)Z" fill="url\(#\w+r\)"/.exec(bild)[1].split("L").map((p) => p.split(" ").map(Number));
    const [a, b] = [punkte[36], punkte[37]];                      // die beiden Ecken der Spitze
    assert.deepEqual([(a[0] + b[0]) / 2, a[1], b[1]], [36, 36.4, 36.4]);
  }
});

test("Der Ansatz beginnt so breit wie der Faden und endet auf dem Ring", () => {
  const d = ansatzWeg(1, 2, 1.3);
  assert.match(d, /^M-0\.65 -4\.6C/);
  assert.match(d, /0\.3H1\.283C.*0\.65 -4\.6Z$/);
});

test("Jedes Zeichen der App trägt denselben Anker", () => {
  const form = ankerBild(0, 0, 1, "#fff").match(/<path d="([^"]+)"/)[1];
  for (const bild of [fisch(), logoFisch(), logoAndroid(), logoAnker(), fischEinfarbig()]) assert.ok(bild.includes(form));
});
