/* Punkte: Säulen ausprobieren, eintragen, ändern, gewichten, Ziele, leeres Halbjahr. */
import { einspielen } from "../hilfen.mjs";

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, knopf, text, neuLaden, ausDb }) {
  const noten = async () => (await ausDb("noten")).filter((n) => !n.deleted);
  const fach = async (name, halbjahr = "12.1") => (await noten()).find((n) => n.fach === name && n.halbjahr === halbjahr);
  const einstellung = async (k) => (await ausDb("settings")).find((s) => s.key === "einstellungen").value[k];
  const blatt = () => seite.locator(".dialog").last();
  const imBlatt = (n, genau = false) => seite.locator(".dialog, .menue").last().getByRole("button", { name: n, exact: genau }).first();
  const saeule = (name) => seite.getByRole("slider", { name });
  const punkt = async (wo, was) => { await knopf(wo).click(); await warte(300); await imBlatt(was).click(); await warte(500); };
  const gross = () => text(".punkte-riesig");
  const ziehen = async (ziel, dx, dy, los = true) => {
    const b = await ziel.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height * 0.75;
    await seite.mouse.move(x, y); await seite.mouse.down(); await seite.mouse.move(x + dx / 2, y + dy / 2, { steps: 3 }); await seite.mouse.move(x + dx, y + dy, { steps: 3 });
    if (los) await seite.mouse.up(); await warte(500);
  };

  await schritt("Punkte: Säule ziehen probiert aus und speichert nichts", async () => {
    await gehe("/punkte", 900);
    soll((await gross()) === "11,9", "Schnitt: " + await gross());
    const vorher = JSON.stringify(await noten());
    await ziehen(saeule("Chemie"), 0, -30);
    soll((await gross()) === "12,1", "nach dem Ziehen: " + await gross());
    soll((await text(".punkte-text")).startsWith("Chemie, 13 statt 11"), await text(".punkte-text"));
    soll(await weg() === "/punkte", "das Ziehen hat das Fach geöffnet");
    soll(JSON.stringify(await noten()) === vorher, "es wurde etwas gespeichert");
    await knopf("Zurücksetzen").click(); await warte(200);
    soll((await gross()) === "11,9", "Zurücksetzen wirkt nicht");
  });
  await schritt("Der Satz unter den Säulen geht, sobald beides einmal getan ist", async () => {
    soll((await text(".punkte-text")).startsWith("Halten und ziehen"), "nach dem Ziehen allein: " + await text(".punkte-text"));
    await saeule("Chemie").click(); await warte(700); await seite.goBack(); await warte(700);
    soll((await text(".punkte-text")) === "", "er steht noch da: " + await text(".punkte-text"));
    await neuLaden(); await warte(900);
    soll((await text(".punkte-text")) === "", "nach dem Neuladen ist er wieder da");
  });
  await schritt("Mit Pfeiltasten geht es auch, Enter öffnet das Fach", async () => {
    await saeule("Mathe").focus(); await seite.keyboard.press("ArrowUp"); await seite.keyboard.press("ArrowUp");
    soll((await text(".punkte-text")).startsWith("Mathe, 13 statt 11"), await text(".punkte-text"));
    await seite.keyboard.press("Enter"); await warte(700);
    soll((await text(".pf-block h1")) === "Mathe", "Fach nicht offen: " + await weg());
    await seite.goBack(); await warte(700);
  });
  await schritt("Tippen öffnet das Fach, Zurück führt ins selbe Halbjahr", async () => {
    await saeule("Chemie").click(); await warte(700);
    soll(/^\/punkte\/fach\//.test(await weg()) && (await gross()) === "11", "Weg " + await weg() + ", Punkte " + await gross());
    await knopf("Zurück").click(); await warte(700);
    soll(await weg() === "/punkte" && (await gross()) === "11,9", "Übersicht fehlt");
  });
  await schritt("Eintragen: Fach, Art und Zahl, mit Rückgängig", async () => {
    await knopf("Punkte eintragen").click(); await warte(400);
    await imBlatt("Mathe").click(); await imBlatt("Test").click(); await imBlatt("15", true).click();
    soll((await text(".dialog-rechts")).includes("bei") || (await text(".dialog-rechts")).includes("auf"), await text(".dialog-rechts"));
    await imBlatt("Eintragen").click(); await warte(600);
    const l = (await fach("Mathe")).leistungen;
    soll(l.length === 4 && l[3].punkte === 15 && l[3].sorte === "test", JSON.stringify(l[3]));
    await seite.locator(".meldung button").click(); await warte(500);
    soll((await fach("Mathe")).leistungen.length === 3, "Rückgängig hat nichts zurückgenommen");
  });
  await schritt("Im Fach: Leistung ändern, eigenes Gewicht, löschen und zurückholen", async () => {
    await gehe("/punkte/fach/" + (await fach("Chemie")).id, 900);
    await seite.locator(".punkte-zeile", { hasText: "Klassenarbeit 1" }).click(); await warte(400);
    await imBlatt("7", true).click(); await knopf("Name und Gewicht").click();
    await blatt().getByLabel("Name").fill("Säuren und Basen"); await blatt().getByLabel("Gewicht").fill("0,5");
    await imBlatt("Speichern").click(); await warte(600);
    let l = (await fach("Chemie")).leistungen[0];
    soll(l.punkte === 7 && l.was === "Säuren und Basen" && l.gewicht === 0.5 && l.sorte === null, JSON.stringify(l));
    await seite.locator(".punkte-zeile", { hasText: "Säuren und Basen" }).click(); await warte(400);
    await imBlatt("Löschen").click(); await warte(500);
    soll((await fach("Chemie")).leistungen.length === 2, "nicht gelöscht");
    await seite.locator(".meldung button").click(); await warte(500);
    l = (await fach("Chemie")).leistungen;
    soll(l.length === 3 && l[0].was === "Säuren und Basen" && l[0].punkte === 7, "steht nicht wieder an ihrer Stelle: " + JSON.stringify(l.map((x) => x.was)));
  });
  await schritt("„Was brauche ich?“ stellt eine gestrichelte Säule dazu, ohne zu speichern", async () => {
    await knopf("Was brauche ich?").click(); await warte(500);
    soll(await seite.locator(".saeule.neu").count() === 1, "keine Säule");
    soll(/^Mit \d+ (stehst|bleibst) du bei/.test(await text(".punkte-text")), await text(".punkte-text"));
    await knopf("Mündlich").click(); await warte(300);
    await knopf("Fertig").click(); await warte(300);
    soll(await seite.locator(".saeule.neu").count() === 0 && (await fach("Chemie")).leistungen.length === 3, "es blieb etwas stehen");
  });
  await schritt("Gewichtung: am Balken ziehen, dahinter läuft alles mit", async () => {
    await knopf("Gewichtung").click(); await warte(500);
    const breiten = () => seite.locator(".pf-block .saeule").evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().width)));
    const vorher = await breiten();
    await ziehen(seite.locator(".gewicht-griff").first(), 70, 0, false);
    soll((await text(".gewicht-teil")).startsWith("70 %"), await text(".gewicht-teil"));
    soll((await breiten()).join() !== vorher.join(), "die Säulen laufen nicht mit");
    soll((await fach("Chemie")).artGewicht.schriftlich === 1, "schon beim Ziehen gespeichert");
    await seite.mouse.up(); await warte(500);
    soll(Math.abs((await fach("Chemie")).artGewicht.schriftlich - 2.33) < 0.01, JSON.stringify((await fach("Chemie")).artGewicht));
    await imBlatt("genauso viel").click(); await warte(300);
    soll((await fach("Chemie")).sorten.find((s) => s.id === "test").gewicht === 1, "Test zählt nicht genauso viel");
    await imBlatt("60 : 40").click(); await warte(300);
    await imBlatt("Für alle Fächer").click(); await warte(700);
    soll(Math.round(await einstellung("notenVerhaeltnis")) === 60 && (await fach("Deutsch")).sorten.find((s) => s.id === "test").gewicht === 1, "gilt nicht für alle");
    await seite.locator(".meldung button").click(); await warte(700);
    soll((await einstellung("notenVerhaeltnis")) === null && (await fach("Deutsch")).sorten.find((s) => s.id === "test").gewicht === 0.5, "Rückgängig wirkt nicht: " + await einstellung("notenVerhaeltnis"));
  });
  await schritt("Einklammern, ausstehend, Zeugnis", async () => {
    await knopf("Einklammern").click(); await warte(400);
    soll((await fach("Chemie")).eingeklammert === true && (await gross()).startsWith("("), "nicht eingeklammert");
    await knopf("Mitzählen").click(); await warte(300);
    await seite.locator(".punkte-zeile", { hasText: "Noch ausstehend" }).click(); await warte(300);
    await imBlatt("2", true).click(); await imBlatt("Fertig").click(); await warte(400);
    soll((await fach("Chemie")).ausstehend.anzahl === 2, "ausstehend fehlt");
    await seite.locator(".punkte-zeile", { hasText: "auf dem Zeugnis" }).click(); await warte(300);
    await imBlatt("14", true).click(); await imBlatt("Übernehmen").click(); await warte(400);
    soll((await fach("Chemie")).endpunkte === 14 && (await gross()) === "14", "Zeugnis gilt nicht: " + await gross());
    await seite.locator(".punkte-zeile", { hasText: "auf dem Zeugnis" }).click(); await warte(300);
    await imBlatt("Wieder rechnen").click(); await warte(300);
    soll((await fach("Chemie")).endpunkte === null, "das Zeugnis blieb stehen");
  });
  await schritt("Sorten: anlegen und löschen, ihre Leistungen behalten Namen und Gewicht", async () => {
    await punkt("Mehr zum Fach", "Sorten und genaue Gewichte");
    await imBlatt("Sorte für Mündlich").click(); await warte(200);
    soll(await imBlatt("Anlegen").isDisabled(), "ohne Namen lässt sie sich anlegen");
    await blatt().getByLabel("Name der Art").fill("GFS"); await imBlatt("Anlegen").click(); await warte(400);
    soll((await fach("Chemie")).sorten.some((s) => s.name === "GFS" && s.art === "muendlich"), "GFS fehlt");
    /* Mit echten Tasten: Zeichen für Zeichen wird unterwegs auch „G“ gespeichert, `fill("")` sähe das nicht. */
    const feld = blatt().getByLabel("Name der Sorte").last(), gespeichert = async () => (await fach("Chemie")).sorten.filter((s) => s.art === "muendlich").map((s) => s.name).join();
    await feld.click(); await seite.keyboard.press("End");
    for (let i = 0; i < 3; i += 1) await seite.keyboard.press("Backspace");
    await warte(300);
    soll((await feld.inputValue()) === "" && (await gespeichert()) === "GFS", "leer steht da „" + await feld.inputValue() + "“, gespeichert „" + await gespeichert() + "“");
    await feld.blur(); await warte(300);
    soll((await gespeichert()) === "GFS" && await feld.inputValue() === "GFS", "nach dem Verlassen steht da „" + await feld.inputValue() + "“, gespeichert „" + await gespeichert() + "“");
    await feld.click(); await seite.keyboard.press("End"); await seite.keyboard.type(" 1"); await feld.blur(); await warte(300);
    soll((await gespeichert()) === "GFS 1", "ein neuer Name kommt nicht an: " + await gespeichert());
    await feld.fill("GFS"); await feld.blur(); await warte(300);
    await imBlatt("Sorte Klassenarbeit entfernen").click(); await warte(300);
    const l = (await fach("Chemie")).leistungen;
    soll(l.some((x) => x.was.startsWith("Klassenarbeit") && x.sorte === null), JSON.stringify(l));
    await imBlatt("Fertig").click(); await warte(300);
  });
  await schritt("Eine Art ohne Namen: Antippen öffnet das Benennen, Punkte und Gewicht bleiben", async () => {
    const vorher = await fach("Chemie");
    await einspielen(seite, { noten: [{ ...vorher, updatedAt: Date.now(), sorten: vorher.sorten.map((s) => (s.name === "GFS" ? { ...s, name: "", gewicht: 2 } : s)) }] });
    await neuLaden(); await warte(900);
    await knopf("Punkte eintragen").click(); await warte(400);
    await imBlatt("Ohne Namen").click(); await warte(400);
    soll((await text(".dialog h2, .dialog-kopf")).length > 0 && await blatt().getByLabel("Name der Art").count() === 1, "kein Benennen");
    await blatt().getByLabel("Name der Art").fill("Referat"); await imBlatt("Speichern").click(); await warte(500);
    soll(await imBlatt("Referat").getAttribute("aria-pressed") === "true", "die benannte Art ist nicht gewählt");
    const n = await fach("Chemie");
    soll(n.sorten.some((s) => s.name === "Referat" && s.gewicht === 2) && JSON.stringify(n.leistungen) === JSON.stringify(vorher.leistungen), JSON.stringify(n.sorten));
    await seite.keyboard.press("Escape"); await warte(400);
  });
  await schritt("Abi: Halbjahr ausprobieren, Ziel ändern", async () => {
    await gehe("/punkte", 700); await knopf("Abi").click(); await warte(600);
    const vorher = Number(await gross());
    await saeule("Prüfungen").focus(); await seite.keyboard.press("ArrowUp"); await warte(300);
    soll(Number(await gross()) > vorher, "Ausprobieren ändert nichts");
    await knopf("Ziel ändern").click(); await warte(400);
    await blatt().getByLabel("Punkte von 900").fill("780"); await imBlatt("Speichern").click(); await warte(400);
    soll((await einstellung("ziele")).abi === 780, JSON.stringify(await einstellung("ziele")));
  });
  await schritt("Leeres Halbjahr: Fächer übernehmen, ansehen macht es nicht zum laufenden", async () => {
    await knopf("13.1").click(); await warte(700);
    soll((await blatt().innerText()).startsWith("Fächer aus 12.1 übernehmen?"), "es fragt nicht: " + await blatt().innerText());
    await seite.keyboard.press("Escape"); await warte(500);
    soll(!(await noten()).some((n) => n.halbjahr === "13.1"), "von selbst übernommen");
    await knopf("12.1").click(); await warte(400); await knopf("13.1").click(); await warte(700);
    soll(await seite.locator(".dialog").count() === 0, "es fragt ein zweites Mal");
    soll((await text(".punkte-stand")).includes("brauchst du") && !(await einstellung("aktuellesHalbjahr") === "13.1"), "nur ansehen hat umgestellt");
    await knopf("12.2").click(); await warte(700);
    const vorher = JSON.stringify(await noten()), lief = await einstellung("aktuellesHalbjahr");
    await imBlatt("Chemie").click(); await imBlatt("8 Fächer übernehmen").click(); await warte(900);
    soll((await noten()).filter((n) => n.halbjahr === "12.2").length === 8, "übernommen: " + (await noten()).length);
    soll(await seite.locator(".punkte-fehlt").count() === 0, "Abgewähltes gilt als vergessen");
    /* Ein Blick in ein Fach und zurück: Meldung und Rücknahme sind noch da. */
    await saeule("Mathe").click(); await warte(600);
    soll(/^\/punkte\/fach\//.test(await weg()) && await seite.locator(".meldung").count() === 1, "im Fach ist die Meldung weg");
    await knopf("Zurück").click(); await warte(600);
    soll(await weg() === "/punkte" && await seite.locator(".meldung").count() === 1, "nach dem Zurück ist die Meldung weg");
    await seite.locator(".meldung button").click(); await warte(700);
    soll(JSON.stringify(await noten()) === vorher && (await einstellung("aktuellesHalbjahr")) === lief, "Zurücknehmen stellt den Stand nicht wieder her");
    await knopf("Fächer übernehmen").click(); await warte(400);
    /* Doppelt getippt: Der zweite Tipp trifft, was unter dem Blatt lag, und darf dort nichts tun. */
    const b = await imBlatt(/Fächer übernehmen$/).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await seite.touchscreen.tap(x, y); await warte(120); await seite.touchscreen.tap(x, y); await warte(900);
    soll(await weg() === "/punkte" && await seite.locator(".meldung").count() === 1, "der zweite Tipp führte nach " + await weg());
    const neu = (await noten()).filter((n) => n.halbjahr === "12.2");
    soll(neu.length === 9 && neu.every((n) => !n.leistungen.length), "übernommen: " + neu.length);
    soll(neu.filter((n) => n.eingeklammert).map((n) => n.fach).join() === "Seminarkurs", "eingeklammert: " + neu.filter((n) => n.eingeklammert).map((n) => n.fach));
    soll(await einstellung("aktuellesHalbjahr") === "12.2", "das neue Halbjahr läuft nicht");
    await neuLaden(); await warte(900);
    soll(await seite.locator('.pille[aria-pressed="true"]').innerText() === "12.2", "öffnet nicht beim laufenden Halbjahr");
  });
  await schritt("Vom Fach der Brieftasche direkt zu seinen Punkten", async () => {
    await gehe("/fach/f0", 900); await knopf("Punkte eintragen").click(); await warte(800);
    soll((await text(".pf-block h1")) === "Mathe", "falsches Ziel: " + await weg());
    await knopf("Zurück").click(); await warte(700);
    soll(await weg() === "/fach/f0", "Zurück führt nach " + await weg());
  });
  await schritt("Fach entfernen fragt nach", async () => {
    await gehe("/punkte/fach/" + (await fach("Sport", "12.2")).id, 800);
    await punkt("Mehr zum Fach", "Fach entfernen"); await imBlatt("Entfernen", true).click(); await warte(700);
    soll(!(await fach("Sport", "12.2")) && Boolean(await fach("Sport")), "falsches Fach entfernt");
  });
  await schritt("Fehlt ein Fach, fragt eine Zeile; beide Antworten lassen sich zurücknehmen", async () => {
    const zeile = () => text(".punkte-fehlt p"), steht = (t) => seite.locator(".punkte-balkentext", { hasText: t }).count();
    await gehe("/punkte", 800);
    soll((await zeile()) === "Sport fehlt hier" && await steht("Ohne Sport gerechnet.") === 1, "es steht: " + await zeile());
    await knopf("Gehört nicht dazu").click(); await warte(500);
    soll(await seite.locator(".punkte-fehlt").count() === 0 && await steht("Ohne") === 0, "die Zeile bleibt");
    await seite.locator(".meldung button").click(); await warte(400);
    soll((await zeile()) === "Sport fehlt hier", "Zurücknehmen wirkt nicht");
    await knopf("Übernehmen").click(); await warte(700);
    soll(Boolean(await fach("Sport", "12.2")) && !(await fach("Sport", "12.2")).leistungen.length, "nicht übernommen");
    await seite.locator(".meldung button").click(); await warte(600);
    soll(!(await fach("Sport", "12.2")), "Zurücknehmen lässt das Fach stehen");
    await knopf("Gehört nicht dazu").click(); await warte(2600);
    soll((await ausDb("stellen")).some((s) => s.id === "halbjahr:12.2:sport" && !s.deleted), "die Antwort steht nicht im Bestand");
    await neuLaden(); await warte(900);
    soll(await seite.locator(".punkte-fehlt").count() === 0, "nach dem Neuladen fragt es wieder");
  });
  await schritt("Zurücknehmen gilt acht Sekunden nach der Uhr, auch wenn Anchor im Hintergrund stand", async () => {
    /* Im Hintergrund steht der Zeitgeber still, die Uhr nicht: Hier springt sie vor. */
    const spaeter = (melden) => seite.evaluate((sagen) => { const uhr = Date.now; Date.now = () => uhr() + 9000; if (sagen) document.dispatchEvent(new Event("visibilitychange")); }, melden);
    const antwort = async () => { await einspielen(seite, { stellen: [{ id: "halbjahr:12.2:sport", inhalt: null, zeit: Date.now() + 60000, updatedAt: Date.now() + 60000, deleted: true }] }); await neuLaden(); await warte(900); };
    await antwort();
    await knopf("Gehört nicht dazu").click(); await warte(500);
    await spaeter(false); await seite.locator(".meldung button").click(); await warte(400);
    soll(await seite.locator(".punkte-fehlt").count() === 0 && await seite.locator(".meldung").count() === 0, "nach neun Sekunden nahm der Tipp noch zurück");
    await warte(2300);                                                // bis die eigene Antwort im Bestand steht
    await antwort();
    await knopf("Gehört nicht dazu").click(); await warte(500);
    soll(await seite.locator(".meldung").count() === 1, "keine Meldung");
    await spaeter(true); await warte(300);
    soll(await seite.locator(".meldung").count() === 0, "beim Zurückkommen steht die Meldung noch da");
    await warte(2300);
  });
  await schritt("Antworten vom anderen Gerät gelten hier auch", async () => {
    const zeit = Date.now() + 90000;
    await einspielen(seite, { stellen: [{ id: "halbjahr:13.2", inhalt: { zeit }, zeit, updatedAt: zeit, deleted: false },
      { id: "halbjahr:12.2:sport", inhalt: null, zeit, updatedAt: zeit, deleted: true }] });
    await neuLaden(); await warte(900);
    soll((await text(".punkte-fehlt p")) === "Sport fehlt hier", "das Zurücknehmen kam nicht an");
    await knopf("13.2").click(); await warte(700);
    soll(await seite.locator(".dialog").count() === 0, "gefragt wird, obwohl es dort schon beantwortet ist");
  });
  await schritt("Ähnliches Fach anlegen fragt nach; zusammenlegen geht auch von den Punkten aus", async () => {
    await gehe("/punkte", 700); await knopf("12.1").click(); await warte(500);
    await punkt("Gewichtung, Ziele und Fächer", "Fach hinzufügen");
    await seite.getByLabel("Name des Fachs").fill("IT"); await imBlatt("Fach anlegen").click(); await warte(400);
    soll((await text(".dialog h2")) === "„Informatik“ gibt es schon", await text(".dialog h2"));
    await imBlatt("Trotzdem anlegen").click(); await warte(800);
    const it = await fach("IT"), inf = await fach("Informatik"), leistungen = inf.leistungen.length;
    soll(await weg() === "/punkte/fach/" + it.id, "Weg: " + await weg());
    await punkt("Mehr zum Fach", "Mit anderem Fach zusammenlegen");
    await imBlatt(/^Informatik/).click(); await warte(400);
    await imBlatt("Zusammenlegen").click(); await warte(900);
    const neu = await fach("Informatik");
    soll(!(await fach("IT")) && neu.leistungen.length === leistungen && neu.kurz === "IT", JSON.stringify(neu));
    soll(await weg() === "/punkte/fach/" + neu.id, "Weg: " + await weg());
    await gehe("/start", 600); await seite.locator(".meldung button").click(); await warte(800);
    soll(Boolean(await fach("IT")) && (await fach("Informatik")).id === inf.id, "Zurücknehmen geht nur auf derselben Seite");
  });
}
