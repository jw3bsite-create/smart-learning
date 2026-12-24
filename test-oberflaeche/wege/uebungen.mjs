/* Schreiben, Lernen, Buchstabieren, Schnellrunde, Vorab: einmal von Anfang bis Ende.
   Der Tippschutz ist aus, sonst wartet der Test an jeder Karte. */
export const lage = { bestand: { einstellungen: { tippSchutz: "aus" } } };

export async function pruefen({ seite, schritt, soll, warte, schutzVorbei, gehe, knopf }) {
  const unten = (name) => seite.locator(".abruf-unten, .ueben-unten").getByRole("button", { name, exact: true });
  const los = (name) => seite.locator(".ueben-unten button").filter({ hasText: name }).click();
  /* Mit `tippen` steht immer etwas im Feld, sonst wird es leer abgeschickt. */
  const zuEnde = ({ n = 150, tippen = false } = {}) => seite.evaluate(async ({ hoechstens, tippen }) => {
    const setzen = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    const pause = (t) => new Promise((r) => setTimeout(r, t));
    for (let i = 0; i < hoechstens && !document.querySelector(".ueben-ende"); i += 1) {
      const feld = document.querySelector(".abruf-feld .feld");
      if (tippen && feld && !feld.value) { setzen.call(feld, "daneben"); feld.dispatchEvent(new Event("input", { bubbles: true })); await pause(20); }
      const da = [...document.querySelectorAll(".abruf-unten button, .ueben-unten button")];
      const mit = (name) => da.find((b) => b.textContent === name);
      (mit("War doch richtig") || mit("Weiter") || mit("Gewusst") || document.querySelector(".auswahl-zeile:not(:disabled)") || mit("Prüfen") || mit("Weiß ich nicht") || mit("Auflösen"))?.click();
      await pause(60);
    }
  }, { hoechstens: n, tippen });
  const beiEnde = (text) => seite.locator(".ueben-ende h1", { hasText: text }).waitFor({ timeout: 6000 });

  await schritt("Schreiben: tippen, urteilen, bis zum Ende", async () => {
    await gehe("/stapel/s0_0/schreiben");
    await los("Karten schreiben");
    await seite.keyboard.type("irgendetwas");
    await seite.keyboard.press("Enter");
    await warte(200);
    soll(await seite.locator(".abruf-loesung").count() === 1, "nach dem Abschicken steht keine Lösung da");
    await zuEnde({ tippen: true });
    await beiEnde("Geschafft.");
  });
  await schritt("Lernen: eine Runde, danach die nächste", async () => {
    await gehe("/stapel/s0_0/lernen");
    await los("Loslegen");
    await zuEnde();
    await beiEnde("Runde geschafft.");
    await unten("Nächste Runde").click();
    await warte(200);
    soll(await seite.locator(".abruf-frage").count() === 1, "die nächste Runde beginnt nicht");
  });
  await schritt("Buchstabieren: falsch geschrieben, einmal abschreiben", async () => {
    await gehe("/stapel/s4_0/buchstabieren");
    await los("Karten anhören");
    await seite.keyboard.type("falsch");
    await seite.keyboard.press("Enter");
    await schutzVorbei();
    await unten("Einmal richtig schreiben").click();
    soll(await seite.locator(".abruf-feld .feld").count() === 1, "das Feld zum Abschreiben fehlt");
  });
  await schritt("Schnellrunde: zehn Fragen, eine kommt nicht dran", async () => {
    await gehe("/fragen");
    await knopf("10").click();
    await los("10 Fragen");
    soll((await seite.locator(".abruf-noch").textContent()) === "noch 10", "es sind nicht zehn Fragen");
    await knopf("Mehr").click();
    await seite.getByText("Kommt nicht dran").click();
    await warte(300);
    soll((await seite.locator(".abruf-noch").textContent()) === "noch 9", "die ausgenommene Karte zählt weiter");
    await zuEnde();
    await beiEnde("Geschafft.");
  });
  await schritt("Vorab: raten, ohne dass etwas zählt", async () => {
    await gehe("/vorab/s4_0");
    await seite.keyboard.type("geraten");
    await seite.keyboard.press("Enter");
    await zuEnde();
    await beiEnde("Vorbereitet.");
  });
}
