/*
 * Stellt den fertigen Bau aus dist/ auf https://anchor-abi.web.app/ (Regel 313).
 *
 * Läuft nur auf GitHub, im Ablauf „Veröffentlichen“. Das fertige Werkzeug von Firebase will den
 * Schlüssel als Datei haben und schreibt Antworten in ein Protokoll. Hier bleibt er im Speicher,
 * und gesprochen wird unmittelbar mit der Schnittstelle von Firebase Hosting, ohne weitere Pakete.
 *
 * Eine neue Fassung wird erst ganz hochgeladen und dann in einem Zug umgeschaltet. Bricht es
 * vorher ab, bleibt die alte stehen.
 */
import { createHash, createSign } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const DIENST = "https://firebasehosting.googleapis.com/v1beta1/";
const ANMELDUNG = "https://oauth2.googleapis.com/token";
/** So viele Fassungen hebt Firebase auf. Jede zählt gegen die 10 GB Speicher. */
export const FASSUNGEN = 5;
const ZUGLEICH = 8;

/** Der Zugang aus dem Geheimnis. Fehlermeldungen nennen nie seinen Inhalt. */
export function zugangLesen(text) {
  let z = null;
  try { z = JSON.parse(text || ""); } catch { /* unten gemeldet */ }
  if (!z?.client_email || !z?.private_key) throw new Error("Das Geheimnis FIREBASE_SERVICE_ACCOUNT_ANCHOR_ABI fehlt oder ist unvollständig.");
  return { mail: z.client_email, schluessel: z.private_key };
}

/** Der unterschriebene Ausweis, gegen den Google einen Zugang für eine Stunde ausgibt. */
export function ausweis({ mail, schluessel }, jetzt = Date.now()) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const seit = Math.floor(jetzt / 1000);
  const kopf = b64({ alg: "RS256", typ: "JWT" }) + "." + b64({
    iss: mail, scope: "https://www.googleapis.com/auth/firebase", aud: ANMELDUNG, iat: seit, exp: seit + 3600,
  });
  return kopf + "." + createSign("RSA-SHA256").update(kopf).sign(schluessel, "base64url");
}

/** Alle Dateien des Baus als { "/pfad": { inhalt, summe } }, gepackt, ohne Dateien mit Punkt vorn. */
export function dateienLesen(ordner) {
  const liste = {};
  const gehe = (weg) => {
    for (const e of readdirSync(join(ordner, weg), { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue;
      if (e.isDirectory()) { gehe(weg + e.name + "/"); continue; }
      const inhalt = gzipSync(readFileSync(join(ordner, weg + e.name)), { level: 9 });
      liste["/" + weg + e.name] = { inhalt, summe: createHash("sha256").update(inhalt).digest("hex") };
    }
  };
  gehe("");
  if (!liste["/index.html"] || !liste["/sw.js"]) throw new Error("Im Bau fehlt index.html oder sw.js.");
  return liste;
}

/** Die Kopfzeilen aus firebase.json in der Form, die die Schnittstelle verlangt. */
export function einstellung(hosting) {
  return { headers: (hosting.headers || []).map((h) => ({ glob: h.source, headers: Object.fromEntries(h.headers.map((k) => [k.key, k.value])) })) };
}

export async function senden({ zugang, hosting, dateien, holen = fetch, melde = console.log }) {
  const pruefe = async (antwort, was) => {
    if (antwort.ok) return antwort;
    const grund = await antwort.json().catch(() => ({}));
    throw new Error(was + ": " + antwort.status + " " + (grund.error?.message || grund.error_description || ""));
  };
  const anmeldung = await pruefe(await holen(ANMELDUNG, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: ausweis(zugang) }),
  }), "Anmelden");
  const kopf = { Authorization: "Bearer " + (await anmeldung.json()).access_token };
  const ruf = async (was, art, weg, inhalt) => (await pruefe(await holen(DIENST + weg, {
    method: art, headers: { ...kopf, "Content-Type": "application/json" }, body: JSON.stringify(inhalt),
  }), was)).json();

  const seite = "sites/" + hosting.site;
  const { name } = await ruf("Fassung anlegen", "POST", seite + "/versions", { config: einstellung(hosting) });
  const summen = Object.fromEntries(Object.entries(dateien).map(([weg, d]) => [weg, d.summe]));
  const { uploadRequiredHashes: fehlen = [], uploadUrl } = await ruf("Dateien anmelden", "POST", name + ":populateFiles", { files: summen });
  if (fehlen.length && !/^https:\/\/[a-z0-9.-]+\.googleapis\.com\//.test(uploadUrl)) throw new Error("Unerwartete Adresse zum Hochladen.");
  const nachSumme = new Map(Object.values(dateien).map((d) => [d.summe, d.inhalt]));
  const offen = [...fehlen];
  await Promise.all(Array.from({ length: ZUGLEICH }, async () => {
    for (let summe = offen.pop(); summe; summe = offen.pop()) {
      await pruefe(await holen(uploadUrl + "/" + summe, {
        method: "POST", headers: { ...kopf, "Content-Type": "application/octet-stream" }, body: nachSumme.get(summe),
      }), "Datei hochladen");
    }
  }));
  await ruf("Fassung abschließen", "PATCH", name + "?updateMask=status", { status: "FINALIZED" });
  await ruf("Alte Fassungen begrenzen", "PATCH", seite + "/channels/live?updateMask=retainedReleaseCount", { retainedReleaseCount: FASSUNGEN });
  await ruf("Umschalten", "POST", seite + "/releases?versionName=" + encodeURIComponent(name), {});
  melde(Object.keys(dateien).length + " Dateien, davon " + fehlen.length + " neu hochgeladen.");
}

/** Liefert die Adresse wirklich diesen Bau aus? Verglichen wird der Dienst-Arbeiter, er trägt den Stand. */
export async function nachsehen(adresse, erwartet, { holen = fetch, versuche = 12, pause = 5000 } = {}) {
  for (let i = 0; i < versuche; i += 1) {
    const da = await holen(adresse + "sw.js?nachsehen=" + i, { cache: "no-store" }).then((a) => (a.ok ? a.text() : ""), () => "");
    if (da === erwartet) return true;
    await new Promise((f) => setTimeout(f, pause));
  }
  return false;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { hosting } = JSON.parse(readFileSync("firebase.json", "utf8"));
    const adresse = "https://" + hosting.site + ".web.app/";
    await senden({ zugang: zugangLesen(process.env.FIREBASE_ZUGANG), hosting, dateien: dateienLesen(hosting.public) });
    if (!await nachsehen(adresse, readFileSync(join(hosting.public, "sw.js"), "utf8"))) throw new Error(adresse + " liefert die neue Fassung nicht aus.");
    console.log("Online: " + adresse);
  } catch (f) {
    console.log("::error title=anchor-abi.web.app::Nicht veröffentlicht. " + f.message);
    process.exitCode = 1;
  }
}
