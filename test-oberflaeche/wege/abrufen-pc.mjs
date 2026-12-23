/* Abrufen am PC, nur mit der Tastatur. */
export const lage = { pc: true };

export async function pruefen(w) {
  const { seite, schritt, soll, warte, gehe, text, ausDb } = w;
  await gehe("/start");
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
