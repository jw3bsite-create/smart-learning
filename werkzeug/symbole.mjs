/*
 * Schreibt die Symbole der App nach public/, gezeichnet aus core/fischbild.js.
 *
 *   npm run symbole      (in der Cloud: BROWSER_PFAD=/opt/pw-browsers/chromium davor)
 *
 *   symbol-512, symbol-192   der Fisch: Startbildschirm, Mitteilungen, Ladebild
 *   symbol-maskable-512      dasselbe mit Rand, Android schneidet rund zu
 *   apple-touch-icon (180)   iPhone und iPad runden selbst
 *   symbol-32, symbol-64     nur der Anker, für den Reiter im Browser
 *   marke-96                 einfarbig und durchsichtig, die Marke neben einer Mitteilung auf Android
 *   symbol.ico               Verknüpfung unter Windows: bis 64 der Anker, darüber der Fisch
 *
 * Leicht runde Ecken haben nur die Bilder, die niemand mehr zuschneidet. Beim iPhone würden
 * durchsichtige Ecken schwarz, Android schneidet das mit Rand selbst zu.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { EINFARBIG_FELD, LOGO_FELD, fischEinfarbig, logoAndroid, logoAnker, logoFisch } from "../src/core/fischbild.js";

const ZIEL = fileURLToPath(new URL("../public/", import.meta.url));
const browser = await chromium.launch(process.env.BROWSER_PFAD ? { executablePath: process.env.BROWSER_PFAD } : { channel: "msedge" });
const seite = await browser.newPage();

const RUND = 1 / 6;            // Anteil der Kante

async function rastern(inhalt, kante, { feld = LOGO_FELD, rund = 0 } = {}) {
  await seite.setViewportSize({ width: kante, height: kante });
  await seite.setContent(`<style>*{margin:0}svg{display:block;border-radius:${kante * rund}px;overflow:hidden}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="${feld}" width="${kante}" height="${kante}">${inhalt}</svg>`);
  return seite.screenshot({ omitBackground: true });
}

/** Mehrere PNG in einer .ico: Kopf, je Bild 16 Byte Verzeichnis, dann die Bilder. */
function ico(bilder) {
  const kopf = Buffer.alloc(6 + 16 * bilder.length);
  kopf.writeUInt16LE(1, 2); kopf.writeUInt16LE(bilder.length, 4);
  let ab = kopf.length;
  bilder.forEach(({ kante, png }, i) => {
    const o = 6 + 16 * i;
    kopf[o] = kopf[o + 1] = kante % 256;                       // 256 steht als 0
    kopf.writeUInt16LE(1, o + 4); kopf.writeUInt16LE(32, o + 6);
    kopf.writeUInt32LE(png.length, o + 8); kopf.writeUInt32LE(ab, o + 12);
    ab += png.length;
  });
  return Buffer.concat([kopf, ...bilder.map((b) => b.png)]);
}

const zeichen = (kante, rund = RUND) => rastern(kante <= 64 ? logoAnker() : logoFisch(), kante, { rund });
const schreiben = (name, daten) => { writeFileSync(join(ZIEL, name), daten); console.log(name, Math.round(daten.length / 1024) + " kB"); };

for (const [name, kante] of [["symbol-512", 512], ["symbol-192", 192], ["symbol-64", 64], ["symbol-32", 32]]) schreiben(name + ".png", await zeichen(kante));
schreiben("apple-touch-icon.png", await zeichen(180, 0));
schreiben("symbol-maskable-512.png", await rastern(logoAndroid(), 512));
schreiben("marke-96.png", await rastern(fischEinfarbig("#fff"), 96, { feld: EINFARBIG_FELD }));
const bilder = [];
for (const kante of [16, 24, 32, 48, 64, 128, 256]) bilder.push({ kante, png: await zeichen(kante) });
schreiben("symbol.ico", ico(bilder));
await browser.close();
