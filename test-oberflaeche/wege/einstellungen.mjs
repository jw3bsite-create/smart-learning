/* Einstellungen: Werte in der Übersicht, Sicherung hin und zurück, Cloud. */
import { readFile } from "node:fs/promises";
import { cloudAnschliessen, CLOUD_ADRESSE, CLOUD_SCHLUESSEL } from "../hilfen.mjs";

export const lage = { erwartet: /status of 422/ };        // der falsche Code des zweiten Faktors

export async function pruefen({ seite, schritt, soll, warte, gehe, knopf, text, neuLaden, ausDb }) {
  const zeile = (name) => seite.locator(".listenzeile", { hasText: name }).first();
  const wert = async (name) => (await zeile(name).locator(".zeile-wert").innerText()).trim();
  const herunter = async (klick) => { const [d] = await Promise.all([seite.waitForEvent("download"), klick()]); return readFile(await d.path(), "utf8"); };

  await schritt("Karten je Runde gelten in der Übersicht und beim Abrufen", async () => {
    await gehe("/einstellungen/lernen"); await seite.locator(".pille").getByText("10", { exact: true }).click(); await warte(300);
    await gehe("/einstellungen"); soll((await wert("Lernen")) === "Runde mit 10 Karten", await wert("Lernen"));
    await gehe("/abrufen/alle", 900);
    soll(/von 10|\/ 10|10/.test(await seite.locator(".abruf-kopf, .kopf").first().innerText()), await seite.locator(".abruf-kopf, .kopf").first().innerText());
  });

  await schritt("Schalter und Zahlen bleiben nach dem Neuladen", async () => {
    await gehe("/einstellungen/lernen");
    await seite.getByLabel("Neue Karten am Tag").fill("12"); await seite.keyboard.press("Tab");
    await zeile("Artikel übergehen").click(); await warte(400);
    await neuLaden();
    soll((await seite.getByLabel("Neue Karten am Tag").inputValue()) === "12", "Zahl weg");
    soll((await ausDb("settings")).find((s) => s.key === "einstellungen").value.neuGesamtProTag === 12, "nicht gespeichert");
  });

  let datei = "";
  await schritt("Alles sichern: die Datei enthält jede Karte, die Übersicht weiß davon", async () => {
    await gehe("/einstellungen/daten");
    datei = await herunter(() => knopf("Alles sichern").click());
    soll(JSON.parse(datei).karten.length >= (await ausDb("cards")).length, "Karten fehlen");
    await seite.getByText("Gesichert:").waitFor();
    await gehe("/einstellungen"); soll((await wert("Daten und Sicherung")).startsWith("heute"), await wert("Daten und Sicherung"));
  });

  await schritt("Dieselbe Datei ersetzt den Stand, danach ist alles wieder da", async () => {
    const vorher = (await ausDb("cards")).map((k) => k.id).sort().join();
    await gehe("/einstellungen/daten");
    await seite.locator("input[type=file]").setInputFiles({ name: "sicherung.json", mimeType: "application/json", buffer: Buffer.from(datei) });
    const vorherDatei = await herunter(() => knopf("Alles ersetzen").click());
    soll(JSON.parse(vorherDatei).karten.length > 0, "Datei von vorher leer");
    await seite.getByText("Ersetzt.").waitFor();
    soll((await ausDb("cards")).map((k) => k.id).sort().join() === vorher, "andere Karten");
    soll(Number(await wert("Kopien auf diesem Gerät")) >= 1, "keine Kopie davor");
  });

  await schritt("Eine fremde Datei ändert nichts", async () => {
    await seite.locator("input[type=file]").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{\"a\":1}") });
    soll(await knopf("Alles ersetzen").isDisabled() && await knopf("Dazulegen").isDisabled(), "ließe sich einlesen");
    await seite.keyboard.press("Escape");
  });

  await schritt("Hilfe: suchen, lesen, zurück", async () => {
    await gehe("/hilfe"); await seite.getByLabel("In der Hilfe suchen").fill("daten sehen"); await warte(200);
    await seite.locator(".teil .listenzeile").first().click(); await warte(400);
    soll((await text(".hilfe-antwort")).length > 40, "keine Antwort");
  });

  const cloud = await cloudAnschliessen(seite);
  await schritt("Cloud: Projekt eintragen, falsche Adresse wird erklärt, dann anmelden", async () => {
    await gehe("/einstellungen/cloud"); await knopf("Projekt eintragen").click();
    await seite.getByLabel("Adresse (Project URL)").fill("kein projekt"); await seite.getByLabel("Öffentlicher Schlüssel").fill(CLOUD_SCHLUESSEL);
    await knopf("Merken").click(); await seite.locator(".dialog .auskunft.schlecht").waitFor();
    await seite.getByLabel("Adresse (Project URL)").fill(CLOUD_ADRESSE); await knopf("Merken").click();
    await seite.getByText("Dein Projekt antwortet.").waitFor();
    await seite.getByLabel("E-Mail").fill("a@example.org"); await seite.getByLabel("Passwort", { exact: true }).fill("nur-zur-probe");
    /* Die Uhr steht: Endet der Lauf in der Millisekunde seiner letzten Meldung, stand sonst weiter „Noch nicht abgeglichen“ da. */
    await seite.evaluate(() => { const t = Date.now(); window.uhrLaeuft = Date.now; Date.now = () => t; });
    await seite.getByRole("button", { name: "Anmelden", exact: true }).click();
    await seite.getByText("Zuletzt abgeglichen heute").waitFor({ timeout: 15000 }).finally(() => seite.evaluate(() => { Date.now = window.uhrLaeuft; }));
    soll(cloud.zeilen.size > 100, "nur " + cloud.zeilen.size + " Zeilen angekommen");
    await gehe("/einstellungen"); await warte(300); soll((await wert("Cloud")) === "verbunden", await wert("Cloud"));
  });

  await schritt("Zweiter Faktor: einrichten, neu anmelden nur mit Code, wieder ausschalten", async () => {
    await gehe("/einstellungen/cloud"); await zeile("Zweiter Faktor").click();
    await seite.locator(".dialog img.qr").waitFor();
    const code = seite.getByLabel("Code aus deiner Code-App");
    await code.fill("000000"); await knopf("Einschalten").click();
    await seite.locator(".dialog").getByText("Der Code stimmt nicht.").waitFor();
    await code.fill("123456"); await knopf("Einschalten").click();
    await seite.getByText("Der zweite Faktor ist an.").waitFor();
    await zeile("Hier abmelden").click(); await seite.locator(".dialog").getByRole("button", { name: "Abmelden" }).click();
    await seite.getByLabel("E-Mail").fill("a@example.org"); await seite.getByLabel("Passwort", { exact: true }).fill("nur-zur-probe");
    await seite.getByRole("button", { name: "Anmelden", exact: true }).click();
    await code.waitFor();
    soll((await seite.getByRole("button", { name: "Jetzt abgleichen" }).count()) === 0, "ohne Code schon drin");
    await code.fill("123456"); await knopf("Bestätigen").click();
    await seite.getByText("Zuletzt abgeglichen heute").waitFor({ timeout: 15000 });
    await zeile("Zweiter Faktor").click(); await code.fill("123456"); await knopf("Ausschalten").click();
    await seite.getByText("Der zweite Faktor ist aus.").waitFor();
    soll(!cloud.faktor.an, "steht noch");
  });

  await schritt("Einladen und zurücknehmen", async () => {
    await gehe("/einstellungen/cloud"); await zeile("Einladungen").click();
    await seite.getByPlaceholder("E-Mail-Adresse").fill("b@example.org"); await knopf("Einladen").click();
    await seite.locator(".dialog .listenzeile", { hasText: "b@example.org" }).waitFor();
    await seite.getByRole("button", { name: /Einladung für b@example.org/ }).click();
    await seite.getByRole("button", { name: "Zurücknehmen", exact: true }).click(); await warte(400);
    soll(cloud.einladungen.size === 0, "steht noch da");
    await seite.keyboard.press("Escape");
  });

  await schritt("Konto löschen braucht das Wort, Abmelden lässt die Karten hier", async () => {
    await zeile("Konto löschen").click(); await seite.locator(".dialog input").fill("ja"); await knopf("Endgültig löschen").click();
    await seite.getByText("Nicht gelöscht").waitFor();
    const karten = (await ausDb("cards")).length;
    await zeile("Hier abmelden").click(); await seite.locator(".dialog").getByRole("button", { name: "Abmelden" }).click();
    await seite.getByLabel("E-Mail").waitFor();
    soll((await ausDb("cards")).length === karten, "Karten fehlen");
  });
  cloud.zu();
}
