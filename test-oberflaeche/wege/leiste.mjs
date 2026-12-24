/* Die untere Leiste mit dem Finger: tippen, halten, ziehen, abbrechen. */
import { finger } from "../hilfen.mjs";

export async function pruefen({ seite, kontext, schritt, soll, warte, gehe, weg, knopf, neuLaden }) {
  const f = await finger(kontext, seite);
  const mitte = async (i) => { const b = await seite.locator(".hauptleiste .reiter").nth(i).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  /* Die Form steht im Umriss: „M links oben H rechts …“. `teile` zählt Kapsel und Hals. */
  const form = () => seite.evaluate(() => {
    const el = document.querySelector(".leiste-form"), [, a, b] = el.style.clipPath.match(/^path\("M ?([\d.-]+) [\d.-]+ ?H ?([\d.-]+)/);
    return { x: el.getBoundingClientRect().x + (Number(a) + Number(b)) / 2, teile: el.style.clipPath.split("M").length - 1,
      farbe: getComputedStyle(el).backgroundColor, kreis: getComputedStyle(document.querySelector(".anker-kreis")).backgroundColor };
  });
  const marke = async () => (await form()).x;
  await warte(1500);

  await schritt("Ziehen: Die Marke folgt dem Finger, gewechselt wird erst beim Loslassen", async () => {
    await gehe("/start", 400);
    const von = await mitte(0), nach = await mitte(3);
    await f.auf(von); await f.zu({ x: von.x + 60, y: von.y }, 6); await warte(250);
    soll(Math.abs(await marke() - (von.x + 60)) < 0.5, "die Marke steht bei " + await marke());
    await f.zu({ x: von.x + 20, y: von.y }, 1, 0);
    soll(Math.abs(await marke() - (von.x + 20)) < 0.5, "sie läuft dem Finger nach: " + await marke());
    soll(await weg() === "/start", "schon gewechselt");
    await f.zu(nach, 10); await warte(250);
    soll(await seite.locator(".reiter[data-unter]").innerText() === "Stapel", "der Reiter unter dem Finger hebt sich nicht");
    await f.los(); await warte(600);
    soll(await weg() === "/", "gelandet auf " + await weg());
    soll(Math.abs(await marke() - nach.x) < 2, "die Marke ruht bei " + await marke());
  });
  await schritt("Über dem Anker wird sie zum Kreis, nach oben weggezogen geschieht nichts", async () => {
    const von = await mitte(3), anker = await mitte(2);
    await f.auf(von); await f.zu({ x: anker.x + 54, y: anker.y }, 6); await warte(250);
    const nah = await form();
    soll(nah.teile === 2 && nah.farbe === nah.kreis, "kein Hals, oder zwei Farben: " + JSON.stringify(nah));
    await f.zu(anker, 6); await warte(300);
    const da = await form();
    soll(Math.abs(da.x - anker.x) < 0.5 && da.teile === 1 && da.farbe === da.kreis, "sie umschließt den Anker nicht: " + JSON.stringify(da));
    soll(await seite.locator(".hauptleiste[data-voll]").count() === 1, "der Anker wechselt die Farbe nicht");
    await f.zu({ x: anker.x, y: anker.y - 180 }, 8); await warte(400);
    soll(Math.abs(await marke() - von.x) < 4, "die Marke kehrt nicht zurück");
    await f.los(); await warte(500);
    soll(await weg() === "/", "gewechselt auf " + await weg());
  });
  await schritt("Während des Ziehens setzt der Browser nichts neu", async () => {
    const cdp = await kontext.newCDPSession(seite);
    await cdp.send("Performance.enable");
    const layouts = async () => (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "LayoutCount").value;
    const a = await mitte(0), b = await mitte(4);
    await f.auf(await mitte(3)); await f.zu(b, 4); await warte(200);
    const vorher = await layouts();
    await f.zu(a, 20); await f.zu(b, 20);
    const mehr = await layouts() - vorher;
    soll(mehr < 4, mehr + " Layouts");
    await f.abbruch(); await warte(500);
  });
  await schritt("Auf dem Anker losgelassen: Die Frage steht sofort, dann geht die Leiste", async () => {
    await f.auf(await mitte(1)); await f.zu(await mitte(2), 6); await warte(150); await f.los();
    await seite.getByText("Wie sicher bist du?").waitFor({ timeout: 1000 });
    await warte(500);
    soll(await seite.locator(".hauptleiste").count() === 0, "die Leiste steht noch");
    await gehe("/start", 500);
  });
  await schritt("Tippen wechselt, ein zweiter Tipp führt nach oben", async () => {
    await f.tippen(await mitte(4)); await warte(500); soll(await weg() === "/mehr", await weg());
    await f.tippen(await mitte(3)); await warte(500); await seite.evaluate(() => window.scrollTo(0, 500)); await warte(100);
    await f.tippen(await mitte(3)); await warte(900);
    soll(await weg() === "/" && await seite.evaluate(() => window.scrollY) === 0, "nicht oben");
  });
  await schritt("Gedrückt halten öffnet die Auswahl, das Loslassen tippt nichts an", async () => {
    await f.auf(await mitte(2)); await warte(700);
    soll(await seite.getByText("Wie viele Karten?").count() === 1, "kein Blatt");
    await f.los(); await warte(400);
    soll(await seite.getByText("Wie viele Karten?").count() === 1 && await weg() === "/", "das Loslassen hat etwas ausgelöst");
    await seite.keyboard.press("Escape"); await warte(400);
    await f.tippen(await mitte(0)); await warte(500); soll(await weg() === "/start", "danach reagiert die Leiste nicht");
  });
  await schritt("Markiert bleibt der Reiter, aus dem man kam, auch bei Zurück, Vor und Neuladen", async () => {
    const reiter = () => seite.locator(".hauptleiste .reiter.an .reiter-wort").innerText();
    const erwartet = async (name, wann) => soll(await reiter() === name, wann + ": markiert ist " + await reiter() + " statt " + name);
    /* Jedes Umspringen der Markierung wird mitgeschrieben, auch ein kurzes. */
    const horchen = () => seite.evaluate(() => {
      window.__marken = [];
      const lesen = () => { const w = document.querySelector(".hauptleiste .reiter.an .reiter-wort")?.textContent; if (w && window.__marken.at(-1) !== w) window.__marken.push(w); };
      lesen();
      window.__augen?.disconnect();
      window.__augen = new MutationObserver(lesen);
      window.__augen.observe(document.querySelector(".hauptleiste"), { subtree: true, attributes: true, attributeFilter: ["class"] });
    });
    const marken = () => seite.evaluate(() => window.__marken.join(" "));
    await gehe("/mehr", 800);
    await horchen();
    await knopf("Ordner").click(); await warte(900);
    soll(await weg() === "/ordner", "Weg: " + await weg());
    await erwartet("Mehr", "Ordner aus Mehr");
    soll(await marken() === "Mehr", "die Markierung sprang: " + await marken());
    await neuLaden(); await erwartet("Mehr", "neu geladen");
    await gehe("/mehr", 700);
    await knopf("Suchen").click(); await warte(900);
    await erwartet("Mehr", "Suche aus Mehr");
    await seite.locator("input.such-feld").fill("tangente"); await warte(800);
    /* Erst wenn die Leiste neu zeichnet, zeigt sich, was sie dafür hält. */
    await seite.evaluate(() => document.activeElement.blur()); await warte(300);
    await f.auf(await mitte(2)); await warte(700); await f.los(); await warte(500);
    await seite.keyboard.press("Escape"); await warte(500);
    await erwartet("Mehr", "Suchbegriff getippt, Auswahl geöffnet und geschlossen");
    await seite.evaluate(() => window.history.back()); await warte(900); await erwartet("Mehr", "zurück");
    await gehe("/faecher", 900); await horchen();
    await gehe("/fach/f0", 900); await erwartet("Fächer", "Fach");
    await seite.locator(".fach-inhalt .stapel-zeile, .fach-inhalt .listenzeile").filter({ hasText: "Sinus und Cosinus" }).first().click(); await warte(1000);
    soll((await weg()).startsWith("/stapel/"), "Weg: " + await weg());
    await erwartet("Fächer", "Stapel aus Fächer");
    await seite.evaluate(() => window.history.back()); await warte(900); await erwartet("Fächer", "zurück ins Fach");
    await seite.evaluate(() => window.history.forward()); await warte(900); await erwartet("Fächer", "wieder vor");
    soll(await marken() === "Fächer", "die Markierung sprang: " + await marken());
    await neuLaden(); await erwartet("Fächer", "Stapel neu geladen");
    await f.tippen(await mitte(3)); await warte(900); await erwartet("Stapel", "Reiter getippt");
    await gehe("/start", 700); await erwartet("Start", "Start");
  });
  await schritt("„Fortsetzen“ wird beim Runterrollen zum Knopf neben der Leiste, beim Hochrollen wieder ganz", async () => {
    await gehe("/abrufen/alle", 1300);
    await warte(1600);
    await knopf(/^Unsicher/).click(); await warte(700);
    await seite.getByRole("button", { name: /^Gut/ }).first().click(); await warte(700);
    await knopf("Runde verlassen").click(); await warte(700);
    const zu = (w) => seite.locator(w).evaluate((e) => { const c = getComputedStyle(e); return c.visibility === "visible" && Number(c.opacity) > 0.9; });
    const rolle = async (y) => { await seite.evaluate((v) => window.scrollTo(0, v), y); await warte(600); };
    await gehe("/mehr", 900);
    soll(await zu(".fortsetzen") && !(await zu(".fortsetzen-knopf")), "oben nicht ganz");
    await rolle(200);
    soll(!(await zu(".fortsetzen")) && await zu(".fortsetzen-knopf"), "beim Runterrollen nicht klein");
    const k = await seite.locator(".fortsetzen-knopf").boundingBox(), l = await seite.locator(".hauptleiste").boundingBox();
    soll(k.width >= 44 && k.height >= 44 && k.y + k.height <= l.y && k.x + k.width <= l.x + l.width + 1, "der Knopf steht falsch: " + JSON.stringify(k));
    await rolle(190); soll(await zu(".fortsetzen-knopf"), "zittert bei kleiner Bewegung");
    await rolle(100);
    soll(await zu(".fortsetzen") && !(await zu(".fortsetzen-knopf")), "beim Hochrollen nicht wieder ganz");
    await gehe("/einstellungen", 900);
    soll(!(await zu(".fortsetzen")) && await zu(".fortsetzen-knopf"), "in den Einstellungen nicht nur der Knopf");
    await seite.locator(".fortsetzen-knopf").click(); await warte(900);
    soll((await weg()).startsWith("/abrufen"), "der Knopf setzt nicht fort: " + await weg());
    await knopf("Runde verlassen").click(); await warte(700);
  });
}
