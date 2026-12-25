/* Vorschläge der Startseite, die nach einer Entscheidung fragen: neue Karten verteilen, doppelte Stapel. */
export const lage = { bestand: { ungesehen: 300, kopien: 2 } };

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, neuLaden, ausDb }) {
  const eintrag = (text) => seite.locator(".vorschlag", { hasText: text });
  const limit = async () => (await ausDb("settings")).find((s) => s.key === "einstellungen").value.neuGesamtProTag || 0;
  const feld = seite.getByLabel("Neue Karten am Tag");

  const gibtEs = seite.locator(".vorschlag", { hasText: /gibt es zweimal/ });

  await schritt("Doppelte Stapel: im Leerlauf gefunden, ein Eintrag für beide, der Weg führt zum Vergleich", async () => {
    await gehe("/start", 300);
    await gibtEs.waitFor({ timeout: 12000 });
    soll(await gibtEs.count() === 1 && /^Zwei Stapel/.test(await gibtEs.innerText()), await gibtEs.innerText());
    await gibtEs.locator(".vorschlag-zeile").click(); await warte(700);
    soll((await weg()) === "/aehnlich" && await seite.locator(".aehnliche .listenzeile").count() === 2, await weg());
    await seite.goBack(); await warte(600);
  });

  await schritt("Ohne Änderung wird nach dem Neuladen nicht noch einmal gesucht", async () => {
    await seite.evaluate(() => { const d = JSON.parse(localStorage.getItem("kk:doppelte")); d.probe = 1; localStorage.setItem("kk:doppelte", JSON.stringify(d)); });
    await neuLaden(); await warte(6000);
    soll(await seite.evaluate(() => JSON.parse(localStorage.getItem("kk:doppelte")).probe === 1), "es wurde neu gerechnet");
    soll(await gibtEs.count() === 1, "der gemerkte Fund steht nicht da");
  });

  await schritt("Weggetippt kommt derselbe Fund nicht wieder, ein neuer schon", async () => {
    await gibtEs.getByRole("button", { name: /nicht mehr vorschlagen/ }).click(); await warte(2700);
    soll(!await gibtEs.count(), "steht noch da");
    soll((await ausDb("stellen")).find((s) => s.id === "vorschlag:doppelt")?.inhalt.namen.length === 2, "nicht im Bestand");
    await neuLaden(); await warte(500);
    soll(!await gibtEs.count(), "kommt wieder");
    /* Ein dritter Stapel wird verdoppelt, wie nach einem Abgleich. */
    await seite.evaluate(() => new Promise((fertig) => {
      const q = indexedDB.open("karteikasten");
      q.onsuccess = () => {
        const d = q.result, t = d.transaction(["sets", "cards"], "readwrite");
        const g = t.objectStore("cards").getAll();
        g.onsuccess = () => {
          const h = t.objectStore("sets").get("su");
          h.onsuccess = () => {
            t.objectStore("sets").put({ ...h.result, id: "sunoch", updatedAt: Date.now() });
            for (const k of g.result.filter((x) => x.setId === "su").slice(0, 299)) t.objectStore("cards").put({ ...k, id: "noch" + k.id, setId: "sunoch", updatedAt: Date.now() });
          };
        };
        t.oncomplete = () => { d.close(); fertig(); };
      };
    }));
    await neuLaden();
    await gibtEs.waitFor({ timeout: 15000 });
    soll(/^Einen Stapel/.test(await gibtEs.innerText()) && /Wortschatz/.test(await gibtEs.innerText()), await gibtEs.innerText());
  });

  await schritt("Neue Karten am Tag: Darunter steht die Folge, schon beim Tippen, ohne dass etwas gilt", async () => {
    await gehe("/einstellungen/lernen", 900);
    const satz = () => seite.locator(".listenzeile", { hasText: "Neue Karten am Tag" }).innerText();
    soll(/So kommen heute \d+ neue Karten auf einmal dazu/.test(await satz()), await satz());
    await feld.fill("2");
    soll(/Bei 2 am Tag hast du alles bis (Anfang|Mitte|Ende) \S+/.test(await satz()), await satz());
    soll((await limit()) === 0, "gilt schon beim Tippen");
    await feld.fill(""); await seite.keyboard.press("Tab"); await warte(300);
    soll((await limit()) === 0, "ein leeres Feld ist nicht frei");
    soll(!await seite.locator(".einst-vorschlag").count(), "der Vorschlag steht ungefragt da");
  });

  await schritt("Viel Ungesehenes ohne Limit: Vorschlag, ein Blick darauf ändert nichts", async () => {
    await gehe("/start", 900);
    soll(await eintrag("Neue Karten verteilen").count() === 1, "kein Vorschlag");
    await eintrag("Neue Karten verteilen").locator(".vorschlag-zeile").click(); await warte(700);
    soll((await weg()) === "/einstellungen/lernen/neu", await weg());
    soll(await seite.locator(".einst-vorschlag").isVisible(), "kein Wert zum Bestätigen");
    soll((await limit()) === 0, "schon geändert");
    await seite.goBack(); await warte(700);
    soll(await eintrag("Neue Karten verteilen").count() === 1, "der Vorschlag ist weg, obwohl nichts entschieden ist");
  });

  await schritt("Mit dem Kreuz ist er weg, auch nach dem Neuladen, und geht zu den anderen Geräten", async () => {
    await eintrag("Neue Karten verteilen").getByRole("button", { name: /nicht mehr vorschlagen/ }).click(); await warte(200);
    soll(!await eintrag("Neue Karten verteilen").count(), "steht noch da");
    soll((await weg()) === "/start", "das Kreuz führt weg");
    await warte(2600);                               // zwei Sekunden Ruhe, dann in den Bestand (Regel 217)
    soll((await ausDb("stellen")).some((s) => s.id === "vorschlag:neuedosis" && s.inhalt), "nicht im Bestand");
    /* Am anderen Gerät: Der Gerätespeicher weiß nichts, der Bestand schon. */
    await seite.evaluate(() => localStorage.removeItem("kk:vorschlagWeg:neuedosis"));
    await neuLaden(); await warte(700);
    soll(!await eintrag("Neue Karten verteilen").count(), "kommt nach dem Abgleich wieder");
    soll((await limit()) === 0, "geändert");
  });

  /* Getippt wird genau dorthin, wo der Knopf vor dem Tipp steht: Rückte er beim Verlassen des Felds weg, ginge der Tipp daneben. */
  const tipp = async (name) => { const b = await seite.getByRole("button", { name }).boundingBox(); await seite.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await warte(400); };
  await schritt("Solange der Vorschlag steht, ist eine getippte Zahl nur zum Ansehen", async () => {
    await gehe("/einstellungen/lernen/neu", 900);
    await feld.tap(); await feld.fill("20"); await seite.locator("h3").first().tap(); await warte(300);
    soll((await limit()) === 0, "beim Verlassen des Felds gespeichert");
    await feld.tap(); await feld.fill("20"); await tipp("So lassen");
    soll((await limit()) === 0 && !await seite.locator(".einst-vorschlag").count(), "nach „So lassen“ gilt " + (await limit()));
    soll((await feld.inputValue()) === "", "die Zahl steht noch im Feld");
    await feld.fill("7"); await seite.keyboard.press("Tab"); await warte(300);
    soll((await limit()) === 7, "danach gilt das Feld wieder nicht");
    const satz = () => seite.locator(".listenzeile", { hasText: "Neue Karten am Tag" }).innerText();
    await feld.fill(""); const vorschau = await satz(); await seite.keyboard.press("Tab"); await warte(300);
    soll(/So kommen heute \d+ neue/.test(vorschau) && vorschau === await satz(), "die Vorschau für „frei“ sagt: " + vorschau + " | dann: " + await satz());
  });

  await schritt("Bestätigen setzt den angebotenen Wert, nicht den getippten", async () => {
    await gehe("/start", 400); await gehe("/einstellungen/lernen/neu", 900);
    await feld.tap(); await feld.fill("77");
    const wert = Number(/Bei (\d+) am Tag/.exec(await seite.locator(".einst-vorschlag").innerText())[1]);
    await tipp("Übernehmen");
    soll([5, 10, 15, 20, 30].includes(wert) && (await limit()) === wert && (await feld.inputValue()) === String(wert), "gesetzt ist " + (await limit()) + " statt " + wert);
    soll(!await seite.locator(".einst-vorschlag").count(), "der Vorschlag steht noch da");
  });
}
