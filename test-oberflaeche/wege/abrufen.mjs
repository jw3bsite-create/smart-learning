/* Der wichtigste Weg: Startseite → Frage → Lösung → bewerten → Ende. */
export const lage = { bestand: { schwierig: true } };

const FRAGE = ".abruf-frage .frage";
const NOTE = (n) => ".bewertung button:nth-of-type(" + n + ")";

export async function pruefen(w) {
  const { seite, schritt, soll, warte, gehe, knopf, text, ausDb } = w;
  const heute = async () => (await ausDb("reviews")).filter((r) => r.zeit > Date.now() - 600000);
  const denken = () => warte(1100);          // Schneller zählt es als Durchklicken.

  /* „Sicher“ und dann „Nochmal“ hält inne (f8). */
  const lesen = async () => { await warte(1600); await knopf("Weiter").click(); await warte(400); };

  const rundeBeenden = async () => {
    await knopf("Runde beenden").click();
    await seite.getByRole("button", { name: "Beenden", exact: true }).click();
    await warte(400);
    soll(!(await seite.locator(".fortsetzen").count()), "die Runde ließ sich nicht beenden");
  };

  await schritt("Fehler von gestern: einer nach dem anderen, unter ihrem Namen", async () => {
    await gehe("/start");
    const los = seite.locator(".tagesfrage-fehler");
    const n = Number((await los.innerText()).match(/\d+/)[0]);
    await los.click();
    await denken();
    await knopf(/^Unsicher/).click();
    await seite.locator(".abruf-loesung").waitFor();
    /* Kurze Runden haben ein Stück je Karte, lange nennen die Zahl daneben. */
    const noch = seite.locator(".abruf-noch"), da = await noch.count() ? Number((await noch.innerText()).match(/\d+/)[0]) : await seite.locator(".abruf-balken > span").count();
    soll(da === n, "nicht alle " + n + " Fehler in der Runde, sondern " + da);
    await knopf("Runde verlassen").click();
    soll(/Fehler von gestern/.test(await text(".fortsetzen-los")), await text(".fortsetzen-los"));
    await rundeBeenden();
    await gehe("/start");
  });

  await schritt("Startseite: einschätzen führt mit derselben Karte zur Lösung", async () => {
    const frage = await text(".tagesfrage .frage");
    await denken();
    await knopf(/^Sicher/).click();
    await seite.locator(".abruf-loesung").waitFor();
    soll((await text(FRAGE)) === frage, "andere Frage: " + (await text(FRAGE)));
  });

  await schritt("Bewerten: Die nächste Frage steht sofort da, ihre Lösung noch nicht", async () => {
    const alt = await text(FRAGE);
    /* Jedes Bild ansehen: Mit der neuen Frage darf nie eine Lösung im Bild sein. */
    await seite.evaluate((vorige) => {
      window.blitzte = false;
      const sehen = () => {
        const f = document.querySelector(".abruf-frage .frage")?.innerText;
        if (f && f !== vorige && document.querySelector(".abruf-loesung")) window.blitzte = true;
        window.sieht = requestAnimationFrame(sehen);
      };
      sehen();
    }, alt);
    await warte(300);
    await seite.locator(NOTE(3)).click();
    await seite.locator(".einschaetzung").waitFor({ timeout: 400 });
    await warte(500);
    soll(!(await seite.evaluate(() => { cancelAnimationFrame(window.sieht); return window.blitzte; })), "die Lösung blitzte auf");
    soll((await text(FRAGE)) !== alt, "die Runde ging nicht weiter");
    const [r] = await heute();
    soll(r?.bewertung === 3 && r.konfidenz === 1 && r.flag === "normal", "verbucht: " + JSON.stringify(r));
  });

  await schritt("Rückgängig bringt dieselbe Karte zurück, nichts bleibt verbucht", async () => {
    const jetzt = await text(FRAGE);
    await knopf("Rückgängig").click();
    await seite.locator(NOTE(1)).waitFor();
    soll((await text(FRAGE)) !== jetzt, "falsche Karte");
    await warte(300);
    soll((await heute()).length === 0, "die Bewertung steht noch da");
    await seite.locator(NOTE(1)).click();
    await lesen();
    soll((await heute())[0]?.bewertung === 1, "die neue Bewertung fehlt");
  });

  await schritt("Verlassen und fortsetzen: dieselbe Karte, der getippte Text ist da", async () => {
    await knopf("Lieber tippen").click();
    await seite.keyboard.type("halb getippt");
    const frage = await text(FRAGE);
    await knopf("Runde verlassen").click();
    const leiste = seite.locator(".fortsetzen-los");
    await leiste.waitFor();
    soll(/noch \d von 5/.test(await leiste.innerText()), await leiste.innerText());
    await leiste.click();
    await seite.locator(".abruf-feld input").waitFor();
    soll((await text(FRAGE)) === frage, "andere Karte");
    soll((await seite.locator(".abruf-feld input").inputValue()) === "halb getippt", "der Text ist weg");
    await w.neuLaden();
    soll((await text(FRAGE)) === frage, "nach dem Neuladen eine andere Karte");
  });

  await schritt("Falsches kommt wieder; das Ende führt zurück, die Leiste verschwindet", async () => {
    await w.rundeSpielen(0);
    await seite.getByText("Genug für heute.").waitFor();
    const r = await heute();
    soll(r.length === 6, "sechs Antworten erwartet (eine Karte zweimal), da sind " + r.length);
    soll(r.find((x, i) => r.findIndex((y) => y.cardId === x.cardId) !== i), "keine Karte kam wieder");
    await knopf("Fertig").click();
    await warte(500);
    soll(!(await seite.locator(".fortsetzen").count()), "die Runde wartet noch");
    soll(!(await w.weg()).startsWith("/abrufen"), "noch im Abrufen: " + (await w.weg()));
  });

  await schritt("Anker gedrückt halten: nur dieses Fach, so viele Karten", async () => {
    await gehe("/start");
    const anker = await seite.locator(".reiter.abruf").boundingBox();
    await seite.mouse.move(anker.x + 20, anker.y + 20);
    await seite.mouse.down(); await warte(700); await seite.mouse.up();
    const fach = seite.locator(".marke-wahl").nth(1);
    await fach.click();
    const name = (await fach.innerText()).replace(/\s*\d+$/, "");
    await seite.locator(".mengen .knopf").last().click();
    await seite.locator(".abruf-frage").waitFor();
    const f = (await ausDb("subjects")).find((x) => x.name === name);
    const runde = await seite.evaluate(() => JSON.parse(localStorage.getItem("kk:abrufRunden"))[0]);
    const stapel = await ausDb("sets"), karten = await ausDb("cards");
    const fremd = runde.aufgaben.filter((a) => stapel.find((s) => s.id === karten.find((k) => k.id === a.s.split(":")[0]).setId).subjectId !== f.id);
    soll(runde.aufgaben.length > 0 && !fremd.length, "fremde Karten: " + fremd.length + " von " + runde.aufgaben.length);
    await knopf("Runde verlassen").click();
    await warte(400);
    await rundeBeenden();
  });

  await schritt("Rechenweg: Schritt für Schritt, falscher Schritt mit Notiz", async () => {
    await gehe("/abrufen/alle/start/hart_weg:td", 900);
    for (const t of ["x = 5", "falsch", "x = 3 oder x = 2"]) {
      await seite.locator(".abruf-feld input").fill(t);
      await knopf(/Nächster Schritt|Weg abschließen/).click();
      await warte(350);
    }
    await knopf(/^Unsicher/).click();
    await seite.getByText("Ab Schritt 1 stimmt es nicht mehr.").waitFor();
    await seite.getByPlaceholder("Was habe ich falsch gedacht?").fill("Diskriminante vergessen");
    await seite.keyboard.press("Enter");
    await warte(300);
    await seite.locator(NOTE(1)).click();
    await warte(300);
    soll(/Diskriminante/.test(await seite.evaluate(() => localStorage.getItem("kk:schrittNotizen") || "")), "die Notiz fehlt");
  });

  await schritt("Kernpunkte: abhaken schlägt vor, der Mensch entscheidet", async () => {
    await gehe("/abrufen/alle/start/hart_punkte:td", 900);
    await denken();
    await knopf(/^Sicher/).click();
    const punkte = seite.locator(".kernpunkte button");
    await punkte.first().waitFor();
    soll(!(await seite.locator(".bewertung .an").count()), "ohne Abhaken schon ein Vorschlag");
    for (let i = 0; i < 4; i += 1) await punkte.nth(i).click();
    soll(/^Schwer/.test(await text(".bewertung .an")), "bei der Hälfte: " + await text(".bewertung .an"));
    soll((await seite.locator(".bewertung button").count()) === 3, "„Leicht“ trotz leerem Feld");
  });

  await schritt("Sicher, aber falsch: erst lesen, dann weiter", async () => {
    await gehe("/abrufen/alle/start/hart_formel:td", 900);
    await denken();
    await knopf(/^Sicher/).click();
    await seite.locator(NOTE(1)).waitFor();
    const vorher = (await heute()).length;
    await warte(300);
    await seite.locator(NOTE(1)).click();
    await seite.getByText("Du warst dir sicher.").waitFor();
    soll((await heute()).length === vorher, "schon vor dem Lesen verbucht");
    await lesen();
    soll((await heute()).length === vorher + 1, "nach dem Lesen nicht verbucht");
  });
}
