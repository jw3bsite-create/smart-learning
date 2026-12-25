/* Erklären und Prüfungen: anlegen, schreiben, weggehen, wiederkommen, abgeben. */
export async function pruefen({ seite, schritt, soll, warte, gehe, knopf }) {
  const feld = () => seite.locator(".ueben-seite textarea");
  const unten = (name) => seite.locator(".ueben-unten button").filter({ hasText: name });

  await schritt("Erklären: neues Thema, Text übersteht das Weggehen", async () => {
    await gehe("/erklaeren");
    await seite.getByRole("button", { name: "Neues Thema" }).click();
    await seite.getByLabel("Thema", { exact: true }).fill("Photosynthese");
    await seite.getByRole("button", { name: "Anfangen" }).click();
    await feld().fill("Pflanzen machen aus Licht, Wasser und Kohlendioxid Zucker.");
    await warte(300);
    await gehe("/erklaeren");
    await seite.locator(".listenzeile").filter({ hasText: "Photosynthese" }).click();
    soll((await feld().inputValue()).startsWith("Pflanzen machen"), "der Entwurf ist weg");
  });
  await schritt("ohne Sprachmodell wird die Fassung behalten", async () => {
    await seite.getByText("Hier ist kein Sprachmodell erreichbar.").waitFor();
    await unten("behalten").click();
    await gehe("/erklaeren");
    await seite.locator(".listenzeile").filter({ hasText: "Photosynthese" }).filter({ hasText: "Nicht geprüft" }).waitFor();
  });
  await schritt("Modell auf dem PC: Antwortet es nicht, steht es da, und nichts geht verloren; läuft es wieder, wird geprüft", async () => {
    const zugang = (adresse) => seite.evaluate((a) => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => {
      const t = q.result.transaction("settings", "readwrite"); t.objectStore("settings")[a ? "put" : "delete"](a ? { key: "ki", value: { anbieter: "lmstudio", adresse: a, angeschaltet: true, tagesbudget: 100 } } : "ki");
      t.oncomplete = () => { q.result.close(); f(); }; }; }), adresse);
    /* Statt des Netzes: Ein echter Fehlschlag stünde als Fehler in der Konsole. */
    await seite.evaluate(() => { const echt = window.fetch; window.modellAn = false;
      window.fetch = (ziel, ...rest) => { const url = String(ziel?.url || ziel);
        if (!url.includes("/modell-probe/")) return echt(ziel, ...rest);
        if (!window.modellAn) return Promise.reject(new TypeError("Load failed"));
        const warte = url.endsWith("/models") ? null : window.modellWartet;
        const luecke = [{ art: "luecke", stelle: "", frage: "Woher kommt die Energie?" }];
        const antwort = new Response(JSON.stringify(url.endsWith("/models") ? { data: [{ id: "probe" }] } : { choices: [{ message: { content: JSON.stringify(luecke) } }] }));
        return warte ? warte.then(() => antwort) : Promise.resolve(antwort); }; });
    const schalte = (an) => seite.evaluate((x) => { window.modellAn = x; }, an);
    await zugang("https://modell.beispiel.test/modell-probe");
    const oeffnen = async () => { await gehe("/erklaeren"); await seite.locator(".listenzeile").filter({ hasText: "Photosynthese" }).click(); await feld().waitFor(); };
    await oeffnen();
    await seite.getByText("Das Sprachmodell läuft auf deinem PC und ist gerade nicht erreichbar.").waitFor();
    const lang = "Pflanzen machen aus Licht, Wasser und Kohlendioxid Zucker und Sauerstoff, und das geschieht in den grünen Teilen der Blätter.";
    await feld().fill(lang);
    await unten("Fassung behalten").click();
    await schalte(true);
    await oeffnen();
    await unten("Lücken finden").click();
    await seite.getByText("Woher kommt die Energie?").waitFor();
    await schalte(false);
    await feld().fill(lang + " Die Energie kommt aus dem Licht.");
    await unten("Noch einmal prüfen").click();
    await seite.getByText("Deine Fassung ist behalten.").waitFor();
    soll(await seite.getByText("Woher kommt die Energie?").count(), "die offene Rückfrage ist weg");
    /* Weiterschreiben, während geprüft wird: Das späte Ergebnis lässt das Feld und die neuere Fassung stehen. */
    const neuer = lang + " Neuer Schluss.";
    for (const klappt of [true, false]) {
      await schalte(true); await oeffnen();
      await feld().fill(lang + " Geprüft " + klappt); await unten(/prüfen|finden/).waitFor();
      await seite.evaluate(() => { window.modellWartet = new Promise((gut, schlecht) => { window.modellFertig = (ja) => (ja ? gut() : schlecht(new TypeError("Load failed"))); }); window.modellWartet.catch(() => {}); });
      await unten(/^(Lücken finden|Noch einmal prüfen)$/).click(); await warte(300);
      await feld().fill(neuer); await unten("Ohne Prüfung behalten").click(); await warte(300);
      await seite.evaluate((ja) => { window.modellFertig(ja); window.modellWartet = null; }, klappt); await warte(500);
      soll((await feld().inputValue()) === neuer, "im Feld steht: " + (await feld().inputValue()).slice(-30));
    }
    await feld().fill(lang + " Die Energie kommt aus dem Licht."); await unten("Ohne Prüfung behalten").click(); await warte(300);
    await zugang(null);
    await seite.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("kk:erklaerung:")).forEach((k) => localStorage.removeItem(k)));
    await oeffnen();
    soll((await feld().inputValue()).endsWith("kommt aus dem Licht."), "die Fassung ist nicht im Bestand");
  });
  await schritt("Prüfung: anlegen, beginnen, abgeben, selbst beurteilen", async () => {
    await gehe("/pruefung");
    await seite.getByRole("button", { name: "Neue Prüfung" }).click();
    const d = seite.locator(".dialog");
    await d.getByLabel("Titel").fill("Probearbeit");
    await d.getByLabel("Aufgabe", { exact: true }).fill("Erkläre die Photosynthese.");
    await d.getByLabel(/Was darin stehen soll/).fill("Licht\n• Zucker");
    await d.getByLabel(/Minuten/).fill("30");
    await d.getByRole("button", { name: "Anlegen" }).click();
    await unten("Beginnen").click();
    await seite.getByRole("timer").waitFor();
    await feld().fill("Aus Licht wird Zucker.");
    await unten("Abgeben").click();
    await seite.locator(".dialog").getByRole("button", { name: "Abgeben" }).click();
    await seite.locator(".kriterium").first().getByRole("button", { name: "Da", exact: true }).click();
    await seite.getByRole("heading", { name: "1 von 2 stehen da" }).waitFor();
  });
  await schritt("Löschen einer Prüfung", async () => {
    await seite.locator(".abruf-kopf").getByRole("button", { name: "Mehr" }).click();
    await seite.getByRole("button", { name: "Löschen" }).or(seite.getByRole("menuitem", { name: "Löschen" })).first().click();
    await seite.locator(".dialog").getByRole("button", { name: "Löschen" }).click();
    await seite.getByRole("heading", { name: "Prüfungen" }).first().waitFor();
    await warte(300);
    soll(!(await seite.locator(".listenzeile").filter({ hasText: "Probearbeit" }).count()), "steht noch da");
  });
}
