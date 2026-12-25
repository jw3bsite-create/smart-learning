/* Fächer: Brieftasche, offenes Fach, Ausblick, Ordner, Klausuren und die Einstellungen eines Fachs. */
import { einspielen } from "../hilfen.mjs";

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, knopf, text, neuLaden, ausDb }) {
  const fach = async (id) => (await ausDb("subjects")).find((f) => f.id === id);
  const imBlatt = (n) => seite.locator(".dialog, .menue").last().getByRole("button", { name: n }).first();
  const menue = async (punkt) => { await knopf("Mehr zum Fach").click(); await warte(300); await imBlatt(punkt).click(); await warte(400); };
  const karte = (name) => seite.locator(".fach-karte", { hasText: name });
  const ziehen = async (name, weit) => {
    const b = await karte(name).boundingBox();
    await seite.mouse.move(b.x + 90, b.y + 30); await seite.mouse.down();
    await seite.mouse.move(b.x + 90, b.y + 30 - weit / 2, { steps: 4 }); await seite.mouse.move(b.x + 90, b.y + 30 - weit, { steps: 4 });
  };

  await schritt("Brieftasche: alle Karten im Bild, ohne zu scrollen", async () => {
    await gehe("/faecher", 900);
    soll(await seite.locator(".fach-karte").count() === 6, "Karten: " + await seite.locator(".fach-karte").count());
    const [seitenhoehe, fenster] = await seite.evaluate(() => [document.documentElement.scrollHeight, window.innerHeight]);
    soll(seitenhoehe <= fenster + 1, "die Seite scrollt: " + seitenhoehe + " in " + fenster);
  });
  await schritt("Ein wenig herausziehen zeigt die Angaben und rutscht zurück", async () => {
    await ziehen("Chemie", 80);
    soll(await karte("Chemie").locator(".fk-info").evaluate((e) => getComputedStyle(e).opacity) === "1", "die Angaben sind nicht zu sehen");
    await seite.mouse.up(); await warte(600);
    soll(await weg() === "/faecher", "ging auf: " + await weg());
  });
  await schritt("Weit herausziehen öffnet das Fach, Zurück legt es wieder ab", async () => {
    await ziehen("Chemie", 140); await seite.mouse.up(); await warte(900);
    soll(await weg() === "/fach/f2", "Weg: " + await weg());
    soll(await seite.locator(".fach-inhalt .stapel-zeile").count() === 2, "die Stapel fehlen");
    await seite.evaluate(() => window.scrollTo(0, 400)); await warte(300);
    await knopf("Zurück").click(); await warte(700);
    soll(await weg() === "/faecher" && await seite.locator(".fach-karte.ist-zu").count() === 6, "die Brieftasche ist nicht zu");
    soll(await seite.locator(".faecher > .seite-titel").evaluate((e) => getComputedStyle(e).opacity) === "1", "die Überschrift fehlt nach dem Aufziehen");
  });
  await schritt("Mit der Tastatur: ein Fach öffnen", async () => {
    await seite.locator('[data-fach="f1"]').focus(); await seite.keyboard.press("Enter"); await warte(900);
    soll(await weg() === "/fach/f1", "Weg: " + await weg());
  });
  await schritt("Der Knopf im Fach startet so viele Abfragen, wie er sagt", async () => {
    await gehe("/fach/f0", 900);
    const zahl = Number((await text(".fach-inhalt .knopf.voll")).match(/\d+/)[0]);
    await seite.locator(".fach-inhalt .knopf.voll").click(); await warte(900);
    soll(await weg() === "/abrufen/f0", "Weg: " + await weg());
    const runde = await seite.evaluate(() => JSON.parse(localStorage.getItem("kk:abrufRunden"))[0].aufgaben.length);
    soll(runde === zahl, "versprochen " + zahl + ", gekommen " + runde);
    await seite.goBack(); await warte(700);
    /* Nur geöffnet ist keine unterbrochene Runde (Regel 252), erst eine Antwort macht sie dazu. */
    soll((await text(".fach-inhalt .knopf.voll")) !== "Runde fortsetzen", "angeboten, obwohl nichts beantwortet ist");
    await seite.locator(".fach-inhalt .knopf.voll").click(); await warte(1700);
    await seite.getByRole("button", { name: /^Unsicher/ }).click(); await warte(900);
    await seite.getByRole("button", { name: /^Gut/ }).first().click(); await warte(700);
    await seite.goBack(); await warte(700);
    soll((await text(".fach-inhalt .knopf.voll")) === "Runde fortsetzen", "die offene Runde wird nicht angeboten");
    await seite.evaluate(() => localStorage.removeItem("kk:abrufRunden"));
  });
  await schritt("Ausblick: ein Tag sagt, was dann kommt", async () => {
    await gehe("/faecher", 700);
    await knopf("Was kommt").click(); await warte(400);
    soll((await text(".ausblick-text")).startsWith("Heute, "), await text(".ausblick-text"));
    await seite.locator(".ausblick button").nth(1).click();
    soll((await text(".ausblick-text")).startsWith("Morgen, "), await text(".ausblick-text"));
    await imBlatt("Klausuren in den Kalender").click(); await warte(300);
    soll((await seite.locator(".dialog h2").first().innerText()) === "In den Kalender", "das Blatt für den Kalender fehlt");
    await seite.keyboard.press("Escape"); await warte(300);
  });
  await schritt("Klausur eintragen, ändern, löschen", async () => {
    await gehe("/fach/f0", 700);
    await knopf("Klausur eintragen").click();
    const in10 = new Date(Date.now() + 10 * 86400000);
    await seite.locator(".dialog input[type=date]").fill([in10.getFullYear(), String(in10.getMonth() + 1).padStart(2, "0"), String(in10.getDate()).padStart(2, "0")].join("-"));
    await imBlatt("Vektoren").click(); await imBlatt("Speichern").click(); await warte(500);
    const k = (await fach("f0")).klausuren.at(-1);
    soll(k.name === "Klausur" && k.stapelIds.length === 1, JSON.stringify(k));
    soll((await text(".fk-info-zeile")).startsWith("Klausur in 10 Tagen"), await text(".fk-info-zeile"));
    await seite.locator(".fach-inhalt section .listenzeile").first().click(); await warte(300);
    await imBlatt("Das ganze Fach").click(); await imBlatt("Speichern").click(); await warte(400);
    soll(!(await fach("f0")).klausuren.at(-1).stapelIds.length, "der Stoff blieb");
    await seite.locator(".fach-inhalt section .listenzeile").first().click(); await warte(300);
    await imBlatt("Klausur löschen").click(); await warte(300); await imBlatt("Löschen").click(); await warte(500);
    soll(!(await fach("f0")).klausuren.length, "die Klausur ist noch da");
  });
  await schritt("Menü: Name, Abrufen einstellen", async () => {
    await menue("Name und Farbe");
    await seite.locator(".dialog input.feld").fill("Mathematik"); await imBlatt("Fertig").click(); await warte(400);
    soll((await fach("f0")).name === "Mathematik", "der Name blieb");
    await menue("Abrufen einstellen");
    const vorher = (await fach("f0")).neuProTag;
    await seite.getByRole("slider", { name: "Neue Karten am Tag" }).press("ArrowRight"); await warte(300);
    soll((await fach("f0")).neuProTag === vorher + 1, "neue Karten: " + (await fach("f0")).neuProTag);
    await imBlatt("Vordringlich").click(); await seite.locator(".dialog .schalter input").check(); await imBlatt("Fertig").click(); await warte(300);
    const f = await fach("f0");
    soll(f.prioritaet === 3 && f.richtungen.length === 2, "Dringlichkeit " + f.prioritaet + ", Richtungen " + f.richtungen);
  });
  await schritt("Nur bestimmte Stapel: die Zahl am Knopf stimmt", async () => {
    await gehe("/fach/f1", 700);
    await menue("Nur bestimmte Stapel abrufen");
    await imBlatt("Wahlen und Parteien").click(); await warte(200);
    const knopfText = await seite.locator(".dialog-fuss .knopf").innerText();
    await seite.locator(".dialog-fuss .knopf").click(); await warte(900);
    soll(/^\/abrufen\/f1\/stapel\/[^,]+,[^,]+$/.test(await weg()), "Weg: " + await weg());
    const runde = await seite.evaluate(() => JSON.parse(localStorage.getItem("kk:abrufRunden"))[0].aufgaben.length);
    soll(knopfText.startsWith(runde === 1 ? "Eine" : String(runde)), knopfText + ", gekommen " + runde);
    await seite.evaluate(() => localStorage.removeItem("kk:abrufRunden"));
  });
  await schritt("Ordner im Fach: umbenennen, Stapel holen, auflösen", async () => {
    await gehe("/fach/f1", 700);
    await seite.locator(".fach-inhalt").getByRole("button", { name: /Wahlen und Parteien/ }).click(); await warte(600);
    soll(await weg() === "/fach/f1/ordner/o1", "Weg: " + await weg());
    await knopf("Mehr zum Ordner").click(); await imBlatt("Stapel hierher holen").click(); await warte(300);
    await imBlatt("Medien und Öffentlichkeit").click(); await seite.locator(".dialog-fuss .knopf").click(); await warte(500);
    soll((await ausDb("sets")).filter((s) => s.folderId === "o1").length === 3, "der Stapel kam nicht");
    await knopf("Mehr zum Ordner").click(); await imBlatt("Ordner auflösen").click(); await warte(300);
    await imBlatt("Auflösen").click(); await warte(700);
    soll(await weg() === "/fach/f1", "Weg: " + await weg());
    soll((await ausDb("sets")).filter((s) => s.subjectId === "f1").length === 3, "Stapel verschwanden");
  });
  await schritt("Fächer ordnen", async () => {
    await menue("Fächer ordnen");
    await knopf("GGK nach oben").click(); await warte(400);
    await imBlatt("Fertig").click(); await gehe("/faecher", 700);
    soll((await text(".fach-karte .fk-name")) === "GGK", "vorn steht " + await text(".fach-karte .fk-name"));
    await neuLaden();
    soll((await text(".fach-karte .fk-name")) === "GGK", "nach dem Neuladen steht vorn " + await text(".fach-karte .fk-name"));
  });
  await schritt("Neues Fach liegt leer hinter dem Kalender, löschen lässt die Stapel stehen", async () => {
    await knopf("Erstellen").click(); await warte(300); await imBlatt("Fach").click(); await warte(400);
    await seite.locator(".dialog input.feld").first().fill("Philosophie mit sehr langem Namen für die Oberstufe"); await seite.locator(".dialog-fuss .knopf").last().click(); await warte(900);
    soll(/^\/fach\//.test(await weg()), "Weg: " + await weg());
    soll((await text(".fach-inhalt .knopf.voll")) === "Ersten Stapel anlegen", await text(".fach-inhalt .knopf.voll"));
    const breit = await seite.locator(".ist-offen .fk-name").evaluate((e) => [e.getBoundingClientRect().right, window.innerWidth]);
    soll(breit[0] <= breit[1], "der Name ragt hinaus: " + breit);
    await gehe("/faecher", 700);
    soll(await seite.locator(".fach-karte").count() === 6, "das leere Fach liegt in der Brieftasche");
    await knopf("Was kommt").click(); await imBlatt(/Philosophie/).click(); await warte(800);
    await menue("Fach löschen"); await imBlatt("Fach löschen").click(); await warte(700);
    soll((await ausDb("subjects")).length === 6, "das Fach ist noch da");
    soll(await weg() === "/faecher", "Weg: " + await weg());
  });
  await schritt("Lange Fachnamen stehen ganz da, auch schmal und mit großer Schrift", async () => {
    const lang = ["Gemeinschaftskunde", "Informationstechnik", "Medientechnik", "Mathematik"], alle = await ausDb("subjects"), fenster = seite.viewportSize();
    await einspielen(seite, { subjects: alle.map((f, i) => ({ ...f, name: lang[i] || f.name, klausuren: i === 1 ? f.klausuren : [], pruefungsdatum: null })) });
    await neuLaden(); await gehe("/faecher", 700);
    for (const [breite, gr] of [[360, 1], [360, 1.12], [390, 1], [390, 1.12]]) {
      await seite.setViewportSize({ width: breite, height: fenster.height });
      await seite.evaluate((x) => document.documentElement.style.setProperty("--gr", x), gr); await warte(500);
      const schlecht = await seite.evaluate(() => [...document.querySelectorAll(".brieftasche .fach-karte")].flatMap((k) => {
        const mass = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
        const name = mass(k.querySelector(".fk-name")), zahl = mass(k.querySelector(".fk-rechts")), hier = k.getBoundingClientRect();
        const unten = k.nextElementSibling ? k.nextElementSibling.getBoundingClientRect().top : hier.bottom;
        const gut = name.right <= hier.right - 20 && zahl.bottom <= unten && name.top >= hier.top && (zahl.top >= name.bottom - 6 || zahl.left >= name.right + 8);
        return gut ? [] : [k.querySelector(".fk-name").textContent + " / " + k.querySelector(".fk-rechts").textContent];
      }));
      soll(!schlecht.length, "bei " + breite + " Punkten, Schrift " + gr + ": " + schlecht.join(", "));
    }
    await seite.setViewportSize(fenster);
    await seite.evaluate(() => document.documentElement.style.setProperty("--gr", 1));
    await einspielen(seite, { subjects: alle }); await neuLaden();
  });
  const zwei = (geloescht) => { const zeit = Date.now() + (geloescht ? 60000 : 0), satz = (x) => ({ createdAt: zeit, updatedAt: zeit, deleted: geloescht, ...x });
    return einspielen(seite, {
      subjects: [["x1", "Inf"], ["x2", "IT"]].map(([id, name], i) => satz({ id, name, farbe: "#5b8bff", neuProTag: 4, zielRetention: 0.9, richtungen: ["td"], reihenfolge: 90 + i })),
      folders: [satz({ id: "w1", name: "Protokolle", parentId: null, subjectId: "x1" })],
      sets: [["y1", "Netze", "x1", "w1"], ["y2", "Java", "x2", null]].map(([id, title, subjectId, folderId]) => satz({ id, title, subjectId, folderId })),
      cards: [["z1", "y1"], ["z2", "y2"]].map(([id, setId]) => satz({ id, setId, term: id, definition: "x", order: 0 })),
      noten: [["n1", "Inf", "x1", 7, 9], ["n2", "IT", "x2", 11, 12]].map(([id, fach, subjectId, punkte, endpunkte]) => satz({ id, fach, subjectId, halbjahr: "12.2", endpunkte,
        leistungen: [{ id: "l" + id, art: "schriftlich", punkte, gewicht: 1, was: "", zeit, geaendert: zeit }], artGewicht: { schriftlich: 1, muendlich: 1, praktisch: 1 } })) }); };
  await schritt("Zwei Fächer zusammenlegen: Widerspruch entscheiden, zurücknehmen", async () => {
    await zwei(false); await neuLaden(); await gehe("/fach/x2", 800);
    await menue("Mit anderem Fach zusammenlegen");
    soll(/^Inf\s*heißt ähnlich/.test(await text(".dialog .listenzeile")), "das ähnliche Fach steht nicht oben: " + await text(".dialog .listenzeile"));
    await imBlatt(/^Inf/).click(); await warte(400);
    const los = seite.locator(".dialog-fuss .knopf.voll"), name = seite.getByLabel("Name", { exact: true });
    await name.fill("Informatik"); await warte(200);
    soll((await text(".dialog .auskunft")).startsWith("„Informatik“ gibt es schon"), "der Name eines dritten Fachs geht durch");
    await name.fill("Technik"); await warte(200);
    soll(await los.isDisabled() && (await los.textContent()) === "Erst entscheiden, was gilt", "es geht ohne Antwort: " + await los.textContent());
    await imBlatt(/^12 Punkte/).click(); await warte(200);
    await los.click(); await warte(900);
    soll(await weg() === "/fach/x2" && (await text(".ist-offen .fk-name")) === "Technik", await weg() + ", " + await text(".ist-offen .fk-name"));
    soll((await ausDb("sets")).filter((s) => s.subjectId === "x2").length === 2, "ein Stapel kam nicht mit");
    const da = (await ausDb("noten")).filter((n) => n.fach === "Technik" && n.halbjahr === "12.2" && !n.deleted);
    soll(da.length === 1 && da[0].leistungen.length === 2 && da[0].endpunkte === 12 && da[0].kurz === "IT", JSON.stringify(da));
    /* Die Adresse des alten Fachs führt ins neue, die Meldung bleibt dabei stehen. */
    await gehe("/fach/x1", 800);
    soll(await weg() === "/fach/x2", "Weg: " + await weg());
    /* Eine Runde, die noch mit dem Ordner des alten Fachs begann, geht weiter. */
    await gehe("/abrufen/x1/ordner/w1", 800);
    soll(await seite.locator(".abrufen .einschaetzung button").count() === 3, "die Runde des alten Fachs ist leer: " + (await text("main")).slice(0, 120));
    await seite.evaluate(() => localStorage.removeItem("kk:abrufRunden")); await gehe("/fach/x2", 700);
    await seite.locator(".meldung button").click(); await warte(900);
    soll((await ausDb("subjects")).filter((f) => ["x1", "x2"].includes(f.id) && !f.deleted).map((f) => f.name).sort().join() === "IT,Inf", "nicht zurückgenommen");
    soll((await ausDb("sets")).find((s) => s.id === "y1").subjectId === "x1", "der Stapel blieb drüben");
  });
  await schritt("Ein ähnliches Fach anlegen: das vorhandene nehmen oder trotzdem anlegen", async () => {
    const anlegen = async (name) => { await gehe("/faecher", 700); await knopf("Erstellen").click(); await warte(300); await imBlatt("Fach").click(); await warte(400);
      await seite.locator(".dialog input.feld").first().fill(name); await seite.locator(".dialog-fuss .knopf").last().click(); await warte(700); };
    const faecher = async () => (await ausDb("subjects")).filter((f) => !f.deleted).length, vorher = await faecher();
    await anlegen("Mathe");
    soll((await text(".dialog h2")) === "„Mathematik“ gibt es schon", await text(".dialog h2"));
    await seite.keyboard.press("Escape"); await warte(300);
    soll((await seite.locator(".dialog input.feld").first().inputValue()) === "Mathe" && await faecher() === vorher, "Schließen führt nicht zurück zum Namen");
    await seite.locator(".dialog-fuss .knopf").last().click(); await warte(400);
    await imBlatt("Mathematik nehmen").click(); await warte(800);
    soll(await weg() === "/fach/f0" && await faecher() === vorher, "Weg: " + await weg());
    await anlegen("Mathe"); await imBlatt("Trotzdem anlegen").click(); await warte(800);
    soll(await faecher() === vorher + 1, "nicht angelegt");
    await menue("Fach löschen"); await imBlatt("Fach löschen").click(); await warte(700);
    await zwei(true); await neuLaden();
  });
}
