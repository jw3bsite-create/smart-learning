/* Die vier Knöpfe unter der Lösung: Was darauf steht, geschieht auch. */
import * as model from "../../src/core/model.js";
import { neuerZustand } from "../../src/core/fsrs.js";
import { standNachAntwort } from "../../src/core/lernstand.js";
import { terminKurz } from "../../src/core/rundenende.js";
import { mitEigenen, rundeStellen } from "./abrufen-gross.mjs";

const TAG = 86400000;

/** Das Volkslied sitzt seit Wochen, der Rest der eigenen Karten ist neu. */
function mitBekannter() {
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

  await schritt("Vier Knöpfe auf 360 Punkten mit großer Schrift: nichts bricht um, nichts ragt hinaus", async () => {
    await rundeStellen(w, "kurz", "lang", "bild");
    const vorher = seite.viewportSize();
    await seite.setViewportSize({ width: 360, height: 640 });
    await seite.evaluate(() => { document.documentElement.style.setProperty("--gr", "1.12"); document.documentElement.style.setProperty("--fr", "1.19"); });
    await aufdecken(KLEIN);
    /* Die längsten Angaben, die vorkommen. */
    await seite.evaluate(() => [...document.querySelectorAll(".bewertung-wann")].forEach((s, i) => { s.textContent = ["in 10 Karten", "in 16 Karten", "heute noch", "11 Monate"][i]; }));
    const zuBreit = await seite.evaluate(() => [...document.querySelectorAll(".bewertung button")].flatMap((b) => {
      const platz = b.getBoundingClientRect();
      return [...b.querySelectorAll("span")].filter((s) => { const r = document.createRange(); r.selectNodeContents(s); const t = r.getBoundingClientRect();
        return t.left < platz.left + 1 || t.right > platz.right - 1 || t.height > 30; }).map((s) => s.textContent);
    }));
    await seite.setViewportSize(vorher);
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

  await schritt("Am Ende der Runde steht unter jeder Linie, wann die Karte kommt", async () => {
    await rundeStellen(w, "punkte", "fehler");
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS + " .einschaetzung").waitFor();
    for (let i = 0; i < 2; i += 1) { await aufdecken(GROSS); await seite.locator(GROSS + " .bewertung button").nth(2).click(); await warte(300); }
    await seite.locator(".fall-linie span").first().waitFor();
    const unter = (await seite.locator(".fall-linie span").allInnerTexts()).map((t) => t.replace(/\s/g, " "));
    soll(unter.length === 2 && /^\d+ (Tage|Min\.)$/.test(unter[0]) && unter[1] === "10 Min.", unter.join(", "));
    await knopf("Fertig").click();
  });
}
