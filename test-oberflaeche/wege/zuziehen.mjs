/* Fach, Stapel und Blatt mit dem Finger nach unten zuziehen (Regel 258). */
import { finger } from "../hilfen.mjs";

export async function pruefen({ seite, kontext, schritt, soll, warte, gehe, weg, knopf, ausDb }) {
  const f = await finger(kontext, seite);
  const ziehe = async (von, weit, schritte = 10, pause = 16) => { await f.auf(von); await f.zu({ x: von.x + 4, y: von.y + weit }, schritte, pause); };
  const mitte = async (wo) => { const b = await wo.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const oben = (wo) => seite.locator(wo).first().evaluate((el) => Math.round(el.getBoundingClientRect().top));
  const rest = () => seite.evaluate(() => document.querySelectorAll(".rueckwand, [data-zu], [data-hinten], [data-landet], .hinten-tuch").length);
  const HIER = { x: 200, y: 150 };
  await warte(1200);

  await schritt("Fach: folgt dem Finger, dahinter die Fächer, federt zurück", async () => {
    await gehe("/faecher", 900);
    await seite.locator(".fk-tipp").nth(1).click(); await warte(900);
    const name = ".ist-offen .fk-name", vorher = await oben(name), hier = await weg();
    await ziehe(HIER, 70, 12, 30); await warte(150);
    const zwei = await oben(name);
    await f.zu({ x: 204, y: HIER.y + 80 }, 2, 60);
    soll(await oben(name) - zwei === 10, "folgt nicht genau: " + (await oben(name) - zwei));
    soll(await seite.locator(".rueckwand .fach-karte").count() === 6, "die Fächer liegen nicht dahinter");
    await warte(150); await f.los(); await warte(600);
    soll(await weg() === hier && await oben(name) === vorher && await rest() === 0, "nicht zurückgefedert: " + await weg() + ", " + await rest());
  });
  await schritt("Fach: weit gezogen geht es zu, auch über einem Knopf, und nichts wird angetippt", async () => {
    const auf = await mitte(seite.locator(".fach-inhalt .knopf.voll").first());
    await ziehe(auf, 160); await f.los(); await warte(900);
    soll(await weg() === "/faecher", "Weg: " + await weg());
    soll(await seite.locator(".fach-karte.ist-zu").count() === 6 && await rest() === 0, "es bleibt etwas übrig: " + await rest());
  });
  /* 23.12.2026: Nach dem ersten Zuziehen blieben die übrigen Karten für immer eingeblendet. */
  const durchscheinend = () => seite.locator(".fach-karte:not(.ist-offen, .rueckwand *)").evaluateAll((k) => k.filter((el) => getComputedStyle(el).opacity !== "0").map((el) => el.innerText.split("\n")[0]).join(", "));
  await schritt("Fach: nach dem Zuziehen scheint im nächsten Fach keine Karte durch", async () => {
    for (const nr of [0, 2, 1]) {
      await seite.locator(".fk-tipp").nth(nr).click(); await warte(900);
      soll(await durchscheinend() === "", "Fach " + nr + ": " + await durchscheinend());
      await ziehe(HIER, 160); await f.los(); await warte(900);
      soll(await weg() === "/faecher", "Weg: " + await weg());
    }
  });
  await schritt("Fach: noch im Landen das nächste antippen", async () => {
    await seite.locator(".fk-tipp").first().click(); await warte(900);
    await ziehe(HIER, 160); await f.los(); await warte(120);
    await seite.locator(".hauptleiste").waitFor(); await seite.evaluate(() => document.querySelector('.fach-karte [data-fach="f3"]').click()); await warte(1000);
    soll(await weg() === "/fach/f3" && await rest() === 0 && await durchscheinend() === "", await weg() + ", übrig " + await rest() + ", " + await durchscheinend());
    soll(await seite.locator(".ist-offen").evaluate((el) => !el.getAnimations().length && el.getBoundingClientRect().left === 0), "die Karte liegt nicht richtig");
    await ziehe(HIER, 160); await f.los(); await warte(900);
    soll(await weg() === "/faecher" && await rest() === 0, "danach: " + await weg());
  });
  await schritt("Fach: ein kurzer Schwung reicht", async () => {
    await seite.locator(".fk-tipp").first().click(); await warte(900);
    await ziehe(HIER, 84, 2, 0); await f.los(); await warte(900);
    soll(await weg() === "/faecher", "Weg: " + await weg());
  });
  await schritt("Fach: gescrollt scrollt es, der Pfeil bleibt", async () => {
    await seite.locator(".fk-tipp").first().click(); await warte(900);
    const hier = await weg();
    await seite.evaluate(() => window.scrollTo(0, 200)); await warte(300);
    await ziehe({ x: 200, y: 400 }, 120, 10, 20); await warte(100); await f.los(); await warte(700);
    soll(await weg() === hier, "zugezogen statt gescrollt");
    soll(await seite.evaluate(() => window.scrollY) < 150, "nicht gescrollt");
    await knopf("Zurück").click(); await warte(900);
    soll(await weg() === "/faecher", "Pfeil: " + await weg());
  });

  await schritt("Stapel: zurück dorthin, wo man herkam, an dieselbe Stelle", async () => {
    await gehe("/", 900);
    await seite.evaluate(() => window.scrollTo(0, 260)); await warte(300);
    const stand = await seite.evaluate(() => window.scrollY);
    await seite.locator(".stapel-zeile").nth(3).click(); await warte(1000);
    const hier = await weg();
    soll(hier.startsWith("/stapel/"), "Weg: " + hier);
    await ziehe(HIER, 70, 12, 30); await warte(150);
    soll(await seite.locator("main[data-hinten]").count() === 1, "dahinter liegt nichts");
    await f.los(); await warte(600);
    soll(await weg() === hier && await rest() === 0, "nicht zurückgefedert: " + await weg() + ", " + await rest());
    await ziehe(HIER, 170); await f.los(); await warte(1200);
    soll(await weg() === "/" && await rest() === 0, "Weg: " + await weg() + ", übrig " + await rest());
    soll(Math.abs(await seite.evaluate(() => window.scrollY) - stand) < 3, "andere Stelle: " + await seite.evaluate(() => window.scrollY) + " statt " + stand);
  });
  await schritt("Stapel: seitlich über den Linien wählt, senkrecht zieht zu", async () => {
    await seite.locator(".stapel-zeile").nth(1).click(); await warte(1000);
    const hier = await weg(), b = await seite.locator(".stapel-seite .linienfeld").first().boundingBox();
    await f.auf({ x: b.x + 40, y: b.y + 40 }); await f.zu({ x: b.x + b.width - 60, y: b.y + 70 }, 10); await f.los(); await warte(500);
    soll(await weg() === hier, "seitlich zugezogen");
    await ziehe({ x: b.x + 90, y: b.y + 40 }, 170); await f.los(); await warte(1200);
    soll(await weg() === "/", "Weg: " + await weg());
  });

  const blatt = async () => { await gehe("/fach/f1", 900); await knopf("Mehr zum Fach").click(); await warte(600); };
  const griff = async () => { const b = await seite.locator(".dialog").last().boundingBox(); return { x: 180, y: b.y + 28 }; };
  await schritt("Blatt: federt zurück, geht zu, das Fach dahinter bleibt", async () => {
    await blatt();
    const vorher = await oben(".dialog");
    await ziehe(await griff(), 60, 12, 30); await warte(150); await f.los(); await warte(600);
    soll(await seite.locator(".dialog").count() === 1 && await oben(".dialog") === vorher, "nicht zurückgefedert");
    await ziehe(await griff(), 160); await f.los(); await warte(900);
    soll(await seite.locator(".dialog").count() === 0 && await weg() === "/fach/f1", "Blatt noch da oder Fach zu: " + await weg());
  });
  await schritt("Blatt: nach einer Eingabe nur noch am Kopf, damit nichts verloren geht", async () => {
    await blatt();
    await seite.locator(".dialog, .menue").last().getByRole("button", { name: "Name und Farbe" }).click(); await warte(600);
    const feld = seite.locator(".dialog input.feld, .dialog input[type=text], .dialog input:not([type])").first();
    await feld.fill("Mathe 2"); await feld.blur();
    const b = await seite.locator(".dialog").last().boundingBox();
    await ziehe({ x: 12, y: b.y + b.height - 140 }, 130); await f.los(); await warte(700);
    soll(await seite.locator(".dialog").count() === 1 && await feld.inputValue() === "Mathe 2", "die Eingabe ist weg");
    await ziehe(await griff(), 160); await f.los(); await warte(900);
    soll(await seite.locator(".dialog").count() === 0, "am Kopf nicht zugezogen");
    soll((await ausDb("subjects")).find((x) => x.id === "f1").name === "Mathe 2", "anders als beim Kreuz: nicht gespeichert");
  });
  await schritt("Beim Abrufen wird nichts zugezogen", async () => {
    await gehe("/abrufen/alle", 1500);
    const hier = await weg();
    await ziehe(HIER, 200); await f.los(); await warte(700);
    soll(await weg() === hier && await seite.locator(".einschaetzung").count() === 1, "Weg: " + await weg());
  });
}
