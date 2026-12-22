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
  await schritt("Bearbeiten: eine neue Karte übersteht das Neuladen", async () => {
    await gehe("/stapel/s1_0/bearbeiten", 900);
    await knopf("Karte hinzufügen").click();
    await warte(500);
    const felder = seite.locator(".karten-zeile textarea");
    await felder.nth((await felder.count()) - 2).fill("Oberflächentest");
    await seite.locator("h1").first().click();
    await warte(800);
    await neuLaden();
    const werte = await seite.locator(".karten-zeile textarea").evaluateAll((f) => f.map((x) => x.value));
    soll(werte.includes("Oberflächentest"), "die Karte ist nach dem Neuladen weg");
  });
  await schritt("Bearbeiten: eine Überschrift übersteht das Neuladen", async () => {
    await knopf("Überschrift").click();
    await seite.locator(".abschnitt-kopf input").last().fill("Abschnitt aus dem Test");
    await warte(800);
    await neuLaden();
    await gehe("/stapel/s1_0", 900);
    await seite.getByText("Abschnitt aus dem Test").waitFor({ timeout: 4000 });
  });
}
