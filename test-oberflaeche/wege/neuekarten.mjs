/* Neue Karten prüfen: entscheiden, zurücknehmen, Entwürfe, alle auf einmal, bis zur Klausur. */
const TAG = 86400000;

export const lage = { bestand: { neue: true } };

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, knopf, ausDb }) {
  const karten = async () => (await ausDb("cards")).filter((k) => k.setId === "neu" && !k.deleted).sort((a, b) => a.order - b.order);
  const entwuerfe = async () => (await ausDb("drafts")).filter((e) => !e.deleted);
  const stand = () => seite.locator(".neue-stand").innerText();
  const tippe = async (n) => { await seite.locator(".wofuer button").nth(n).click(); await warte(450); };
  const blatt = (n) => seite.locator(".dialog").last().getByRole("button", { name: n }).first();

  await schritt("Wartendes kommt weder im Abrufen noch in den Übungen vor", async () => {
    await gehe("/stapel/neu", 700);
    soll(await knopf("8 neue Karten prüfen").count() === 1, "der Weg zum Prüfen fehlt");
    soll(!await knopf("Karteikarten").count(), "ungeprüfte Karten lassen sich üben");
    await gehe("/start", 700);
    soll(await seite.getByText("8 neue Karten prüfen").count() === 1, "der Vorschlag fehlt");
  });
  await schritt("Ja, Nein und Rückgängig", async () => {
    await gehe("/stapel/neu", 500);
    await knopf("8 neue Karten prüfen").click(); await warte(600);
    soll(await stand() === "Neue Karte, 1 von 8", await stand());
    await tippe(0); await tippe(2);
    soll(await stand() === "Neue Karte, 3 von 8", await stand());
    let k = await karten();
    soll(k[0].zweck === "abi" && !k[0].wartet, "Ja: " + JSON.stringify([k[0].zweck, k[0].wartet]));
    soll(k[1].nichtRelevant === true && !k[1].wartet, "Nein wurde nicht gespeichert");
    await seite.getByRole("button", { name: "Rückgängig" }).click(); await warte(500);
    soll(await stand() === "Neue Karte, 2 von 8", "nach dem Zurücknehmen: " + await stand());
    k = await karten();
    soll(k[1].wartet && k[1].nichtRelevant === false, "die Karte wartet nicht wieder");
  });
  await schritt("Nur kurz: Klausur eintragen, danach ohne Rückfrage", async () => {
    await tippe(1);
    await blatt("Klausur eintragen").click(); await warte(400);
    await seite.locator('.dialog input[type="date"]').fill(new Date(Date.now() + 20 * TAG).toISOString().slice(0, 10));
    await seite.getByLabel("Name").fill("Wahlrecht");
    await blatt("Speichern").click(); await warte(600);
    const klausur = (await ausDb("subjects")).find((f) => f.name === "GGK").klausuren.find((k) => k.name === "Wahlrecht");
    soll((await karten())[1].zweckKlausur === klausur?.id, "die Karte hängt nicht an der Klausur");
    await tippe(1);
    soll(!await seite.locator(".dialog").count() && (await karten())[2].zweckKlausur === klausur.id, "es wurde noch einmal gefragt");
    soll(await stand() === "Neue Karte, 4 von 8", await stand());
  });
  await schritt("Umschreiben, dann alle übrigen auf einmal", async () => {
    await knopf("Umschreiben").click(); await warte(400);
    await seite.getByLabel("Frage").first().fill("Was ist ein Wahlkreis genau?");
    await blatt("Speichern").click(); await warte(400);
    soll(/genau/.test(await seite.locator(".neue-mitte h1").innerText()), "die neue Frage steht nicht da");
    await knopf("Schließen").click(); await warte(500);
    soll(await weg() === "/stapel/neu", "Weg: " + await weg());
    await knopf("Alle auf einmal").click(); await warte(400);
    await blatt(/^Ja/).click(); await warte(600);
    soll((await karten()).every((k) => !k.wartet), "es wartet noch etwas");
    await knopf("Rückgängig").click(); await warte(500);
    soll((await karten()).filter((k) => k.wartet).length === 3, "Rückgängig holt nicht alle drei zurück");
    await knopf("Alle auf einmal").click(); await warte(400); await blatt(/^Ja/).click(); await warte(600);
  });
  await schritt("Entwurf: erst die eigene Antwort, dann der Vorschlag", async () => {
    await knopf("2 neue Karten prüfen").click(); await warte(600);
    soll(await seite.locator(".wofuer button").first().isDisabled(), "Ja geht ohne Antwort");
    soll(!await knopf("Mit dem Vorschlag vergleichen").count(), "der Vorschlag ist vor der eigenen Antwort zu haben");
    await seite.getByLabel("Deine Antwort").fill("Damit Mehrheiten möglich bleiben"); await warte(200);
    await knopf("Mit dem Vorschlag vergleichen").click(); await warte(300);
    soll(!await knopf("Übernehmen").count(), "der Vorschlag lässt sich übernehmen");
    await tippe(0);
    const neu = (await karten()).find((k) => /Sperrklausel/.test(k.term));
    soll(neu?.definition === "Damit Mehrheiten möglich bleiben" && neu.zweck === "abi" && neu.created_by === "ki_vorderseite", JSON.stringify(neu));
    await seite.getByRole("button", { name: "Rückgängig" }).click(); await warte(500);
    soll((await entwuerfe()).length === 2 && !(await karten()).some((k) => /Sperrklausel/.test(k.term)), "der Entwurf ist nicht zurück");
    soll(await seite.getByLabel("Deine Antwort").inputValue() === "Damit Mehrheiten möglich bleiben", "die Antwort ging verloren");
    await tippe(0); await knopf("Später").click(); await warte(400);
    soll(/Eine Karte fürs Abi\. Eine wartet noch/.test(await seite.locator(".neue-ende").innerText()), await seite.locator(".neue-ende").innerText());
    await knopf("Fertig").click(); await warte(500);
  });
  await schritt("Im Stapel: eine Karte nur bis zur Klausur", async () => {
    await gehe("/stapel/s3_0", 700);
    await seite.locator(".kz-frage").first().click(); await warte(500);
    await knopf("Mehr zur Karte").click(); await warte(300);
    await seite.locator(".dialog, .menue").last().getByRole("button", { name: "Nur bis zur Klausur" }).click(); await warte(500);
    if (await seite.locator(".dialog").count()) { await blatt(/Wahlrecht/).click(); await warte(500); }
    soll((await ausDb("cards")).some((k) => k.setId === "s3_0" && k.zweck === "klausur" && k.zweckKlausur), "nicht gespeichert");
    soll(await seite.getByText(/^Nur bis zur Klausur am/).count() >= 1, "an der Karte steht nicht, bis wann");
  });
}
