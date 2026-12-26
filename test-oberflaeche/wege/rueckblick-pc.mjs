/* Fortschritt und Einschätzung am PC: das Wichtigste groß, der Rest im Blatt (Regel 292). */
import { einspielen } from "../hilfen.mjs";
export const lage = { pc: true };

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, neuLaden }) {
  const kachel = (name) => seite.locator(".rueck-kachel").filter({ has: seite.locator("strong", { hasText: name }) });
  const blatt = seite.locator(".dialog").last();
  await schritt("Fortschritt: groß stehen nur Lernzeit und „Was sitzt“, beides ohne Rollen zu sehen", async () => {
    await einspielen(seite, { sessions: [{ id: "zr1", setId: null, subjectId: null, modus: "fragen", zeit: Date.now() - 86400000, updatedAt: 1, richtig: 4, gesamt: 5, dauer: 33600 }] });
    await neuLaden();
    await gehe("/statistik", 900);
    soll(await seite.locator(".rueck-pc section").count() === 2, "Abschnitte: " + await seite.locator(".rueck-pc section").count());
    for (const wahl of [".rueck-stand", ".tiefen"]) { const b = await seite.locator(wahl).boundingBox(); soll(b.y + b.height <= 900, wahl + " endet bei " + (b.y + b.height)); }
  });
  await schritt("Jede Kachel öffnet ihren Abschnitt, Esc schließt ihn; ihr Wert steht auch darin", async () => {
    for (const [name, wahl] of [["In Folge", ".linienfeld.tage"], ["Zeit je Fach", ".zeit-fach"], ["Stapel", ".stapel-zeile"]]) {
      const wert = await kachel(name).locator(".rueck-wert").innerText();
      await kachel(name).click(); await blatt.locator(wahl).first().waitFor(); await warte(300);
      if (name === "In Folge") soll((await blatt.locator(".rueck-zahl").innerText()) === wert, "im Blatt steht eine andere Reihe als " + wert);
      if (name === "Stapel") soll(await blatt.locator(wahl).count() === Number(wert.split(" von ")[1]), "nicht alle Stapel im Blatt");
      await seite.keyboard.press("Escape"); await warte(400);
      soll(!await seite.locator(".dialog").count(), name + ": Esc schließt nicht");
    }
    await seite.locator(".rueck-zeilen .listenzeile").filter({ hasText: "Zuletzt geübt" }).click();
    await blatt.locator(".listenzeile").first().waitFor(); await seite.keyboard.press("Escape"); await warte(400);
  });
  await schritt("Aus dem Blatt in einen Stapel und zurück: Kein Blatt liegt mehr davor", async () => {
    await kachel("Stapel").click(); await blatt.locator(".stapel-zeile").first().click(); await warte(900);
    soll((await weg()).startsWith("/stapel/") && !await seite.locator(".dialog").count(), "Weg: " + await weg());
    await gehe("/statistik", 900);
    soll(!await seite.locator(".dialog").count(), "das Blatt ging wieder auf");
  });
  await schritt("Einschätzung: dieselbe Zahl wie auf der Kachel, der Satz nennt das oberste Fach oder keines", async () => {
    const wert = await kachel("Einschätzung").locator(".rueck-wert").innerText();
    await kachel("Einschätzung").click(); await warte(900);
    soll(await weg() === "/kalibrierung" && (await seite.locator(".rueck-pc > .neben").first().innerText()).includes(wert), "nicht " + wert);
    const satz = seite.locator(".rueck-satz"), fach = seite.locator(".gefuehl-fach");
    soll(await fach.count() > 1, "keine Fächer");
    if (await satz.locator("b").count()) soll((await satz.locator("b").innerText()) === (await fach.first().locator(".gefuehl-name").innerText()).trim(), "ein anderes Fach");
    const dicken = new Set(await seite.locator(".gefuehl-balken").evaluateAll((l) => l.map((e) => e.offsetHeight)));
    soll(dicken.size === 1, "die Balken sind verschieden dick");
    for (const t of await fach.allInnerTexts()) {
      const [, p, falsch, von] = /(\d+) %\s+(\d+) von (\d+) falsch/.exec(t.replace(/\n/g, " ")) || [];
      soll(Math.round(100 * (1 - falsch / von)) === Number(p), t);
    }
    const hoehen = await seite.locator(".rueck-paar .faeden").evaluateAll((l) => l.map((x) => Math.round(x.getBoundingClientRect().top)));
    soll(hoehen.length === 2 && hoehen[0] === hoehen[1], "die Linien beginnen verschieden hoch: " + hoehen);
    await fach.first().click(); await warte(600); soll((await weg()).startsWith("/fach/"), "führt nicht ins Fach");
  });
}
