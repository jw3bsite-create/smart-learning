/* Abrufen am PC, nur mit der Tastatur. */
export const lage = { pc: true };

export async function pruefen(w) {
  const { seite, schritt, soll, warte, gehe, text, ausDb } = w;
  await gehe("/start");
  await seite.evaluate(() => { const echt = Date.now; window.__vor = 0; Date.now = () => echt() + window.__vor; document.hasFocus = () => true; });
  const bekannt = new Set((await ausDb("lernzeit")).map((z) => z.id));
  await schritt("Lostippen öffnet das Feld, Enter beendet, 1 deckt auf, 3 bewertet", async () => {
    await seite.keyboard.type("wort eins");
    soll((await seite.locator(".tagesfrage .abruf-feld input").inputValue()) === "wort eins", "auf der Startseite: " + await seite.locator(".tagesfrage .abruf-feld input").inputValue());
    await seite.keyboard.press("Enter");
    await warte(1100);
    await seite.keyboard.press("1");
    await seite.getByText("Deine Antwort: wort eins").waitFor();
    await warte(500);
    await seite.keyboard.press("3");
    await seite.locator(".einschaetzung").waitFor();
    await warte(300);
    soll((await ausDb("reviews")).some((r) => r.zeit > Date.now() - 60000 && r.bewertung === 3 && r.konfidenz === 1), "nichts verbucht");
  });
  await schritt("Auch mit der Tastatur zählt die Runde auf der Startseite zur Lernzeit", async () => {
    for (const taste of ["2", "3"]) { await seite.evaluate(() => { window.__vor += 20000; }); await warte(700); await seite.keyboard.press(taste); }
    await warte(500);
    await gehe("/faecher", 700);
    const neu = (await ausDb("lernzeit")).filter((z) => !bekannt.has(z.id));
    soll(neu.length === 1 && neu[0].bereich === "abrufen" && neu[0].sekunden >= 40, "gezählt: " + JSON.stringify(neu));
    await gehe("/start", 700);
  });
  await schritt("Buchstaben tippen in der Runde, Z nimmt zurück, Esc verlässt", async () => {
    await warte(500);
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(".abrufen").waitFor();
    await warte(300);
    await seite.keyboard.type("antwort");
    soll((await seite.locator(".abruf-feld input").inputValue()) === "antwort", "Feld: " + await seite.locator(".abruf-feld input").inputValue());
    await seite.keyboard.press("Enter");
    await seite.keyboard.press("2");
    await warte(700);
    await seite.keyboard.press("3");
    await warte(300);
    const frage = await text(".abruf-frage .frage");
    await seite.keyboard.press("z");
    await seite.locator(".bewertung").waitFor();
    soll((await text(".abruf-frage .frage")) !== frage, "nicht zurückgenommen");
    await seite.keyboard.press("Escape");
    await seite.locator(".tagesfrage .bewertung").waitFor();
    soll(!(await seite.locator(".fortsetzen").count()), "„Fortsetzen“ neben derselben Runde");
  });
}
