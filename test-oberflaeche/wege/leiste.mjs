/* Die untere Leiste mit dem Finger: tippen, halten, ziehen, abbrechen. */
import { finger } from "../hilfen.mjs";

export async function pruefen({ seite, kontext, schritt, soll, warte, gehe, weg }) {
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
}
