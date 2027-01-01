/* Alle Seiten am PC in fünf Fensterbreiten: mittig in ihrer Fläche, nichts ragt hinaus, Überschriften auf einer Höhe. */
export const lage = { pc: true };

export async function pruefen({ seite, schritt, soll, gehe }) {
  /* Alle Seiten stehen mittig in der Fläche neben der Seitenleiste, unter 1100 Punkten mittig im Fenster
     auf derselben Achse wie „Fortsetzen“, und ihre Überschrift in derselben Höhe. Die Höhe gilt, wo alle nebeneinander passt. */
  const SEITEN = ["/start", "/stapel/s0_0", "/faecher", "/fach/f0", "/fach/f1/ordner/o1", "/ordner", "/suche", "/mehr", "/einstellungen", "/einstellungen/aussehen",
    "/statistik", "/auswertung", "/fehler", "/punkte", "/kalibrierung", "/pruefung", "/erklaeren", "/tutor", "/papierkorb", "/aehnlich", "/hilfe/klausurgewicht"];
  for (const breite of [1920, 1440, 1280, 1100, 1024]) {
    await seite.setViewportSize({ width: breite, height: 900 });
    const falsch = [];
    for (const s of SEITEN) {
      await gehe(s, 900);
      const m = await seite.evaluate(() => {
        window.scrollTo(0, 0);
        const sicht = (e) => e.getClientRects().length && !e.closest('.nur-vorlesen, .kopf, [style*="display: none"]');
        const erste = (wahl) => [...document.querySelectorAll(wahl)].filter(sicht).map((e) => e.getBoundingClientRect());
        const links = erste("main :is(h1, h2, .start-ziele, .punkte-stand > *)"), rechts = erste(".zwei-rechts :is(h1, h2), .punkte .spalte-rechts :is(h1, h2)");
        const oben = (r) => (r.length ? Math.round(Math.min(...r.map((x) => x.top))) : null);
        const block = [...document.querySelectorAll(".buehne > *")].filter((e) => e.getClientRects().length && !e.closest('[style*="display: none"]')).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 200);
        const nav = document.querySelector(".seitenleiste")?.getBoundingClientRect().right ?? 0, balken = document.querySelector(".fortsetzen")?.getBoundingClientRect();
        const flaeche = nav, voll = document.documentElement.clientWidth;
        const mitten = [...block, ...(balken ? [balken] : [])].map((r) => Math.round(r.left + r.width / 2 - (flaeche + voll) / 2));
        window.scrollTo(500, 0);
        const quer = window.scrollX || document.documentElement.scrollWidth - voll; window.scrollTo(0, 0);
        return { bloecke: block.length, mitten, quer, unter: links.some((r) => r.left < nav), y: oben(links), rechts: oben(rechts) };
      });
      const hoch = (y) => y === null || (y >= 74 && y <= 90);
      if (!m.bloecke || m.mitten.some((x) => Math.abs(x) > 1) || m.quer > 0 || m.unter || (breite >= 1280 && (!hoch(m.y) || !hoch(m.rechts)))) falsch.push(s + " " + JSON.stringify(m));
    }
    await schritt("Bei " + breite + " stehen alle Seiten mittig neben der Leiste und in derselben Höhe", () => soll(!falsch.length, falsch.join(" · ")));
  }
  await seite.setViewportSize({ width: 1440, height: 900 });
}
