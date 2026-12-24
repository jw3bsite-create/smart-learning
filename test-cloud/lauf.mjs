/*
 * Prüft wolke.sql an einem echten, leeren Postgres: Konto B versucht, an alles
 * von Konto A zu kommen, dazu die Grenzen, der zweite Faktor und das erneute
 * Ausführen über einer älteren Fassung.
 *
 *   npm run test:cloud
 *
 * Gestartet wird ein eigener, flüchtiger Server ohne Netzanschluss; ein
 * vorhandenes Postgres bleibt unberührt. Gibt es keines (am eigenen Rechner die
 * Regel), wird übersprungen. Auf GitHub läuft es vor jedem Veröffentlichen.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, chownSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const hier = fileURLToPath(new URL(".", import.meta.url));
const WURZEL = "/usr/lib/postgresql";
const fassungen = existsSync(WURZEL) ? readdirSync(WURZEL).filter((v) => existsSync(join(WURZEL, v, "bin/initdb"))) : [];
if (!fassungen.length) {
  console.log("Kein Postgres gefunden, die Prüfung der Cloud wird übersprungen.");
  process.exit(process.env.CI ? 1 : 0);
}
const bin = join(WURZEL, fassungen.sort((a, b) => b - a)[0], "bin");
const ordner = mkdtempSync(join(tmpdir(), "anchor-pg-"));

/* Postgres weigert sich, als root zu laufen; dann übernimmt der Nutzer „postgres“. */
let wer = {};
if (process.getuid() === 0) {
  const zahl = (was) => Number(spawnSync("id", [was, "postgres"], { encoding: "utf8" }).stdout);
  wer = { uid: zahl("-u"), gid: zahl("-g") };
  chownSync(ordner, wer.uid, wer.gid);
}
const los = (name, ...rest) => {
  const e = spawnSync(join(bin, name), rest, { encoding: "utf8", cwd: ordner, ...wer, stdio: ["ignore", "ignore", "pipe"] });
  if (e.status !== 0) throw new Error(name + ": " + e.stderr);
};
const daten = join(ordner, "d");

/** Mehrere Befehle in einer Sitzung → { zeilen, fehler } */
function psql(db, text, { abbrechen = false } = {}) {
  const e = spawnSync(join(bin, "psql"), ["-h", ordner, "-U", "postgres", "-d", db, "-qAtX", "-v", "ON_ERROR_STOP=" + (abbrechen ? 1 : 0)],
    { input: text, encoding: "utf8", cwd: ordner, maxBuffer: 1 << 28 });
  return { zeilen: e.stdout.split("\n").filter(Boolean), fehler: e.stderr.split("\n").filter((z) => /ERROR/.test(z)).join("\n") };
}

const A = "aaaaaaaa-0000-0000-0000-000000000001", B = "bbbbbbbb-0000-0000-0000-000000000002", C = "cccccccc-0000-0000-0000-000000000003";
const HASH_A = "encode(extensions.digest(repeat('g', 40), 'sha256'), 'hex')";
/** Als angemeldetes Konto; `aal2`: mit zweitem Faktor. */
const als = (konto, aal = "aal1") => "set request.jwt.claims = '" + JSON.stringify({ sub: konto, role: "authenticated", aal }) + "'; set role authenticated;\n";
const FREMD = "reset request.jwt.claims; set role anon;\n";

let gut = 0;
const schlecht = [];
const pruefe = (name, stimmt, was = "") => {
  if (stimmt) { gut += 1; console.log("  ✔ " + name); } else { schlecht.push(name); console.log("  ✘ " + name + (was ? "\n      " + was : "")); }
};
const db = "anchor";
const eins = (wer_, sql) => { const e = psql(db, wer_ + sql); return e.fehler ? "FEHLER " + e.fehler : e.zeilen.join("|"); };
const gleich = (name, wer_, sql, soll) => { const ist = eins(wer_, sql); pruefe(name, ist === String(soll), "erwartet " + soll + ", war " + ist); };
const abgewiesen = (name, wer_, sql, muster = /permission denied|row-level security|violates|ANCHOR_/) => {
  const ist = eins(wer_, sql); pruefe(name, ist.startsWith("FEHLER") && muster.test(ist), "wurde nicht abgewiesen: " + ist.slice(0, 200));
};
const zeile = (id, mehr = {}) => JSON.stringify({ id, art: "karte", daten: { term: "x" }, updated_at: 5, ...mehr });
const schreibe = (...z) => "select public.karteikasten_schreiben('[" + z.join(",") + "]');";

try {
  los("initdb", "-D", daten, "-A", "trust", "-U", "postgres", "-E", "UTF8", "--locale=C.UTF-8");
  los("pg_ctl", "-D", daten, "-o", "-k " + ordner + " -c listen_addresses= -c fsync=off", "-l", join(ordner, "log"), "-w", "start");
  psql("postgres", "create database " + db);
  const vorbild = readFileSync(join(hier, "vorbild.sql"), "utf8"), wolke = readFileSync(join(hier, "..", "wolke.sql"), "utf8");

  console.log("\n== Einrichten ==");
  let e = psql(db, vorbild, { abbrechen: true });
  pruefe("der Nachbau von Supabase steht", !e.fehler, e.fehler);
  e = psql(db, wolke, { abbrechen: true });
  pruefe("wolke.sql läuft an einem leeren Projekt durch", !e.fehler, e.fehler);
  psql(db, `insert into auth.users(id, email) values ('${A}', 'a@example.org');
    insert into public.anchor_einladung(email) values ('b@example.org'), ('c@example.org');
    insert into auth.users(id, email) values ('${B}', 'b@example.org'), ('${C}', 'c@example.org');`);
  gleich("das erste Konto verwaltet", "", "select string_agg(user_id::text, ',') from public.anchor_verwalter", A);

  console.log("\n== Konto A legt alles an ==");
  gleich("Karten", als(A), schreibe(zeile("k1"), zeile("k2")), 2);
  for (const [name, sql] of [
    ["Push-Zugang", `insert into public.anchor_push_zugang(oeffentlich, geheimnis_hash) values ('o', ${HASH_A})`],
    ["Push-Gerät", `insert into public.anchor_push_abo(endpoint, abo) values ('https://fcm.googleapis.com/a', '{"endpoint":"https://fcm.googleapis.com/a"}')`],
    ["Lage", `insert into public.anchor_lage(plan) select jsonb_build_object(to_char(now() at time zone 'Europe/Berlin' - interval '4 hours', 'YYYY-MM-DD'), 7)`],
    ["Kurzbefehl", `insert into public.anchor_kurzbefehl(schluessel_hash) values (${HASH_A})`],
    ["Bild", `insert into storage.objects(bucket_id, name, metadata) values ('bilder', '${A}/bild', '{"size": 100}')`],
    ["Sicherung im Unterordner", `insert into storage.objects(bucket_id, name) values ('bilder', '${A}/sicherungen/2026-12-23.json')`],
  ]) gleich(name, als(A), sql, "");
  gleich("A sieht das Eigene", als(A), "select (select count(*) from public.karteikasten) || '-' || (select count(*) from public.anchor_push_zugang) || '-' || (select count(*) from public.anchor_push_abo) || '-' || (select count(*) from public.anchor_lage) || '-' || (select count(*) from public.anchor_kurzbefehl) || '-' || (select count(*) from storage.objects)", "2-1-1-1-1-2");
  gleich("Schreiben wie die App es tut (vorhandene Zeile ersetzen)", als(A), "insert into public.anchor_lage(user_id, plan) values ('" + A + "', '{}') on conflict (user_id) do update set plan = public.anchor_lage.plan", "");

  /* Jede Tabelle im Schema muss hier vorkommen: Kommt eine neue dazu, fällt die Prüfung auf. */
  const OFFEN = ["karteikasten", "anchor_push_zugang", "anchor_push_abo", "anchor_lage", "anchor_kurzbefehl"];
  const ZU = ["anchor_verwalter", "anchor_einladung", "anchor_verbrauch"];
  console.log("\n== Konto B und Fremde gegen Konto A ==");
  gleich("jede Tabelle ist hier geprüft", "", "select string_agg(tablename, ',' order by tablename) from pg_tables where schemaname = 'public'", [...OFFEN, ...ZU].sort().join(","));
  gleich("jede Tabelle hat Zeilenschutz", "", "select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity", 0);
  for (const t of OFFEN) {
    gleich(t + ": B sieht nichts von A", als(B), "select count(*) from public." + t, 0);
    gleich(t + ": B ändert nichts von A", als(B), "with x as (update public." + t + " set user_id = user_id returning 1) select count(*) from x", 0);
    abgewiesen(t + ": B kann A nichts unterschieben", als(B), "update public." + t + " set user_id = '" + A + "'; insert into public." + t + "(user_id) values ('" + A + "')", /row-level security|null value|violates/);
    abgewiesen(t + ": ohne Anmeldung kein Lesen", FREMD, "select count(*) from public." + t);
    abgewiesen(t + ": niemand leert sie", als(B), "truncate public." + t);
  }
  abgewiesen("B legt keine Karte bei A an", als(B), `insert into public.karteikasten(user_id, id, art, updated_at) values ('${A}', 'x', 'karte', 1)`, /row-level security/);
  abgewiesen("Karten löscht die App nie, auch nicht die eigenen", als(A), "delete from public.karteikasten", /permission denied/);
  gleich("B löscht kein Gerät von A", als(B), "with x as (delete from public.anchor_push_abo returning 1) select count(*) from x", 0);
  for (const t of ZU) {
    abgewiesen(t + ": für die App ganz zu", als(B), "select * from public." + t, /permission denied/);
    abgewiesen(t + ": auch zum Schreiben", als(B), "insert into public." + t + " default values", /permission denied/);
  }
  gleich("Bilder: B sieht nichts", als(B), "select count(*) from storage.objects", 0);
  gleich("Bilder: B löscht nichts", als(B), "with x as (delete from storage.objects returning 1) select count(*) from x", 0);
  gleich("Bilder: B benennt nichts um", als(B), "with x as (update storage.objects set name = 'x' returning 1) select count(*) from x", 0);
  abgewiesen("Bilder: B legt nichts bei A ab", als(B), `insert into storage.objects(bucket_id, name) values ('bilder', '${A}/fremd')`);
  abgewiesen("Bilder: B schiebt nichts zu A", als(B), `insert into storage.objects(bucket_id, name) values ('bilder', '${B}/eigen'); update storage.objects set name = '${A}/geschoben'`);
  abgewiesen("Bilder: kein anderer Eimer", als(B), `insert into storage.objects(bucket_id, name) values ('fremd', '${B}/x')`);
  abgewiesen("Bilder: nicht beliebig tief", als(B), `insert into storage.objects(bucket_id, name) values ('bilder', '${B}/a/b/c')`);
  gleich("Bilder: ohne Anmeldung nichts", FREMD, "select count(*) from storage.objects", 0);

  console.log("\n== Funktionen ==");
  const FUER = { /* wer darf aufrufen: a = angemeldet, f = fremd */
    karteikasten_schreiben: "a", anchor_push_auftraege: "f", anchor_push_vermerken: "f", anchor_heute: "af", anchor_faktor_ok: "a",
    anchor_speicher_frei: "a", anchor_fassung: "a", anchor_bin_verwalter: "a", anchor_einladen: "a", anchor_einladung_entfernen: "a",
    anchor_einladungen: "a", anchor_konto_loeschen: "a", karteikasten_stempeln: "", anchor_anmeldung_pruefen: "", anchor_erster_verwalter: "",
    anchor_verbrauch_buchen: "", anchor_verbrauch_neu: "", anchor_verbrauch_anders: "", anchor_verbrauch_weg: "", anchor_push_abo_aufraeumen: "", anchor_grenze: "" };
  gleich("jede Funktion ist hier geprüft und hat genau die nötigen Rechte", "", `select string_agg(p.proname || '=' || (case when has_function_privilege('authenticated', p.oid, 'execute') then 'a' else '' end)
      || (case when has_function_privilege('anon', p.oid, 'execute') then 'f' else '' end), ',' order by p.proname collate "C") from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`,
    Object.keys(FUER).sort().map((n) => n + "=" + FUER[n]).join(","));
  gleich("jede Funktion hat einen festen Suchpfad", "", "select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and not coalesce(array_to_string(p.proconfig, ','), '') like '%search_path=%'", 0);
  gleich("Push: mit falschem Geheimnis nichts", FREMD, "select count(*) from public.anchor_push_auftraege(repeat('x', 40))", 0);
  gleich("Push: mit leerem Geheimnis nichts", FREMD, "select count(*) from public.anchor_push_auftraege('')", 0);
  gleich("Push: mit dem richtigen Geheimnis das Gerät", FREMD, "select endpoint from public.anchor_push_auftraege(repeat('g', 40))", "https://fcm.googleapis.com/a");
  gleich("Push: vermerken ohne Geheimnis ändert nichts", FREMD, "select public.anchor_push_vermerken(repeat('x', 40), 'https://fcm.googleapis.com/a', 'x', true); reset role; select count(*) from public.anchor_push_abo", 1);
  gleich("Kurzbefehl: mit falschem Schlüssel nichts", FREMD, "select coalesce(public.anchor_heute(repeat('x', 40))::text, 'nichts')", "nichts");
  gleich("Kurzbefehl: mit dem richtigen nur Zahl und Satz", FREMD, "select public.anchor_heute(repeat('g', 40)) ->> 'text'", "Heute sind 7 Karten fällig.");
  gleich("B verwaltet nicht", als(B), "select public.anchor_bin_verwalter()", "f");
  for (const f of ["anchor_einladen('d@example.org')", "anchor_einladung_entfernen('c@example.org')", "anchor_einladungen()"])
    abgewiesen("B darf nicht: " + f, als(B), "select public." + f, /ANCHOR_KEIN_VERWALTER/);
  abgewiesen("ohne Einladung kein Konto", "", "insert into auth.users(email) values ('fremd@example.org')", /ANCHOR_NICHT_EINGELADEN/);
  abgewiesen("auch kein namenloses", "", "insert into auth.users(email) values (null)", /ANCHOR_NICHT_EINGELADEN/);
  abgewiesen("der letzte Verwalter löscht sich nicht", als(A), "select public.anchor_konto_loeschen()", /ANCHOR_LETZTER_VERWALTER/);
  abgewiesen("B bekommt nicht dasselbe Geheimnis wie A", als(B), `insert into public.anchor_push_zugang(oeffentlich, geheimnis_hash) values ('o', ${HASH_A})`, /unique/);

  console.log("\n== Grenzen ==");
  abgewiesen("eine Zeile mit 5 MB", als(B), "insert into public.karteikasten(user_id, id, art, daten, updated_at) values ('" + B + "', 'g', 'karte', jsonb_build_object('t', repeat('x', 5000000)), 1)", /karteikasten_groesse/);
  abgewiesen("eine Kennung mit 1000 Zeichen", als(B), schreibe(zeile("z".repeat(1000))), /karteikasten_form/);
  abgewiesen("eine Art mit Sonderzeichen", als(B), schreibe(zeile("a", { art: "x'; drop" .replace("'", "") })), /karteikasten_form/);
  abgewiesen("Daten, die kein Objekt sind", als(B), schreibe(zeile("a", { daten: "text" })), /karteikasten_form/);
  abgewiesen("6000 Zeilen auf einmal", als(B), "select public.karteikasten_schreiben((select jsonb_agg(jsonb_build_object('id', i, 'art', 'karte', 'updated_at', 1)) from generate_series(1, 6000) i))", /ANCHOR_ZU_VIEL_AUF_EINMAL/);
  gleich("eine Uhrzeit weit in der Zukunft wird gestutzt", als(B), schreibe(zeile("zukunft", { updated_at: 9e15 })) + " select updated_at < extract(epoch from now()) * 1000 + 86500000 from public.karteikasten where id = 'zukunft'", "1|t");
  gleich("Älteres überschreibt nichts", als(B), schreibe(zeile("zukunft", { updated_at: 7 })), 0);
  for (const [name, adresse] of [["mit Zahlen", "http://169.254.169.254/latest"], ["ohne https", "http://fcm.googleapis.com/a"], ["im eigenen Netz", "https://localhost/a"], ["mit IP", "https://10.0.0.1/a"], ["mit Anmeldung", "https://fcm.googleapis.com@10.0.0.1/a"]])
    abgewiesen("Push-Adresse " + name, als(B), `insert into public.anchor_push_abo(endpoint, abo) values ('${adresse}', '{"endpoint":"${adresse}"}')`, /anchor_push_abo_form/);
  abgewiesen("Push-Adresse anders als im Abonnement", als(B), `insert into public.anchor_push_abo(endpoint, abo) values ('https://fcm.googleapis.com/a', '{"endpoint":"http://10.0.0.1/"}')`, /anchor_push_abo_form/);
  gleich("höchstens zwanzig Geräte, die ältesten weichen", als(B), `insert into public.anchor_push_abo(endpoint, abo, geaendert) select e, jsonb_build_object('endpoint', e), now() + i * interval '1 minute' from (select i, 'https://fcm.googleapis.com/' || i as e from generate_series(1, 25) i) x;
    select count(*) || '-' || count(*) filter (where endpoint ~ '/[1-5]$') from public.anchor_push_abo`, "20-0");
  const klein = "create or replace function public.anchor_grenze(was text) returns bigint language sql immutable set search_path = '' as $$ select case was when 'zeilen' then 5 when 'bytes' then 2000 when 'dateien' then 3 else 1000 end::bigint $$;";
  psql(db, klein);
  gleich("bis zur Grenze geht es", als(C), schreibe(...[1, 2, 3, 4, 5].map((i) => zeile("c" + i))), 5);
  abgewiesen("darüber nicht", als(C), schreibe(zeile("c6")), /ANCHOR_VOLL/);
  gleich("vorhandene Zeilen ändern geht weiter", als(C), schreibe(zeile("c1", { daten: { term: "yy" }, updated_at: 9 })), 1);
  abgewiesen("auch nicht über die Größe", als(C), schreibe(zeile("c1", { daten: { term: "y".repeat(3000) }, updated_at: 10 })), /ANCHOR_VOLL/);
  gleich("wer verwaltet, stößt an keine Grenze", als(A), schreibe(...Array.from({ length: 12 }, (_, i) => zeile("voll" + i))), 12);
  gleich("Dateien bis zur Grenze", als(C), `insert into storage.objects(bucket_id, name) select 'bilder', '${C}/' || i from generate_series(1, 3) i`, "");
  abgewiesen("Dateien darüber nicht", als(C), `insert into storage.objects(bucket_id, name) values ('bilder', '${C}/4')`);
  gleich("die Zählung stimmt mit dem Bestand", "", "select count(*) from public.anchor_verbrauch v where v.zeilen || '-' || v.bytes <> (select count(*) || '-' || coalesce(sum(octet_length(daten::text)), 0) from public.karteikasten k where k.user_id = v.user_id)", 0);

  console.log("\n== Zweiter Faktor ==");
  psql(db, `insert into auth.mfa_factors(user_id, status) values ('${A}', 'verified'), ('${B}', 'unverified')`);
  for (const t of OFFEN) gleich(t + ": nur mit Passwort kommt A an nichts", als(A), "select count(*) from public." + t, 0);
  gleich("auch nicht an Bilder", als(A), "select count(*) from storage.objects", 0);
  abgewiesen("Schreiben geht so auch nicht", als(A), schreibe(zeile("neu")), /row-level security/);
  gleich("und niemand einladen", als(A), "select public.anchor_bin_verwalter()", "f");
  abgewiesen("und das Konto nicht löschen", als(A), "select public.anchor_konto_loeschen(true)", /ANCHOR_ZWEITER_FAKTOR/);
  gleich("mit dem Code geht alles", als(A, "aal2"), "select (select count(*) from public.karteikasten) || '-' || (select count(*) from storage.objects) || '-' || public.anchor_bin_verwalter()", "14-2-true");
  gleich("ein angefangenes Einrichten sperrt niemanden aus", als(B), "select count(*) from public.karteikasten", 1);

  console.log("\n== Noch einmal ausführen, Konto löschen ==");
  const vorher = eins("", "select count(*) || '-' || sum(hashtext(id || daten::text)) from public.karteikasten");
  e = psql(db, wolke, { abbrechen: true });
  pruefe("wolke.sql verträgt ein zweites Mal", !e.fehler, e.fehler);
  gleich("dabei geht nichts verloren", "", "select count(*) || '-' || sum(hashtext(id || daten::text)) from public.karteikasten", vorher);
  gleich("die Grenzen gelten wieder", "", "select public.anchor_grenze('zeilen')", 150000);
  gleich("C löscht sein Konto, alles von C ist fort", als(C), "select public.anchor_konto_loeschen(); reset role; select (select count(*) from public.karteikasten where user_id = '" + C + "') || '-' || (select count(*) from public.anchor_verbrauch where user_id = '" + C + "') || '-' || (select count(*) from auth.users where id = '" + C + "')", "0-0-0");

  /* Über einer älteren Fassung, falls die Datei aus dem Verlauf mitgegeben ist. */
  const alt = process.argv[2];
  if (alt) {
    console.log("\n== Über der älteren Fassung ==");
    psql("postgres", "create database alt");
    psql("alt", vorbild.replace(/create role .*;/g, ""), { abbrechen: true });
    e = psql("alt", readFileSync(alt, "utf8"), { abbrechen: true });
    pruefe("die alte Fassung läuft", !e.fehler, e.fehler);
    psql("alt", `insert into auth.users(id, email) values ('${A}', 'a@example.org');` + als(A) + schreibe(zeile("k1"), zeile("k2")) + "insert into public.karteikasten(user_id, id, art, daten, updated_at) values ('" + A + "', repeat('z', 900), 'karte', '[]', 9000000000000000)");
    e = psql("alt", wolke, { abbrechen: true });
    pruefe("die neue läuft darüber, auch über Zeilen, die sie heute nicht mehr annähme", !e.fehler, e.fehler);
    const n = psql("alt", "select count(*) from public.karteikasten; select zeilen from public.anchor_verbrauch").zeilen.join("-");
    pruefe("nichts ist verloren, alles ist gezählt", n === "3-3", n);
  }
} catch (f) {
  schlecht.push(String(f.message || f)); console.log(f);
} finally {
  spawnSync(join(bin, "pg_ctl"), ["-D", daten, "-m", "immediate", "stop"], { cwd: ordner, ...wer, stdio: "ignore" });
  rmSync(ordner, { recursive: true, force: true });
}
console.log(schlecht.length ? "\n" + schlecht.length + " fehlgeschlagen:\n  " + schlecht.join("\n  ") : "\nAlles bestanden (" + gut + ").");
process.exit(schlecht.length ? 1 : 0);
