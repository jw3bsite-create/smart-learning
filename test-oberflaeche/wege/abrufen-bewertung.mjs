/* Die vier Knöpfe unter der Lösung: Was darauf steht, geschieht auch. */
import * as model from "../../src/core/model.js";
import { neuerZustand } from "../../src/core/fsrs.js";
import { standNachAntwort } from "../../src/core/lernstand.js";
import { terminKurz } from "../../src/core/rundenende.js";
import { finger } from "../hilfen.mjs";
import { mitEigenen, rundeStellen } from "./abrufen-gross.mjs";

const TAG = 86400000;

/** Das Volkslied sitzt seit Wochen, der Rest der eigenen Karten ist neu. */
export function mitBekannter() {
  const b = mitEigenen(), jetzt = Date.now(), karte = b.cards.find((k) => k.id === "gk_punkte"), { subjectId } = b.sets.find((s) => s.id === karte.setId);
  let stand = neuerZustand(karte.id, "td", karte.setId, subjectId, jetzt - 60 * TAG);
  const historie = [];
  for (const [vor, bewertung] of [[60, 3], [55, 1], [54, 3], [50, 3], [38, 1], [37, 3], [30, 3]]) {
    const r = { ...model.neuesReview({ cardId: karte.id, setId: karte.setId, subjectId, bewertung, konfidenz: 1, antwortzeit: 6000, erinnerungszeit: 4000, zeit: jetzt - vor * TAG }), id: "gkalt" + vor };
    historie.push(r);
    stand = standNachAntwort({ basis: stand, review: r, historie, fach: b.subjects.find((f) => f.id === subjectId) });
  }
  b.reviews.push(...historie);
  b.cardstates.push(stand);
  return b;
}

export const lage = { roh: mitBekannter };

const KLEIN = ".tagesfrage", GROSS = ".abrufen";

export async function pruefen(w) {
  const { seite, schritt, soll, warte, schutzVorbei, knopf, text, ausDb } = w;
  const wann = async (wo) => (await seite.locator(wo + " .bewertung-wann").allInnerTexts()).join(" | ");
  const aufdecken = async (wo) => {
    await warte(1100);
    await seite.locator(wo + " .einschaetzung button").nth(0).click();
    await seite.locator(wo + " .bewertung").waitFor();
    await schutzVorbei();
  };
  const dann = async (wo) => (await seite.locator(wo + " .bewertung-dann").allInnerTexts()).map((t) => t.trim()).join(" | ");
  const stand = async (id) => (await ausDb("cardstates")).find((z) => z.id === "gk_" + id + ":td");
  /** Was gespeichert ist, in denselben Worten wie auf dem Knopf. */
  const gespeichert = async (id) => { await warte(400); const z = await stand(id); return terminKurz(z.due, z.last_review); };

  await schritt("Startseite, groß, zurück und neu geladen: derselbe Abstand auf jedem Knopf, und genau der wird gespeichert", async () => {
    await rundeStellen(w, "punkte", "kurz", "lang");
    await aufdecken(KLEIN);
    const steht = await wann(KLEIN), [nochmal, ...tage] = steht.split(" | ");
    soll(nochmal === "am Ende" && tage.length > 1 && tage.every((t) => /^\d+ Tage$/.test(t)), steht);
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .bewertung").waitFor();
    soll((await wann(GROSS)) === steht, "groß: " + await wann(GROSS) + ", klein: " + steht);
    await w.neuLaden();
    await seite.locator(GROSS + " .bewertung").waitFor();
    soll((await wann(GROSS)) === steht, "neu geladen: " + await wann(GROSS) + ", vorher: " + steht);
    await knopf("Runde verlassen").click();
    await seite.locator(KLEIN + " .bewertung").waitFor();
    soll((await wann(KLEIN)) === steht, "zurück: " + await wann(KLEIN) + ", vorher: " + steht);
    await warte(1500);
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    soll((await gespeichert("punkte")) === tage[1], "gespeichert: " + await gespeichert("punkte") + ", auf dem Knopf: " + tage[1]);
  });

  /** Wo alles steht, damit nichts springt. */
  const plaetze = (wo) => seite.evaluate((x) => [".bewertung", ".bewertung button:last-child", ".abruf-loesung", ".kernpunkte button", ".abruf-loesung .passend-text"]
    .map((s) => { const b = document.querySelector(x + " " + s)?.getBoundingClientRect(); return b ? [b.x, b.y, b.width, b.height].map(Math.round).join(",") : "fehlt"; }).join(" | "), wo);
  const leicht = (wo) => seite.locator(wo + " .bewertung button").nth(3);
  const heute = async () => (await ausDb("reviews")).filter((r) => r.zeit > Date.now() - 600000).length;

  await schritt("„Leicht“ steht immer da: blass sagt es, warum nicht, nichts springt und nichts wird verbucht", async () => {
    await rundeStellen(w, "punkte", "kurz", "lang");
    const schon = await heute(), f = await finger(w.kontext, seite);
    await aufdecken(KLEIN);
    for (const wo of [KLEIN, GROSS]) {
      if (wo === GROSS) { await seite.locator(".tagesfrage-frage").click(); await seite.locator(GROSS + " .bewertung").waitFor(); await schutzVorbei(); }
      soll((await seite.locator(wo + " .bewertung button").count()) === 4 && (await leicht(wo).getAttribute("aria-disabled")) === "true", wo + ": „Leicht“ fehlt oder gilt als wählbar");
      const steht = await plaetze(wo), b = await leicht(wo).boundingBox();
      await f.auf({ x: b.x + b.width / 2, y: b.y + b.height / 2 }); await warte(250);
      soll(!(await seite.locator(wo + " .antwort-marke.da").count()), wo + ": die Markierung rastet auf dem blassen Knopf ein");
      await f.los(); await warte(300);
      soll(await seite.locator(wo).getByText("Erst wenn alle Punkte sitzen").first().isVisible(), wo + ": kein Grund zu sehen");
      soll((await plaetze(wo)) === steht, wo + ": es springt\n      " + steht + "\n      " + await plaetze(wo));
      await warte(3000);
      soll(!(await seite.getByText("Erst wenn alle Punkte sitzen").count()), wo + ": der Grund geht nicht weg");
      for (const taste of ["4", "Alt+4"]) {
        await seite.keyboard.press(taste);
        await seite.locator(wo).getByText("Erst wenn alle Punkte sitzen").first().waitFor({ timeout: 1000 });
        await warte(3000);
      }
    }
    soll((await heute()) === schon, "der blasse Knopf hat verbucht");
    const steht = await plaetze(GROSS);
    for (let i = 0; i < 3; i += 1) await seite.locator(GROSS + " .kernpunkte button").nth(i).click();
    soll((await leicht(GROSS).getAttribute("aria-disabled")) !== "true" && (await plaetze(GROSS)) === steht, "nach dem Abhaken: noch blass oder verrutscht");
    await leicht(GROSS).click(); await warte(500);
    soll((await ausDb("reviews")).some((r) => r.cardId === "gk_punkte" && r.bewertung === 4 && r.zeit > Date.now() - 60000), "„Leicht“ nicht verbucht");
    await knopf("Runde verlassen").click();
  });

  await schritt("Mit Hinweis bleibt „Leicht“ blass, auch wenn alle Punkte sitzen", async () => {
    await rundeStellen(w, "fehler", "lang");
    await seite.evaluate(() => { const [r] = JSON.parse(localStorage.getItem("kk:abrufRunden")); localStorage.setItem("kk:abrufRunden", JSON.stringify([{ ...r, phase: "aufgedeckt", konfidenz: 1, mitHinweis: true, haken: [0, 1, 2] }])); });
    await w.neuLaden();
    await seite.locator(KLEIN + " .bewertung").waitFor(); await schutzVorbei();
    await leicht(KLEIN).click({ force: true });      // sonst wartet der Test, bis der Knopf nicht mehr blass ist
    await seite.locator(KLEIN).getByText("Nicht mit Hinweis").first().waitFor({ timeout: 1000 });
  });

  await schritt("Vier Knöpfe auf 360 Punkten mit großer Schrift: nichts bricht um, nichts ragt hinaus", async () => {
    await rundeStellen(w, "kurz", "lang", "bild");
    const vorher = seite.viewportSize();
    await seite.setViewportSize({ width: 360, height: 640 });
    await seite.evaluate(() => { document.documentElement.style.setProperty("--gr", "1.12"); document.documentElement.style.setProperty("--fr", "1.19"); });
    await aufdecken(KLEIN);
    /* Die längsten Angaben, die vorkommen, auch beide übereinander. */
    const hoehe = () => seite.locator(KLEIN + " .bewertung").evaluate((p) => p.getBoundingClientRect().height);
    const hoch = await hoehe();
    await seite.evaluate(() => [...document.querySelectorAll(".bewertung-wann")].forEach((s, i) => { s.textContent = ["in 10 Karten", "in 16 Karten", "heute noch", "in 20 Karten"][i];
      const d = s.cloneNode(); d.className = "bewertung-dann"; d.textContent = ["\u00a0", "11 Monate", "1,5 Jahre", "11 Monate"][i]; s.after(d); }));
    const zwei = await hoehe();
    const zuBreit = await seite.evaluate(() => [...document.querySelectorAll(".bewertung button")].flatMap((b) => {
      const platz = b.getBoundingClientRect();
      return [...b.querySelectorAll("span")].filter((s) => { const r = document.createRange(); r.selectNodeContents(s); const t = r.getBoundingClientRect();
        return t.left < platz.left + 1 || t.right > platz.right - 1 || t.height > 30; }).map((s) => s.textContent);
    }));
    await seite.setViewportSize(vorher);
    soll(zwei === hoch, "mit zwei Zeilen wächst die Pille: " + hoch + ", " + zwei);
    soll(!zuBreit.length, "zu breit: " + zuBreit.join(", "));
  });

  await schritt("Neue Karte: jede Note sagt, wann sie wirklich wiederkommt", async () => {
    await rundeStellen(w, "kurz", "lang", "bild");
    await aufdecken(KLEIN);
    const steht = await wann(KLEIN);
    soll(/^am Ende \| 6 Min\. \| 10 Min\.( \| \d+ Tage)?$/.test(steht), steht);
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    soll((await gespeichert("kurz")) === "10 Min.", "gespeichert: " + await gespeichert("kurz"));
    await aufdecken(KLEIN);
    soll((await wann(KLEIN)).startsWith("am Ende"), await wann(KLEIN));
    await seite.locator(KLEIN + " .bewertung button").nth(0).click();
    await warte(1700); await knopf("Weiter").click(); await seite.locator(KLEIN + " .einschaetzung").waitFor();
    await aufdecken(KLEIN);
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    await knopf("Lösung zeigen").waitFor();
    soll(/Napoleon/.test(await text(KLEIN + " .tagesfrage-frage")), "am Ende kam: " + await text(KLEIN + " .tagesfrage-frage"));
    await warte(1100); await knopf("Lösung zeigen").click();
    await seite.locator(KLEIN + " .bewertung").waitFor();
    soll((await wann(KLEIN)).startsWith("gleich |"), "als letzte Karte: " + await wann(KLEIN));
  });

  await schritt("Langsam, aber richtig: Unter der Note steht erst die Runde, dann der Termin, und beides trifft ein", async () => {
    await rundeStellen(w, "punkte", "bild");
    await warte(9000);
    await aufdecken(KLEIN);
    const erst = await wann(KLEIN), danach = (await dann(KLEIN)).split(" | ");
    soll(erst === "am Ende | am Ende | am Ende | am Ende" && !danach[0] && danach.slice(1).every((t) => /^\d+ Tage?$/.test(t)), erst + " / " + danach.join(" | "));
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    soll((await gespeichert("punkte")) === danach[2], "gespeichert: " + await gespeichert("punkte") + ", auf dem Knopf: " + danach[2]);
    await aufdecken(KLEIN); await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    await knopf("Lösung zeigen").waitFor();
    soll(/Volkslied/.test(await text(KLEIN + " .tagesfrage-frage")), "am Ende kam: " + await text(KLEIN + " .tagesfrage-frage"));
  });

  await schritt("Am Ende der Runde steht an jeder Linie, wann die Karte kommt", async () => {
    await rundeStellen(w, "punkte", "fehler");
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    for (let i = 0; i < 2; i += 1) { await aufdecken(GROSS); await seite.locator(GROSS + " .bewertung button").nth(2).click(); await warte(300); }
    await seite.locator(".tauch-welt text").first().waitFor();
    const unter = (await seite.locator(".tauch-welt text").allTextContents()).map((t) => t.replace(/\s/g, " "));
    soll(unter.length === 2 && /^\d+ (Tage|Min\.)$/.test(unter[0]) && unter[1] === "10 Min.", unter.join(", "));
  });

  await schritt("„Diese Runde“: „Leicht“ ist blass, solange Punkte fehlen, und sagt, warum", async () => {
    await knopf("Diese Runde ansehen").click();
    const zeile = seite.locator(".runden-zeile").nth(1), noten = async () => (await ausDb("reviews")).filter((r) => r.cardId === "gk_fehler").map((r) => r.bewertung).join();
    const davor = await noten();
    await zeile.locator(".listenzeile").click(); await warte(400);
    const leichte = zeile.getByRole("button", { name: "Leicht" });
    await leichte.click({ force: true }); await warte(500);
    soll((await noten()) === davor && (await zeile.locator(".zeile-wert").innerText()) === "Gut", "„Leicht“ wurde verbucht: " + await noten());
    soll((await leichte.getAttribute("aria-disabled")) === "true" && await zeile.getByText("Erst wenn alle Punkte sitzen.").isVisible(), "kein Grund: " + await zeile.innerText());
    await zeile.getByRole("button", { name: "Schwer" }).click(); await warte(500);
    soll((await zeile.locator(".zeile-wert").innerText()) === "Schwer" && !/Erst wenn/.test(await zeile.innerText()), await zeile.innerText());
    await knopf("Schließen").click(); await knopf(/^(Fertig|Aufhören)$/).click();
  });

  await schritt("Behaltensziel geändert, während die Karte aufgedeckt liegt: Der Knopf zeigt den neuen Abstand, und der wird gespeichert", async () => {
    await seite.evaluate(() => localStorage.setItem("kk:abrufGroesse", '"frei"'));   // sonst steht hier „Genug für heute“
    await rundeStellen(w, "punkte", "kurz", "lang");
    await aufdecken(KLEIN);
    const vorher = await wann(KLEIN), fach = (await ausDb("sets")).find((x) => x.id === "gk").subjectId;
    await w.gehe("/fach/" + fach);
    await knopf("Mehr zum Fach").click();
    await seite.locator(".dialog").getByText("Abrufen einstellen").click();
    await seite.getByRole("slider", { name: "So sicher willst du sein" }).press("End"); await warte(300);
    await seite.locator(".dialog").getByRole("button", { name: "Fertig" }).click(); await warte(300);
    await w.gehe("/start"); await seite.locator(KLEIN + " .bewertung").waitFor(); await schutzVorbei();
    const steht = await wann(KLEIN);
    soll(steht !== vorher, "noch der alte Abstand: " + steht);
    await seite.locator(KLEIN + " .bewertung button").nth(2).click();
    soll((await gespeichert("punkte")) === steht.split(" | ")[2], "gespeichert: " + await gespeichert("punkte") + ", auf dem Knopf: " + steht);
  });
}
