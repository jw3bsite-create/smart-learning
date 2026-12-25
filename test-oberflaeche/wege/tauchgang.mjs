/* „Genug für heute“: hinab an den Linien bis zum Anker, und während der Fahrt bleibt alles bedienbar. */
import { finger, UHR, vorstellen } from "../hilfen.mjs";
import { mitBekannter } from "./abrufen-bewertung.mjs";
import { rundeStellen } from "./abrufen-gross.mjs";

export const lage = { roh: mitBekannter, vorher: (kontext) => kontext.addInitScript(UHR) };

export async function pruefen(w) {
  const { seite, kontext, schritt, soll, warte, knopf, text, ausDb } = w;
  /* Eine Runde zu Ende, in Ruhe beantwortet: Danach beginnt die Fahrt. Mit den Tasten, die hält kein Tippschutz auf. */
  const spielen = async (karten, { pause = 1700, noten = {} } = {}) => {
    await rundeStellen(w, ...karten);
    await seite.locator(".tagesfrage-frage").click();
    for (const k of karten) {
      await seite.locator(".abrufen .einschaetzung").waitFor();
      await warte(pause);
      await seite.keyboard.press("2");
      await seite.locator(".abrufen .bewertung").waitFor(); await warte(150);      // auf langsamen Rechnern hört die Taste sonst noch nicht
      await seite.keyboard.press(noten[k] || "3");
    }
    await seite.locator(".tauch-welt text").first().waitFor();
  };
  const lauf = () => seite.evaluate(() => {
    const y = (wahl) => -new DOMMatrix(getComputedStyle(document.querySelector(wahl)).transform).m42;
    const anker = document.querySelector(".tauch-pendel").getBoundingClientRect(), f = document.querySelector(".abruf-ende-text").getBoundingClientRect();
    return { tiefe: Math.round(y(".tauch-welt")), fuss: Math.round(-y(".tauch-fuss")), da: document.querySelector(".abruf-ende").matches(".gesunken"),
      anker: Math.round(anker.top + anker.height / 2), hoehe: innerHeight, text: Math.round(f.top) };
  });
  /* Ist der Tag schon geschafft, heißt der Knopf „Aufhören“ (Regel 288, weitere-runde.mjs). */
  const schliessen = () => seite.getByRole("button", { name: /^(Fertig|Aufhören)$/ }).first().click();
  const fertig = () => seite.locator(".abruf-ende.gesunken").waitFor({ timeout: 4000 });
  const mitte = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const f = await finger(kontext, seite);
  const imWasser = { x: 60, y: 240 };
  await seite.evaluate(() => localStorage.setItem("kk:abrufGroesse", '"frei"'));

  await schritt("Die Fahrt geht von oben bis zum Anker, dann stehen Text und Knöpfe da", async () => {
    await spielen(["punkte", "kurz"]);
    const an = await lauf();
    soll(!an.da && an.fuss > 100, "gleich am Ziel: " + JSON.stringify(an));
    await fertig();
    const da = await lauf();
    soll(da.tiefe > an.tiefe && da.tiefe > 100 && da.fuss === 0, JSON.stringify([an, da]));
    soll(da.anker > 60 && da.anker < da.text - 60, "der Anker ist nicht frei zu sehen: " + JSON.stringify(da));
    soll(await text(".abruf-ende-text h1") === "Genug für heute.", await text(".abruf-ende-text h1"));
    const plaetze = () => seite.evaluate(() => [...document.querySelectorAll(".tauch-tier")].map((x) => x.offsetLeft + "," + x.offsetTop + x.className).join(" ") + " " + document.querySelector(".tauch-welt").style.transform);
    const vorher = await plaetze(), pille = await seite.locator(".tauch .abruf-meldung").boundingBox();
    const tief = await seite.evaluate(() => Math.max(...[...document.querySelectorAll(".tauch-tier:not(.fort) svg, .tauch-gast .fisch")].map((x) => x.getBoundingClientRect().bottom)));
    soll(tief <= pille.y + 6, "ein Tier liegt hinter der Meldung: " + tief + " / " + pille.y);
    await seite.locator(".tauch .abruf-meldung.weg").waitFor({ state: "attached", timeout: 15000 }); await warte(300);
    soll((await plaetze()) === vorher, "mit der Meldung springt das Bild: " + vorher + " → " + await plaetze());
    const texte = (await seite.locator(".tauch-welt text").allTextContents()).map((t) => t.replace(/\s/g, " "));
    soll(texte.length === 2 && texte.some((t) => /^\d+ Tage$/.test(t)), texte.join(", "));
  });

  await schritt("Ziehen nach unten holt die Linien zurück, nach oben geht es wieder zum Anker, nie weiter", async () => {
    const ziel = (await lauf()).tiefe;
    await f.auf(imWasser); await f.zu({ x: 60, y: 440 }, 10);
    const zieht = await lauf();
    soll(Math.abs(ziel - zieht.tiefe - 200) <= 12, "folgt dem Finger nicht: " + ziel + " → " + zieht.tiefe);
    await f.zu({ x: 60, y: 700 }, 10); await f.los(); await warte(1500);
    const oben = (await lauf()).tiefe;
    soll(oben >= 0 && oben < ziel - 200, "oben: " + oben);
    for (let i = 0; i < 4; i += 1) { await f.auf({ x: 60, y: 420 }); await f.zu({ x: 60, y: 90 }, 6); await f.los(); await warte(700); }
    await warte(1200);
    soll((await lauf()).tiefe === ziel, "unten: " + (await lauf()).tiefe + " statt " + ziel);
    await schliessen(); await warte(500);
    soll(!(await seite.locator(".tauch").count()), "„Fertig“ schließt nicht");
  });

  await schritt("Ein Tipp ins Wasser überspringt die Fahrt", async () => {
    await spielen(["punkte", "kurz"]);
    soll(!(await lauf()).da, "schon da");
    await f.tippen(imWasser);
    await seite.locator(".abruf-ende.gesunken").waitFor({ timeout: 400 });
    soll((await lauf()).fuss === 0, "der Text steht noch unten");
    await schliessen();
  });

  await schritt("Knöpfe gelten schon während der Fahrt und überspringen sie nicht; die Lerntage öffnen das Logbuch", async () => {
    await spielen(["punkte", "kurz"]);
    const tage = seite.locator(".ende-lerntage"), breit = seite.viewportSize().height;
    for (let i = 0; i < 40 && (await mitte(tage)).y > breit - 130; i += 1) await warte(20);
    await f.auf(await mitte(tage)); await warte(80);
    const vor = await mitte(tage); await warte(120);
    soll(!(await lauf()).da && Math.abs((await mitte(tage)).y - vor.y) < 1, "der Knopf fährt unter dem Finger weg");
    await f.los();
    const blatt = seite.getByRole("dialog", { name: "Logbuch" });
    await blatt.waitFor({ timeout: 1500 });
    soll(!(await seite.locator(".tauch .blatt, .tauch [role=dialog]").count()), "das Logbuch hängt im Tauchgang und wäre dunkel");
    soll(!(await blatt.getByText("Fortschritt ansehen").count()), "das Logbuch führt aus der Runde heraus");
    await fertig();
    await seite.keyboard.press("Escape"); await warte(500);
    soll(!(await blatt.count()) && await seite.locator(".tauch").count() === 1, "Escape schloss mehr als das Logbuch");
    await schliessen();
    await spielen(["punkte", "kurz"]);
    await f.tippen(await mitte(knopf("Diese Runde ansehen")));
    await seite.locator(".runden-zeile").first().waitFor({ timeout: 1500 });
    await knopf("Schließen").click(); await fertig();
    await schliessen();
  });

  await schritt("Gleich nach der letzten Bewertung gelten Tasten noch nicht, danach schließt Esc", async () => {
    await spielen(["kurz"]);
    await seite.keyboard.press("Enter"); await seite.keyboard.press("Escape"); await warte(100);
    soll(await seite.locator(".tauch").count() === 1 && !(await seite.locator(".tauch .mengen").count()), "eine Taste galt sofort");
    await warte(700); await seite.keyboard.press("Escape"); await warte(400);
    soll(!(await seite.locator(".tauch").count()), "Esc schließt nicht");
  });

  await schritt("Schmales Handy: Keine Angabe liegt unter „···“, oben nicht und am Anker nicht", async () => {
    const vorher = seite.viewportSize();
    await seite.setViewportSize({ width: 360, height: 780 });
    await spielen(["punkte", "kurz", "lang", "bild", "fehler"]);
    const frei = () => seite.evaluate(() => {
      const k = document.querySelector(".tauch-oben .symbolknopf").getBoundingClientRect();
      return [...document.querySelectorAll(".tauch-welt text")].filter((t) => { const b = t.getBoundingClientRect(); return b.right > k.left && b.left < k.right && b.bottom > k.top && b.top < k.bottom; }).map((t) => t.textContent).join();
    });
    await fertig();
    soll(!(await frei()), "am Anker: " + await frei());
    await seite.keyboard.press("Home"); await warte(1500);
    soll((await lauf()).tiefe === 0 && !(await frei()), "oben: " + await frei());
    const enden = await seite.evaluate(() => [document.querySelector(".tauch-oben .symbolknopf").getBoundingClientRect().bottom, Math.min(...[...document.querySelectorAll(".tauch-welt circle")].map((c) => c.getBoundingClientRect().top))]);
    soll(enden[1] >= enden[0], "ein Ende beginnt neben „···“: " + enden.join());
    await schliessen(); await seite.setViewportSize(vorher); await warte(300);
  });

  await schritt("Was nur in Minuten wiederkommt, sitzt nicht fester; zu Schnelles wird nicht gelobt", async () => {
    await seite.evaluate(() => localStorage.setItem("kk:abrufGroesse", '"frei"'));
    await spielen(["bild"], { noten: { bild: "2" } });
    soll(/noch einmal|hält jetzt/.test(await text(".abruf-ende-text p")) && !/fester/.test(await text(".abruf-ende-text p")), await text(".abruf-ende-text p"));
    await fertig(); await schliessen();
    await spielen(["kurz"], { pause: 0 });
    soll(await text(".abruf-ende-text h1") === "Zu schnell." && /zählt so nicht/.test(await text(".abruf-ende-text p")), await text(".abruf-ende-text"));
    await fertig();
    await knopf("Doch zählen").click(); await warte(500);
    soll(!(await seite.locator(".abruf-ende-text h1").count()) && !/zählt so nicht/.test(await text(".abruf-ende-text p")), "nach „Doch zählen“: " + await text(".abruf-ende-text"));
    await schliessen();
  });

  await schritt("Eine geänderte Bewertung hängt die Linie um, und die Ansicht zieht nach", async () => {
    await spielen(["punkte", "kurz"]);
    await fertig();
    const vor = await lauf(), wort = async () => (await seite.locator(".tauch-welt text").allTextContents()).join(", "), davor = await wort();
    await knopf("Diese Runde ansehen").click();
    const zeile = seite.locator(".runden-zeile").first();
    await zeile.locator(".listenzeile").click(); await warte(400);
    await zeile.getByRole("button", { name: "Schwer" }).click(); await warte(500);
    await knopf("Schließen").click(); await warte(1500);
    const nach = await lauf();
    soll((await wort()) !== davor && nach.tiefe !== vor.tiefe, davor + " → " + await wort() + ", " + vor.tiefe + " → " + nach.tiefe);
    soll(Math.abs(nach.anker - vor.anker) <= 6, "der Anker steht nicht mehr an seinem Platz: " + vor.anker + " → " + nach.anker);
    await schliessen();
  });

  await schritt("Weniger Bewegung: gleich am Ziel, nichts bewegt sich, Ziehen geht", async () => {
    await seite.emulateMedia({ reducedMotion: "reduce" });
    await spielen(["punkte", "kurz"]);
    const l = await lauf();
    soll(l.da && l.fuss === 0 && l.tiefe > 0, JSON.stringify(l));
    const laeuft = await seite.evaluate(() => document.querySelector(".tauch").getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
    soll(!laeuft, laeuft + " Bewegungen laufen");
    await f.auf(imWasser); await f.zu({ x: 60, y: 340 }, 6); await f.los(); await warte(100);
    soll((await lauf()).tiefe < l.tiefe, "Ziehen bewegt nichts");
    await schliessen();
    await seite.emulateMedia({ reducedMotion: null });
  });

  await schritt("Weniger Bewegung, erst während der Fahrt gewählt: gleich am Ziel, und der Fisch steht", async () => {
    await spielen(["punkte", "kurz"]);
    const vor = await lauf();
    await seite.emulateMedia({ reducedMotion: "reduce" }); await warte(120);
    const l = await lauf(), laeuft = await seite.evaluate(() => document.querySelector(".tauch").getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
    soll(!vor.da && l.da && !laeuft, JSON.stringify([vor, l]) + ", " + laeuft + " Bewegungen laufen");
    await seite.emulateMedia({ reducedMotion: null }); await warte(200);
    await schliessen();
  });

  await schritt("Probelauf aus dem Papierkorb: kein Lob, und da steht, dass nichts gespeichert wurde", async () => {
    const vorher = (await ausDb("reviews")).length;
    await w.gehe("/papierkorb/stapel/weg1/abrufen", 900);
    await w.rundeSpielen(0);
    await fertig();
    soll(await text(".abruf-ende-text h1") === "Probe zu Ende." && /Gespeichert wurde nichts/.test(await text(".abruf-ende-text p")), await text(".abruf-ende-text"));
    soll((await ausDb("reviews")).length === vorher, "die Probe hat etwas gespeichert");
    await schliessen(); await warte(400);
  });

  await schritt("Nachts schläft er und wacht unterwegs auf", async () => {
    /* Ist schon Nacht, bleibt die Uhr stehen: Nach Mitternacht wäre 23 Uhr ein neuer Lerntag, und die gestellte Runde gälte nicht mehr. */
    const vor = await seite.evaluate(() => { const d = new Date(), z = new Date(d); z.setHours(23, 0, 0, 0); return d.getHours() < 6 ? 0 : Math.max(0, z - d); });
    await vorstellen(seite, vor); await w.neuLaden();
    await spielen(["punkte", "kurz"]);
    const bild = () => seite.evaluate(() => document.querySelector(".tauch-gast svg").innerHTML);
    const schlaeft = await bild();
    await fertig(); await warte(300);
    const wach = await bild();
    soll(schlaeft !== wach, "er sieht gleich aus");
    soll((await ausDb("reviews")).length > 0, "keine Antworten");
    await schliessen();
  });
}
