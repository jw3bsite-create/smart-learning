/* Der wichtigste Weg: Startseite → Frage → Lösung → bewerten → Ende. */
import { einspielen, finger } from "../hilfen.mjs";
import { probebestand } from "../../werkzeug/probe/bestand.js";

/* Die Startseite zieht zufällig. Beim Lückentext ändert das Aufdecken die Frage selbst, Rechenweg und Aufgabe haben
   keine Einschätzung davor: Kamen sie, galten sie als „andere Frage“. Der Rechenweg kommt erst zu seinem Schritt. */
const EIGENWILLIG = ["hart_luecke", "hart_weg", "hart_aufgabe"];
const ganz = probebestand({ schwierig: true });
export const lage = { roh: () => ({ ...ganz, cards: ganz.cards.filter((k) => !EIGENWILLIG.includes(k.id)) }) };

const FRAGE = ".abruf-frage .frage";
const NOTE = (n) => ".bewertung button:nth-of-type(" + n + ")";

export async function pruefen(w) {
  const { seite, schritt, soll, warte, schutzVorbei, gehe, knopf, text, ausDb } = w;
  const heute = async () => (await ausDb("reviews")).filter((r) => r.zeit > Date.now() - 600000);
  const denken = () => warte(1100);          // Schneller zählt es als Durchklicken.

  /* „Sicher“ und dann „Nochmal“ hält inne (f8). */
  const lesen = async () => { await warte(1600); await knopf("Weiter").click(); await warte(400); };

  const rundeBeenden = async () => {
    await knopf("Runde beenden").click();
    await seite.getByRole("button", { name: "Beenden", exact: true }).click();
    await warte(400);
    soll(!(await seite.locator(".fortsetzen").count()), "die Runde ließ sich nicht beenden");
  };

  const kleineFrage = ".tagesfrage-frage .frage";
  await schritt("Fehler von gestern: einer nach dem anderen, gleich auf der Startseite", async () => {
    await gehe("/start");
    const n = Number((await text(".tagesfrage-fehler")).match(/\d+/)[0]);
    await seite.locator(".tagesfrage-fehler").click();
    soll((await text(".tagesfrage-stelle")).startsWith("Fehler 1 von " + n), await text(".tagesfrage-stelle"));
    const frage = await text(kleineFrage);
    await denken();
    await knopf(/^Unsicher/).click();
    await seite.locator(".tagesfrage .abruf-loesung").waitFor();
    await schutzVorbei();
    await seite.locator(NOTE(3)).click();
    await seite.locator(".tagesfrage .einschaetzung").waitFor();
    soll((await text(kleineFrage)) !== frage && (await text(".tagesfrage-stelle")).startsWith("Fehler 2"), "nicht weiter: " + await text(".tagesfrage-stelle"));
    soll(!(await seite.locator(".fortsetzen").count()), "die Runde wartet, obwohl sie da steht");
    await gehe("/mehr");
    soll(/Fehler von gestern/.test(await text(".fortsetzen-los")), await text(".fortsetzen-los"));
    await rundeBeenden();
    await gehe("/start");
    soll(!(await seite.locator(".tagesfrage-stelle").count()), "noch bei den Fehlern");
  });

  await schritt("Nur geöffnet ist keine unterbrochene Runde", async () => {
    await gehe("/abrufen/alle");
    await seite.locator(".einschaetzung").waitFor();
    await knopf("Runde verlassen").click();
    await gehe("/mehr");
    soll(!(await seite.locator(".fortsetzen").count()), "„Fortsetzen“ ohne eine Antwort");
    await gehe("/start");
  });

  await schritt("Startseite: einschätzen, Lösung und bewerten an einem Platz, dann die nächste Frage", async () => {
    const vor = (await heute()).length, frage = await text(kleineFrage);
    const platz = await seite.locator(".tagesfrage .antwortpille").boundingBox();
    await denken();
    await knopf(/^Unsicher/).click();
    await seite.locator(".tagesfrage .abruf-loesung").waitFor();
    soll((await text(kleineFrage)) === frage, "andere Frage");
    soll(Math.abs((await seite.locator(".tagesfrage .antwortpille").boundingBox()).y - platz.y) < 1, "die Antworten sprangen");
    await schutzVorbei();
    await seite.locator(NOTE(3)).click();
    await seite.locator(".tagesfrage .einschaetzung").waitFor({ timeout: 400 });
    soll((await text(kleineFrage)) !== frage, "keine neue Frage");
    soll((await w.weg()) === "/start", "nicht mehr auf der Startseite");
    await warte(300);
    const [r] = (await heute()).sort((a, b) => b.zeit - a.zeit);
    soll((await heute()).length === vor + 1 && r.bewertung === 3 && r.konfidenz === 2 && r.flag === "normal", "verbucht: " + JSON.stringify(r));
    soll(!(await seite.locator(".fortsetzen").count()), "„Fortsetzen“ neben derselben Runde");
    await knopf("Rückgängig").click();
    await seite.locator(".tagesfrage .bewertung").waitFor();
    soll((await text(kleineFrage)) === frage, "falsche Karte zurück");
    await warte(300);
    soll((await heute()).length === vor, "die Bewertung steht noch da");
  });

  await schritt("Tipp auf die Frage öffnet sie groß, mit derselben Karte und demselben Stand", async () => {
    const frage = await text(kleineFrage);
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(".abrufen .abruf-loesung").waitFor();
    soll((await text(FRAGE)) === frage, "groß eine andere Frage: " + (await text(FRAGE)));
    await knopf("Runde verlassen").click();
    await seite.locator(".tagesfrage .bewertung").waitFor();
    soll((await text(kleineFrage)) === frage, "zurück auf der Startseite eine andere Frage");
    await schutzVorbei();
    await seite.locator(NOTE(3)).click();
    await seite.locator(".tagesfrage .einschaetzung").waitFor();
    await knopf("Lieber tippen").click();
    await seite.keyboard.type("halb");
    const zweite = await text(kleineFrage);
    await seite.locator(".reiter.abruf").click();
    await seite.locator(".abrufen .abruf-feld input").waitFor();
    soll((await text(FRAGE)) === zweite && (await seite.locator(".abrufen .abruf-feld input").inputValue()) === "halb", "der Anker nahm den Stand nicht mit");
    await knopf("Lieber im Kopf").click();
  });

  await schritt("Tipp auf „noch …“: die Runde wird größer und wieder kleiner, Beantwortetes zählt mit", async () => {
    const noch = async () => Number((await text(".abruf-noch")).match(/\d+/)[0]);
    const frage = await text(FRAGE);
    soll((await noch()) === 4, "anfangs noch " + await noch());
    await seite.locator(".abruf-noch").click();
    const knoepfe = await seite.locator(".mengen .knopf").allInnerTexts();
    const alle = Number(knoepfe.at(-1).match(/\d+/)[0]);
    soll(knoepfe[0] === "5" && /^Alle/.test(knoepfe.at(-1)) && alle > 5, knoepfe.join(", "));
    await seite.locator(".mengen .knopf").last().click();
    await warte(300);
    soll((await noch()) === alle - 1 && (await text(FRAGE)) === frage, "alle " + alle + ", aber noch " + await noch());
    await seite.locator(".abruf-noch").click();
    await seite.locator(".mengen .knopf").first().click();
    await warte(300);
    soll((await noch()) === 4 && (await text(FRAGE)) === frage, "nicht wieder fünf: noch " + await noch());
    await denken();
    await knopf(/^Sicher/).click();
    await seite.locator(".abruf-loesung").waitFor();
  });

  let davor = 0;
  const neueste = async () => (await heute()).sort((a, b) => b.zeit - a.zeit)[0];
  await schritt("Bewerten: Die nächste Frage steht sofort da, ihre Lösung noch nicht", async () => {
    davor = (await heute()).length;
    const alt = await text(FRAGE);
    /* Jedes Bild ansehen: Mit der neuen Frage darf nie eine Lösung im Bild sein. */
    await seite.evaluate((vorige) => {
      window.blitzte = false;
      const sehen = () => {
        const f = document.querySelector(".abruf-frage .frage")?.innerText;
        if (f && f !== vorige && document.querySelector(".abruf-loesung")) window.blitzte = true;
        window.sieht = requestAnimationFrame(sehen);
      };
      sehen();
    }, alt);
    await schutzVorbei();
    await seite.locator(NOTE(3)).click();
    await seite.locator(".einschaetzung").waitFor({ timeout: 400 });
    await warte(500);
    soll(!(await seite.evaluate(() => { cancelAnimationFrame(window.sieht); return window.blitzte; })), "die Lösung blitzte auf");
    soll((await text(FRAGE)) !== alt, "die Runde ging nicht weiter");
    const r = await neueste();
    soll((await heute()).length === davor + 1 && r.bewertung === 3 && r.konfidenz === 1 && r.flag === "normal", "verbucht: " + JSON.stringify(r));
  });

  await schritt("Rückgängig bringt dieselbe Karte zurück, nichts bleibt verbucht", async () => {
    const jetzt = await text(FRAGE);
    await knopf("Rückgängig").click();
    await seite.locator(NOTE(1)).waitFor();
    soll((await text(FRAGE)) !== jetzt, "falsche Karte");
    await schutzVorbei();
    soll((await heute()).length === davor, "die Bewertung steht noch da");
    await seite.locator(NOTE(1)).click();
    await lesen();
    soll((await neueste()).bewertung === 1, "die neue Bewertung fehlt");
  });

  await schritt("Verlassen und fortsetzen: dieselbe Karte, der getippte Text ist da", async () => {
    await knopf("Lieber tippen").click();
    await seite.keyboard.type("halb getippt");
    const frage = await text(FRAGE);
    await knopf("Runde verlassen").click();
    await seite.locator(".tagesfrage .abruf-feld input").waitFor();
    soll((await seite.locator(".tagesfrage .abruf-feld input").inputValue()) === "halb getippt", "auf der Startseite fehlt der Text");
    await gehe("/mehr");
    const leiste = seite.locator(".fortsetzen-los");
    await leiste.waitFor();
    soll(/\d geschafft, noch \d|^\D*noch \d/.test(await leiste.innerText()), await leiste.innerText());
    await leiste.click();
    await seite.locator(".abruf-feld input").waitFor();
    soll((await text(FRAGE)) === frage, "andere Karte");
    soll((await seite.locator(".abruf-feld input").inputValue()) === "halb getippt", "der Text ist weg");
    await w.neuLaden();
    soll((await text(FRAGE)) === frage, "nach dem Neuladen eine andere Karte");
  });

  await schritt("Falsches kommt wieder; das Ende führt zurück, die Leiste verschwindet", async () => {
    await w.rundeSpielen(0);
    await seite.getByText("Genug für heute.").waitFor();
    const r = await heute();
    soll(r.length === davor + 5, "fünf weitere Antworten erwartet (eine Karte zweimal), da sind " + (r.length - davor));
    soll(r.find((x, i) => r.findIndex((y) => y.cardId === x.cardId) !== i), "keine Karte kam wieder");
    await knopf("Fertig").click();
    await warte(500);
    soll(!(await seite.locator(".fortsetzen").count()), "die Runde wartet noch");
    soll(!(await w.weg()).startsWith("/abrufen"), "noch im Abrufen: " + (await w.weg()));
  });

  await schritt("Auch die Lerntage unter „Genug für heute“ öffnen das Logbuch", async () => {
    await gehe("/start", 900);
    const tage = seite.locator(".start-genug").getByRole("button", { name: /am Stück, heute/ });
    soll(await tage.count() === 1, "die Lerntage sind kein Knopf");
    const flaeche = await tage.boundingBox();
    soll(flaeche.width >= 44 && flaeche.height >= 44, "zu klein: " + JSON.stringify(flaeche));
    await tage.click();
    await seite.getByRole("dialog", { name: "Logbuch" }).waitFor();
    await seite.keyboard.press("Escape"); await warte(400);
  });

  await schritt("Anker gedrückt halten: nur dieses Fach, so viele Karten", async () => {
    await gehe("/start");
    const anker = await seite.locator(".reiter.abruf").boundingBox();
    await seite.mouse.move(anker.x + 20, anker.y + 20);
    await seite.mouse.down(); await warte(700); await seite.mouse.up();
    const fach = seite.locator(".marke-wahl").nth(1);
    await fach.click();
    const name = (await fach.innerText()).replace(/\s*\d+$/, "");
    await seite.locator(".mengen .knopf").last().click();
    await seite.locator(".abruf-frage").waitFor();
    const f = (await ausDb("subjects")).find((x) => x.name === name);
    const runde = await seite.evaluate(() => JSON.parse(localStorage.getItem("kk:abrufRunden"))[0]);
    const stapel = await ausDb("sets"), karten = await ausDb("cards");
    const fremd = runde.aufgaben.filter((a) => stapel.find((s) => s.id === karten.find((k) => k.id === a.s.split(":")[0]).setId).subjectId !== f.id);
    soll(runde.aufgaben.length > 0 && !fremd.length, "fremde Karten: " + fremd.length + " von " + runde.aufgaben.length);
    await knopf("Runde verlassen").click();
    await warte(400);
    soll(!(await seite.locator(".fortsetzen").count()), "„Fortsetzen“ ohne eine Antwort");
  });

  await schritt("Rechenweg: Schritt für Schritt, falscher Schritt mit Notiz", async () => {
    await einspielen(seite, { cards: ganz.cards.filter((k) => k.id === "hart_weg") });
    await w.neuLaden();
    await gehe("/abrufen/alle/start/hart_weg:td", 900);
    for (const t of ["x = 5", "falsch", "x = 3 oder x = 2"]) {
      await seite.locator(".abruf-feld input").fill(t);
      await knopf(/Nächster Schritt|Weg abschließen/).click();
      await schutzVorbei();
    }
    await knopf(/^Unsicher/).click();
    await seite.getByText("Ab Schritt 1 stimmt es nicht mehr.").waitFor();
    await seite.getByPlaceholder("Was habe ich falsch gedacht?").fill("Diskriminante vergessen");
    await seite.keyboard.press("Enter");
    await schutzVorbei();
    await seite.locator(NOTE(1)).click();
    await warte(300);
    soll(/Diskriminante/.test(await seite.evaluate(() => localStorage.getItem("kk:schrittNotizen") || "")), "die Notiz fehlt");
  });

  await schritt("Kernpunkte: abhaken hebt keine Note hervor, der Mensch entscheidet", async () => {
    await gehe("/abrufen/alle/start/hart_punkte:td", 900);
    await denken();
    await knopf(/^Sicher/).click();
    const punkte = seite.locator(".kernpunkte button");
    await punkte.first().waitFor();
    await schutzVorbei();
    for (let i = 0; i < 4; i += 1) await punkte.nth(i).click();
    await warte(300);
    soll(Number(await seite.locator(".bewertung .antwort-marke").evaluate((m) => getComputedStyle(m).opacity)) === 0, "eine Note ist hervorgehoben");
    soll((await seite.locator(".bewertung button").count()) === 4, "es stehen nicht vier Noten da");
  });

  await schritt("Antworten mit dem Finger: Markierung nur darunter, Wegziehen bricht ab, Loslassen wählt", async () => {
    await gehe("/abrufen/alle/start/hart_formel:td", 900);
    await denken();
    const f = await finger(w.kontext, seite);
    const mitte = async (was) => { const b = await seite.locator(was).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const marke = () => seite.locator(".einschaetzung .antwort-marke").evaluate((m) => {
      const r = m.getBoundingClientRect(), [, rechts, , links] = (getComputedStyle(m).clipPath.match(/[\d.-]+/g) || [0, 0, 0, 0]).map(Number);
      return { sichtbar: Number(getComputedStyle(m).opacity), mitte: (r.left + links + r.right - rechts) / 2 };
    });
    const eins = await mitte(".einschaetzung button:nth-of-type(1)"), drei = await mitte(".einschaetzung button:nth-of-type(3)");
    soll((await marke()).sichtbar === 0, "schon vor dem Berühren markiert");
    await f.auf(eins); await warte(200);
    soll((await marke()).sichtbar === 1 && Math.abs((await marke()).mitte - eins.x) < 2, "nicht unter dem Finger: " + JSON.stringify(await marke()));
    await f.zu(drei, 6); await warte(350);
    soll(Math.abs((await marke()).mitte - drei.x) < 2, "sie folgt nicht: " + JSON.stringify(await marke()));
    await f.zu({ x: drei.x, y: drei.y - 90 }, 5); await warte(250);
    soll((await marke()).sichtbar === 0, "weggezogen und trotzdem markiert");
    await f.los(); await warte(300);
    soll(await seite.locator(".einschaetzung").count() === 1, "Wegziehen hat gewählt");
    await f.auf(eins); await f.zu(drei, 6); await f.los();
    await seite.locator(NOTE(1)).waitFor();
    soll(!(await seite.locator(".wackelt").count()), "der nachfolgende Klick traf die Bewertung");
  });

  await schritt("Sicher, aber falsch: erst lesen, dann weiter", async () => {
    await gehe("/abrufen/alle/start/hart_formel:td", 900);
    await denken();
    await knopf(/^Sicher/).click();
    await seite.locator(NOTE(1)).waitFor();
    const vorher = (await heute()).length;
    await schutzVorbei();
    await seite.locator(NOTE(1)).click();
    await seite.getByText("Du warst dir sicher.").waitFor();
    soll((await heute()).length === vorher, "schon vor dem Lesen verbucht");
    await lesen();
    soll((await heute()).length === vorher + 1, "nach dem Lesen nicht verbucht");
  });

  await schritt("Zwei offene Runden: man sieht es vorher, sie heißen wie gestartet, das Kreuz sagt, was nachrückt", async () => {
    /* Was von oben noch offen ist, erst beenden; aus dem Speicher gelöscht käme es aus der Ablage zurück. */
    await gehe("/mehr", 900);
    while (await seite.locator(".fortsetzen").count()) {
      await knopf("Runde beenden").click();
      await seite.getByRole("button", { name: "Beenden", exact: true }).click(); await warte(600);
    }
    /* Ein Stapel, der noch etwas bringt: die vorderste Karte unter „Heute dran“. */
    await gehe("/", 900);
    const id = (await seite.locator(".heute-karte").first().getAttribute("data-auf")).split("/").pop();
    const stapel = (await ausDb("sets")).find((x) => x.id === id), fach = (await ausDb("subjects")).find((x) => x.id === stapel.subjectId);
    const eine = async (weg) => {
      await gehe(weg, 1200);
      await denken();
      await knopf(/^Unsicher/).click();
      await seite.locator(NOTE(3)).waitFor();
      await schutzVorbei();
      await seite.locator(NOTE(3)).click(); await warte(600);
      await knopf("Runde verlassen").click(); await warte(900);
    };
    await eine("/abrufen/" + fach.id);
    await eine("/abrufen/" + fach.id + "/stapel/" + stapel.id);
    await gehe("/mehr", 900);
    const leiste = () => seite.locator(".fortsetzen-los").innerText();
    soll((await leiste()).includes(stapel.title) && /1 geschafft, noch \d+/.test(await leiste()), "Leiste: " + await leiste());
    soll((await seite.locator(".fortsetzen-dahinter").innerText()) === "2 Runden offen", "man sieht die zweite Runde nicht");
    await gehe("/stapel/" + stapel.id, 900);
    soll((await text(".stapel-knoepfe .knopf.voll")) === "Runde fortsetzen", "kein Knopf auf der Stapelseite");
    soll((await leiste()).includes(fach.name) && !(await seite.locator(".fortsetzen-dahinter").count()), "auf der Stapelseite: " + await leiste());
    await gehe("/fach/" + fach.id, 900);
    soll((await leiste()).includes(stapel.title), "auf der Fachseite: " + await leiste());
    await gehe("/mehr", 900);
    await knopf("Runde beenden").click();
    await seite.getByRole("button", { name: "Beenden", exact: true }).click(); await warte(500);
    const meldung = await seite.locator(".meldung").innerText();
    soll(meldung.includes("„" + stapel.title + "“ beendet") && meldung.includes("„" + fach.name + "“"), "Meldung: " + meldung);
    soll((await leiste()).includes(fach.name) && !(await seite.locator(".fortsetzen-dahinter").count()), "danach: " + await leiste());
  });
}

