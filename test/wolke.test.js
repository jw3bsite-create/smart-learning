/*
 * Prüfungen für den Abgleich mit der Wolke.
 *
 * Der Abgleich hat eine Eigenart, die ihn gefährlich macht: Er läuft über
 * `db.SYNCED`, übersetzt aber jede Ablage über eine zweite Liste in einen
 * Namen für die Tabelle. Fehlt dort ein Eintrag, merkt das niemand beim
 * Programmieren — es fällt erst auf, wenn jemand seine Geräte abgleicht und
 * der Lernstand nicht mitkommt.
 *
 * Genau so war es: Vier von zehn Ablagen standen in der Übersetzung. Ordner,
 * Stapel und Karten wären gewandert, der ganze Lernstand nicht.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { SYNCED, STORES, SICHERUNG_FELDER } from "../src/core/db.js";
import {
  ARTEN, normalisiereUrl, saeubereSchluessel, schluesselFehler, adressFehler,
  uebersetze, istKeinAnschluss, anmeldeRueckkehrLesen,
  zugangAlsLink, zugangAusLink,
} from "../src/core/cloud.js";
import { passwortPruefen, PASSWORT_MINDEST } from "../src/core/cloudkonto.js";

test("jede abzugleichende Ablage hat einen Namen in der Tabelle", () => {
  for (const ablage of SYNCED)
    assert.ok(ARTEN[ablage],
      `"${ablage}" wird abgeglichen, hat aber keinen Namen in ARTEN — `
      + "die Spalte `art` ist `not null`, der Abgleich bräche ab");
});

test("kein Name in der Übersetzung ohne zugehörige Ablage", () => {
  for (const ablage of Object.keys(ARTEN)) {
    assert.ok(STORES.includes(ablage), `ARTEN nennt "${ablage}", das es nicht gibt`);
    assert.ok(SYNCED.includes(ablage),
      `"${ablage}" steht in ARTEN, wird aber gar nicht abgeglichen`);
  }
});

/*
 * Die Namen stehen als Text in der Wolke. Ein geänderter Name macht die
 * bereits abgelegten Zeilen unauffindbar — sie wären nicht gelöscht, aber
 * niemand fände sie wieder. Darum stehen sie hier ein zweites Mal.
 */
test("die Namen in der Tabelle liegen fest", () => {
  assert.deepEqual(ARTEN, {
    folders: "ordner",
    sets: "stapel",
    cards: "karte",
    progress: "stand",
    subjects: "fach",
    cardstates: "zustand",
    reviews: "abruf",
    drafts: "entwurf",
    explanations: "erklaerung",
    exams: "pruefung",
    noten: "note",
    lernzeit: "lernzeit",
    stellen: "stelle",
  });
});

test("die Namen sind untereinander verschieden", () => {
  const namen = Object.values(ARTEN);
  assert.equal(new Set(namen).size, namen.length,
    "zwei Ablagen unter demselben Namen würden einander überschreiben");
});

/* ------------------------------ Die Tabelle ----------------------------- */

const sql = readFileSync(new URL("../wolke.sql", import.meta.url), "utf8");

test("die Tabelle steht unter Zeilenschutz", () => {
  assert.match(sql, /enable row level security/i,
    "ohne Zeilenschutz käme jede angemeldete Kennung an alle Zeilen");
});

/*
 * Vier Regeln, für jede Art des Zugriffs eine. Fehlte etwa die für das
 * Löschen, könnte ein Fremder zwar nichts lesen, aber alles wegräumen.
 */
test("für jeden Zugriff gibt es eine eigene Regel auf die eigene Kennung", () => {
  for (const zugriff of ["select", "insert", "update"])
    assert.match(sql, new RegExp("for\\s+" + zugriff, "i"),
      "keine Regel für " + zugriff);
  const treffer = sql.match(/\(select auth\.uid\(\)\) = user_id/g) || [];
  assert.ok(treffer.length >= 5,
    "zu wenige Bedingungen auf die eigene Kennung — gefunden: " + treffer.length);
});

test("die Bilder liegen nicht öffentlich", () => {
  assert.match(sql, /values\s*\(\s*'bilder',\s*'bilder',\s*false\s*\)/i,
    "der Eimer für Bilder wäre öffentlich lesbar");
  assert.match(sql, /storage\.foldername\(name\)\)\[1\] = \(select auth\.uid\(\)\)::text/i,
    "ohne diese Bedingung käme jede Kennung an fremde Bilder");
});

/*
 * Die Art gehört in den Schlüssel.
 *
 * Eine Karteikarte und ihr Übungsstand tragen dieselbe Kennung — die eine
 * liegt in `cards`, der andere in `progress`. Mit (user_id, id) trafen beide
 * auf dieselbe Zeile: Der Abgleich brach mit „ON CONFLICT DO UPDATE command
 * cannot affect row a second time" ab, und wo er nicht abbrach, überschrieb
 * der eine Datensatz den anderen.
 */
test("der Schlüssel der Tabelle enthält die Art", () => {
  assert.match(sql, /primary key\s*\(\s*user_id\s*,\s*art\s*,\s*id\s*\)/i,
    "ohne die Art fallen Karte und Übungsstand auf dieselbe Zeile");
  assert.match(sql, /on conflict\s*\(\s*user_id\s*,\s*art\s*,\s*id\s*\)/i,
    "das Zusammenführen muss denselben Schlüssel treffen");
  assert.doesNotMatch(sql, /primary key\s*\(\s*user_id\s*,\s*id\s*\)/i,
    "der alte, zu enge Schlüssel darf nirgends stehengeblieben sein");
});

/* Ein vorhandenes Projekt muss den Schlüssel wechseln, ohne Daten zu verlieren. */
test("der alte Schlüssel wird umgestellt, nicht die Tabelle neu angelegt", () => {
  assert.match(sql, /drop constraint karteikasten_pkey/i);
  assert.match(sql, /add primary key \(user_id, art, id\)/i);
  assert.doesNotMatch(sql, /drop table/i, "Daten gingen sonst verloren");
});

/* Derselbe Datensatz zweimal in einem Schwung darf den Aufruf nicht abbrechen. */
test("doppelte Zeilen eines Schwungs werden vorher ausgesiebt", () => {
  assert.match(sql, /select distinct on \(z->>'art', z->>'id'\)/i);
});

/* ============================ Die Projektadresse ========================= */

/*
 * Supabase zeigt im Verwaltungsbereich die REST-Adresse groß an —
 * `https://…supabase.co/rest/v1/`. Genau die trägt man ein, und dann geht
 * nichts: Die Bibliothek hängt ihre eigenen Wege hinten an. Zurück kommt ein
 * schlichtes „kein Anschluss", und man sucht den Fehler beim Schlüssel, bei
 * der Tabelle, bei den Schutzregeln — überall, nur nicht dort.
 */
test("die REST-Adresse wird auf die Projektadresse gekürzt", () => {
  const ziel = "https://beispiel.supabase.co";
  for (const eingabe of [
    "https://beispiel.supabase.co/rest/v1/",
    "https://beispiel.supabase.co/rest/v1",
    "https://beispiel.supabase.co/auth/v1/",
    "https://beispiel.supabase.co/storage/v1/",
    "https://beispiel.supabase.co/realtime/v1",
    "https://beispiel.supabase.co/",
    "https://beispiel.supabase.co",
    "  https://beispiel.supabase.co/rest/v1/  ",
  ])
    assert.equal(normalisiereUrl(eingabe), ziel, "nicht gekürzt: " + eingabe);
});

test("eine Adresse ohne Vorsatz bekommt https", () => {
  assert.equal(normalisiereUrl("beispiel.supabase.co"), "https://beispiel.supabase.co");
  assert.equal(normalisiereUrl("beispiel.supabase.co/rest/v1/"), "https://beispiel.supabase.co");
});

test("nichts bleibt nichts", () => {
  for (const leer of ["", "   ", null, undefined])
    assert.equal(normalisiereUrl(leer), "");
});

/*
 * Nur der letzte Wegabschnitt wird abgeschnitten. Läge ein Projekt hinter
 * einem eigenen Namen mit Unterpfad, dürfte der nicht verlorengehen.
 */
test("ein eigener Pfad bleibt erhalten", () => {
  assert.equal(normalisiereUrl("https://eigene.example/supabase/rest/v1/"),
    "https://eigene.example/supabase");
  assert.equal(normalisiereUrl("https://eigene.example/supabase"),
    "https://eigene.example/supabase");
});

/* ========================= Schlüssel und Meldungen ======================= */

/*
 * Der Browser wirft beim Abgleich eine Meldung, die niemand deuten kann:
 * „String contains non ISO-8859-1 code point". Sie bedeutet, dass im
 * Schlüssel ein Zeichen steht, das nicht in eine Kopfzeile passt — beim
 * Kopieren aus einem Fließtext mitgekommen. Der Browser nennt weder das Feld
 * noch die Stelle; die App muss das tun.
 */
test("ein tauglicher Schlüssel wird nicht beanstandet", () => {
  assert.equal(schluesselFehler("sb_publishable_musterBeispielKey12345_AbCd1-23"), "");
  assert.equal(schluesselFehler("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc-_.def"), "");
});

test("ein fremdes Zeichen wird mit seiner Stelle genannt", () => {
  for (const zeichen of ["—", "…", "„", "ä", " "]) {
    const fehler = schluesselFehler("sb_publishable_abc" + zeichen + "defghijklmnop");
    assert.match(fehler, /Stelle 19/, "Stelle fehlt bei " + JSON.stringify(zeichen));
    assert.ok(fehler.includes(zeichen), "das Zeichen selbst wird nicht gezeigt");
  }
});

/*
 * Unsichtbares wird stillschweigend entfernt statt beanstandet: Man kann es
 * nicht sehen und darum auch nicht von Hand wegnehmen.
 */
test("unsichtbare Zeichen werden entfernt, nicht beanstandet", () => {
  const sauber = "sb_publishable_musterBeispielKey12345";
  for (const code of [0x200b, 0x200c, 0x200d, 0x2060, 0xfeff, 0x00ad]) {
    const verunreinigt = "sb_publishable_muster" + String.fromCodePoint(code)
      + "BeispielKey12345";
    assert.equal(saeubereSchluessel(verunreinigt), sauber,
      "nicht entfernt: U+" + code.toString(16));
    assert.equal(schluesselFehler(verunreinigt), "");
  }
});

test("Leerzeichen davor und dahinter stören nicht", () => {
  assert.equal(saeubereSchluessel("  sb_publishable_musterBeispielKey12345\n"),
    "sb_publishable_musterBeispielKey12345");
});

test("fehlender oder abgeschnittener Schlüssel wird erkannt", () => {
  assert.match(schluesselFehler(""), /fehlt/i);
  assert.match(schluesselFehler("sb_pub"), /zu kurz/i);
});

test("die Adresse wird auf Brauchbarkeit geprüft", () => {
  assert.equal(adressFehler("https://musterprojektbeispie.supabase.co/rest/v1/"), "");
  assert.equal(adressFehler("musterprojektbeispie.supabase.co"), "");
  assert.match(adressFehler(""), /fehlt/i);
  assert.match(adressFehler("supabase"), /keine Adresse/i);
  assert.match(adressFehler("https://beispiel….supabase.co"), /…/);
});

/* ============================ Die Sicherungsdatei ======================= */

/*
 * Dieselbe Sorte Fehler wie oben, nur an anderer Stelle: Beim Hinzufuegen der
 * Ablage `noten` fehlte sie in der Sicherung, im Einlesen und in der
 * Auffanglinie — drei von Hand gefuehrte Listen, alle drei vergessen. Eine
 * heruntergeladene Sicherung haette die Punkte kommentarlos nicht enthalten,
 * und gemerkt haette man es erst beim Wiederherstellen.
 */
test("die Sicherung deckt jede abzugleichende Ablage ab", () => {
  for (const ablage of SYNCED)
    assert.ok(SICHERUNG_FELDER[ablage],
      `"${ablage}" wird abgeglichen, steht aber in keiner Sicherung`);
});

test("kein Feld in der Sicherung ohne zugehörige Ablage", () => {
  for (const ablage of Object.keys(SICHERUNG_FELDER))
    assert.ok(STORES.includes(ablage), `Sicherung nennt "${ablage}", das es nicht gibt`);
});

/* Die Feldnamen stehen in jeder je geschriebenen Datei. Ein neuer Name macht
   alte Sicherungen unlesbar — lautlos, denn fehlende Felder werden übergangen. */
test("die Feldnamen der Sicherung liegen fest", () => {
  assert.deepEqual(SICHERUNG_FELDER, {
    folders: "ordner",
    sets: "stapel",
    cards: "karten",
    progress: "staende",
    subjects: "faecher",
    cardstates: "zustaende",
    reviews: "reviews",
    drafts: "entwuerfe",
    explanations: "erklaerungen",
    exams: "pruefungen",
    noten: "notenfaecher",
    lernzeit: "lernzeiten",
    sessions: "sitzungen",
    stellen: "stellen",
  });
});

test("die Feldnamen sind untereinander verschieden", () => {
  const felder = Object.values(SICHERUNG_FELDER);
  assert.equal(new Set(felder).size, felder.length,
    "zwei Ablagen unter demselben Feld würden einander in der Datei überschreiben");
});

/* ============================ Kein Anschluss ============================ */

/*
 * Jeder Browser sagt es anders, wenn eine Anfrage nicht ankommt. Übersetzt
 * wurde zuerst nur Chromes Fassung — auf dem iPad stand deshalb „Load failed"
 * roh da, ausgerechnet auf dem Gerät, auf dem man am wenigsten nachsehen kann.
 */
test("jede Browserfassung von kein Anschluss wird erkannt", () => {
  for (const meldung of [
    "Failed to fetch",
    "TypeError: Load failed",
    "NetworkError when attempting to fetch resource.",
    "Network request failed",
  ]) {
    assert.ok(istKeinAnschluss(meldung), "nicht erkannt: " + meldung);
    const text = uebersetze(meldung);
    assert.notEqual(text, meldung, "roh durchgereicht: " + meldung);
    assert.match(text, /pausiert/, "der häufigste Grund fehlt in: " + text);
  }
});

test("andere Meldungen gelten nicht als fehlender Anschluss", () => {
  assert.equal(istKeinAnschluss("Invalid login credentials"), false);
  assert.equal(istKeinAnschluss(""), false);
  assert.match(uebersetze("Invalid login credentials"), /Passwort/);
});

/*
 * Nach erfolgreicher Anmeldung kam auf dem Handy "Could not find the table
 * 'public.karteikasten' in the schema cache". Die Anmeldung stimmte, nur die
 * Tabelle fehlte im Projekt. Roh durchgereicht klingt das nach einem Defekt
 * der App; es ist ein fehlender Einrichtungsschritt.
 */
test("eine fehlende Tabelle wird als fehlender Einrichtungsschritt erklärt", () => {
  const text = uebersetze(
    "Could not find the table 'public.karteikasten' in the schema cache");
  assert.match(text, /SQL Editor/);
  assert.match(text, /wolke\.sql/);
  assert.equal(istKeinAnschluss(text), false);
});

test("der SQL-Text liest den Zwischenspeicher der Schnittstelle neu ein", () => {
  assert.match(sql, /notify\s+pgrst\s*,\s*'reload schema'/i);
});

/* ============================ Passwort und Rückkehr ===================== */

/*
 * Supabase hängt die Anmeldung aus einer Mail hinter das # — dort, wo auch
 * die Seitenwege der App liegen. Die Unterscheidung muss zuverlässig sein:
 * Hält die App einen Seitenweg für eine Rückkehr, verbiegt sie ihn; übersieht
 * sie eine Rückkehr, bleibt die Anmeldung ungelesen in der Adresse liegen.
 */
test("eine Rückkehr zum Zurücksetzen des Passworts wird erkannt", () => {
  assert.deepEqual(
    anmeldeRueckkehrLesen("#access_token=abc&expires_in=3600&refresh_token=def&token_type=bearer&type=recovery"),
    { art: "recovery" });
});

test("eine Rückkehr aus der Bestätigungsmail wird erkannt", () => {
  assert.deepEqual(anmeldeRueckkehrLesen("#access_token=abc&type=signup"), { art: "signup" });
});

/* Genau diese Adresse kam beim Nutzer an — abgelaufen und obendrein auf den
   falschen Rechner zeigend. */
test("ein abgelaufener Verweis wird als Fehler mit seinem Grund erkannt", () => {
  const r = anmeldeRueckkehrLesen(
    "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired&sb=");
  assert.equal(r.art, "fehler");
  assert.equal(r.code, "otp_expired");
  assert.match(uebersetze(r.code + " " + r.text), /abgelaufen/);
});

test("die eigenen Seitenwege der App sind keine Rückkehr", () => {
  for (const hash of ["", "#", "#/", "#/einstellungen", "#/stapel/s_abc/lernen", "#/fragen"])
    assert.equal(anmeldeRueckkehrLesen(hash), null, "fälschlich erkannt: " + hash);
});

test("ein neues Passwort wird vor dem Absenden geprüft", () => {
  assert.match(passwortPruefen("", ""), /fehlt/);
  assert.match(passwortPruefen("kurz", "kurz"), /zu kurz/);
  assert.match(passwortPruefen("Kiesel Regen 7", "Kiesel Regen 8"), /nicht .berein/);
  assert.equal(passwortPruefen("Kiesel Regen Tuba", "Kiesel Regen Tuba", "mia@example.org"), "");
  assert.equal(PASSWORT_MINDEST, 12);
  for (const leicht of ["passwort1234", "aaaaaaaaaaaaaa", "qwertz123456", "mia.muster2026", "121212121212"])
    assert.match(passwortPruefen(leicht, leicht, "mia.muster@example.org"), /erraten/, leicht);
});

test("die Meldungen rund ums Passwort kommen auf Deutsch", () => {
  assert.match(uebersetze("New password should be different from the old password."), /dasselbe/);
  assert.match(uebersetze("email rate limit exceeded"), /zu viele Mails/);
  assert.match(uebersetze("For security purposes, you can only request this after 42 seconds."),
    /zu viele Mails/);
  assert.match(uebersetze("Password update requires reauthentication."), /Bestätigung/);
});

/* ------------------- Serverstempel und bedingtes Schreiben --------------- */

/*
 * Der Kern von Fassung 2: Der Server stempelt selbst, und er nimmt nur an,
 * was neuer ist. Ohne beides verliert der Abgleich Änderungen (siehe
 * test/abgleich.test.js).
 */
test("der Server stempelt jede Zeile selbst", () => {
  assert.match(sql, /add column if not exists geaendert bigint/i);
  assert.match(sql, /create trigger karteikasten_stempeln/i,
    "ohne Auslöser bliebe der Stempel bei einem Update stehen");
  assert.match(sql, /before insert or update/i);
  assert.match(sql, /clock_timestamp\(\)/i);
});

test("es gibt einen Index auf den Stempel", () => {
  assert.match(sql, /create index if not exists karteikasten_angekommen[\s\S]*geaendert/i);
});

test("geschrieben wird nur, was neuer ist", () => {
  assert.match(sql, /create or replace function public\.karteikasten_schreiben/i);
  assert.match(sql, /where excluded\.updated_at >= public\.karteikasten\.updated_at/i,
    "ohne diese Bedingung überschreibt ein altes Gerät den neueren Stand");
});

test("die Schreibfunktion läuft mit den Rechten des Aufrufers", () => {
  assert.match(sql, /security invoker/i, "sonst wären die Zeilenregeln umgangen");
  assert.match(sql, /grant execute on function public\.karteikasten_schreiben\(jsonb\) to authenticated/i);
  assert.match(sql, /revoke all on function public\.karteikasten_schreiben\(jsonb\) from public, anon/i);
});

test("die Datei erklärt, wie man neue Anmeldungen abschaltet", () => {
  assert.match(sql, /Allow new users to sign up/i);
});

/* ---------------- Zugang auf ein anderes Gerät übertragen ---------------- */

/*
 * Adresse und Schlüssel auf jedem Gerät abzutippen ist mühsam und geht
 * schief. Der Link nimmt beides mit — und nichts sonst.
 */
test("der Einrichtungs-Link trägt Adresse und Schlüssel", () => {
  const zugang = { url: "https://beispiel.supabase.co", key: "sb_publishable_musterBeispielKey12345" };
  const link = zugangAlsLink(zugang, "https://jemand.github.io/anchor/#/einstellungen");
  assert.ok(link.startsWith("https://jemand.github.io/anchor/?zugang="));
  assert.ok(!link.includes("#"), "der Weg in der App gehört nicht in den Link");
  const zurueck = zugangAusLink(new URL(link).search);
  assert.deepEqual(zurueck, zugang);
});

test("im Link steht kein Passwort und keine Anmeldung", () => {
  const link = zugangAlsLink({ url: "https://beispiel.supabase.co", key: "sb_publishable_musterBeispielKey12345" });
  const inhalt = JSON.parse(Buffer.from(new URL(link).searchParams.get("zugang"), "base64").toString());
  assert.deepEqual(Object.keys(inhalt).sort(), ["key", "url"]);
});

test("ein unbrauchbarer Link richtet nichts ein", () => {
  for (const suche of ["", "?zugang=", "?zugang=keinBase64!!", "?etwas=anderes",
    "?zugang=" + Buffer.from(JSON.stringify({ url: "", key: "" })).toString("base64"),
    "?zugang=" + Buffer.from(JSON.stringify({ url: "https://x.supabase.co", key: "kurz" })).toString("base64")])
    assert.equal(zugangAusLink(suche), null, "angenommen: " + suche);
});

test("ohne Zugang gibt es keinen Link", () => {
  assert.equal(zugangAlsLink({ url: "", key: "" }, "https://x/"), "");
  assert.equal(zugangAlsLink(null, "https://x/"), "");
});

test("wolke.sql kennt jede Funktion, die die App aufruft (Fassung 7: Einladungen, Konto löschen)", async () => {
  const fs = await import("node:fs");
  const sql = fs.readFileSync(new URL("../wolke.sql", import.meta.url), "utf8");
  const code = ["../src/core/cloud.js", "../src/core/cloudkonto.js", "../src/core/push.js", "../src/core/kurzbefehl.js"]
    .map((d) => fs.readFileSync(new URL(d, import.meta.url), "utf8")).join("\n");
  const namen = [...code.matchAll(/rpc\(\s*"([a-z_]+)"/g)].map((m) => m[1]);
  assert.ok(namen.includes("anchor_einladen") && namen.includes("anchor_konto_loeschen"));
  for (const n of new Set(namen)) assert.match(sql, new RegExp("function public\\." + n + "\\("), n);
  // Einladen und Löschen nie für anon, und der Wächter vor jedem neuen Konto.
  assert.match(sql, /before insert on auth\.users/);
  // Wer was aufrufen darf, prüft test-cloud/ am laufenden Postgres.
});
