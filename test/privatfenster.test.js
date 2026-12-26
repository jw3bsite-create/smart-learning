/* Safari legt im privaten Fenster keine Dateien (Blob) in die Datenbank. Bilder, Ton und Beispiele müssen trotzdem gehen. */
import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import * as db from "../src/core/db.js";
import { beispieldatenAnlegen, beispieldatenVorhanden } from "../src/core/beispiel.js";

const ablage = IDBObjectStore.prototype, wirklich = ablage.put;
const traegtDatei = (r) => r?.blob instanceof Blob;

test("scheitert das Anlegen, bleibt nichts Halbes stehen, und der Grund steht da", async () => {
  ablage.put = function (r) { if (this.name === "cardstates") throw new DOMException("kein Platz", "QuotaExceededError"); return wirklich.call(this, r); };
  try { await assert.rejects(beispieldatenAnlegen(), /kein Platz/); } finally { ablage.put = wirklich; }
  assert.equal(await beispieldatenVorhanden(), false);
  for (const a of ["subjects", "sets", "cards", "media"]) assert.equal((await db.all(a)).length, 0, a);
});

test("ohne Dateien in der Datenbank kommen Beispiele und eigene Bilder als Bytes hinein und als Datei heraus", async () => {
  ablage.put = function (r) { if (traegtDatei(r)) throw new DOMException("BlobURLs are not yet supported", "DataCloneError"); return wirklich.call(this, r); };
  try {
    const z = await beispieldatenAnlegen();
    assert.ok(z.stapel > 0 && z.bilder > 0);
    const bilder = await db.all("media");
    assert.equal(bilder.length, z.bilder);
    assert.ok(bilder.every((b) => traegtDatei(b) && !("roh" in b) && b.blob.type === "image/svg+xml"));
    assert.match(await bilder[0].blob.text(), /^<svg/);
    await db.put("media", { id: "eigenes", blob: new Blob(["abc"], { type: "image/webp" }), type: "image/webp" });
    assert.equal(await (await db.get("media", "eigenes")).blob.text(), "abc");
    assert.equal((await db.lesenMehrere(["media"])).media.filter(traegtDatei).length, z.bilder + 1);
  } finally { ablage.put = wirklich; }
});
