/* Vorschläge der Startseite, die etwas ändern könnten: neue Karten verteilen. */
export const lage = { bestand: { ungesehen: 300 } };

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, neuLaden, ausDb, knopf }) {
  const eintrag = (text) => seite.locator(".vorschlag", { hasText: text });
  const limit = async () => (await ausDb("settings")).find((s) => s.key === "einstellungen").value.neuGesamtProTag || 0;
  const feld = seite.getByLabel("Neue Karten am Tag");

  await schritt("Neue Karten am Tag: Darunter steht die Folge, schon beim Tippen, ohne dass etwas gilt", async () => {
    await gehe("/einstellungen/lernen", 900);
    const satz = () => seite.locator(".listenzeile", { hasText: "Neue Karten am Tag" }).innerText();
    soll(/So kommen heute \d+ neue Karten auf einmal dazu/.test(await satz()), await satz());
    await feld.fill("2");
    soll(/Bei 2 am Tag hast du alles bis (Anfang|Mitte|Ende) \S+/.test(await satz()), await satz());
    soll((await limit()) === 0, "gilt schon beim Tippen");
    await feld.fill(""); await seite.keyboard.press("Tab"); await warte(300);
    soll((await limit()) === 0, "ein leeres Feld ist nicht frei");
    soll(!await seite.locator(".einst-vorschlag").count(), "der Vorschlag steht ungefragt da");
  });

  await schritt("Viel Ungesehenes ohne Limit: Vorschlag, ein Blick darauf ändert nichts", async () => {
    await gehe("/start", 900);
    soll(await eintrag("Neue Karten verteilen").count() === 1, "kein Vorschlag");
    await eintrag("Neue Karten verteilen").locator(".vorschlag-zeile").click(); await warte(700);
    soll((await weg()) === "/einstellungen/lernen/neu", await weg());
    soll(await seite.locator(".einst-vorschlag").isVisible(), "kein Wert zum Bestätigen");
    soll((await limit()) === 0, "schon geändert");
    await seite.goBack(); await warte(700);
    soll(await eintrag("Neue Karten verteilen").count() === 1, "der Vorschlag ist weg, obwohl nichts entschieden ist");
  });

  await schritt("Mit dem Kreuz ist er weg, auch nach dem Neuladen, und geht zu den anderen Geräten", async () => {
    await eintrag("Neue Karten verteilen").getByRole("button", { name: /nicht mehr vorschlagen/ }).click(); await warte(200);
    soll(!await eintrag("Neue Karten verteilen").count(), "steht noch da");
    soll((await weg()) === "/start", "das Kreuz führt weg");
    await warte(2600);                               // zwei Sekunden Ruhe, dann in den Bestand (Regel 217)
    soll((await ausDb("stellen")).some((s) => s.id === "vorschlag:neuedosis" && s.inhalt), "nicht im Bestand");
    /* Am anderen Gerät: Der Gerätespeicher weiß nichts, der Bestand schon. */
    await seite.evaluate(() => localStorage.removeItem("kk:vorschlagWeg:neuedosis"));
    await neuLaden(); await warte(700);
    soll(!await eintrag("Neue Karten verteilen").count(), "kommt nach dem Abgleich wieder");
    soll((await limit()) === 0, "geändert");
  });

  await schritt("Bestätigen setzt den Wert", async () => {
    await gehe("/einstellungen/lernen/neu", 900);
    const wert = Number(/Bei (\d+) am Tag/.exec(await seite.locator(".einst-vorschlag").innerText())[1]);
    await knopf("Übernehmen").click(); await warte(400);
    soll([5, 10, 15, 20, 30].includes(wert) && (await limit()) === wert && (await feld.inputValue()) === String(wert), "gesetzt ist " + (await limit()) + " statt " + wert);
    soll(!await seite.locator(".einst-vorschlag").count(), "der Vorschlag steht noch da");
  });
}
