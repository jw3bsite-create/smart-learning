/* Ganz neu: leerer Bestand, Beispieldaten, Texterkennung. */
export const lage = { leer: true, abitur: true };

export async function pruefen({ seite, schritt, soll, warte, gehe, knopf, ausDb, neuLaden }) {
  await schritt("gefragt wird einmal nach dem Abiturjahr, das Übrige wartet", async () => {
    await seite.getByRole("heading", { name: "Wann machst du Abitur?" }).waitFor({ timeout: 8000 });
    soll(await knopf("Weiter").isDisabled(), "ginge ohne Jahr weiter");
    soll(!(await seite.locator(".hauptleiste").count()), "Leiste schon da");
    await seite.locator(".abi-jahre .pille").nth(1).click(); await warte(400);
    soll(Number(await seite.locator(".abi-tage strong").innerText()) > 300, "keine Tage");
    await knopf("Weiter").click();
    await seite.locator(".start-ziele .ziel-rest, .start-leer").first().waitFor();
    await warte(2400);
    soll((await ausDb("stellen")).some((s) => s.id === "abitur" && s.inhalt.jahr), "liegt nicht im Bestand");
    await neuLaden(); await seite.locator(".start-leer").waitFor({ timeout: 8000 });
  });
  await schritt("in den Einstellungen lässt sich der Tag ändern und das Zählen beenden", async () => {
    await gehe("/einstellungen/abitur");
    const jahr = (await seite.locator(".abi-jahre .pille[aria-pressed=true]").innerText()).trim();
    await seite.locator(".abi-termin input").fill(jahr + "-05-03");
    await seite.getByText("Ab 3. Mai " + jahr).waitFor();
    await knopf("Nicht mehr zählen").click(); await warte(200);
    soll((await seite.locator(".abi-tage strong").innerText()) === "–", "zählt weiter");
    await gehe("/einstellungen"); await seite.getByText("nicht gewählt").waitFor();
  });
  await schritt("die Startseite begrüßt und zeigt den nächsten Schritt", async () => {
    await gehe("/start");
    await seite.getByRole("heading").first().waitFor({ timeout: 8000 });
    await knopf("Erstes Fach anlegen").click();
    await seite.locator(".dialog").getByPlaceholder("Name, etwa Physik").waitFor();
    await seite.keyboard.press("Escape"); await warte(400);
  });
  await schritt("Abrufen ohne Karten führt zum Anlegen", async () => {
    await gehe("/abrufen/alle");
    await seite.getByText("Noch keine Karten.").waitFor();
    await knopf("Stapel anlegen").click();
    await seite.locator(".dialog").waitFor();
  });
  await schritt("Beispieldaten lassen sich anlegen", async () => {
    await gehe("/einstellungen/erweitert");
    await knopf("Beispieldaten anlegen").click();
    for (let i = 0; i < 40 && (await ausDb("sets")).length === 0; i += 1) await warte(250);
    soll((await ausDb("sets")).length > 0, "keine Stapel angelegt");
    await gehe("/start");
    await seite.locator(".tagesfrage").waitFor({ timeout: 5000 });
  });
  /* Die Sicherheitsregel sperrte das Programm einmal, und niemand merkte es.
     Ohne Sprachdatei, die käme aus dem Netz. */
  await schritt("Texterkennung: Programm und Kern starten unter der Sicherheitsregel", async () => {
    const antwort = await seite.evaluate(() => new Promise((f) => {
      const eigene = new URL("ocr/", document.baseURI).href;
      const w = new Worker(eigene + "worker.min.js");
      w.onmessage = (e) => { if (e.data.status !== "progress") { w.terminate(); f(e.data.status); } };
      w.onerror = (e) => f("Fehler: " + e.message);
      w.postMessage({ workerId: "w", jobId: "j", action: "load", payload: { options: { lstmOnly: true, corePath: eigene.slice(0, -1), logging: false } } });
      setTimeout(() => f("keine Antwort"), 15000);
    }));
    soll(antwort === "resolve", "Antwort: " + antwort);
  });
}
