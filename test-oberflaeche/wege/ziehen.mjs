/* Auswahlleisten und Säulen mit dem Finger. */
import { einspielen, finger } from "../hilfen.mjs";

export async function pruefen({ seite, kontext, schritt, soll, warte, gehe, weg, ausDb, neuLaden }) {
  const f = await finger(kontext, seite);
  const mitte = async (wo) => { const b = await wo.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const gewaehlt = (nr = 0) => seite.locator(".pillen").nth(nr).locator('[aria-pressed="true"]').innerText();
  const pille = (name) => seite.locator(".pille").getByText(name, { exact: true }).or(seite.getByRole("button", { name, exact: true })).first();
  await warte(1200);

  await schritt("Auswahlleiste: tippen, ziehen, am Rand antippen", async () => {
    await gehe("/statistik", 800);
    soll(await gewaehlt() === "Tage", await gewaehlt());
    await f.tippen(await mitte(pille("Monate"))); await warte(500); soll(await gewaehlt() === "Monate", "Tippen: " + await gewaehlt());
    await f.auf(await mitte(pille("Monate"))); await f.zu(await mitte(pille("Wochen")), 6); await warte(150);
    soll(await gewaehlt() === "Monate", "schon beim Ziehen gewählt");
    await f.los(); await warte(500); soll(await gewaehlt() === "Wochen", "Ziehen: " + await gewaehlt());
    const erste = await seite.locator(".pillen").first().boundingBox();
    await f.tippen({ x: erste.x + 6, y: erste.y + erste.height / 2 }); await warte(500); soll(await gewaehlt() === "Tage", "am Rand: " + await gewaehlt());
  });
  await schritt("Senkrecht über einer Auswahlleiste scrollt die Seite", async () => {
    const b = await mitte(pille("Wochen"));
    await f.auf(b); await f.zu({ x: b.x, y: b.y - 60 }, 6); await f.los(); await warte(300);
    soll(await gewaehlt() === "Tage", "beim Scrollen gewählt");
    soll(await seite.evaluate(() => window.scrollY) > 20, "nicht gescrollt");
  });

  const saeule = () => seite.getByRole("slider", { name: "Chemie" });
  const wert = async () => Number(await saeule().getAttribute("aria-valuenow"));
  const fuss = async () => { const b = await saeule().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height - 60 }; };
  await schritt("Halbjahr ziehen; Säulen erst nach ruhigem Halten", async () => {
    await gehe("/punkte", 900);
    await f.auf(await mitte(pille("12.1"))); await f.zu(await mitte(pille("12.2")), 6); await f.los(); await warte(700);
    soll(await gewaehlt() === "12.2", "Halbjahr " + await gewaehlt());
    /* 12.2 ist leer und fragt beim ersten Mal, ob die Fächer mitkommen. */
    await seite.keyboard.press("Escape"); await warte(500);
    await f.tippen(await mitte(pille("12.1"))); await warte(900);
    const vorher = await wert(), p = await fuss();
    await f.auf(p); await f.zu({ x: p.x, y: p.y - 70 }, 6); await f.los(); await warte(500);
    soll(await wert() === vorher, "schon das Wischen verstellt: " + vorher + " → " + await wert());
    await seite.evaluate(() => window.scrollTo(0, 0)); await warte(200);
    const q = await fuss(), stand = await seite.evaluate(() => window.scrollY);
    await f.auf(q); await warte(420);
    soll(await seite.locator(".saeule.gehoben").count() === 1, "die Säule hebt sich nicht");
    await f.zu({ x: q.x, y: q.y - 45 }, 6); await warte(100);
    soll(await wert() === Math.min(15, vorher + 3), "gezogen: " + vorher + " → " + await wert());
    soll(await seite.evaluate(() => window.scrollY) === stand, "die Seite scrollt mit");
    await f.los(); await warte(400);
    soll(await seite.locator(".saeule.gehoben").count() === 0 && await weg() === "/punkte", "nach dem Loslassen: " + await weg());
    await f.tippen(await fuss()); await warte(900);
    soll((await weg()).startsWith("/punkte/fach/"), "Tippen öffnet nicht: " + await weg());
  });

  await schritt("Stapelseite: Eine Überschrift lässt sich halten und ziehen", async () => {
    const alle = await ausDb("cards"), dieser = (await ausDb("sets")).find((x) => alle.filter((k) => k.setId === x.id).length >= 3);
    const hier = alle.filter((k) => k.setId === dieser.id).sort((a, b) => (a.order || 0) - (b.order || 0));
    await einspielen(seite, { sets: [{ ...dieser, abschnitte: [{ id: "a1", titel: "Teil A" }] }],
      cards: hier.map((k, i) => ({ ...k, abschnitt: i ? "a1" : null })) });
    await neuLaden(); await gehe("/stapel/" + dieser.id, 1000);
    const kopf = seite.locator(".karten-abschnitt").first();
    await kopf.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 420)); await warte(300);
    const p = await mitte(kopf.locator("h3")), ziel = await seite.locator('[data-zieh="' + hier[1].id + '"]').boundingBox();
    await f.auf(p); await warte(600);
    await f.zu({ x: p.x, y: ziel.y + ziel.height - 4 }, 10); await warte(100); await f.los(); await warte(700);
    const danach = (await ausDb("cards")).find((k) => k.id === hier[1].id);
    soll(!danach.abschnitt, "die Karte steht noch unter der Überschrift: " + danach.abschnitt);
    soll((await ausDb("cards")).filter((k) => k.setId === dieser.id).length === hier.length, "Karten fehlen");
  });
}
