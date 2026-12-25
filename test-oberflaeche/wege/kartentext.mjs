/* Wie Kartentext dasteht: kurz mittig, lang linksbündig, Aufzählungen als Liste zum Abhaken (core/kernpunkte.js). */
import * as model from "../../src/core/model.js";
import { mitEigenen, rundeStellen } from "./abrufen-gross.mjs";

const KARTEN = {
  kohle: ["Was entsteht beim Verbrennen?", "Kohlendioxid und Wasser"],
  reich: ["Warum endet 1806 das Reich?", "Grund sind die Kriege Napoleons und der Druck auf die Fürsten: Viele schließen sich dem Rheinbund an, und der Kaiser legt die Krone nieder."],
  striche: ["Welche Eigenschaften hat Regenwasser?", "Im Labor zeigt sich:\n- Salzarm\n- Leicht sauer\nDarum taugt es für Bügeleisen."],
  zeilen: ["Welche Eigenschaften hat Trinkwasser?", "Salzarm\nLeitfähigkeit bis 2500 µS\nKeimfrei"],
  frage: ["In welcher Reihenfolge führt man eine Kurvendiskussion durch, wenn die Funktion von einem Parameter abhängt, und warum gerade so?", "Erst die Definitionsmenge, dann alles Weitere."],
  hinweis: ["Wie heißt die Hauptstadt von Australien?", "Canberra", { hint: "Nicht die größte Stadt." }],
};

export const lage = { roh: () => {
  const b = mitEigenen();
  Object.entries(KARTEN).forEach(([id, [term, definition, mehr]], i) => b.cards.push({ ...model.neueKarte("gk", term, definition, 20 + i), id: "gk_" + id, ...mehr }));
  const fach = b.sets.find((s) => s.id === "gk").subjectId;
  b.sets.push({ ...model.neuerStapel("Australien und seine Tiere, Wüsten, Städte und Küsten im Überblick"), id: "gk2", subjectId: fach });
  b.cards.push({ ...model.neueKarte("gk2", "Wo lebt der Koala?", "In Australien", 40), id: "gk_koala" }, { ...model.neueKarte("gk2", "Wie heißt das Beuteltier mit den langen Beinen?", "Känguru", 41), id: "gk_sprung" },
    { ...model.neueKarte("gk2", "Osmose", "Wasser wandert durch eine Membran zur höheren Konzentration", 42), id: "gk_osmose" });
  return b;
} };

const KLEIN = ".tagesfrage", GROSS = ".abrufen";

export async function pruefen(w) {
  const { seite, schritt, soll, warte, schutzVorbei, ausDb, gehe } = w;
  const aufdecken = async (karte) => {
    await rundeStellen(w, karte, "kurz");
    await gehe("/abrufen/alle", 1200);
    await seite.locator(GROSS + " .einschaetzung button").nth(1).click();
    await seite.locator(GROSS + " .bewertung").waitFor(); await schutzVorbei();
  };
  const satz = () => seite.locator(GROSS + " .abruf-loesung .passend-text").evaluate((t) => {
    const r = t.getBoundingClientRect(), s = getComputedStyle(t);
    return { ausrichtung: s.textAlign, groesse: Number(t.style.getPropertyValue("--g")), schief: Math.abs(r.left + r.width / 2 - window.innerWidth / 2) };
  });

  await schritt("Kurze Antwort groß und mittig, lange links und kleiner, der Block bleibt in der Mitte", async () => {
    await aufdecken("kohle");
    const kurz = await satz();
    soll(kurz.ausrichtung === "center" && kurz.groesse === 30, "kurz: " + JSON.stringify(kurz));
    await aufdecken("reich");
    const lang = await satz();
    soll(["left", "start"].includes(lang.ausrichtung) && lang.groesse < 30 && lang.schief < 3, "lang: " + JSON.stringify(lang));
  });

  await schritt("Lange Antwort: Beim Aufdecken springt nichts von der Mitte nach links", async () => {
    await rundeStellen(w, "reich", "kurz");
    await gehe("/abrufen/alle", 1200);
    await seite.evaluate(() => { window.gesehen = new Set(); const schau = () => { const t = document.querySelector(".abrufen .abruf-loesung .passend-text");
      if (t) window.gesehen.add(getComputedStyle(t).textAlign + t.style.getPropertyValue("--g")); requestAnimationFrame(schau); }; schau(); });
    await seite.locator(GROSS + " .einschaetzung button").nth(1).click(); await warte(900);
    const gesehen = await seite.evaluate(() => [...window.gesehen]);
    soll(gesehen.length === 1, gesehen.join(", "));
  });

  await schritt("Striche werden Punkte zum Abhaken, der Text davor und danach bleibt an seinem Platz", async () => {
    await aufdecken("striche");
    const steht = await seite.locator(GROSS + " .abruf-loesung .passend-text").evaluate((t) => [...t.children].map((x) => x.innerText.trim()).filter(Boolean));
    soll(steht.length === 3 && steht[0] === "Im Labor zeigt sich:" && /^Salzarm\s+Leicht sauer$/.test(steht[1]) && steht[2].startsWith("Darum"), JSON.stringify(steht));
  });

  await schritt("Kurze Zeilen abgehakt: Leicht geht, und genau das wird gespeichert, der Kartentext bleibt", async () => {
    await aufdecken("zeilen");
    const punkte = seite.locator(GROSS + " .kernpunkte button"), leicht = seite.locator(GROSS + " .bewertung button").nth(3);
    soll((await punkte.count()) === 3 && (await leicht.getAttribute("aria-disabled")) === "true", "Punkte: " + await punkte.count());
    for (let i = 0; i < 3; i += 1) await punkte.nth(i).click();
    await leicht.click(); await warte(500);
    const r = (await ausDb("reviews")).find((x) => x.cardId === "gk_zeilen");
    soll(r?.bewertung === 4 && r.kernpunkte?.anzahl === 3 && r.kernpunkte.abgehakt === 3, JSON.stringify(r));
    soll((await ausDb("cards")).find((k) => k.id === "gk_zeilen").definition === KARTEN.zeilen[1], "der Kartentext wurde verändert");
  });

  await schritt("Hinweis: auf der Startseite und groß vor dem Aufdecken, danach nirgends, und die Frage rückt dabei nicht", async () => {
    await rundeStellen(w, "hinweis", "kurz");
    const lageDerFrage = async () => Math.round((await seite.locator(KLEIN + " .tagesfrage-frage .frage").boundingBox()).y);
    const steht = await lageDerFrage(), zeigen = seite.locator(KLEIN).getByRole("button", { name: "Hinweis zeigen" });
    soll(!(await zeigen.count()), "der Hinweis steht sofort da");
    await zeigen.waitFor({ timeout: 13000 });
    soll((await lageDerFrage()) === steht, "die Frage rückt");
    await zeigen.click();
    await seite.locator(KLEIN).getByText("Nicht die größte Stadt.").waitFor();
    soll((await lageDerFrage()) === steht, "die Frage rückt mit dem Hinweis");
    await seite.locator(".tagesfrage-frage").click();
    await seite.locator(GROSS).getByText("Nicht die größte Stadt.").waitFor({ timeout: 13000 });
    await seite.locator(GROSS + " .einschaetzung button").nth(1).click();
    await seite.locator(GROSS + " .bewertung").waitFor(); await schutzVorbei();
    soll(!(await seite.locator(GROSS).getByText("Nicht die größte Stadt.").count()), "der Hinweis steht unter der Lösung");
    soll((await seite.locator(GROSS + " .bewertung button").nth(3).getAttribute("aria-disabled")) === "true", "„Leicht“ geht trotz Hinweis");
    await seite.locator(GROSS + " .bewertung button").nth(2).click(); await warte(500);
    soll((await ausDb("reviews")).some((r) => r.cardId === "gk_hinweis" && r.mitHinweis), "nicht als „mit Hinweis“ gespeichert");
  });

  await schritt("Fach und Stapel über der Frage: gekürzt in einer Zeile, ohne Verrat, nach dem Aufdecken weg, in einer Runde aus einem Stapel gar nicht", async () => {
    const steht = (wo) => seite.locator(wo + " .herkunft").evaluateAll((alle) => alle.map((x) => { const t = x.querySelector(".eine-zeile"), r = x.getBoundingClientRect();
      return { text: t.textContent, punkt: Boolean(x.querySelector(".fach-punkt")), hoch: r.height, passt: r.left >= 0 && r.right <= window.innerWidth, gekuerzt: t.scrollWidth > t.clientWidth }; })[0] || null);
    const von = (await ausDb("sets")).find((x) => x.id === "gk2").subjectId, fach = (await ausDb("subjects")).find((f) => f.id === von).name;
    await rundeStellen(w, "sprung", "koala", "kohle");
    for (const [wo, weg] of [[KLEIN, null], [GROSS, "/abrufen/alle"]]) {
      if (weg) await gehe(weg, 1200);
      const h = await steht(wo);
      soll(h && h.text.startsWith("Australien und seine Tiere") && h.punkt && h.gekuerzt && h.passt && h.hoch < 26, wo + ": " + JSON.stringify(h));
    }
    await seite.locator(GROSS + " .einschaetzung button").nth(1).click();
    await seite.locator(GROSS + " .bewertung").waitFor(); await schutzVorbei();
    soll(!(await steht(GROSS)), "steht noch über der Lösung");
    await rundeStellen(w, "koala", "kohle");
    soll((await steht(KLEIN))?.text === fach, "verrät die Lösung: " + JSON.stringify(await steht(KLEIN)));
    await rundeStellen(w, "kohle", "kurz");
    soll((await steht(KLEIN))?.text === "Groß und klein", "Startseite, ein Stapel: " + JSON.stringify(await steht(KLEIN)));
    await gehe("/abrufen/alle", 1200);
    soll(!(await steht(GROSS)), "eine Runde aus nur einem Stapel nennt ihn: " + JSON.stringify(await steht(GROSS)));
  });

  await schritt("Bearbeiten: Fehlt die Frage, steht es blass unter dem Feld, und mit der Frage verschwindet es", async () => {
    await gehe("/stapel/gk2/bearbeiten/gk_osmose", 1200);
    const feld = seite.locator('textarea[data-karte="gk_osmose"][data-seite="vorn"]'), hinweis = seite.getByText("Was genau sollst du dazu wissen?");
    await feld.click();
    await hinweis.waitFor();
    soll((await hinweis.count()) === 1, "steht unter mehr als einer Karte");
    await feld.fill("Was passiert bei der Osmose?"); await warte(200);
    soll(!(await hinweis.count()), "steht noch unter der Frage");
    await gehe("/stapel/gk2", 800);
    soll((await ausDb("cards")).find((k) => k.id === "gk_osmose").term === "Was passiert bei der Osmose?", "nicht gespeichert");
  });

  await schritt("Sehr lange Frage: Beim Aufdecken bleibt nichts hängen", async () => {
    await rundeStellen(w, "frage", "kurz");
    for (const weg of [null, "/abrufen/alle"]) {
      if (weg) { await rundeStellen(w, "frage", "kurz"); await gehe(weg, 1200); }
      await seite.locator((weg ? GROSS : KLEIN) + " .einschaetzung button").nth(1).click();
      await seite.locator((weg ? GROSS : KLEIN) + " .bewertung").waitFor();
      soll((await seite.evaluate(() => 1)) === 1, "die Seite antwortet nicht");
    }
  });
}
