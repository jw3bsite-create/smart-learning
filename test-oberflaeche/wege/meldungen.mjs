/* Wenn etwas schiefgeht: misslungenes Speichern, unbemerkte Fehler, eine abgestürzte Seite. */

export const lage = { fehlerErlaubt: true };

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, knopf, ausDb }) {
  const hinweis = () => seite.locator(".hinweis");

  await schritt("Ein Fehler im Hintergrund wird gesagt, nicht verschluckt", async () => {
    await gehe("/start", 600);
    soll(!await hinweis().count(), "es steht schon ein Hinweis da");
    await seite.evaluate(() => { Promise.reject(new Error("Probe: keine Verbindung")); }); await warte(300);
    soll(/Probe: keine Verbindung/.test(await hinweis().innerText()), "der Grund fehlt");
    await knopf("Ausblenden").click(); await warte(200);
    soll(!await hinweis().count(), "der Hinweis bleibt stehen");
    await gehe("/abrufen/alle", 900);
    await seite.evaluate(() => { Promise.reject(new Error("Probe")); }); await warte(300);
    soll((await hinweis().boundingBox()).y < 200, "in einer Runde liegt der Hinweis auf den Antworten");
    await knopf("Ausblenden").click();
  });
  await schritt("Misslungenes Speichern: Hinweis mit Notsicherung, danach geht es wieder", async () => {
    await gehe("/stapel/s0_0/bearbeiten", 800);
    await seite.evaluate(() => { window.echt = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = () => { throw new DOMException("Der Speicher ist voll", "QuotaExceededError"); }; });
    await seite.getByLabel("Name des Stapels").fill("Ableiten"); await seite.keyboard.press("Tab"); await warte(900);
    soll(await seite.getByRole("alert").filter({ hasText: "Speichern hat nicht geklappt" }).count() === 1, "kein Hinweis");
    const [datei] = await Promise.all([seite.waitForEvent("download"), knopf("Notsicherung").click()]);
    soll(/notsicherung/.test(datei.suggestedFilename()), datei.suggestedFilename());
    await seite.evaluate(() => { IDBObjectStore.prototype.put = window.echt; });
    await knopf("Ausblenden").click();
    await seite.getByLabel("Name des Stapels").fill("Ableiten üben"); await seite.keyboard.press("Tab"); await warte(900);
    soll((await ausDb("sets")).some((s) => s.title === "Ableiten üben"), "danach wird nicht mehr gespeichert");
  });
  await schritt("Eine abgestürzte Seite: die Leiste bleibt, ein neuer Versuch genügt", async () => {
    await seite.evaluate(() => { window.location.hash = "/start"; }); await warte(500);
    await seite.evaluate(() => { window.echt = Math.max; Math.max = (...a) => { if (window.location.hash === "#/stapel/s0_0") throw new Error("Probe: Absturz"); return window.echt(...a); }; window.location.hash = "/stapel/s0_0"; });
    await warte(700);
    soll(await seite.getByText("Diese Seite ist hängen geblieben").count() === 1, "die Absturzseite fehlt");
    soll(await seite.locator(".hauptleiste").count() === 1, "die Leiste ist mit weg");
    await seite.evaluate(() => { Math.max = window.echt; });
    await knopf("Noch einmal versuchen").click(); await warte(500);
    soll(await weg() === "/stapel/s0_0" && await seite.locator(".stapel-seite h1").count() === 1, "die Seite kommt nicht zurück");
  });
}
