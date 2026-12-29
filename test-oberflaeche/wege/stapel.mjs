/* Stapel: Übersicht, Suche, Ordner und die Stapelseite mit allem, was man dort tut. */
export const lage = { bestand: { doppelt: true } };
export async function pruefen({ seite, schritt, soll, warte, gehe, weg, knopf, text, neuLaden, ausDb }) {
  const karte = async (id) => (await ausDb("cards")).find((k) => k.id === id);
  const stapel = async (id) => (await ausDb("sets")).find((s) => s.id === id);
  /* Im Blatt, nicht in der Seite dahinter; dort steht oft dasselbe Wort. */
  const imBlatt = (n) => seite.locator(".dialog, .menue").last().getByRole("button", { name: n }).first();
  const menue = async (punkt) => { await knopf("Mehr zum Stapel").click(); await warte(300); await imBlatt(punkt).click(); await warte(400); };

  await schritt("Weitermachen: Ein Ordner nennt seine Stapel, jeder geht für sich auf, sein Name öffnet den Ordner", async () => {
    for (const id of ["s4_0", "s5_0"]) await gehe("/stapel/" + id, 700);
    await gehe("/start", 900);
    const karte = seite.locator(".weiter-karte.ordner").first(), zeilen = karte.locator(".weiter-drin button");
    soll((await zeilen.locator("span:first-child").allInnerTexts()).join() === "Lobbyismus,Bundestagswahl", "darin steht: " + await zeilen.allInnerTexts());
    soll((await karte.locator(".weiter-art").innerText()) === "Ordner in GGK", "ist nicht als Ordner zu erkennen");
    const hoch = await seite.locator(".weiter-karte").evaluateAll((alle) => [...new Set(alle.map((k) => k.offsetHeight))]);
    soll(hoch.length === 1, "verschieden hoch: " + hoch);
    await zeilen.nth(1).click(); await warte(1200);
    soll((await weg()).includes("s4_0"), "die zweite Zeile öffnet " + await weg());
    await gehe("/start", 900);
    await karte.locator(".weiter-text").click(); await warte(900);
    soll((await weg()).endsWith("/fach/f1/ordner/o1"), "der Name öffnet " + await weg());
  });
  await schritt("Weitermachen: ohne Stelle steht da, was heute wartet, und der Tipp ruft es ab", async () => {
    /* Was heute wartet, hängt beim erfundenen Bestand an der Uhrzeit: Genommen wird einer, bei dem es so ist. */
    await gehe("/", 900);
    const mitStelle = new Set((await ausDb("stellen")).map((x) => x.inhalt?.setId)), namen = await seite.locator(".heute-karte .heute-text strong").allInnerTexts();
    const dieser = (await ausDb("sets")).find((x) => !x.deleted && !mitStelle.has(x.id) && namen.some((n) => n.replaceAll("\u00ad", "") === x.title));
    soll(dieser, "kein Stapel ohne Stelle wartet: " + namen);
    await gehe("/stapel/" + dieser.id, 900);
    await gehe("/start", 900);
    const feld = seite.locator(".weiter-karte", { hasText: dieser.title }).first();
    const zeile = await feld.locator(".weiter-stelle").innerText();
    soll(!/Karte 1 von/.test(zeile), "behauptet eine Stelle: " + zeile);
    soll(await feld.locator(".weiter-frage-text").count() === 0, "zeigt eine Frage, die so nicht kommen muss");
    await gehe("/", 900);
    const dort = await seite.locator(".heute-karte", { hasText: dieser.title }).locator(".heute-text span").innerText();
    soll(zeile.endsWith(dort), "Start sagt „" + zeile + "“, die Seite Stapel „" + dort + "“");
    await gehe("/start", 900);
    await feld.click(); await warte(1200);
    soll((await weg()).startsWith("/abrufen/") && (await weg()).includes(dieser.id), "öffnet " + await weg());
    /* Jetzt liegt die Runde offen: Was die Karte zeigt, wird auch gefragt. */
    const gefragt = (await seite.locator(".abruf-frage .frage").first().innerText()).trim();
    await knopf("Runde verlassen").click(); await warte(700);
    await gehe("/start", 900);
    const gezeigt = (await feld.locator(".weiter-frage-text").innerText()).trim();
    soll(gezeigt === gefragt, "Start zeigt „" + gezeigt + "“, gefragt wird „" + gefragt + "“");
    /* Nur geöffnet ist keine unterbrochene Runde (Regel 252). */
    const nurGeoeffnet = async (ort, wahl) => {
      await gehe(ort, 900);
      soll((await text(wahl)) !== "Runde fortsetzen", ort + " bietet eine Runde an, in der nichts beantwortet ist");
    };
    await nurGeoeffnet("/stapel/" + dieser.id, ".stapel-knoepfe .knopf.voll");
    await gehe("/abrufen/" + dieser.subjectId, 1700);
    await knopf("Runde verlassen").click(); await warte(700);
    await nurGeoeffnet("/fach/" + dieser.subjectId, ".fach-inhalt .knopf.voll");
  });
  await schritt("Übersicht: heute dran, nach Fach gegliedert", async () => {
    await gehe("/", 900);
    soll(await seite.locator(".heute-karte").count() > 1, "keine Karten unter „Heute dran“");
    soll(await seite.locator(".stapel-gruppe-kopf").count() > 1, "keine Fächer als Überschrift");
  });
  await schritt("Übersicht: Filter und Sortierung", async () => {
    await seite.locator(".marke-wahl", { hasText: "Mathe" }).click(); await warte(300);
    soll(await seite.locator(".stapel-gruppe-kopf").count() <= 1, "mit Filter stehen noch Fächer da");
    await seite.locator(".marke-wahl", { hasText: "Alle" }).click(); await warte(300);
    await seite.locator(".sortier-knopf").click();
    await imBlatt("Anzahl Karten").click(); await warte(400);
    soll(/\d+ Karten/.test(await text(".stapel-zeile-zusatz")), "die Kartenzahl steht nicht dabei");
    await neuLaden();
    soll((await text(".sortier-knopf")).includes("Anzahl Karten"), "die Sortierung ist nach dem Neuladen weg");
    await seite.locator(".sortier-knopf").click();
    await imBlatt("Nach Fach").click(); await warte(400);
  });
  await schritt("Übersicht: gedrückt halten öffnet die Aktionen, Verschieben ordnet zu", async () => {
    const zeile = seite.locator(".stapel-zeile").first();
    const name = (await zeile.locator(".stapel-zeile-name").innerText()).split("\n")[0];
    await zeile.scrollIntoViewIfNeeded();
    await zeile.click({ button: "right" });
    await seite.locator(".dialog").waitFor();
    soll(await weg() === "/", "Halten öffnete den Stapel");
    await imBlatt("Verschieben").click();
    await imBlatt("Ohne Fach").click();
    await warte(300);
    soll((await ausDb("sets")).find((s) => s.title === name).subjectId === null, "das Fach blieb");
    await seite.locator(".marke-wahl", { hasText: "Ohne Fach" }).click(); await warte(400);
    await seite.locator(".stapel-zeile", { hasText: name }).first().click({ button: "right" });
    await imBlatt("Verschieben").click();
    await imBlatt("Mathe").click();
    await warte(300);
    soll((await ausDb("sets")).find((s) => s.title === name).subjectId, "das Fach kam nicht zurück");
  });
  await schritt("Suche findet Karten, ein Treffer öffnet sie im Stapel, Zurück findet die Suche wieder", async () => {
    await gehe("/suche", 500);
    await seite.locator(".such-feld").fill("tangente steigung");
    await warte(600);
    await seite.locator(".such-karte").first().click();
    await warte(700);
    soll(/^\/stapel\/.+\/karte\//.test(await weg()), "Weg: " + await weg());
    soll(await seite.locator(".kz-auf.offen").count() === 1, "die Karte ist nicht aufgeklappt");
    await seite.goBack(); await warte(500);
    soll(await seite.locator(".such-feld").inputValue() === "tangente steigung", "der Begriff ist weg");
  });
  await schritt("Suche öffnen: der Cursor steht im Feld, ein Tippfehler findet trotzdem", async () => {
    await gehe("/mehr", 700);
    await knopf("Suchen").click();
    await warte(700);
    soll(await seite.evaluate(() => document.activeElement?.classList.contains("such-feld")), "der Cursor steht nicht im Feld");
    await seite.keyboard.type("tangentte steigung");
    await warte(600);
    soll(await seite.locator(".such-karte").count() > 0, "mit Tippfehler nichts gefunden");
  });
  await schritt("Stapelseite: Linien wählen mit Finger und Tasten", async () => {
    await gehe("/stapel/s0_0", 900);
    const b = await seite.locator(".linienfeld").boundingBox();
    await seite.mouse.move(b.x + 40, b.y + 60); await seite.mouse.down();
    await seite.mouse.move(b.x + b.width - 30, b.y + 60, { steps: 6 }); await seite.mouse.up();
    soll((await text(".stapel-karte-stand")).startsWith("Karte 24"), "gewählt: " + await text(".stapel-karte-stand"));
    await seite.locator(".linienfeld").press("Home");
    soll((await text(".stapel-karte-stand")).startsWith("Karte 1,"), "Pos1 führt nicht zur ersten");
  });
  await schritt("Stapelseite: der Knopf startet so viele Abfragen, wie er sagt", async () => {
    const zahl = Number((await text(".stapel-knoepfe .knopf.voll")).match(/\d+/)[0]);
    await seite.locator(".stapel-knoepfe .knopf.voll").click(); await warte(900);
    soll(await weg() === "/abrufen/f0/stapel/s0_0", "Weg: " + await weg());
    const runde = await seite.evaluate(() => JSON.parse(localStorage.getItem("kk:abrufRunden"))[0].aufgaben.length);
    soll(runde === zahl, "versprochen " + zahl + ", gekommen " + runde);
    await seite.goBack(); await warte(700);
    /* Nur geöffnet ist keine unterbrochene Runde (Regel 252), erst eine Antwort macht sie dazu. */
    soll((await text(".stapel-knoepfe .knopf.voll")) !== "Runde fortsetzen", "angeboten, obwohl nichts beantwortet ist");
    await seite.locator(".stapel-knoepfe .knopf.voll").click(); await warte(1700);
    await seite.getByRole("button", { name: /^Unsicher/ }).click(); await warte(900);
    await seite.getByRole("button", { name: /^Gut/ }).first().click(); await warte(700);
    await seite.goBack(); await warte(700);
    soll((await text(".stapel-knoepfe .knopf.voll")) === "Runde fortsetzen", "die offene Runde wird nicht angeboten");
    await seite.evaluate(() => localStorage.removeItem("kk:abrufRunden"));
  });
  await schritt("Karte: markieren, „Kommt nicht dran“, zurückholen, löschen, rückgängig", async () => {
    await gehe("/stapel/s1_0", 900);
    const erste = seite.locator(".karte-zeile").first();
    const id = (await erste.getAttribute("id")).slice(6);
    await erste.locator(".kz-frage").click(); await warte(400);
    await erste.getByRole("button", { name: "Mehr zur Karte" }).click(); await imBlatt("Markieren").click(); await warte(200);
    soll((await karte(id)).starred, "nicht markiert");
    await erste.getByRole("button", { name: "Kommt nicht dran" }).click();
    await imBlatt("Herausnehmen").click(); await warte(900);
    soll((await karte(id)).nichtRelevant === true, "die Karte ist noch dabei");
    await knopf("Eine Karte kommt nicht dran").click();
    await knopf("Wieder lernen").click(); await warte(300);
    soll(!(await karte(id)).nichtRelevant, "die Karte kam nicht zurück");
    const zeile = seite.locator("#karte-" + id);
    if (!await zeile.locator(".kz-auf.offen").count()) await zeile.locator(".kz-frage").click();
    await warte(400);
    await zeile.getByRole("button", { name: "Mehr zur Karte" }).click(); await imBlatt("Löschen").click(); await warte(900);
    soll(!(await karte(id)), "die Karte ist noch da");
    await knopf("Rückgängig").click(); await warte(400);
    soll(await karte(id), "Rückgängig holte sie nicht zurück");
  });
  await schritt("Ein Tipp auf den Stern markiert die Karte, der nächste nimmt ihn weg", async () => {
    const zeile = seite.locator(".karte-zeile").nth(1), id = (await zeile.getAttribute("id")).slice(6), stern = zeile.getByRole("button", { name: "Markieren", exact: true });
    for (const soLange of [true, false]) {
      await stern.click(); await warte(300);
      soll(Boolean((await karte(id)).starred) === soLange && await stern.getAttribute("aria-pressed") === String(soLange), "der Stern steht falsch");
    }
    soll(!await zeile.locator(".kz-auf.offen").count(), "der Tipp klappte die Karte auf");
  });
  await schritt("Karten umordnen: mit der Maus an eine andere Stelle ziehen", async () => {
    const ids = () => seite.locator(".karte-zeile").evaluateAll((x) => x.map((e) => e.id));
    const vorher = await ids();
    await seite.locator(".karte-zeile").first().scrollIntoViewIfNeeded();
    const a = await seite.locator(".karte-zeile").nth(0).boundingBox(), c = await seite.locator(".karte-zeile").nth(2).boundingBox();
    await seite.mouse.move(a.x + 100, a.y + 30); await seite.mouse.down();
    await seite.mouse.move(a.x + 100, c.y + c.height - 4, { steps: 10 }); await warte(150); await seite.mouse.up(); await warte(500);
    const nachher = await ids();
    soll(nachher.indexOf(vorher[0]) === 2, "steht an Stelle " + nachher.indexOf(vorher[0]));
  });
  await schritt("Menü: Angaben, Auswahl, Ruhen, Kopie, Papierkorb", async () => {
    await menue("Name, Fach und Sprachen");
    await seite.locator(".dialog .feld").first().fill("Sinus, umbenannt"); await knopf("Fertig").click(); await warte(300);
    soll((await text(".stapel-kopf h1")) === "Sinus, umbenannt", "der Name blieb");
    await menue("Mehrere Karten auswählen");
    await seite.locator(".kz-frage").nth(0).click(); await seite.locator(".kz-frage").nth(1).click();
    soll((await text(".auswahl-kopf strong")) === "2 Karten ausgewählt", await text(".auswahl-kopf strong"));
    const vorher = (await ausDb("cards")).filter((k) => k.setId === "s1_0").length;
    await knopf("Duplizieren").click(); await warte(400);
    soll((await ausDb("cards")).filter((k) => k.setId === "s1_0").length === vorher + 2, "nicht dupliziert");
    await knopf("Auswahl beenden").click();
    await menue("Im Abrufen ruhen lassen"); await imBlatt("Ruhen lassen").click();
    await warte(400);
    soll((await stapel("s1_0")).ruht, "ruht nicht");
    await seite.locator(".stapel-knoepfe .knopf.voll").click(); await warte(300);
    soll(!(await stapel("s1_0")).ruht, "kam nicht zurück");
    await menue("Kopie anlegen"); await warte(500);
    const kopie = (await weg()).split("/")[2];
    soll(kopie !== "s1_0", "die Kopie ging nicht auf");
    await menue("In den Papierkorb"); await imBlatt("In den Papierkorb").click(); await warte(600);
    soll(!(await stapel(kopie)), "die Kopie ist noch da");
  });
  await schritt("Anders üben führt in den Modus, das Plus in den Editor", async () => {
    await gehe("/stapel/s0_0", 700);
    await knopf("Anders üben").click(); await imBlatt("Schreiben").click(); await warte(700);
    soll(await weg() === "/stapel/s0_0/schreiben", "Weg: " + await weg());
    await gehe("/stapel/s0_0", 700);
    await knopf("Karten hinzufügen").click(); await imBlatt("Selbst schreiben").click(); await warte(900);
    soll(/^\/stapel\/s0_0\/bearbeiten\//.test(await weg()), "Weg: " + await weg());
  });
  await schritt("Ähnliche Stapel: das Paar steht da, der Vergleich ändert nichts", async () => {
    const vorher = [await ausDb("sets"), await ausDb("cards")].map((l) => JSON.stringify(l));
    await gehe("/", 900);
    await seite.getByRole("button", { name: /^Ähnliche Stapel/ }).click(); await warte(500);
    await seite.getByText("3 von 4 Karten doppelt").click(); await warte(500);
    soll(await seite.locator(".vergleich-stapel").count() === 2, "keine zwei Stapel");
    soll((await seite.locator(".vergleich-teil").allInnerTexts()).join("|").includes("Drehtür"), "fehlt: nur links");
    soll(vorher.join() === [await ausDb("sets"), await ausDb("cards")].map((l) => JSON.stringify(l)).join(), "etwas hat sich geändert");
    await seite.locator(".vergleich-stapel").first().click(); await warte(700);
    soll(await weg() === "/stapel/sd", "Weg: " + await weg());
  });
  await schritt("Erstellen: ein Stapel aus dem Ordner landet im Ordner", async () => {
    const vorher = new Set((await ausDb("sets")).map((s) => s.id));
    await gehe("/fach/f1/ordner/o1", 700);
    await seite.evaluate(() => window.dispatchEvent(new CustomEvent("anchor:erstellen")));
    await imBlatt("Stapel").click(); await imBlatt("Selbst schreiben").click(); await warte(800);
    const neu = (await ausDb("sets")).find((s) => !vorher.has(s.id));
    soll(neu?.folderId === "o1" && neu.subjectId === "f1", "liegt in " + neu?.folderId + ", Fach " + neu?.subjectId);
  });
  await schritt("Ordner: Stapel in Unterordnern zählen mit, unter Mehr wie im Fach", async () => {
    await gehe("/fach/f1/ordner/o1", 700);
    await seite.evaluate(() => window.dispatchEvent(new CustomEvent("anchor:erstellen")));
    await imBlatt("Ordner").click(); await warte(300);
    await seite.locator(".dialog input").fill("Wahlrecht"); await seite.keyboard.press("Enter"); await warte(600);
    const drunter = (await ausDb("folders")).find((o) => o.name === "Wahlrecht");
    soll(drunter?.parentId === "o1", "liegt in " + drunter?.parentId);
    await gehe("/fach/f1/ordner/" + drunter.id, 700);
    await seite.evaluate(() => window.dispatchEvent(new CustomEvent("anchor:erstellen")));
    await imBlatt("Stapel").click(); await imBlatt("Selbst schreiben").click(); await warte(800);
    const sets = (await ausDb("sets")).filter((s) => !s.deleted && s.subjectId === "f1" && ["o1", drunter.id].includes(s.folderId)).length;
    const zahl = async () => (await seite.getByRole("button", { name: /^Wahlen und Parteien/ }).first().innerText()).replace(/\s+/g, " ").trim();
    await gehe("/ordner", 700); const unterMehr = await zahl();
    await gehe("/fach/f1", 900); const imFach = await zahl();
    soll(unterMehr === imFach && unterMehr.endsWith(sets + " Stapel"), "unter Mehr „" + unterMehr + "“, im Fach „" + imFach + "“, wirklich " + sets);
  });
}
