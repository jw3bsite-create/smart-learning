/*
 * Wächter gegen Daten im öffentlichen Repo (Regel 154, 4.12.2026).
 *
 * Das Projekt ist öffentlich. Am 4.12.2026 lag dort seit September eine
 * Sicherung der ganzen Cloud-Datenbank. Diese Prüfung liest jede Datei, die
 * Git verfolgt, und schlägt an, sobald etwas hineinkommt, das wie eine
 * Sicherung, eine echte E-Mail-Adresse oder ein Schlüssel aussieht. Sie läuft
 * mit `npm test`, also vor jedem Commit und im Auftrag „Veröffentlichen“.
 *
 * Ohne Git (etwa aus einem ZIP) wird sie übersprungen.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

function dateien() {
  try {
    return execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
  } catch {
    return null;
  }
}

/* Dateien, die nie ins Repo gehören: Sicherungen, Datenbanken, Umgebungen. */
const VERBOTENE_NAMEN = [
  /\.(backup|dump|sqlite3?|db)(\.gz)?$/i,
  /\.sql\.gz$/i,
  /(^|\/)\.env(\.|$)/,
  /(^|\/)anchor-sicherung[^/]*\.json$/i,
  /(^|\/)smart-learning-[^/]*\.json$/i,
  /(^|\/)Supabase\//,
  /(^|\/)Stapeldateien\//,
];

/* Adressen, die als Beispiel oder Absender erlaubt sind. */
const ERLAUBTE_DOMAINS = /^(x\.de|example\.(com|org|de|net)|anthropic\.com|users\.noreply\.github\.com)$/i;

const SCHLUESSEL = [
  { name: "JSON Web Token", muster: /eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/ },
  { name: "privater Schlüssel", muster: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "API-Schlüssel (sk-…)", muster: /\bsk-(proj-|ant-)?[A-Za-z0-9_-]{24,}/ },
  { name: "GitHub-Zugang", muster: /\bgh[pousr]_[A-Za-z0-9]{30,}/ },
  { name: "Supabase-Geheimschlüssel", muster: /\bsb_secret_[A-Za-z0-9_-]{16,}/ },
];

const istText = (puffer) => !puffer.subarray(0, 8000).includes(0);

const liste = dateien();

test("Repo: keine Sicherungen, Datenbanken oder Umgebungsdateien", { skip: !liste && "kein Git" }, () => {
  const treffer = liste.filter((d) => VERBOTENE_NAMEN.some((m) => m.test(d)));
  assert.deepEqual(treffer, [], "Diese Dateien gehören nicht ins öffentliche Repo");
});

test("Repo: keine echten E-Mail-Adressen und keine Schlüssel", { skip: !liste && "kein Git" }, () => {
  const funde = [];
  for (const d of liste) {
    if (d === "package-lock.json" || d.startsWith("test/daten/")) continue;
    let puffer;
    try { puffer = readFileSync(d); } catch { continue; }
    if (!istText(puffer)) continue;
    const text = puffer.toString("utf8");
    for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g)) {
      const domain = m[1];
      if (!/[A-Za-z]/.test(domain.split(".")[0])) continue;      // „…@18-43-02.backup.gz“ ist ein Dateiname
      if (!ERLAUBTE_DOMAINS.test(domain)) funde.push(d + ": Adresse " + m[0]);
    }
    for (const s of SCHLUESSEL) if (s.muster.test(text)) funde.push(d + ": " + s.name);
  }
  assert.deepEqual(funde, []);
});

test("Wächter erkennt, wofür er da ist", () => {
  assert.ok(VERBOTENE_NAMEN.some((m) => m.test("Supabase/db_cluster-09-09-2026@18-43-02.backup.gz")));
  assert.ok(VERBOTENE_NAMEN.some((m) => m.test("anchor-sicherung-2026-12-04.json")));
  assert.ok(VERBOTENE_NAMEN.some((m) => m.test(".env.local")));
  assert.ok(!VERBOTENE_NAMEN.some((m) => m.test("src/core/sicherung.js")));
  // Zur Laufzeit zusammengesetzt, sonst fände der Wächter es in dieser Datei.
  const token = ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9", "x".repeat(30), "y".repeat(30)].join(".");
  assert.ok(SCHLUESSEL[0].muster.test(token));
  assert.ok(!SCHLUESSEL[0].muster.test("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc-_.def"));
  assert.ok(!ERLAUBTE_DOMAINS.test("gmail.com"));
});
