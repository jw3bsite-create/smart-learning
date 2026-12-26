/* Ganz neu: der erste Start einmal ganz durch, dann Beispieldaten und Texterkennung. Die übrigen Wege stehen in einfuehrung.mjs. */
export const lage = { leer: true, abitur: true };

export async function pruefen({ seite, schritt, soll, warte, gehe, knopf, ausDb, neuLaden }) {
  const erst = () => seite.evaluate(() => JSON.parse(localStorage.getItem("kk:erststart") || "null"));
  const titel = (name) => seite.getByRole("heading", { name }).waitFor({ timeout: 8000 });
  const kurz = (name) => seite.getByRole("button", { name, exact: true }).first().click();

  await schritt("Willkommen, Jahr: nichts wird geschrieben, solange eingerichtet wird", async () => {
    await titel("Lernen, was bleibt.");
    soll(!(await seite.locator(".hauptleiste").count()), "Leiste schon da");
    await kurz("Loslegen"); await titel("Wann machst du Abitur?");
    soll(await knopf("Weiter").isDisabled(), "ginge ohne Antwort weiter");
    await kurz("Ich lerne für etwas anderes"); soll(await knopf("Weiter").isEnabled(), "etwas anderes geht nicht");
    await seite.locator(".abi-jahre .pille").nth(1).click(); await warte(400);
    soll(Number(await seite.locator(".abi-tage strong").innerText()) > 300, "keine Tage");
    soll(!(await seite.evaluate(() => localStorage.getItem("kk:abitur"))), "Jahr schon geschrieben");
    await kurz("Weiter");
  });
  await schritt("Fächer: antippen, ergänzen, nach dem Neuladen und nach Zurück ist alles noch da", async () => {
    await kurz("Deutsch"); await kurz("Englisch"); await kurz("Anderes Fach eintragen");
    await seite.getByLabel("Anderes Fach").fill("mathe"); await seite.keyboard.press("Enter");
    await seite.getByLabel("Anderes Fach").fill("Kunst"); await seite.keyboard.press("Enter");
    const gewaehlt = () => seite.locator(".erst-fach[aria-pressed=true]").allInnerTexts();
    soll((await gewaehlt()).join() === "Mathematik,Deutsch,Englisch,Kunst", "gewählt: " + (await gewaehlt()).join());
    await neuLaden(); await titel("Welche Fächer hast du?");
    soll((await gewaehlt()).length === 4, "nach dem Neuladen: " + (await gewaehlt()).join());
    await kurz("Zurück"); soll(await seite.locator(".abi-jahre .pille[aria-pressed=true]").count() === 1, "Jahr weg");
    await kurz("Weiter"); await kurz("Englisch");
    await seite.getByText("Weiter mit 3 Fächern").click();
    soll(!(await ausDb("subjects")).length, "Fächer schon angelegt");
  });
  await schritt("Mitbringen öffnet das Blatt, Abbrechen führt an dieselbe Stelle", async () => {
    await kurz("Mitbringen Aus Foto, Text, Datei oder Quizlet"); await seite.locator(".dialog").getByText("Aus Quizlet").waitFor();
    soll(!(await seite.locator(".dialog").getByText("Selbst schreiben").count()), "Selbst schreiben steht doppelt");
    await seite.keyboard.press("Escape"); await warte(400); await titel("Woher kommen deine ersten Karten?");
  });
  await schritt("Die Karte zur Probe: einschätzen, aufdecken, bewerten, auch nach dem Neuladen", async () => {
    await seite.getByText("Erst ausprobieren").click(); await seite.getByText("Erst einschätzen, dann aufdecken").waitFor();
    soll(!(await seite.getByText("werden", { exact: true }).count()), "Lösung zu früh"); await warte(500);
    await seite.locator(".einschaetzung button").first().click(); await seite.getByText("Du warst dir sicher. Stimmte das?").waitFor();
    soll(await seite.locator(".bewertung button").count() === 4, "nicht die Noten des Abrufens");
    await neuLaden(); await seite.getByText("Nicht „bekommen“, das heißt „to get“.").waitFor();
    await seite.locator(".bewertung button").nth(2).click(); await seite.getByText("Sicher und richtig: Dein Gefühl hat gestimmt.").waitFor();
    /* Safari färbt den Streifen hinter seiner Leiste nach dem Hintergrund des klebenden Fußes (Regel 303). */
    soll(await seite.evaluate(() => { const f = getComputedStyle(document.querySelector(".erst-fuss")); return f.position === "sticky" && f.backgroundColor === getComputedStyle(document.body).backgroundColor; }), "der Fuß ist nicht deckend");
    await kurz("Zur Startseite");
  });
  await schritt("Danach der Home-Bildschirm: umschalten, neu laden, installieren, und er kommt nur einmal", async () => {
    await titel("Hol dir Anchor auf den Home-Bildschirm.");
    soll(!(await seite.locator(".hauptleiste, .hinweisrunde").count()), "Leiste oder Hinweise schon da");
    soll(await seite.locator(".pille[aria-pressed=true]").innerText() === "Android", "Gerät nicht erkannt");
    await seite.getByText("Was du eingerichtet hast, ist dort schon da.").waitFor();
    await kurz("iPhone"); await seite.getByText("„Als Web-App öffnen“ anlassen").waitFor(); await seite.getByText("Auf dem iPhone fängt sie leer an").waitFor();
    soll(!(await seite.locator(".home-mitnehmen").count()), "spricht von eigenen Karten");
    await neuLaden(); await titel("Hol dir Anchor auf den Home-Bildschirm."); await seite.getByText("In Chrome auf").waitFor();
    await seite.evaluate(() => { const e = new Event("beforeinstallprompt"); e.prompt = async () => { window.gefragt = true; }; e.userChoice = Promise.resolve({ outcome: "accepted" }); window.dispatchEvent(e); });
    await kurz("Installieren"); await seite.getByText("Öffne Anchor jetzt über das neue Symbol.").waitFor();
    soll(await seite.evaluate(() => window.gefragt), "der Browser wurde nicht gefragt");
    await kurz("Später, im Browser weiter"); await seite.locator(".hinweis-karte").waitFor();
  });
  await schritt("Angelegt sind genau die Fächer und das Jahr, von der Probe nichts", async () => {
    await warte(2400);
    soll((await ausDb("subjects")).map((f) => f.name).sort().join() === "Deutsch,Kunst,Mathematik", "Fächer: " + (await ausDb("subjects")).map((f) => f.name).join());
    soll((await ausDb("stellen")).some((s) => s.id === "abitur" && s.inhalt.jahr), "Jahr liegt nicht im Bestand");
    for (const a of ["sets", "cards", "cardstates", "reviews", "sessions", "lernzeit"]) soll(!(await ausDb(a)).length, a + " ist nicht leer");
  });
  await schritt("Fünf Hinweise zeigen auf ihren Eintrag, ragen nirgends hinaus und gehen nach dem Neuladen weiter", async () => {
    for (const [i, reiter] of [3, 1, 2, 0, 4].entries()) {
      await seite.getByText(i + 1 + " von 5").waitFor(); await warte(600);
      const m = await seite.evaluate((r) => { const f = (w) => document.querySelector(w).getBoundingClientRect(), k = f(".reiter[data-i='" + r + "']"), ring = f(".hinweis-ring"), karte = f(".hinweis-karte");
        return { ab: Math.abs(k.x + k.width / 2 - ring.x - ring.width / 2) + Math.abs(k.y + k.height / 2 - ring.y - ring.height / 2), rand: karte.x < 0 || karte.right > innerWidth || karte.y < 0, liegt: karte.bottom > k.top }; }, reiter);
      soll(m.ab < 3 && !m.rand && !m.liegt, i + 1 + ": " + JSON.stringify(m));
      if (i === 2) await neuLaden();
      if (i < 4) await kurz("Weiter");
    }
    await kurz("Fertig"); await warte(400);
    soll((await erst()).schritt === "fertig" && !(await seite.locator(".hinweisrunde").count()), "Hinweise noch da");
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
  await schritt("die leere Startseite zeigt den nächsten Schritt", async () => {
    await gehe("/start");
    await seite.getByRole("heading").first().waitFor({ timeout: 8000 });
    await knopf("Stapel anlegen").click();
    await seite.locator(".dialog").waitFor();
    await seite.keyboard.press("Escape"); await warte(400);
  });
  await schritt("Abrufen ohne Karten führt zum Anlegen", async () => {
    await gehe("/abrufen/alle");
    await seite.getByText("Noch keine Karten.").waitFor();
    await knopf("Stapel anlegen").click();
    await seite.locator(".dialog").waitFor();
  });
  await schritt("„Beispiele ansehen“ führt genau zum Abschnitt, der normale Weg sieht aus wie immer", async () => {
    await gehe("/einstellungen/erweitert"); await seite.getByText("Beispieldaten anlegen").waitFor(); await warte(700);
    soll(!(await seite.locator(".beispiele.gezeigt, .beispiele .knopf").count()) && (await seite.evaluate(() => scrollY)) === 0, "hebt sich auch ohne den Knopf ab");
    await gehe("/start"); await kurz("Beispiele ansehen"); await seite.locator(".beispiele.gezeigt").waitFor(); await warte(1500);
    const m = await seite.evaluate(() => { const k = document.querySelector(".beispiele.gezeigt").getBoundingClientRect(), l = document.querySelector(".hauptleiste").getBoundingClientRect(); return { zuSehen: k.top > 60 && k.bottom < l.top, fokus: document.activeElement.textContent }; });
    soll(m.zuSehen && m.fokus === "Beispieldaten anlegen", JSON.stringify(m));
  });
  await schritt("Beispieldaten lassen sich anlegen, danach geht es zur Startseite", async () => {
    await knopf("Beispieldaten anlegen").click();
    for (let i = 0; i < 40 && (await ausDb("sets")).length === 0; i += 1) await warte(250);
    soll((await ausDb("sets")).length > 0, "keine Stapel angelegt");
    const namen = (await ausDb("subjects")).filter((f) => !f.deleted).map((f) => f.name);
    soll(new Set(namen).size === namen.length, "Fach doppelt: " + namen.join(", "));
    await seite.locator(".beispiele").getByText("zwölf Wochen Verlauf angelegt").waitFor();
    await seite.locator(".beispiele").getByText("Entfernen kannst du sie jederzeit hier").waitFor();
    await kurz("Zur Startseite");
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
