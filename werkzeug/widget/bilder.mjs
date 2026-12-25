/*
 * Schreibt die Bilder für ein späteres Widget (Scriptable) nach werkzeug/widget/bilder/,
 * gezeichnet aus core/fischbild.js und core/strichliste.js. Sie gehören nicht zum Bau der App.
 *
 *   node werkzeug/widget/bilder.mjs      (in der Cloud: BROWSER_PFAD=/opt/pw-browsers/chromium davor)
 *
 * Durchsichtig und in dreifacher Größe. Das Feld ist links etwas breiter als
 * der Fisch, sonst wäre sein Schein abgeschnitten.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { ANKERLISTE, ankerliste, ankerlisteBild } from "../../src/core/strichliste.js";
import { farbenFuer, STANDARD_AUSSEHEN } from "../../src/core/aussehen.js";
import { EINFARBIG_FELD, fisch, fischEinfarbig } from "../../src/core/fischbild.js";

const ZIEL = fileURLToPath(new URL("./bilder/", import.meta.url));
const FELD = [-16, 0, 208, 122];

/** Miene und Licht je Situation, wie in der Vorlage. */
const SITUATIONEN = {
  morgens: { miene: "neugierig", l: 0.75 }, abends: { miene: "muede", l: 0.55 }, nachts: { miene: "schlaeft", l: 0.16 },
  fertig: { miene: "schlaeft", l: 0.22 }, rekord: { miene: "strahlt", l: 1 }, klausur: { miene: "froh", l: 0.75 }, pause: { miene: "froh", l: 0.5 },
};

const browser = await chromium.launch({ executablePath: process.env.BROWSER_PFAD || undefined });
const seite = await browser.newPage({ deviceScaleFactor: 3 });
mkdirSync(ZIEL, { recursive: true });
let summe = 0;

async function schreiben(name, inhalt, feld, breite) {
  const hoehe = Math.round((breite * feld[3]) / feld[2]);
  await seite.setViewportSize({ width: breite, height: hoehe });
  await seite.setContent(`<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="${feld.join(" ")}" width="${breite}" height="${hoehe}">${inhalt}</svg>`);
  const png = await seite.screenshot({ omitBackground: true });
  writeFileSync(ZIEL + name + ".png", png);
  summe += png.length;
}

for (const [name, wie] of Object.entries(SITUATIONEN)) {
  await schreiben(name, fisch(wie), FELD, 180);                                  // mittel und groß
  await schreiben(name + "-klein", fisch({ ...wie, koeder: 1.5 }), FELD, 130);   // klein, mit größerem Anker
}
await schreiben("sperrbildschirm", fischEinfarbig("#fff"), EINFARBIG_FELD.split(" ").map(Number), 46);
/* Strichliste mit Anker, 13 Tage und heute. Der Schein ragt links und oben über die Zeichnung. */
const tage = Array.from({ length: 14 }, (_, i) => i), { akzentText: an, neben: aus } = farbenFuer(STANDARD_AUSSEHEN);
const strichfeld = [-26, -4, Math.ceil(ankerliste(tage).breite) + 30, ANKERLISTE.hoehe + 32];
for (const [name, heute] of [["strichliste-offen", false], ["strichliste-gelernt", true]]) await schreiben(name, ankerlisteBild(tage, heute, { an, aus }), strichfeld, strichfeld[2]);
console.log("geschrieben nach", ZIEL, Math.round(summe / 1024) + " kB");
await browser.close();
