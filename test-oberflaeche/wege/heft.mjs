/* Fehlerheft und Papierkorb. */
export const lage = {};

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, knopf, text, neuLaden, ausDb }) {
  const zahl = async () => Number((await seite.locator(".heft .knopfbreit .knopf").first().innerText()).split(" ")[0]);
  const erste = () => seite.locator(".heft-zeile").first();

  await schritt("Startseite, Mehr und Heft nennen dieselbe Zahl von gestern", async () => {
    await gehe("/start"); const start = Number((await seite.locator(".tagesfrage-fehler").innerText()).split(" ")[0]);
    await gehe("/mehr"); const mehr = await text(".stand-karte.breit .neben");
    await gehe("/fehler"); const heft = await zahl();
    soll(start === heft && heft > 1, "Start " + start + ", Heft " + heft);
    soll(mehr.includes(", " + heft + " sind von gestern"), mehr);
  });

  await schritt("Zeile zeigt die Lösung; aus dem Heft genommen zählt sie nicht mehr, rückgängig doch", async () => {
    const vorher = await zahl(), frage = await erste().locator(".kz-text").innerText();
    await erste().locator(".kz-frage").click(); await warte(500);
    soll((await erste().locator(".kz-antwort .frage").innerText()).trim(), "keine Lösung");
    await erste().getByRole("button", { name: "Aus dem Heft nehmen" }).click(); await warte(900);
    soll((await zahl()) === vorher - 1, "Zahl blieb bei " + (await zahl()));
    soll((await erste().locator(".kz-text").innerText()) !== frage, "die Zeile steht noch da");
    await knopf("Rückgängig").click(); await warte(500);
    soll((await zahl()) === vorher, "nicht zurück");
    await erste().locator(".kz-frage").click(); await warte(400);
    await erste().getByRole("button", { name: "Aus dem Heft nehmen" }).click(); await warte(900);
    await neuLaden("/fehler");
    soll((await zahl()) === vorher - 1, "nach dem Neuladen wieder da");
  });

  await schritt("Stillgelegtes steht für sich und lässt sich freigeben", async () => {
    const teil = seite.locator(".heft-teil", { hasText: "Bleibt nicht hängen" });
    const n = await teil.locator(".heft-zeile").count(); soll(n >= 1, "keine stillgelegte Karte");
    await teil.locator(".kz-frage").first().click(); await warte(400);
    await teil.getByRole("button", { name: "Unverändert freigeben" }).click(); await warte(1000);
    soll((await teil.locator(".heft-zeile").count()) === n - 1, "noch stillgelegt");
    soll((await ausDb("cardstates")).filter((z) => z.gesperrt).length === n - 1, "nicht gespeichert");
  });

  await schritt("Nur ein Fach, und zurück zu allen", async () => {
    await knopf("Alle", { exact: true }).click(); await warte(300); const alle = await zahl();
    await knopf("Nur ein Fach").click(); await warte(400);
    await seite.getByRole("dialog").getByRole("button", { name: "Chemie" }).click(); await warte(500);
    soll((await zahl()) < alle, "der Filter wirkt nicht");
    await knopf("Alle Fächer").click(); await warte(300); soll((await zahl()) === alle, "nicht wieder alle");
    await knopf("Gestern", { exact: true }).click(); await warte(300);
  });

  await schritt("Üben beginnt sofort mit genau diesen, ohne Termine zu ändern", async () => {
    const n = await zahl(), vorher = JSON.stringify((await ausDb("cardstates")).map((z) => [z.id, z.due]).sort());
    await seite.locator(".heft .knopfbreit .knopf").first().click(); await warte(900);
    soll((await weg()).startsWith("/fragen/fehler/alle/gestern"), await weg());
    soll((await seite.locator("body").innerText()).includes("noch " + n), "nicht " + n + " Fragen");
    await seite.locator("textarea, input.feld").first().fill("keine Ahnung"); await seite.keyboard.press("Enter"); await warte(500);
    soll(JSON.stringify((await ausDb("cardstates")).map((z) => [z.id, z.due]).sort()) === vorher, "ein Termin hat sich geändert");
  });

  const korb = (name) => seite.locator(".korb-zeile", { hasText: name });
  await schritt("Zurückholen bringt den Stapel mit, Rückgängig legt ihn wieder hinein", async () => {
    await gehe("/papierkorb"); await korb("Alte Vokabeln 11").locator(".korb-knopf").click(); await warte(400);
    await korb("Alte Vokabeln 11").getByRole("button", { name: "Zurückholen" }).click(); await warte(1000);
    soll(!(await korb("Alte Vokabeln 11").count()), "steht noch im Papierkorb");
    soll((await ausDb("cards")).filter((k) => k.setId === "weg1" && !k.deleted).length === 14, "Karten fehlen");
    await knopf("Rückgängig").click(); await warte(700);
    soll((await korb("Alte Vokabeln 11").innerText()).includes("noch 41 Tage"), "nicht wieder da oder mit neuer Frist");
  });

  await schritt("Löschen fragt einmal nach und ist dann endgültig", async () => {
    await korb("Was ist Materie?").locator(".korb-knopf").click(); await warte(400);
    const los = korb("Was ist Materie?").locator(".korb-tun .knopf").nth(1);
    await los.click(); await warte(200); soll((await los.innerText()) === "Wirklich löschen?", "fragt nicht nach");
    await los.click(); await warte(900);
    await neuLaden("/papierkorb"); soll(!(await korb("Was ist Materie?").count()), "liegt noch da");
  });

  await schritt("Ansehen und ausprobieren, ohne etwas zu speichern", async () => {
    await korb("Alte Vokabeln 11").locator(".korb-knopf").click(); await warte(400);
    await knopf("Ansehen").click(); await warte(700); soll((await weg()) === "/papierkorb/stapel/weg1", await weg());
    const vorher = (await ausDb("reviews")).length;
    await knopf("Nur ausprobieren").click(); await warte(400);
    await seite.getByRole("dialog").getByRole("button", { name: "Abrufen" }).click(); await warte(1200);
    await knopf("Sicher", { exact: true }).click(); await warte(700); await knopf(/^Gut/).click(); await warte(900);
    soll((await ausDb("reviews")).length === vorher, "die Probe hat etwas gespeichert");
    await seite.goBack(); await warte(700);
    await knopf("Zurückholen").click(); await warte(900); soll((await weg()) === "/stapel/weg1", await weg());
  });

  await schritt("Ein Ordner zeigt, was drin war", async () => {
    await gehe("/papierkorb/ordner/wegO");
    soll((await seite.locator(".listenzeile").count()) === 3, "nicht drei Stapel");
    await knopf("Zurückholen").click(); await warte(900); soll((await weg()).includes("wegO"), await weg());
  });

  await schritt("Papierkorb leeren", async () => {
    await gehe("/stapel/weg1"); await knopf(/^Mehr zum Stapel|^Stapel/).first().click(); await warte(300);
    await seite.locator(".menue, .dialog").last().getByRole("button", { name: "In den Papierkorb" }).click(); await warte(400);
    await seite.locator(".dialog").last().getByRole("button", { name: "In den Papierkorb" }).click(); await warte(600);
    await gehe("/papierkorb"); await knopf("Papierkorb leeren").click(); await warte(400); await knopf("Alles löschen").click(); await warte(700);
    soll((await seite.locator("body").innerText()).includes("Nichts gelöscht"), "nicht leer");
  });
}
