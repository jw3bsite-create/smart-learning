/* Ganz neu: leerer Bestand, Beispieldaten, Texterkennung. */
export const lage = { leer: true };

export async function pruefen({ seite, schritt, soll, warte, gehe, knopf, ausDb }) {
  await schritt("die Startseite begrüßt und zeigt den nächsten Schritt", async () => {
    await seite.getByRole("heading").first().waitFor({ timeout: 8000 });
    soll(await seite.locator(".start-leer .knopf").count(), "kein nächster Schritt");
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
