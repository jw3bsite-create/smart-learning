/* Aus der Runde der Startseite ins große Abrufen und zurück (Regel 251): Der Stand kommt vollständig mit. */
import { finger } from "../hilfen.mjs";
import * as model from "../../src/core/model.js";
import { rundeSchnappschuss, rundenOrt } from "../../src/core/runde.js";
import { lerntagBeginn } from "../../src/core/util.js";
import { tonSchluessel } from "../../src/core/ton.js";
import { probebestand } from "../../werkzeug/probe/bestand.js";

const LANG = "Napoleon ordnete das Reich neu, viele kleine Gebiete gingen in größeren auf. ".repeat(9).trim();
export const KARTEN = {
  punkte: ["Woran erkennt man ein Volkslied?", "Drei Merkmale gehören dazu:\n• Einfache Sprache\n• Vierzeilige Strophen\n• Unbekannter Verfasser"],
  lang: ["Was änderte Napoleon im Reich?", LANG],
  fehler: ["Was zeichnet ein Sonett aus?", "Drei Merkmale hat es:\n• Vierzehn Verse\n• Zwei Quartette\n• Zwei Terzette"],
  kurz: ["Wie heißt der Rhein auf Latein?", "Rhenus"],
  bild: ["Wie sieht ein Kreis aus?", "Rund", { defImage: "kreis" }],
  frage: ["In welcher Reihenfolge führt man eine Kurvendiskussion durch, wenn die Funktion von einem Parameter abhängt, und warum gerade so?", "Erst die Definitionsmenge."],
  weg: ["Löse 2x + 4 = 10", "", { art: "mehrschritt", schritte: [{ frage: "Bring die 4 auf die andere Seite.", antwort: "2x = 6" }, { frage: "Teile.", antwort: "x = 3" }] }],
};

/** Die Probe mit eigenen Karten; das Sonett war gestern sicher und falsch, also der erste Fehler von gestern. */
export function mitEigenen() {
  const b = probebestand();
  const fach = b.subjects[0], set = { ...model.neuerStapel("Groß und klein"), id: "gk", subjectId: fach.id };
  b.sets.push(set);
  Object.entries(KARTEN).forEach(([id, [term, definition, mehr]], i) => b.cards.push({ ...model.neueKarte(set.id, term, definition, i), id: "gk_" + id, ...mehr }));
  const jetzt = Date.now(), zeichnung = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120"><circle cx="150" cy="60" r="50" fill="#7fb39d"/></svg>';
  b.media = [...(b.media || []), { id: "kreis", svg: zeichnung, updatedAt: jetzt }, { id: tonSchluessel("gk_bild", "d"), svg: zeichnung, ton: true, cardId: "gk_bild", seite: "d", sekunden: 3, updatedAt: jetzt }];
  b.reviews.push({ ...model.neuesReview({ cardId: "gk_fehler", richtung: "td", setId: set.id, subjectId: fach.id, bewertung: 1, antwortzeit: 6000, konfidenz: 1,
    zeit: lerntagBeginn() - 60000, erinnerungszeit: 5000 }), id: "gkgestern" });
  return b;
}

/** Eine offene Runde über alles mit genau diesen Karten; danach steht sie auf der Startseite. */
export async function rundeStellen(w, ...karten) {
  /* Mit den Lernständen von jetzt: Sonst gälte, was ein früherer Schritt beantwortet hat, als anderswo beantwortet. */
  const staende = await w.seite.evaluate(() => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => {
    const a = q.result.transaction("cardstates").objectStore("cardstates").getAll(); a.onsuccess = () => { q.result.close(); f(Object.fromEntries(a.result.map((z) => [z.id, z]))); }; }; }));
  const s = rundeSchnappschuss({ id: "rtest", ...rundenOrt({}), titel: "Abrufen", phase: "tippen", sitzung: { aufgaben: karten.map((k) => ({ schluessel: "gk_" + k + ":td", zustand: staende["gk_" + k + ":td"] })) } });
  /* Nach der Uhr der Seite: Hat ein früherer Schritt sie vorgestellt, gewänne sonst dessen Runde aus der Datenbank. */
  s.zeit = await w.seite.evaluate(() => Date.now());
  await w.gehe("/mehr");
  await w.seite.evaluate((r) => localStorage.setItem("kk:abrufRunden", JSON.stringify([r])), s);
  await w.neuLaden();
  await w.gehe("/start");
}

export const haken = (w, wo) => w.seite.locator(wo + " .kernpunkte button").evaluateAll((alle) => alle.map((b) => (b.getAttribute("aria-pressed") === "true" ? "x" : "-")).join(""));

export const lage = { roh: mitEigenen };

const KLEIN = ".tagesfrage", GROSS = ".abrufen", LOESUNG = " .abruf-loesung";

export async function pruefen(w) {
  const { seite, schritt, soll, warte, schutzVorbei, gehe, knopf, text, ausDb } = w;
  const heute = async () => (await ausDb("reviews")).filter((r) => r.zeit > Date.now() - 600000);
  const klein = () => text(".tagesfrage-frage .frage"), gross = () => text(".abruf-frage .frage");
  const lageJetzt = () => seite.evaluate(() => ({ seite: Math.round(window.scrollY), loesung: Math.round(document.querySelector(".tagesfrage .abruf-loesung").scrollTop),
    texte: [...document.querySelectorAll(".tagesfrage .passend-text")].map((t) => { const r = t.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(","); }).join(" ") }));
  const aufdecken = async (wo) => {
    await warte(1100);
    await seite.locator(wo + " .einschaetzung button").nth(1).click();
    await seite.locator(wo + LOESUNG).waitFor();
    await schutzVorbei();
  };
  const schliessen = async () => { await knopf("Runde verlassen").click(); await seite.locator(KLEIN).waitFor(); await schutzVorbei(); };

  let davor = null;
  await schritt("Tipp auf die Antwort: groß steht dieselbe Karte, aufgedeckt, mit Häkchen und Getipptem", async () => {
    await rundeStellen(w, "punkte", "lang", "kurz");
    soll((await klein()) === KARTEN.punkte[0], "falsche Karte: " + await klein());
    await knopf("Lieber tippen").click();
    await seite.keyboard.type("Reime");
    await aufdecken(KLEIN);
    await seite.locator(KLEIN + " .kernpunkte button").nth(0).click();
    await seite.locator(KLEIN + " .kernpunkte button").nth(2).click();
    soll((await haken(w, KLEIN)) === "x-x" && (await w.weg()) === "/start", "ein Häkchen öffnete die Runde: " + await haken(w, KLEIN));
    await seite.evaluate(() => window.scrollTo(0, 40));
    davor = await lageJetzt();
    await seite.getByText("Drei Merkmale").click();
    await seite.locator(GROSS + LOESUNG).waitFor({ timeout: 2000 });
    soll((await gross()) === KARTEN.punkte[0], "groß eine andere Karte: " + await gross());
    soll((await haken(w, GROSS)) === "x-x", "Häkchen groß: " + await haken(w, GROSS));
    soll(/Reime/.test(await text(GROSS + " .abruf-getippt")), "groß fehlt das Getippte");
  });

  await schritt("Groß noch ein Häkchen, dann zurück: dieselbe Stelle, alle Häkchen, einmal verbucht", async () => {
    await schutzVorbei();
    await seite.locator(GROSS + " .kernpunkte button").nth(1).click();
    await schliessen();
    soll((await klein()) === KARTEN.punkte[0] && (await haken(w, KLEIN)) === "xxx", (await klein()) + " " + await haken(w, KLEIN));
    soll(/Reime/.test(await text(KLEIN + " .abruf-getippt")), "das Getippte fehlt");
    soll(davor.seite === 40 && JSON.stringify(await lageJetzt()) === JSON.stringify(davor), "war " + JSON.stringify(davor) + ", ist " + JSON.stringify(await lageJetzt()));
    const vor = (await heute()).length;
    /* Gleich nach dem Schließen: Die Uhr der Karte läuft weiter, sonst wäre das „nur durchgeklickt“. */
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    await seite.locator(KLEIN + " .einschaetzung").waitFor();
    await warte(300);
    const [r] = (await heute()).sort((a, b) => b.zeit - a.zeit);
    soll((await heute()).length === vor + 1 && r.cardId === "gk_punkte" && r.konfidenz === 2 && r.bewertung === 3 && r.kernpunkte?.abgehakt === 3 && !r.ohneEingabe && r.antwortzeit > 3000 && r.flag === "normal", "verbucht: " + JSON.stringify(r));
  });

  await schritt("Wischen und Markieren in der Antwort öffnen nichts, ein Tipp schon; zurück steht sie gleich weit gescrollt", async () => {
    soll((await klein()) === KARTEN.lang[0], "falsche Karte: " + await klein());
    await aufdecken(KLEIN);
    const b = await seite.locator(KLEIN + LOESUNG).boundingBox(), mitte = { x: b.x + b.width / 2, y: b.y + b.height * 0.7 };
    const f = await finger(w.kontext, seite);
    await f.auf(mitte); await f.zu({ x: mitte.x, y: mitte.y - 70 }, 8); await f.los(); await warte(400);
    const da = await lageJetzt();
    soll(da.loesung > 20 && (await w.weg()) === "/start", "gewischt: " + JSON.stringify(da) + " " + await w.weg());
    await seite.evaluate(() => window.getSelection().selectAllChildren(document.querySelector(".tagesfrage .abruf-loesung .frage")));
    await f.tippen(mitte); await warte(500);
    soll((await w.weg()) === "/start", "Markiertes wegtippen öffnete die Runde");
    await seite.evaluate(() => window.getSelection().removeAllRanges());
    await f.tippen(mitte);
    await seite.locator(GROSS + LOESUNG).waitFor({ timeout: 2000 });
    soll((await gross()) === KARTEN.lang[0], "groß eine andere Karte: " + await gross());
    await schliessen();
    soll(JSON.stringify(await lageJetzt()) === JSON.stringify(da), "war " + JSON.stringify(da) + ", ist " + JSON.stringify(await lageJetzt()));
  });

  await schritt("Doppeltipp auf die Antwort setzt groß kein Häkchen, kurz vor dem Schließen Getipptes ist da", async () => {
    await rundeStellen(w, "punkte", "kurz");
    await aufdecken(KLEIN);
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .kernpunkte button").first().waitFor();
    await seite.evaluate(() => document.querySelectorAll(".abrufen .kernpunkte button")[1].click());
    await warte(100);
    soll((await haken(w, GROSS)) === "---", "sofort abgehakt: " + await haken(w, GROSS));
    await schutzVorbei();
    await seite.locator(GROSS + " .bewertung button").nth(2).click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    await schliessen();
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    await knopf("Lieber tippen").click();
    await seite.keyboard.type("Rhenus");
    await seite.evaluate(() => document.querySelector('.abrufen button[aria-label="Runde verlassen"]').click());
    await seite.locator(KLEIN + " .abruf-feld input").waitFor();
    soll((await seite.locator(KLEIN + " .abruf-feld input").inputValue()) === "Rhenus", "klein steht: " + await seite.locator(KLEIN + " .abruf-feld input").inputValue());
  });

  await schritt("Rechenweg: die Notiz zum falschen Schritt steht groß und klein im Feld", async () => {
    await rundeStellen(w, "weg", "kurz");
    await knopf("Rechenweg beginnen").click();
    for (const t of ["2x = 14", "x = 7"]) {
      await seite.locator(GROSS + " .abruf-feld input").fill(t);
      await schutzVorbei();
      await knopf(/Nächster Schritt|Weg abschließen/).click();
    }
    await aufdecken(GROSS);
    await seite.locator(GROSS + " .weg-text input").fill("Vorzeichen");
    await schliessen();
    soll((await seite.locator(KLEIN + " .weg-text input").inputValue()) === "Vorzeichen", "klein: " + await seite.locator(KLEIN + " .weg-text input").inputValue());
    await seite.locator(KLEIN + " .weg-text input").click();
    soll((await w.weg()) === "/start", "das Feld öffnete die Runde");
    await seite.locator(KLEIN + " .weg-text input").fill("Vorzeichen vergessen");
    await seite.locator(KLEIN + " .weg-antwort").last().click();
    await seite.locator(GROSS + " .weg-text input").waitFor();
    soll((await seite.locator(GROSS + " .weg-text input").inputValue()) === "Vorzeichen vergessen", "groß: " + await seite.locator(GROSS + " .weg-text input").inputValue());
    soll(!(await seite.getByText("Letztes Mal notiert").count()), "die eigene Notiz gilt als die vom letzten Mal");
    await schliessen();
  });

  await schritt("Bild und Ton in der Antwort haben ihren eigenen Tipp", async () => {
    await rundeStellen(w, "bild", "kurz");
    await aufdecken(KLEIN);
    await seite.locator(KLEIN + " .ton button").first().click();
    await warte(300);
    soll((await w.weg()) === "/start", "der Ton öffnete die Runde");
    await seite.locator(KLEIN + " .bild-tippbar").click();
    await seite.locator(".bild-gross").waitFor();
    await seite.locator(".bild-gross").click();
    await warte(400);
    soll(!(await seite.locator(".bild-gross").count()) && (await w.weg()) === "/start", "das Bild öffnete die Runde");
    await seite.getByText("Rund", { exact: true }).click();
    await seite.locator(GROSS + " .bild-tippbar").waitFor({ timeout: 2000 });
    await schliessen();
  });

  await schritt("Vor dem Aufdecken öffnet der ganze Platz, ein Doppeltipp auf die Einschätzung nicht", async () => {
    await rundeStellen(w, "kurz", "lang");
    await schutzVorbei();
    const p = await seite.locator(".tagesfrage-platz").boundingBox();
    await seite.mouse.click(p.x + 12, p.y + p.height - 8);
    await seite.locator(GROSS + " .einschaetzung").waitFor({ timeout: 2000 });
    soll((await gross()) === KARTEN.kurz[0], "groß eine andere Karte: " + await gross());
    await schliessen();
    await knopf("Lieber tippen").click();
    await seite.keyboard.type("Rhenus");
    const e = await seite.locator(KLEIN + " .einschaetzung button").nth(1).boundingBox(), hier = { x: e.x + e.width / 2, y: e.y + 6 };
    await seite.mouse.click(hier.x, hier.y);
    await seite.mouse.click(hier.x, hier.y);
    await seite.locator(KLEIN + LOESUNG).waitFor();
    await warte(500);
    soll((await w.weg()) === "/start", "der zweite Tipp öffnete die Runde");
  });

  await schritt("Mit der Maus vom Häkchen auf den Text gezogen: Das öffnet nichts", async () => {
    await rundeStellen(w, "punkte", "lang");
    await aufdecken(KLEIN);
    const h = await seite.locator(KLEIN + " .kernpunkte button").first().boundingBox(), t = await seite.getByText("Drei Merkmale").boundingBox();
    await seite.mouse.move(h.x + 60, h.y + h.height / 2); await seite.mouse.down();
    await seite.mouse.move(t.x + 60, t.y + t.height / 2, { steps: 5 }); await seite.mouse.up();
    await warte(400);
    soll((await w.weg()) === "/start" && (await haken(w, KLEIN)) === "---", (await w.weg()) + " " + await haken(w, KLEIN));
  });

  await schritt("Fehler von gestern: Tipp auf die Antwort, zurück beim selben Fehler, groß Bewertetes zählt mit", async () => {
    await rundeStellen(w, "lang", "kurz");
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    await schliessen();
    await seite.locator(".tagesfrage-fehler").click();
    const stelle = await text(".tagesfrage-stelle");
    soll((await klein()) === KARTEN.fehler[0] && /^Fehler 1 von/.test(stelle), "erster Fehler: " + await klein() + ", " + stelle);
    await aufdecken(KLEIN);
    await seite.locator(KLEIN + " .kernpunkte button").nth(1).click();
    await seite.getByText("Drei Merkmale").click();
    await seite.locator(GROSS + LOESUNG).waitFor({ timeout: 2000 });
    soll((await gross()) === KARTEN.fehler[0] && (await haken(w, GROSS)) === "-x-", "groß: " + (await gross()) + " " + await haken(w, GROSS));
    await schutzVorbei();
    await seite.locator(GROSS + " .kernpunkte button").nth(0).click();
    await schliessen();
    soll((await klein()) === KARTEN.fehler[0] && (await haken(w, KLEIN)) === "xx-", "zurück: " + (await klein()) + " " + await haken(w, KLEIN));
    await seite.getByText("Drei Merkmale").click();
    await seite.locator(GROSS + LOESUNG).waitFor();
    await schutzVorbei();
    await seite.locator(GROSS + " .bewertung button").nth(2).click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    await warte(400);
    const zweite = await gross();
    await schliessen();
    soll((await klein()) === zweite && (await text(".tagesfrage-stelle")) === stelle.replace("Fehler 1", "Fehler 2"), "nach dem Bewerten: " + (await klein()) + ", " + await text(".tagesfrage-stelle"));
    await knopf("Zurück zur Tagesfrage").click();
    soll((await klein()) === KARTEN.lang[0], "zurück bei der Tagesfrage steht: " + await klein());
    await seite.locator(".tagesfrage-fehler").click();
    await seite.locator(".tagesfrage-stelle").waitFor();
    await gehe("/mehr"); await gehe("/start");
    soll((await klein()) === KARTEN.lang[0], "wer woanders war, findet die Tagesrunde nicht: " + await klein());
  });

  await schritt("Sind die Fehler groß alle durch, steht wieder die Tagesrunde da", async () => {
    await seite.locator(".tagesfrage-fehler").click();
    await seite.locator(".tagesfrage-stelle").waitFor();
    await schutzVorbei();
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    await w.rundeSpielen(0);
    await knopf(/^(Fertig|Aufhören)$/).click();
    await seite.locator(KLEIN).waitFor();
    await warte(300);
    soll((await klein()) === KARTEN.lang[0] && !(await seite.locator(".tagesfrage-stelle").count()), "noch bei den Fehlern: " + await klein());
  });

  await schritt("Sehr lange Frage: Beim Aufdecken friert nichts ein", async () => {
    await rundeStellen(w, "frage", "kurz");
    await gehe("/abrufen/alle", 1200);
    seite.locator(GROSS + " .einschaetzung button").nth(1).click().catch(() => {});
    await warte(1500);
    soll(await Promise.race([seite.evaluate(() => 1), warte(5000).then(() => 0)]), "die Seite antwortet nicht mehr");
    await seite.locator(GROSS + " .bewertung").waitFor();
  });
}
