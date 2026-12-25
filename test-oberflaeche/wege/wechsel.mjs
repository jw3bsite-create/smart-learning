/* Der Wechsel zwischen den Seiten: nie leer, Hauptseiten behalten ihre Stelle, jeder Pfeil führt zurück. */
import { eigeneGroesse } from "../../werkzeug/probe/groesse.js";
export const lage = { roh: eigeneGroesse };

export async function pruefen({ seite, schritt, soll, warte, gehe, weg }) {
  const reiter = (name) => seite.locator(".hauptleiste").getByRole("button", { name, exact: true }).click();
  const y = () => seite.evaluate(() => Math.round(window.scrollY));
  const rolle = (z) => seite.evaluate((ziel) => window.scrollTo(0, ziel), z);
  const zurueck = () => seite.getByRole("button", { name: /^Zurück/ }).first().click();
  await warte(2500);                                   // die Hauptseiten zeichnen sich vor

  await schritt("Kein Wechsel zeigt einen leeren Bildschirm oder ein Wartebild", async () => {
    await seite.evaluate(() => {
      window.leer = [];
      const bild = () => {
        const m = [...document.querySelectorAll("main, .startbild, .abruf")].find((el) => el.getClientRects().length);
        if (!m || m.classList.contains("startbild") || !m.innerText.trim()) window.leer.push(window.location.hash);
        window.laeuft = requestAnimationFrame(bild);
      };
      bild();
    });
    for (const n of ["Fächer", "Stapel", "Mehr", "Start"]) { await reiter(n); await warte(350); }
    for (const n of ["/statistik", "/punkte", "/einstellungen", "/fehler", "/hilfe", "/stapel/s0_0", "/start"]) { await seite.evaluate((w) => { window.location.hash = w; }, n); await warte(500); }
    const leer = await seite.evaluate(() => { cancelAnimationFrame(window.laeuft); return [...new Set(window.leer)]; });
    soll(!leer.length, "leer bei " + leer.join(", "));
  });
  await schritt("Hauptseiten behalten ihre Stelle, auch über einen Stapel hinweg", async () => {
    await gehe("/", 500); await rolle(1200); await warte(200);
    const war = await y(); soll(war > 800, "die Liste ist zu kurz: " + war);
    await reiter("Mehr"); await warte(400); await rolle(260); await warte(150); const mehr = await y();
    await reiter("Stapel"); await warte(400); soll(Math.abs(await y() - war) < 3, "Stapel bei " + await y() + " statt " + war);
    await seite.locator(".stapel-zeile").filter({ visible: true }).nth(20).click(); await warte(900);
    soll(/^\/stapel\//.test(await weg()) && await y() === 0, "der Stapel beginnt nicht oben");
    await zurueck(); await warte(900);
    soll(await weg() === "/" && await y() > 300, "nach dem Zurück bei " + await y());
    await reiter("Mehr"); await warte(400); soll(Math.abs(await y() - mehr) < 3, "Mehr bei " + await y() + " statt " + mehr);
  });
  await schritt("Jeder Pfeil führt wirklich zurück", async () => {
    const klemmt = [];
    for (const [von, name] of [["/mehr", /^Fortschritt/], ["/mehr", /^Einschätzung/], ["/mehr", /^Fehlerheft/], ["/mehr", /^Punkte/], ["/mehr", /^Einstellungen/], ["/statistik", /Planer|Auswertung/], ["/einstellungen", /^Aussehen/], ["/einstellungen", /^Lernen/]]) {
      await gehe(von, 450);
      const knopf = seite.locator("main").getByRole("button", { name }).first();
      if (!await knopf.count()) { klemmt.push(von + " ohne " + name); continue; }
      await knopf.click(); await warte(700);
      const da = await weg(); await zurueck(); await warte(700);
      if (da === von || await weg() !== von) klemmt.push(da + " → " + await weg() + " statt " + von);
    }
    soll(!klemmt.length, klemmt.join("; "));
  });
  /* Zurück genau in dem Augenblick, in dem die neue Seite fertig ist, aber noch nicht steht. */
  await schritt("Wer im letzten Augenblick umkehrt, sieht die Seite, die in der Adresse steht", async () => {
    const falsch = [];
    for (const wie of ["ohne Bewegung", "mit Bewegung"]) {
      await gehe("/einstellungen", 900);
      const lief = await seite.evaluate((bewegt) => new Promise((fertig) => {
        const um = () => { window.history.replaceState(window.history.state, "", "#/einstellungen"); window.dispatchEvent(new HashChangeEvent("hashchange")); };
        const uhr = window.setTimeout, foto = document.startViewTransition;
        let da = false;
        if (bewegt) document.startViewTransition = function (...a) { const u = foto.apply(document, a); document.startViewTransition = foto; da = true; um(); return u; };
        else window.setTimeout = (f, ms, ...r) => { if (ms === 0) { window.setTimeout = uhr; da = true; uhr(um, 0); } return uhr(f, ms, ...r); };
        if (bewegt) [...document.querySelectorAll(".listenzeile")].find((z) => z.getClientRects().length && z.innerText.startsWith("Aussehen")).click();
        else window.location.hash = "/hilfe";
        uhr(() => { window.setTimeout = uhr; document.startViewTransition = foto; fertig(da); }, 1500);
      }), wie === "mit Bewegung");
      const titel = await seite.locator("main h1").first().innerText();
      if (!lief || await weg() !== "/einstellungen" || titel !== "Einstellungen") falsch.push(wie + ": " + (lief ? "" : "nicht ausgelöst, ") + await weg() + " zeigt „" + titel + "“");
    }
    soll(!falsch.length, falsch.join("; "));
  });
}
