/* Das Ende einer weiteren Runde am selben Tag, und die Lerntage stehen auf der Startseite nur einmal (Regel 288). */
import { UHR, vorstellen } from "../hilfen.mjs";

export const lage = { bestand: { reihe: 12 }, vorher: (kontext) => kontext.addInitScript(UHR) };

export async function pruefen(w) {
  const { seite, schritt, soll, warte, gehe, knopf, text } = w;
  const pc = !(await seite.evaluate(() => matchMedia("(pointer: coarse)").matches));
  /* Was zu sehen ist: unter Knöpfen erst der große, dann der leise. */
  const ende = () => seite.evaluate(() => { const e = document.querySelector(".abruf-ende");
    return { tage: e.querySelectorAll(".strichliste").length, titel: e.querySelector("h1")?.textContent || "", satz: e.querySelector(".abruf-ende-text p").textContent,
      knoepfe: [...e.querySelectorAll(".abruf-unten button")].map((b) => (b.matches(".knopf.voll.breit") ? "groß " : b.matches(".abruf-leise") ? "leise " : "") + b.textContent).join(", "),
      bild: Boolean(e.querySelector(".tauch-gast .fisch") && e.querySelector(".tauch-pendel")) && e.querySelectorAll(".tauch-welt text").length > 0 }; });
  const spielen = async () => { await w.rundeSpielen(0); await seite.locator(".tauch-welt text").first().waitFor(); };
  const unterwegs = () => seite.evaluate(() => !document.querySelector(".abruf-ende").matches(".gesunken"));
  const erste = async () => {
    const e = await ende();
    soll(e.bild && e.tage === 1 && e.titel === "Genug für heute." && / heute noch dran\.$/.test(e.satz), JSON.stringify(e));
    soll(e.knoepfe === "groß Fertig, leise Noch eine Runde", e.knoepfe);
  };
  const weitere = async () => {
    const e = await ende();
    soll(e.bild && !e.tage && !e.titel && /^Fünf Karten.*\.$/.test(e.satz) && !/dran/.test(e.satz), JSON.stringify(e));
    soll(e.knoepfe === "groß Noch eine Runde, leise Aufhören", e.knoepfe);
  };
  /* Tippen, sobald der Knopf im Bild steht, mitten in der Fahrt. */
  const gleichTippen = async (name) => {
    const k = knopf(name);
    for (let i = 0; i < 80; i += 1) { const b = await k.boundingBox(); if (b.y + b.height / 2 < seite.viewportSize().height - 4) break; await warte(15); }
    soll(await unterwegs(), "die Fahrt ist schon vorbei");
    const b = await k.boundingBox();
    await (pc ? seite.mouse.click(b.x + b.width / 2, b.y + b.height / 2) : seite.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2));
  };
  /* Wo auf der Startseite Lerntage zu sehen sind, und ob „Heute, … Antworten“ dasteht. */
  const start = async () => { await gehe("/start", 900); return seite.evaluate(() => [...document.querySelectorAll(".start-lerntage, .start-woche")].filter((e) => e.checkVisibility()).map((e) => e.className).join()); };

  await schritt("Startseite, ehe der Tag geschafft ist: Die Lerntage stehen unten", async () => {
    soll(await start() === "start-woche", await start());
  });

  await schritt("Die Runde, die den Tag voll macht, endet mit Lerntagen und „Genug für heute.“", async () => {
    await gehe("/abrufen/alle", 900); await spielen(); await erste();
  });

  await schritt("Die nächste endet ohne beides, und der große Knopf führt weiter", async () => {
    await knopf("Noch eine Runde").click(); await warte(200);
    await seite.locator(".mengen .knopf").first().click(); await seite.locator(".abruf-frage").waitFor();
    await spielen(); await weitere();
  });

  await schritt("Beide Knöpfe gelten schon während der Fahrt", async () => {
    await gleichTippen("Noch eine Runde");
    await seite.locator(".mengen .knopf").first().waitFor({ timeout: 1000 });
    soll(await text(".abruf-ende-text p") === "Wie viele Karten noch?", await text(".abruf-ende-text"));
    await knopf("Doch nicht").click(); await warte(100); await weitere();
    await knopf("Noch eine Runde").click(); await warte(200);
    await seite.locator(".mengen .knopf").first().click(); await seite.locator(".abruf-frage").waitFor();
    await spielen(); await gleichTippen("Aufhören"); await warte(500);
    soll(!(await seite.locator(".tauch").count()) && !(await w.weg()).startsWith("/abrufen"), "„Aufhören“ schließt nicht: " + await w.weg());
  });

  await schritt("Startseite danach: Die Lerntage stehen nur einmal da", async () => {
    soll(await start() === (pc ? "start-woche" : "start-lerntage"), await start());
    soll(await text(".start-genug h1") === "Genug für heute.", await text(".start-genug h1"));
    const marke = seite.locator(pc ? ".start-woche" : ".start-lerntage");
    await marke.click();
    await seite.getByRole("dialog", { name: "Logbuch" }).waitFor();
    await seite.keyboard.press("Escape"); await warte(400);
  });

  if (pc) await schritt("Enter tut, was der große Knopf sagt, Esc hört auf", async () => {
    await gehe("/abrufen/alle", 900); await spielen(); await weitere();
    await warte(800); await seite.keyboard.press("Enter");
    await seite.locator(".mengen .knopf").first().waitFor({ timeout: 1000 });
    await seite.keyboard.press("Escape"); await warte(100); await seite.keyboard.press("Escape"); await warte(500);
    soll(!(await seite.locator(".tauch").count()), "Esc schließt nicht");
  });

  await schritt("Am nächsten Tag beginnt es von vorn, auch wenn die App offen blieb", async () => {
    await vorstellen(seite, 86400000);
    await seite.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await warte(900);
    soll(await start() === "start-woche", await start());
    await gehe("/abrufen/alle", 900); await spielen(); await erste();
    await warte(800); if (pc) await seite.keyboard.press("Enter"); else await knopf("Fertig").click();
    await warte(500);
    soll(!(await seite.locator(".tauch").count()), "„Fertig“ schließt nicht");
  });
}
