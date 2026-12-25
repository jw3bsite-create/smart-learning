/* Die Strichliste der Lerntage: nie eine falsche Zahl, der Anker leuchtet erst nach dem Lernen, seine Bewegung läuft einmal am Tag. */
import { UHR, einspielen, vorstellen } from "../hilfen.mjs";

export const lage = { bestand: { reihe: 58, frueher: 4500, einstellungen: { lerntage: "strichliste" } },
  /* Schreibt jede Zahl mit, die irgendwann zu sehen war. */
  vorher: async (kontext) => { await kontext.addInitScript(UHR); await kontext.addInitScript(() => {
    window.gezeigt = [];
    const sehen = () => {
      for (const e of document.querySelectorAll(".strichliste")) {
        const zahl = getComputedStyle(e).visibility === "hidden" ? "" : /\d+(?= Tage? am Stück)/.exec(e.textContent)?.[0];
        if (zahl && window.gezeigt.at(-1) !== zahl) window.gezeigt.push(zahl);
      }
      requestAnimationFrame(sehen);
    };
    requestAnimationFrame(sehen);
    /* Und jedes Pendeln, mit dem Ort. */
    window.gependelt = [];
    const alt = Element.prototype.animate;
    Element.prototype.animate = function (...a) {
      if (this.closest?.(".ein .pendel")) window.gependelt.push(["logbuch", "ende-lerntage", "start-lerntage", "start-woche"].find((k) => this.closest("." + k)));
      return alt.apply(this, a);
    };
  }); } };

export async function pruefen(w) {
  const { seite, schritt, soll, warte, gehe, neuLaden, knopf, rundeSpielen } = w;
  const gezeigt = () => seite.evaluate(() => window.gezeigt.join());

  await schritt("Strichliste: Solange ältere Antworten laden, steht keine falsche Zahl da", async () => {
    await neuLaden();
    soll(await gezeigt() === "58", "nacheinander zu sehen: " + await gezeigt());
  });

  /* Welcher Anker zu sehen ist, die Zahl darunter und wie oft er schon pendelte. */
  const lageVon = (wo) => seite.locator(wo + " .ankerliste").first().evaluate((e) => {
    const deckt = (wahl) => Number(getComputedStyle(e.querySelector(wahl)).opacity);
    return { an: deckt(".ein") > 0.9 && !deckt(".aus") && deckt(".alt") === 1, aus: !deckt(".ein") && deckt(".aus") === 0.5 && deckt(".alt") === 0.5 && !deckt(".neu"),
      zahl: parseInt(e.querySelector(".satz")?.textContent, 10), sagt: e.querySelector(".nur-vorlesen").textContent, hoch: Math.round(e.getBoundingClientRect().height) };
  });
  const pendelte = () => seite.evaluate(() => window.gependelt.join());
  const zeigen = (wahl) => seite.locator(wahl).evaluate((e) => e.scrollIntoView({ block: "center" }));
  let hoch = 0;

  await schritt("Mit Anker: Auch hier steht beim Laden nie eine falsche Zahl, heute noch offen heißt aus", async () => {
    await einspielen(seite, { settings: [{ key: "einstellungen", value: { lerntage: "haengend" } }] });
    await neuLaden();
    await zeigen(".start-woche"); await warte(1200);
    const l = await lageVon(".start-woche");
    soll(await gezeigt() === "58", "nacheinander zu sehen: " + await gezeigt());
    soll(l.aus && l.sagt === "58 Tage am Stück, heute noch offen" && !await pendelte(), JSON.stringify(l) + await pendelte());
    hoch = l.hoch;
  });

  await schritt("Am Ende der Runde geht der Anker an und pendelt, erst nach der Fahrt", async () => {
    await seite.evaluate(() => localStorage.setItem("kk:abrufGroesse", "5"));
    await gehe("/abrufen/alle", 900);
    await rundeSpielen(0);
    await seite.locator(".tauch-welt text").first().waitFor();
    const unterwegs = await lageVon(".ende-lerntage");
    soll(unterwegs.aus && unterwegs.zahl === 58, "während der Fahrt: " + JSON.stringify(unterwegs));
    await seite.locator(".abruf-ende.gesunken").waitFor({ timeout: 5000 });
    await seite.waitForFunction(() => window.gependelt.length, null, { timeout: 4000 });
    await warte(900);
    const spaet = await lageVon(".ende-lerntage");
    soll(spaet.zahl === 59 && spaet.sagt === "59 Tage am Stück, heute gelernt" && spaet.hoch === hoch, JSON.stringify(spaet) + " vorher hoch " + hoch);
    await warte(2600);
    soll((await lageVon(".ende-lerntage")).an && await pendelte() === "ende-lerntage", await pendelte());
  });

  await schritt("Danach leuchtet er überall gleich und bewegt sich nicht noch einmal, auch nicht nach dem Neuladen", async () => {
    await seite.locator(".ende-lerntage").click();
    await seite.getByRole("dialog", { name: "Logbuch" }).waitFor(); await warte(1200);
    soll((await lageVon(".logbuch")).an, "im Logbuch: " + JSON.stringify(await lageVon(".logbuch")));
    await seite.keyboard.press("Escape"); await warte(500);
    await knopf("Fertig").click(); await warte(900);
    await gehe("/start", 900); await zeigen(".start-woche"); await warte(1300);
    const l = await lageVon(".start-woche");
    soll(l.an && l.zahl === 59 && l.hoch === hoch, JSON.stringify(l));
    soll(await pendelte() === "ende-lerntage", "gependelt: " + await pendelte());
    await neuLaden(); await zeigen(".start-woche"); await warte(1300);
    soll((await lageVon(".start-woche")).an && !await pendelte(), "nach dem Neuladen: " + await pendelte());
  });

  await schritt("Beginnt bei offener App ein neuer Lerntag, ist er wieder aus, auch im offenen Logbuch", async () => {
    await seite.locator(".start-woche").click();
    await seite.getByRole("dialog", { name: "Logbuch" }).waitFor();
    await vorstellen(seite, 86400000);
    await seite.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await warte(900);
    soll((await lageVon(".logbuch")).aus, "im Logbuch: " + JSON.stringify(await lageVon(".logbuch")));
    await seite.keyboard.press("Escape"); await warte(500);
    const l = await lageVon(".start-woche");
    soll(l.aus && l.sagt === "59 Tage am Stück, heute noch offen" && l.hoch === hoch, JSON.stringify(l));
    await neuLaden();
  });

  await schritt("Unter dem Rand zählt nicht als gesehen: Die Bewegung wartet, bis die Liste im Bild steht", async () => {
    const zeit = await seite.evaluate(() => Date.now());
    await einspielen(seite, { reviews: Array.from({ length: 5 }, (_, i) => ({ id: "neu" + i, cardId: "s0_0k0", setId: "s0_0", subjectId: "f0", richtung: "td", bewertung: 3, antwortzeit: 5000, flag: "practice", modus: "karten", zeit: zeit - i * 1000, updatedAt: zeit, fassung: 2, deleted: false })) });
    await neuLaden(); await warte(1200);
    const oben = await lageVon(".start-woche");
    soll(oben.aus && oben.zahl === 59 && oben.sagt === "60 Tage am Stück, heute gelernt" && !await pendelte(), JSON.stringify(oben) + await pendelte());
    await zeigen(".start-woche"); await warte(4200);
    soll((await lageVon(".start-woche")).an && (await lageVon(".start-woche")).zahl === 60 && await pendelte() === "start-woche", await pendelte());
  });

  await schritt("Weniger Bewegung: sofort das Endbild", async () => {
    await vorstellen(seite, -86400000);
    await seite.evaluate(() => localStorage.removeItem("kk:strichTag"));
    await einspielen(seite, { settings: [{ key: "einstellungen", value: { ruhig: true } }] });
    await neuLaden();
    soll((await lageVon(".start-woche")).an, "wartet: " + JSON.stringify(await lageVon(".start-woche")));
    await zeigen(".start-woche"); await warte(1300);
    soll(!await pendelte(), "gependelt: " + await pendelte());
  });
}
