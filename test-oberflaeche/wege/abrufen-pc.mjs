/* Abrufen am PC, nur mit der Tastatur. */
import { vorstellen, UHR } from "../hilfen.mjs";
import { KARTEN, haken, mitEigenen, rundeStellen } from "./abrufen-gross.mjs";

export const lage = { pc: true, roh: mitEigenen };

export async function pruefen(w) {
  const { seite, schritt, soll, warte, gehe, text, ausDb } = w;
  await seite.addInitScript(UHR);
  await w.neuLaden();
  await gehe("/start");
  /* Auf einem langsamen Rechner steht die Frage später da; vorher Getipptes ginge ins Leere. */
  await seite.locator(".tagesfrage").waitFor({ timeout: 15000 });
  await seite.evaluate(() => { document.hasFocus = () => true; });
  const bekannt = new Set((await ausDb("lernzeit")).map((z) => z.id));
  await schritt("Lostippen öffnet das Feld, Enter beendet, 1 deckt auf, 3 bewertet", async () => {
    await seite.keyboard.type("wort eins");
    soll((await seite.locator(".tagesfrage .abruf-feld input").inputValue()) === "wort eins", "auf der Startseite: " + await seite.locator(".tagesfrage .abruf-feld input").inputValue());
    await seite.keyboard.press("Enter");
    await warte(1100);
    await seite.keyboard.press("1");
    await seite.getByText("Deine Antwort: wort eins").waitFor();
    await warte(500);
    await seite.keyboard.press("3");
    await seite.locator(".einschaetzung").waitFor();
    await warte(300);
    soll((await ausDb("reviews")).some((r) => r.zeit > Date.now() - 60000 && r.bewertung === 3 && r.konfidenz === 1), "nichts verbucht");
  });
  await schritt("Auch mit der Tastatur zählt die Runde auf der Startseite zur Lernzeit", async () => {
    for (const taste of ["2", "3"]) { await vorstellen(seite, 20000); await warte(700); await seite.keyboard.press(taste); }
    await warte(500);
    await gehe("/faecher", 700);
    const neu = (await ausDb("lernzeit")).filter((z) => !bekannt.has(z.id));
    soll(neu.length === 1 && neu[0].bereich === "abrufen" && neu[0].sekunden >= 40, "gezählt: " + JSON.stringify(neu));
    await gehe("/start", 700);
  });
  await schritt("Buchstaben tippen in der Runde, Z nimmt zurück, Esc verlässt", async () => {
    await warte(500);
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(".abrufen").waitFor();
    await warte(300);
    await seite.keyboard.type("antwort");
    soll((await seite.locator(".abruf-feld input").inputValue()) === "antwort", "Feld: " + await seite.locator(".abruf-feld input").inputValue());
    await seite.keyboard.press("Enter");
    await seite.keyboard.press("2");
    await warte(700);
    await seite.keyboard.press("3");
    await warte(300);
    const frage = await text(".abruf-frage .frage");
    await seite.keyboard.press("z");
    await seite.locator(".bewertung").waitFor();
    soll((await text(".abruf-frage .frage")) !== frage, "nicht zurückgenommen");
    await seite.keyboard.press("Escape");
    await seite.locator(".tagesfrage .bewertung").waitFor();
    soll(!(await seite.locator(".fortsetzen").count()), "„Fortsetzen“ neben derselben Runde");
  });
  await schritt("Von der Startseite groß: Enter auf der Frage, Klick auf die Antwort; Häkchen öffnen nichts, markieren lässt sich beim Abrufen nichts", async () => {
    await rundeStellen(w, "punkte", "lang");
    await warte(1100);
    await seite.keyboard.press("2");
    await seite.locator(".tagesfrage .kernpunkte button").first().waitFor();
    await warte(500);
    const halte = await seite.locator(".tagesfrage-platz").evaluate((p) => [...p.querySelectorAll("*")].filter((e) => e.tabIndex >= 0 && !e.closest(".kernpunkte")).map((e) => e.className));
    soll(halte.length === 1 && !(await seite.locator(".tagesfrage-platz [role=button] button, .tagesfrage-platz button [role=button]").count()), "Halte im Platz: " + halte.join(", "));
    await seite.locator(".tagesfrage .kernpunkte button").nth(1).focus();
    await seite.keyboard.press("Enter");
    await warte(300);
    soll((await haken(w, ".tagesfrage")) === "-x-" && (await w.weg()) === "/start", "Enter auf dem Häkchen: " + await haken(w, ".tagesfrage") + " " + await w.weg());
    await seite.locator(".tagesfrage-frage").focus();
    await seite.keyboard.press("Enter");
    await seite.locator(".abrufen .abruf-loesung").waitFor({ timeout: 2000 });
    soll((await text(".abruf-frage .frage")) === KARTEN.punkte[0] && (await haken(w, ".abrufen")) === "-x-", "groß: " + (await text(".abruf-frage .frage")) + " " + await haken(w, ".abrufen"));
    await warte(500);
    await seite.locator(".abrufen .kernpunkte button").nth(2).click();
    await seite.keyboard.press("Escape");
    await seite.locator(".tagesfrage .bewertung").waitFor();
    await warte(500);
    soll((await text(".tagesfrage-frage .frage")) === KARTEN.punkte[0] && (await haken(w, ".tagesfrage")) === "-xx", "zurück: " + (await text(".tagesfrage-frage .frage")) + " " + await haken(w, ".tagesfrage"));
    const b = await seite.getByText("Drei Merkmale").boundingBox(), y = b.y + b.height / 2;
    await seite.mouse.move(b.x + 5, y); await seite.mouse.down(); await seite.mouse.move(b.x + 180, y, { steps: 6 }); await seite.mouse.up();
    await warte(300);
    soll((await seite.evaluate(() => String(window.getSelection()))) === "", "Beim Abrufen ließ sich Text markieren");
    if ((await w.weg()) !== "/start") { await seite.keyboard.press("Escape"); await seite.locator(".tagesfrage .bewertung").waitFor(); await warte(500); }
    await seite.mouse.click(b.x + 40, y);
    await seite.locator(".abrufen .abruf-loesung").waitFor({ timeout: 2000 });
    soll((await haken(w, ".abrufen")) === "-xx", "nach dem Klick groß: " + await haken(w, ".abrufen"));
  });
}
