/* Fortschritt, Einschätzung und Auswertung. */
export async function pruefen({ seite, schritt, soll, warte, gehe, knopf }) {
  const zahl = () => seite.locator(".rueck-zahl").first().innerText();
  await schritt("Fortschritt: mit den Pfeiltasten durch die Tage, in Wochen und als Tabelle", async () => {
    await gehe("/statistik", 900);
    const linien = seite.getByRole("slider", { name: "Lernzeit durchgehen" });
    await linien.focus();
    const heute = await linien.getAttribute("aria-valuetext");
    await seite.keyboard.press("ArrowLeft");
    const gestern = await linien.getAttribute("aria-valuetext");
    soll(gestern !== heute, "die Pfeiltaste wählt nichts");
    soll(gestern.includes(await zahl()), "oben steht nicht die Zeit des gewählten Tages");
    await knopf("Wochen").click();
    await seite.getByRole("slider", { name: "Lernzeit durchgehen" }).waitFor();
    soll(await seite.getByRole("slider", { name: "Lernzeit durchgehen" }).getAttribute("aria-valuemax") === "12", "es sind nicht zwölf Wochen");
    await knopf("Als Tabelle").click();
    soll(await seite.locator(".dialog .listenzeile").count() === 12, "die Tabelle hat nicht zwölf Zeilen");
    await seite.keyboard.press("Escape");
  });
  await schritt("Zeit je Fach führt ins Fach, Stapel in den Stapel", async () => {
    await seite.locator(".zeit-fach").first().click();
    await seite.locator(".fach-lote, .fach-kopf, h1").first().waitFor();
    soll((await seite.evaluate(() => location.hash)).startsWith("#/fach/"), "kein Fach offen");
    await gehe("/statistik", 900);
    await seite.locator(".rueckblick section").filter({ has: seite.getByRole("heading", { name: "Stapel", exact: true }) }).locator(".listenzeile").first().click();
    await warte(500);
    soll((await seite.evaluate(() => location.hash)).startsWith("#/stapel/"), "kein Stapel offen");
  });
  await schritt("Einschätzung: dieselbe Zahl wie unter Mehr", async () => {
    await gehe("/mehr");
    const satz = await seite.locator(".stand-karte").filter({ hasText: "Einschätzung" }).innerText();
    await gehe("/kalibrierung");
    soll(satz.includes(await zahl()), "unter Mehr steht: " + satz);
    soll(await seite.locator(".faeden > div").count() >= 3, "die Linien fehlen");
  });
  await schritt("Auswertung: Regel ansehen, Planer rechnen", async () => {
    await gehe("/auswertung");
    await seite.locator(".listenzeile").filter({ hasText: "Kernpunkte abhaken" }).click();
    await seite.locator(".dialog").getByText("Kernpunkten").first().waitFor();
    await seite.keyboard.press("Escape");
    await knopf("Planer anpassen").click();
    await knopf("Noch einmal rechnen").waitFor({ timeout: 45000 });
  });
}
