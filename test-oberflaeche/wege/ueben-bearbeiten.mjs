/* Karteikarten wischen; Karten und Überschriften überstehen das Neuladen. */
export async function pruefen({ seite, schritt, soll, warte, gehe, knopf, neuLaden }) {
  /* Ein Name aus einer Umstellung überdeckte hier einmal eine Variable, und
     jedes Wischen stürzte ab. */
  await schritt("Karteikarten: wischen bewertet und blättert weiter", async () => {
    await gehe("/stapel/s0_0/karten", 900);
    const buehne = seite.locator(".karten-buehne");
    await buehne.waitFor();
    const zahl = () => seite.locator(".abruf-noch").textContent();
    const vorher = await zahl();
    const b = await buehne.boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await seite.mouse.move(x, y);
    await seite.mouse.down();
    for (let i = 1; i <= 10; i += 1) { await seite.mouse.move(x + i * 22, y); await warte(16); }
    await seite.mouse.up();
    await warte(900);
    soll(await buehne.count() === 1, "nach dem Wischen ist die Karte weg");
    soll((await zahl()) !== vorher, "das Wischen blätterte nicht weiter");
  });
  await schritt("Karteikarten: umdrehen, zurücknehmen, bis zum Ende", async () => {
    const zahl = () => seite.locator(".abruf-noch").textContent();
    const nach = await zahl();
    await knopf("Rückgängig").click();
    await warte(300);
    soll((await zahl()) !== nach, "Rückgängig nahm nichts zurück");
    await seite.locator(".karteikarte").click();
    await warte(500);
    soll(await seite.locator(".karteikarte.gedreht").count() === 1, "die Karte dreht sich nicht um");
    await knopf("Noch üben").click();
    await knopf("Mit Mühe").click();
    for (let i = 0; i < 80 && await knopf("Weiß ich").count(); i += 1) { await knopf("Weiß ich").click(); await warte(20); }
    await seite.getByRole("heading", { name: "Geschafft." }).waitFor();
    await knopf("Noch eine Runde").click();
    await seite.getByText("Die mit Mühe").last().click();
    soll(await zahl() === "noch 1", "die Runde mit Mühe hat nicht genau eine Karte");
  });
  const feld = (name, nummer) => seite.getByRole("textbox", { name: name + ", Karte " + nummer, exact: true });
  await schritt("Bearbeiten: neue Karten mit der Tastatur, sie überstehen das Neuladen", async () => {
    await gehe("/stapel/s1_0/bearbeiten", 900);
    const vorher = await seite.locator(".bk").count();
    await knopf("Karte hinzufügen").click();
    await seite.keyboard.type("Oberflächentest");
    await seite.keyboard.press("ArrowRight");
    await seite.keyboard.type("Rückseite");
    await seite.keyboard.press("Tab");
    await seite.keyboard.type("Noch eine");
    await seite.keyboard.press("Alt+ArrowUp");
    await warte(900);
    await neuLaden();
    soll(await seite.locator(".bk").count() === vorher + 2, "es sind nicht zwei Karten dazugekommen");
    soll(await feld("Frage", vorher + 1).inputValue() === "Noch eine", "Alt und Pfeil haben die Karte nicht verschoben");
    soll(await feld("Antwort", vorher + 2).inputValue() === "Rückseite", "die Antwort ist nach dem Neuladen weg");
  });
  await schritt("Bearbeiten: Hinweis, Lücke, Löschen und Rückgängig", async () => {
    const vorher = await seite.locator(".bk").count();
    await feld("Frage", vorher).click();
    await knopf("Mehr zur Karte").click();
    await knopf("Hinweis").click();
    await warte(300);
    await seite.keyboard.type("Denk an das Meer");
    await knopf("Mehr zur Karte").click();
    await knopf("Kartenart …").click();
    await knopf("Lückentext").click();
    await feld("Frage", vorher).selectText();
    await knopf("Lücke").click();
    soll(await feld("Frage", vorher).inputValue() === "{{Oberflächentest}}", "die Lücke fehlt");
    await knopf("Mehr zur Karte").click();
    await knopf("Löschen").click();
    await warte(300);
    soll(await seite.locator(".bk").count() === vorher - 1, "die Karte ist nicht weg");
    await knopf("Rückgängig").click();
    await warte(500);
    await neuLaden();
    await seite.getByText("Denk an das Meer").waitFor({ timeout: 3000 });
  });
  await schritt("Bearbeiten: eine Sektion übersteht das Neuladen", async () => {
    await knopf("Sektion hinzufügen").click();
    await seite.keyboard.type("Abschnitt aus dem Test");
    await warte(800);
    await gehe("/stapel/s1_0", 900);
    await neuLaden();
    await seite.getByText("Abschnitt aus dem Test").waitFor({ timeout: 4000 });
  });
  await schritt("Bearbeiten: Das Plus bietet Karte und Sektion, das Neue steht direkt darunter und hat den Fokus", async () => {
    await gehe("/stapel/s1_0/bearbeiten", 900);
    const plaetze = () => seite.locator(".bk-platz").evaluateAll((l) => l.map((p) => p.querySelector(".bk-ueberschrift > input")?.value ?? p.querySelector("textarea").value));
    const erste = (await plaetze())[0];
    for (const [was, name] of [["Sektion", "Direkt darunter"], ["Karte", "Und noch davor"]]) {
      await feld("Frage", 1).click();
      await knopf("Darunter einfügen").click(); await warte(400);
      const punkte = seite.locator(".dialog .blatt-zeilen button");
      soll((await punkte.allInnerTexts()).join() === "Karte,Sektion", "zur Wahl steht " + (await punkte.allInnerTexts()).join());
      await punkte.filter({ hasText: was }).click(); await warte(400);
      await seite.keyboard.type(name); await warte(500);
    }
    soll((await plaetze()).slice(0, 3).join() === [erste, "Und noch davor", "Direkt darunter"].join(), (await plaetze()).slice(0, 4).join());
    await seite.locator(".kopf").getByRole("button", { name: "Hinzufügen" }).click(); await warte(400);
    await seite.locator(".dialog").getByRole("button", { name: "Sektion" }).click(); await warte(400);
    await seite.keyboard.type("Ganz am Ende"); await warte(800);
    await neuLaden();
    soll((await plaetze()).at(-1) === "Ganz am Ende", "am Ende steht " + (await plaetze()).at(-1));
  });
  await schritt("Formel-Editor: im Bruch den Nenner antippen und dort schreiben", async () => {
    await gehe("/stapel/s0_0/bearbeiten", 1500);
    await seite.locator("textarea.bk-feld").first().click(); await warte(400);
    await knopf(/Zeichen und Formeln/).click(); await warte(500);
    await knopf(/^Formel …/).click(); await warte(1800);
    await seite.locator(".formel-bausteine button").first().click(); await warte(400);
    await seite.keyboard.type("a"); await warte(200);
    const b = await seite.locator("math-field").boundingBox();
    await seite.mouse.click(b.x + 28, b.y + b.height / 2 + 16); await warte(400);
    await seite.keyboard.type("b"); await warte(300);
    const wert = await seite.evaluate(() => document.querySelector("math-field").getValue("latex"));
    soll(wert === "\\frac{a}{b}", "getippt wurde " + wert);
    await gehe("/stapel/s0_0", 900);
  });
  await schritt("Bearbeiten: ein leerer neuer Stapel wird beim Verlassen angeboten zu löschen", async () => {
    await gehe("/", 600);
    await seite.keyboard.press("Alt+n");
    await seite.getByRole("textbox", { name: "Name des Stapels" }).waitFor();
    await gehe("/", 600);
    await seite.getByText("Leeren Stapel löschen?").waitFor({ timeout: 3000 });
    await knopf("Löschen").click();
  });
}
