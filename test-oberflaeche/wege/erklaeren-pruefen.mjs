/* Erklären und Prüfungen: anlegen, schreiben, weggehen, wiederkommen, abgeben. */
export async function pruefen({ seite, schritt, soll, warte, gehe, knopf }) {
  const feld = () => seite.locator(".ueben-seite textarea");
  const unten = (name) => seite.locator(".ueben-unten button").filter({ hasText: name });

  await schritt("Erklären: neues Thema, Text übersteht das Weggehen", async () => {
    await gehe("/erklaeren");
    await seite.getByRole("button", { name: "Neues Thema" }).click();
    await seite.getByLabel("Thema", { exact: true }).fill("Photosynthese");
    await seite.getByRole("button", { name: "Anfangen" }).click();
    await feld().fill("Pflanzen machen aus Licht, Wasser und Kohlendioxid Zucker.");
    await warte(300);
    await gehe("/erklaeren");
    await seite.locator(".listenzeile").filter({ hasText: "Photosynthese" }).click();
    soll((await feld().inputValue()).startsWith("Pflanzen machen"), "der Entwurf ist weg");
  });
  await schritt("ohne Sprachmodell wird die Fassung behalten", async () => {
    await unten("behalten").click();
    await gehe("/erklaeren");
    await seite.locator(".listenzeile").filter({ hasText: "Photosynthese" }).filter({ hasText: "Nicht geprüft" }).waitFor();
  });
  await schritt("Prüfung: anlegen, beginnen, abgeben, selbst beurteilen", async () => {
    await gehe("/pruefung");
    await seite.getByRole("button", { name: "Neue Prüfung" }).click();
    const d = seite.locator(".dialog");
    await d.getByLabel("Titel").fill("Probearbeit");
    await d.getByLabel("Aufgabe", { exact: true }).fill("Erkläre die Photosynthese.");
    await d.getByLabel(/Was darin stehen soll/).fill("Licht\n• Zucker");
    await d.getByLabel(/Minuten/).fill("30");
    await d.getByRole("button", { name: "Anlegen" }).click();
    await unten("Beginnen").click();
    await seite.getByRole("timer").waitFor();
    await feld().fill("Aus Licht wird Zucker.");
    await unten("Abgeben").click();
    await seite.locator(".dialog").getByRole("button", { name: "Abgeben" }).click();
    await seite.locator(".kriterium").first().getByRole("button", { name: "Da", exact: true }).click();
    await seite.getByRole("heading", { name: "1 von 2 stehen da" }).waitFor();
  });
  await schritt("Löschen einer Prüfung", async () => {
    await seite.locator(".abruf-kopf").getByRole("button", { name: "Mehr" }).click();
    await seite.getByRole("button", { name: "Löschen" }).or(seite.getByRole("menuitem", { name: "Löschen" })).first().click();
    await seite.locator(".dialog").getByRole("button", { name: "Löschen" }).click();
    await seite.getByRole("heading", { name: "Prüfungen" }).first().waitFor();
    await warte(300);
    soll(!(await seite.locator(".listenzeile").filter({ hasText: "Probearbeit" }).count()), "steht noch da");
  });
}
