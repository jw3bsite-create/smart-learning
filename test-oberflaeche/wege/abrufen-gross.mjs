/* Aus der Runde der Startseite ins große Abrufen und zurück (Regel 251): Der Stand kommt vollständig mit. */
import { finger } from "../hilfen.mjs";
import * as model from "../../src/core/model.js";
import { rundeSchnappschuss, rundenOrt } from "../../src/core/runde.js";
import { lerntagBeginn } from "../../src/core/util.js";
import { probebestand } from "../../werkzeug/probe/bestand.js";

const LANG = "Napoleon ordnete das Reich neu, viele kleine Gebiete gingen in größeren auf. ".repeat(9).trim();
const KARTEN = {
  punkte: ["Woran erkennt man ein Volkslied?", "Drei Merkmale gehören dazu:\n• Einfache Sprache\n• Vierzeilige Strophen\n• Unbekannter Verfasser"],
  lang: ["Was änderte Napoleon im Reich?", LANG],
  fehler: ["Was zeichnet ein Sonett aus?", "Drei Merkmale hat es:\n• Vierzehn Verse\n• Zwei Quartette\n• Zwei Terzette"],
  kurz: ["Wie heißt der Rhein auf Latein?", "Rhenus"],
};

/** Die Probe mit eigenen Karten; das Sonett war gestern sicher und falsch, also der erste Fehler von gestern. */
export function mitEigenen() {
  const b = probebestand();
  const fach = b.subjects[0], set = { ...model.neuerStapel("Groß und klein"), id: "gk", subjectId: fach.id };
  b.sets.push(set);
  Object.entries(KARTEN).forEach(([id, [term, definition]], i) => b.cards.push({ ...model.neueKarte(set.id, term, definition, i), id: "gk_" + id }));
  b.reviews.push({ ...model.neuesReview({ cardId: "gk_fehler", richtung: "td", setId: set.id, subjectId: fach.id, bewertung: 1, antwortzeit: 6000, konfidenz: 1,
    zeit: lerntagBeginn() - 60000, erinnerungszeit: 5000 }), id: "gkgestern" });
  return b;
}

/** Eine offene Runde über alles mit genau diesen Karten; danach steht sie auf der Startseite. */
export async function rundeStellen(w, ...karten) {
  const s = rundeSchnappschuss({ id: "rtest", ...rundenOrt({}), titel: "Abrufen", phase: "tippen", sitzung: { aufgaben: karten.map((k) => ({ schluessel: "gk_" + k + ":td" })) } });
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
  const lageJetzt = () => seite.evaluate(() => ({ seite: Math.round(window.scrollY), loesung: Math.round(document.querySelector(".tagesfrage .abruf-loesung").scrollTop) }));
  const aufdecken = async (wo) => {
    await warte(1100);
    await seite.locator(wo + " .einschaetzung button").nth(1).click();
    await seite.locator(wo + LOESUNG).waitFor();
    await schutzVorbei();
  };
  const schliessen = async () => { await knopf("Runde verlassen").click(); await seite.locator(KLEIN).waitFor(); await warte(300); };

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
    soll((await lageJetzt()).seite === 40, "andere Scrollstelle: " + JSON.stringify(await lageJetzt()));
    const vor = (await heute()).length;
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    await seite.locator(KLEIN + " .einschaetzung").waitFor();
    await warte(300);
    const [r] = (await heute()).sort((a, b) => b.zeit - a.zeit);
    soll((await heute()).length === vor + 1 && r.cardId === "gk_punkte" && r.konfidenz === 2 && r.bewertung === 3 && r.kernpunkte?.abgehakt === 3 && !r.ohneEingabe, "verbucht: " + JSON.stringify(r));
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

  await schritt("Vor dem Aufdecken öffnet der ganze Platz, ein Doppeltipp auf die Einschätzung nicht", async () => {
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    await seite.locator(KLEIN + " .einschaetzung").waitFor();
    await warte(1100);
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

  await schritt("Fehler von gestern: Tipp auf die Antwort, zurück beim selben Fehler, groß Bewertetes zählt mit", async () => {
    await rundeStellen(w, "lang", "kurz");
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
    await gehe("/mehr"); await gehe("/start");
    soll((await klein()) === KARTEN.lang[0], "wer woanders war, findet die Tagesrunde nicht: " + await klein());
  });

  await schritt("Sind die Fehler groß alle durch, steht wieder die Tagesrunde da", async () => {
    await seite.locator(".tagesfrage-fehler").click();
    await seite.locator(".tagesfrage-stelle").waitFor();
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    await w.rundeSpielen(0);
    await knopf("Fertig").click();
    await seite.locator(KLEIN).waitFor();
    await warte(300);
    soll((await klein()) === KARTEN.lang[0] && !(await seite.locator(".tagesfrage-stelle").count()), "noch bei den Fehlern: " + await klein());
  });
}
