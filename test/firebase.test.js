/* Das Veröffentlichen auf anchor-abi.web.app (Regel 313), gegen eine nachgebaute Schnittstelle. */
import test from "node:test";
import assert from "node:assert/strict";
import { createVerify, generateKeyPairSync } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { FASSUNGEN, ausweis, dateienLesen, einstellung, nachsehen, senden, zugangLesen } from "../werkzeug/firebase-senden.mjs";

const { hosting } = JSON.parse(readFileSync("firebase.json", "utf8"));
const paar = generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
const zugang = { mail: "probe@example.com", schluessel: paar.privateKey };

function bau() {
  const ordner = mkdtempSync(join(tmpdir(), "anchor-bau-"));
  mkdirSync(join(ordner, "assets"));
  for (const [n, t] of [["index.html", "<p>"], ["sw.js", "stand"], [".nojekyll", ""], ["assets/a-12345678.js", "1"]]) writeFileSync(join(ordner, n), t);
  const dateien = dateienLesen(ordner);
  rmSync(ordner, { recursive: true });
  return dateien;
}

/** Eine nachgebaute Schnittstelle: merkt sich die Reihenfolge und scheitert auf Wunsch an einer Stelle. */
function dienst(scheitertBei = null, uploadUrl = "https://upload-firebasehosting.googleapis.com/upload/x") {
  const rufe = [];
  const holen = async (url, { method, body, headers }) => {
    rufe.push({ url, method, body, headers });
    if (scheitertBei && url.includes(scheitertBei)) return Response.json({ error: { message: "abgelehnt" } }, { status: 403 });
    if (url.includes("oauth2")) return Response.json({ access_token: "kurz" });
    if (url.endsWith("/versions")) return Response.json({ name: "sites/anchor-abi/versions/v1" });
    if (url.endsWith(":populateFiles")) return Response.json({ uploadUrl, uploadRequiredHashes: Object.values(JSON.parse(body).files).slice(0, 2) });
    return Response.json({});
  };
  return { rufe, holen };
}

test("Firebase: erst alles hochladen, dann umschalten", async () => {
  const { rufe, holen } = dienst(), dateien = bau();
  await senden({ zugang, hosting, dateien, holen, melde: () => {} });
  const wege = rufe.map((r) => r.url.replace(/^https:\/\/[^/]+\//, ""));
  assert.equal(wege.filter((w) => w.startsWith("upload/x/")).length, 2, "nur Fehlendes wird hochgeladen");
  assert.match(wege.at(-3), /updateMask=status$/);
  assert.match(wege.at(-2), /channels\/live\?updateMask=retainedReleaseCount$/);
  assert.equal(JSON.parse(rufe.at(-2).body).retainedReleaseCount, FASSUNGEN);
  assert.match(wege.at(-1), /^v1beta1\/sites\/anchor-abi\/releases\?versionName=/);
  const hoch = rufe.find((r) => r.url.includes("/upload/x/"));
  const datei = Object.values(dateien).find((d) => hoch.url.endsWith(d.summe));
  assert.ok(gunzipSync(hoch.body).equals(gunzipSync(datei.inhalt)));
});

test("Firebase: scheitert etwas vorher, wird nicht umgeschaltet", async () => {
  for (const stelle of ["oauth2", "/versions", ":populateFiles", "/upload/x/", "updateMask=status", "retainedReleaseCount"]) {
    const { rufe, holen } = dienst(stelle);
    await assert.rejects(senden({ zugang, hosting, dateien: bau(), holen, melde: () => {} }), /403 abgelehnt/, stelle);
    assert.ok(!rufe.some((r) => r.url.includes("/releases?")), stelle);
  }
  const fremd = dienst(null, "https://fremd.invalid/upload");
  await assert.rejects(senden({ zugang, hosting, dateien: bau(), holen: fremd.holen, melde: () => {} }), /Unerwartete Adresse/);
  assert.ok(!fremd.rufe.some((r) => r.url.includes("fremd")), "der Zugang geht nie an eine fremde Adresse");
});

test("Firebase: der Schlüssel steht in keiner Anfrage und keiner Fehlermeldung", async () => {
  const { rufe, holen } = dienst();
  await senden({ zugang, hosting, dateien: bau(), holen, melde: () => {} });
  const kern = paar.privateKey.split("\n")[1];
  assert.ok(!rufe.some((r) => (String(r.body) + JSON.stringify(r.headers)).includes(kern)));
  for (const text of [undefined, "", "GEHEIM kaputt", '{"private_key":"GEHEIM"}']) {
    assert.throws(() => zugangLesen(text), (f) => !f.message.includes("GEHEIM") && /fehlt oder ist unvollständig/.test(f.message));
  }
});

test("Firebase: der Ausweis ist gültig unterschrieben und gilt eine Stunde", () => {
  const [a, b, c] = ausweis(zugang, 1_800_000_000_000).split(".");
  assert.ok(createVerify("RSA-SHA256").update(a + "." + b).verify(paar.publicKey, c, "base64url"));
  const inhalt = JSON.parse(Buffer.from(b, "base64url"));
  assert.equal(inhalt.exp - inhalt.iat, 3600);
});

test("Firebase: Seite und Dienst-Arbeiter werden nicht zwischengespeichert, Dateien mit Prüfsumme lange", () => {
  const regel = Object.fromEntries(einstellung(hosting).headers.map((h) => [h.glob, h.headers["Cache-Control"]]));
  for (const weg of ["/", "/index.html", "/sw.js", "/manifest.webmanifest"]) assert.equal(regel[weg], "no-cache", weg);
  assert.match(regel["/assets/**"], /immutable/);
  assert.ok(!hosting.rewrites && !hosting.redirects, "eine fehlende Datei muss fehlen, sonst käme statt eines Skripts die Startseite");
  assert.ok(!Object.keys(bau()).some((w) => w.includes("/.")));
});

test("Firebase: nachgesehen wird, ob wirklich dieser Bau ausgeliefert wird", async () => {
  let n = 0;
  const holen = async () => new Response(n++ < 2 ? "alt" : "neu");
  assert.equal(await nachsehen("https://x.invalid/", "neu", { holen, pause: 0 }), true);
  assert.equal(await nachsehen("https://x.invalid/", "anders", { holen, pause: 0, versuche: 2 }), false);
});
