/* Stapel und Fächer am PC: links die Liste, rechts das Offene. */
export const lage = { pc: true };

export async function pruefen(w) {
  const { seite, schritt, soll, warte, gehe, text, ausDb, weg } = w;
  await gehe("/");
  await schritt("Stapel: rechts steht gleich einer offen, die Liste wechselt ihn", async () => {
    await seite.locator(".zwei-rechts h1").waitFor();
    soll((await weg()).startsWith("/stapel/"), "kein Stapel offen: " + await weg());
    await seite.locator(".zwei-liste .stapel-zeile", { hasText: "Vektoren" }).click();
    await warte(300);
    soll((await text(".zwei-rechts h1")) === "Vektoren", "rechts steht " + await text(".zwei-rechts h1"));
    soll((await text(".zwei-liste .stapel-zeile.hier")).startsWith("Vektoren"), "links ist nichts hervorgehoben");
  });
  await schritt("Neue Karte in der Zeile: Frage, Antwort, Enter", async () => {
    const vorher = (await ausDb("cards")).length;
    await seite.getByPlaceholder("Neue Frage").fill("Was ist ein Ortsvektor?");
    await seite.keyboard.press("Enter");
    await seite.keyboard.type("Ein Pfeil vom Ursprung zu einem Punkt");
    await seite.keyboard.press("Enter");
    await warte(400);
    soll((await ausDb("cards")).length === vorher + 1, "keine Karte angelegt");
    soll((await text(".karte-zeile >> nth=0")).includes("Ortsvektor"), "die neue Karte steht nicht oben");
    soll(await seite.evaluate(() => document.activeElement?.placeholder === "Neue Frage"), "der Cursor steht nicht wieder vorn");
  });
  await schritt("Maus auf einer Karte zeigt sie oben, ein Klick öffnet, was man tun kann", async () => {
    await seite.locator(".karte-zeile").nth(2).hover(); await warte(200);
    const frage = (await text(".karte-zeile >> nth=2 >> .kz-text")).slice(0, 12);
    soll((await text(".stapel-karte-zeile")).startsWith(frage), "oben steht " + await text(".stapel-karte-zeile"));
    await seite.locator(".karte-zeile .kz-frage").nth(2).click();
    await seite.getByRole("button", { name: "Kommt nicht dran" }).waitFor();
  });
  /* Zu sehen ist ein Punkt, wenn an seinen Ecken auch er liegt und nichts anderes. */
  const verdeckt = () => seite.evaluate(() => [...document.querySelectorAll(".menue button")].filter((b) => {
    const r = b.getBoundingClientRect();
    return ![[r.left + 20, r.top + 4], [r.right - 20, r.bottom - 4]].every(([x, y]) => b.contains(document.elementFromPoint(x, y)));
  }).map((b) => b.innerText));
  await schritt("Das Menü einer Karte ist immer ganz zu sehen, auch bei der ersten und letzten und im niedrigen Fenster", async () => {
    for (const height of [900, 560]) {
      await seite.setViewportSize({ width: 1440, height });
      for (const zeile of [seite.locator(".karte-zeile").first(), seite.locator(".karte-zeile").last()]) {
        if (!await zeile.locator(".kz-auf.offen").count()) await zeile.locator(".kz-frage").click();
        await warte(500);
        await zeile.getByRole("button", { name: "Mehr zur Karte" }).click(); await warte(300);
        soll(await seite.locator(".menue button").count() === 4 && !(await verdeckt()).length, "bei " + height + " verdeckt: " + await verdeckt());
        await seite.keyboard.press("Escape");
      }
    }
    await seite.setViewportSize({ width: 1440, height: 900 });
  });
  await schritt("Rechtsklick auf eine Karte: dieselben Punkte, in Textfeldern das Menü des Browsers", async () => {
    const zeile = seite.locator(".karte-zeile").nth(1), id = (await zeile.getAttribute("id")).slice(6);
    await zeile.locator(".kz-text").click({ button: "right" }); await warte(200);
    soll(!(await verdeckt()).length, "verdeckt: " + await verdeckt());
    await seite.locator(".menue").getByRole("button", { name: "Markieren" }).click(); await warte(300);
    soll((await ausDb("cards")).find((k) => k.id === id).starred, "nicht markiert");
    await seite.getByPlaceholder("Neue Frage").click({ button: "right" }); await warte(200);
    soll(!await seite.locator(".menue").count(), "im Textfeld ging unser Menü auf");
    await seite.keyboard.press("Escape");
  });
  await schritt("Startseite: höchstens drei Fehler von gestern, nichts ragt über die Seite hinaus", async () => {
    const vorher = await weg(); await gehe("/start", 900);
    const m = await seite.evaluate(() => { const r = (w) => document.querySelector(w).getBoundingClientRect(), k = [...document.querySelectorAll(".fehler-karte")]; return { n: k.length, rechts: Math.round(k.at(-1).getBoundingClientRect().right - r(".start-fehler").right), knopf: document.querySelector(".start-fehler .textknopf").innerText }; });
    soll(m.n === 3 && Math.abs(m.rechts) <= 1 && /^Alle [4-9]/.test(m.knopf), JSON.stringify(m));
    await gehe(vorher, 900);
  });
  await schritt("Escape schließt nur das Menü, Enter gehört dem Knopf, der den Fokus hat", async () => {
    await gehe("/abrufen/alle"); await seite.locator(".abruf-frage, .passend").first().waitFor();
    const vorher = await weg(), menue = seite.getByRole("button", { name: /^Mehr/ }).first();
    await seite.keyboard.press("Tab"); await menue.focus(); await seite.keyboard.press("Enter");
    await seite.locator(".menue").waitFor();
    await seite.keyboard.press("Escape"); await warte(300);
    soll(await weg() === vorher, "Escape verließ die Runde: " + await weg());
    soll(!(await seite.locator(".menue").count()), "das Menü steht noch offen");
    soll(await menue.evaluate((el) => el === document.activeElement), "der Fokus ist weg");
    await gehe("/"); await seite.locator(".zwei-liste .stapel-zeile", { hasText: "Vektoren" }).click(); await warte(300);
  });
  await schritt("F blendet die Liste aus und wieder ein, beim Tippen nicht", async () => {
    await seite.getByPlaceholder("Neue Frage").fill("f"); await seite.keyboard.press("f"); await warte(100);
    soll(await seite.locator(".zwei-links").isVisible(), "beim Tippen ging die Liste weg");
    await seite.getByPlaceholder("Neue Frage").fill(""); await seite.locator(".zwei-rechts h1").click();
    await seite.keyboard.press("f"); await warte(150);
    soll(!await seite.locator(".zwei-links").isVisible(), "die Liste steht noch da");
    await seite.keyboard.press("f"); await warte(150);
    soll(await seite.locator(".zwei-links").isVisible(), "die Liste kommt nicht wieder");
  });
  await schritt("Suchen und Ordnen in der Liste", async () => {
    await seite.locator(".zwei-suche").fill("tangente"); await warte(500);
    soll(await seite.locator(".zwei-liste .such-karte").count() > 0, "keine Treffer");
    await seite.locator(".zwei-liste .such-karte").first().click(); await warte(400);
    soll((await weg()).includes("/karte/"), "der Treffer führt nach " + await weg());
    await seite.locator(".zwei-suche").fill("");
    await seite.getByRole("button", { name: "Ordnen" }).click();
    await seite.getByRole("button", { name: "Name" }).click(); await warte(300);
    soll(await seite.locator(".stapel-gruppe-kopf").count() === 0, "noch nach Fach gegliedert");
  });
  await schritt("Fächer: rechts was kommt, ein Fach öffnet sich daneben", async () => {
    await gehe("/faecher");
    await seite.getByRole("heading", { name: "Was kommt" }).waitFor();
    await seite.locator(".fach-streifen", { hasText: "Chemie" }).click(); await warte(300);
    soll((await text(".zwei-rechts h1")) === "Chemie", "rechts steht " + await text(".zwei-rechts h1"));
    await seite.locator(".fach-material .stapel-zeile").first().click(); await warte(300);
    soll((await weg()).startsWith("/stapel/"), "der Stapel öffnet nicht");
  });
}
