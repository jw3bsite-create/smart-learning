/* Zufällige Folgen auf zwei und drei Geräten (hilfen/dauerlauf.mjs), hier die kurze Fassung mit festen Saaten. */
import test from "node:test";
import { mitGeraeten } from "./hilfen/geraete.mjs";
import { folge } from "./hilfen/dauerlauf.mjs";

for (const [von, laenge] of [[1, 12], [101, 25]])
  test("Dauerlauf mit " + laenge + " Schritten: Nichts verschwindet, nichts steht doppelt, alle Geräte enden gleich", { concurrency: true }, () =>
    mitGeraeten(async ({ cloud, handy, pc, geraet }) => {
      const geraete = [handy, pc, await geraet()];
      for (let saat = von; saat < von + 30; saat++) await folge({ cloud, geraete, saat, laenge });
    }));
