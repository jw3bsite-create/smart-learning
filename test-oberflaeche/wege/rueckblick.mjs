/* Fortschritt, Einschätzung und Auswertung. */
import { einspielen } from "../hilfen.mjs";
export async function pruefen({ seite, schritt, soll, warte, gehe, knopf, ausDb, schutzVorbei }) {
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
  await schritt("Beim Durchgehen springt nichts, und die Seite wird nicht breiter", async () => {
    await gehe("/statistik", 900);
    const stand = await seite.evaluate(async () => {
      const feld = document.querySelector(".linienfeld"), lagen = new Set(), texte = new Set();
      const druck = (key) => feld.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      druck("Home");
      for (let i = 0; i < 14; i += 1) {
        await new Promise((x) => { requestAnimationFrame(x); });
        lagen.add(Math.round(feld.getBoundingClientRect().top)); texte.add(document.querySelector(".rueck-stand").innerText);
        druck("ArrowRight");
      }
      return { lagen: [...lagen], texte: [...texte], breit: document.scrollingElement.scrollWidth - innerWidth };
    });
    soll(stand.lagen.length === 1, "die Linien rücken: " + stand.lagen);
    soll(stand.texte.length > 10 && stand.texte.some((t) => /an Karten geschrieben/.test(t)), "der Text wechselt nicht: " + stand.texte[0]);
    soll(stand.breit <= 0, "seitlich zu breit um " + stand.breit);
  });
  const abschnitt = (name) => seite.locator(".rueckblick section").filter({ has: seite.getByRole("heading", { name, exact: true }) });
  await schritt("Was sitzt: vier Schichten, nach unten dunkler, ergeben zusammen den Bestand", async () => {
    await gehe("/statistik", 900);
    const kasten = abschnitt("Was sitzt"), teile = await kasten.locator(".tiefen b").allInnerTexts();
    const bestand = Number(/von (\d+) Abfragen/.exec(await kasten.locator("p.neben").innerText())?.[1]);
    soll(teile.length === 4 && bestand > 0 && teile.reduce((n, t) => n + Number(t), 0) === bestand, teile.join(" + ") + " ist nicht " + bestand);
    const hell = await kasten.locator(".tiefen li").evaluateAll((liste) => liste.map((e) => getComputedStyle(e).backgroundColor.match(/\d+/g).reduce((n, x) => n + Number(x), 0)));
    soll(hell.every((h, i) => !i || h < hell[i - 1]), "nicht dunkler nach unten: " + hell);
  });
  await schritt("Was heute dran ist, steht unter Fortschritt und in der Rundenauswahl gleich", async () => {
    const satz = await abschnitt("Was sitzt").locator("p.neben").innerText();
    const dran = /Heute: (\d+ fällig(?:, (\d+) neu)?)\./.exec(satz);
    soll(dran, satz);
    await gehe("/start", 900);
    await seite.locator(".abruf").dispatchEvent("contextmenu"); await warte(500);
    const blatt = seite.getByRole("dialog");
    soll((await blatt.locator("p.neben").innerText()) === dran[1], "im Blatt: " + await blatt.locator("p.neben").innerText() + ", sonst: " + dran[1]);
    const alle = parseInt(dran[1], 10) + Number(dran[2] || 0);
    soll(await blatt.getByRole("button", { name: "Alle " + alle, exact: true }).count() === 1, "kein Knopf „Alle " + alle + "“");
    await seite.keyboard.press("Escape"); await warte(400);
    await gehe("/statistik", 900);
  });
  await schritt("Logbuch: Ein Tipp auf die Lerntage zeigt dieselbe Reihe wie der Fortschritt und führt dorthin", async () => {
    const reihe = await abschnitt("In Folge").locator(".rueck-zahl").innerText(), satz = await abschnitt("In Folge").locator("p.neben").innerText();
    await gehe("/start", 900);
    soll(!await seite.locator(".fisch").count(), "der Fisch schwimmt auf der Startseite");
    await seite.locator(".start-woche").click();
    const blatt = seite.getByRole("dialog", { name: "Logbuch" });
    await blatt.waitFor();
    soll(await blatt.locator(".fisch").count() === 1, "kein Fisch im Logbuch");
    soll(await blatt.locator(".logbuch-tage").innerText() === reihe + " am Stück", "im Logbuch: " + await blatt.locator(".logbuch-tage").innerText() + ", im Fortschritt: " + reihe);
    const wert = (name) => blatt.locator(".listenzeile").filter({ hasText: name }).locator(".zeile-wert").innerText();
    const beste = await wert("Längste Reihe"), laenger = /längste Reihe waren (\d+ Tage?)/.exec(satz)?.[1];
    soll(beste === (laenger || reihe), "längste Reihe: " + beste + ", sonst: " + (laenger || reihe));
    soll(/^[0-2] von 2$/.test(await wert("Ruhetage übrig")), "Ruhetage: " + await wert("Ruhetage übrig"));
    await seite.keyboard.press("Escape"); await warte(400);
    soll(!await seite.getByRole("dialog").count(), "Esc schließt nicht");
    await seite.locator(".start-woche").click();
    await blatt.getByRole("button", { name: "Fortschritt ansehen" }).click(); await warte(900);
    soll((await seite.evaluate(() => location.hash)) === "#/statistik" && !await seite.getByRole("dialog").count(), "nicht beim Fortschritt");
  });
  await schritt("Zeit je Fach führt ins Fach, Stapel in den Stapel", async () => {
    await seite.locator(".zeit-fach").first().click();
    await seite.locator(".fach-lote, .fach-kopf, h1").first().waitFor();
    soll((await seite.evaluate(() => location.hash)).startsWith("#/fach/"), "kein Fach offen");
    await gehe("/statistik", 900);
    await abschnitt("Stapel").locator(".stapel-zeile").first().click();
    await warte(500);
    soll((await seite.evaluate(() => location.hash)).startsWith("#/stapel/"), "kein Stapel offen");
    await gehe("/statistik", 900);
    const zeilen = await abschnitt("Stapel").locator(".stapel-zeile-zusatz").allTextContents();
    soll(zeilen.length === 5 && zeilen.every((z) => /^\d+ von \d+ fest(, \d+ vertraut)?$/.test(z)), "es steht: " + zeilen.join(" | "));
    soll(await abschnitt("Stapel").locator(".stapel-zeile .lote-klein").count() === 5, "keine Linien");
    await abschnitt("Stapel").getByRole("button", { name: /^Alle Stapel/ }).click(); await warte(500);
    await seite.locator(".dialog .stapel-zeile").last().click(); await warte(900);
    soll((await seite.evaluate(() => location.hash)).startsWith("#/stapel/") && !await seite.locator(".dialog").count(), "aus dem Blatt kein Stapel offen");
  });
  await schritt("Zuletzt geübt: vier gleiche Runden eines Tages sind eine Zeile", async () => {
    const mittag = new Date(); mittag.setHours(12, 0, 0, 0); mittag.setDate(mittag.getDate() - 1);
    const runde = (i, mehr) => ({ id: "zr" + i, setId: null, subjectId: null, modus: "abrufen", zeit: mittag.getTime() + i * 60000, updatedAt: 1, richtig: 4, gesamt: 5, dauer: 33600, ...mehr });
    await einspielen(seite, { sessions: [runde(1), runde(2), runde(3), runde(4, { richtig: 6, gesamt: 6 }), runde(5, { modus: "fragen" })] });
    await seite.reload(); await warte(900);
    await gehe("/statistik", 900);
    const texte = (await abschnitt("Zuletzt geübt").locator(".listenzeile").allTextContents()).join(" | ");
    soll(texte === "Alle FächerSchnellrunde, 4 von 5 richtig, 34 Sek.gestern | Alle FächerAbrufen, 4 Runden, 18 von 21 richtiggestern", "es steht: " + texte);
  });
  await schritt("Einschätzung: dieselbe Zahl wie unter Mehr", async () => {
    await gehe("/mehr");
    const satz = await seite.locator(".stand-karte").filter({ hasText: "Einschätzung" }).innerText();
    await gehe("/kalibrierung");
    soll(satz.includes(await zahl()), "unter Mehr steht: " + satz);
    soll(await seite.locator(".faeden > div").count() >= 3, "die Linien fehlen");
  });
  await schritt("Die Runde auf der Startseite zählt zur Lernzeit, eine offen gelassene Startseite nicht", async () => {
    /* Im Prüfbrowser fehlt der Fokus; die Uhr springt vor, damit niemand zwei Minuten wartet. */
    await seite.evaluate(() => { const echt = Date.now; window.__vor = 0; Date.now = () => echt() + window.__vor; document.hasFocus = () => true; });
    const vor = (sek) => seite.evaluate((s) => { window.__vor += s * 1000; }, sek);
    const bekannt = new Set((await ausDb("lernzeit")).map((z) => z.id)), neue = async () => (await ausDb("lernzeit")).filter((z) => !bekannt.has(z.id));
    const abrufe = async () => (await ausDb("reviews")).filter((r) => r.flag === "normal").length;
    await gehe("/start", 900);
    for (let i = 0; i < 4; i += 1) { await seite.mouse.click(10, 60); await seite.evaluate(() => window.scrollBy(0, 40)); await vor(40); await warte(80); }
    await gehe("/mehr", 700);
    soll((await neue()).length === 0, "nur angesehen und doch gezählt: " + JSON.stringify(await neue()));
    await gehe("/start", 900);
    const vorher = await abrufe(), karte = async (denken, lesen) => {
      const e = seite.locator(".tagesfrage .einschaetzung button").nth(1), b = seite.locator(".tagesfrage .bewertung button").nth(2);
      await e.waitFor(); await vor(denken); await schutzVorbei(); await e.click(); await b.waitFor(); await vor(lesen); await schutzVorbei(); await b.click(); await warte(500);
    };
    await karte(20, 20); await karte(20, 20); await karte(20, 20);
    await karte(600, 20);                                             // zehn Minuten weg: Die Pause zählt nicht
    await gehe("/statistik", 1200);
    const da = await neue(), sekunden = da.map((z) => z.sekunden).sort((a, b) => b - a), n = (await abrufe()) - vorher;
    soll(n === 4 && da.length === 2 && da.every((z) => z.art === "lernen" && z.bereich === "abrufen") && sekunden[0] > 95 && sekunden[0] < 125 && sekunden[1] >= 20 && sekunden[1] < 35, n + " Abrufe, gezählt: " + JSON.stringify(da));
  });
  await schritt("Was sitzt: Bei 360 Punkten und großer Schrift bricht neben vierstelligen Zahlen kein Name", async () => {
    await gehe("/statistik", 900);
    const vorher = seite.viewportSize(), gebrochen = [];
    for (const breite of [390, 375, 360, 320]) {
      await seite.setViewportSize({ width: breite, height: 844 }); await warte(200);
      gebrochen.push(...await abschnitt("Was sitzt").locator(".tiefen").evaluate((e, b) => {
        document.documentElement.style.setProperty("--gr", "1.12");
        e.querySelectorAll("b").forEach((z, i) => { z.dataset.echt ??= z.textContent; z.textContent = 2345 - i; });
        const aus = [...e.querySelectorAll("strong")].filter((s) => s.offsetHeight > parseFloat(getComputedStyle(s).lineHeight) * 1.5).map((s) => b + ": " + s.textContent);
        if (e.scrollWidth > e.clientWidth) aus.push(b + ": zu breit");
        e.querySelectorAll("b").forEach((z) => { z.textContent = z.dataset.echt; });
        document.documentElement.style.removeProperty("--gr");
        return aus;
      }, breite));
    }
    await seite.setViewportSize(vorher);
    soll(!gebrochen.length, "gebrochen: " + gebrochen.join(", "));
  });
  await schritt("Logbuch: Solange ältere Antworten noch laden, steht keine Zahl da, und danach springt nichts", async () => {
    /* Ab 4.000 Antworten kommen zuerst nur 35 Tage. Der Rest wird hier zwei Sekunden aufgehalten. */
    const muster = (await ausDb("reviews")).find((r) => r.flag === "normal"), mittag = new Date().setHours(12, 0, 0, 0);
    await einspielen(seite, { reviews: Array.from({ length: 4800 }, (_, i) => ({ ...muster, id: "alt" + i, zeit: mittag - (100 + (i % 120)) * 86400000 + i * 100 })) });
    await seite.addInitScript(() => {
      const echt = IDBObjectStore.prototype.getAll;
      IDBObjectStore.prototype.getAll = function (...a) {
        const anfrage = echt.apply(this, a), ende = Date.now() + 2500;
        const halten = () => { if (Date.now() < ende) this.count().onsuccess = halten; };
        if (this.name === "reviews" && !a.length) halten();
        return anfrage;
      };
    });
    await gehe("/start"); await seite.reload();
    await seite.locator(".start-woche").click();
    const blatt = seite.getByRole("dialog", { name: "Logbuch" });
    await blatt.waitFor(); await warte(600);
    const frueh = await blatt.innerText(), hoch = (await blatt.boundingBox()).height, fisch = await blatt.locator(".fisch").evaluate((e) => getComputedStyle(e).visibility);
    soll(!/\d/.test(frueh) && fisch === "hidden", "vor dem Rest steht da: " + frueh.replace(/\n+/g, " / ") + ", Fisch " + fisch);
    await blatt.getByText("120 Tage").waitFor({ timeout: 8000 }); await warte(500);
    soll(Math.abs((await blatt.boundingBox()).height - hoch) < 1, "das Blatt springt von " + hoch + " auf " + (await blatt.boundingBox()).height);
    soll(await blatt.locator(".fisch").evaluate((e) => getComputedStyle(e).visibility === "visible"), "der Fisch fehlt");
    await seite.keyboard.press("Escape"); await warte(400);
  });
  /* Zuletzt, denn die vielen zusätzlichen Antworten verschöben die Zahlen der anderen Schritte. */
  await schritt("Auswertung: Regel ansehen, der Planer rechnet erst ab genug Wiederholungen", async () => {
    await gehe("/auswertung");
    await seite.locator(".listenzeile").filter({ hasText: "Kernpunkte abhaken" }).click();
    await seite.locator(".dialog").getByText("Kernpunkten").first().waitFor();
    await seite.keyboard.press("Escape");
    soll(await knopf("Planer anpassen").isDisabled(), "bei zu wenigen Wiederholungen lässt er sich starten");
    const da = (await ausDb("reviews")).filter((r) => r.flag === "normal");
    await einspielen(seite, { reviews: Array.from({ length: 12 }, (_, k) => da.map((r) => ({ ...r, id: r.id + "m" + k, cardId: r.cardId + "m" + k }))).flat() });
    await seite.reload();
    await gehe("/auswertung");
    /* Frei wird er erst, wenn auch die älteren der neuntausend Antworten geladen sind. */
    await knopf("Planer anpassen").click({ timeout: 20000 });
    await knopf("Noch einmal rechnen").waitFor({ timeout: 45000 });
  });
}
