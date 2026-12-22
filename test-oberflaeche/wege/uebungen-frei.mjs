/* Test, Zuordnen, Meteor, Thema, Aufgaben: einmal von Anfang bis Ende. */
export const lage = { bestand: { schwierig: true, einstellungen: { tippSchutz: "aus" } } };

export async function pruefen({ seite, schritt, soll, warte, gehe }) {
  const los = (name) => seite.locator(".ueben-unten button").filter({ hasText: name }).click();
  const beiEnde = (text) => seite.locator(".ueben-ende h1", { hasText: text }).waitFor({ timeout: 6000 });

  await schritt("Test: abgeben und ansehen, was stimmt", async () => {
    await gehe("/stapel/s0_0/test");
    await los("Aufgaben beginnen");
    await seite.locator(".test-paar button").first().click();
    await seite.locator(".dialog .blatt-zeilen button").first().click();
    await seite.locator(".test-aufgabe .auswahl .auswahl-zeile").last().click();
    await seite.locator(".ueben-unten button").click();
    await seite.getByRole("heading", { name: /Prozent$/ }).waitFor();
    soll(await seite.locator(".test-aufgabe").count() > 5, "die Aufgaben sind nach dem Abgeben weg");
  });
  await schritt("Zuordnen: alle Paare finden", async () => {
    await gehe("/stapel/s0_0/zuordnen");
    await los("Los");
    await seite.evaluate(async () => {
      const pause = (t) => new Promise((r) => setTimeout(r, t));
      const alle = [...document.querySelectorAll(".plaettchen")];
      for (let i = 0; i < alle.length; i += 1) {
        for (let j = i + 1; j < alle.length && !alle[i].disabled; j += 1) {
          if (alle[j].disabled) continue;
          alle[i].click(); await pause(20); alle[j].click(); await pause(20);
          if (alle[i].isConnected && !alle[i].disabled) await pause(400);
        }
      }
    });
    await seite.locator(".ueben-ende h1").waitFor({ timeout: 4000 });
  });
  await schritt("Meteor: ein Begriff sinkt, die Antwort wird gelesen", async () => {
    await gehe("/stapel/s0_0/meteor");
    await los("Loslegen");
    await seite.locator(".meteor-lot").first().waitFor({ timeout: 4000 });
    const lage = () => seite.locator(".meteor-lot").first().evaluate((e) => e.getBoundingClientRect().top);
    const oben = await lage();
    await warte(500);
    soll(await lage() > oben + 5, "der Begriff sinkt nicht");
    await seite.keyboard.type("daneben");
    await seite.keyboard.press("Enter");
    soll(await seite.locator(".abruf-feld .feld").inputValue() === "", "das Feld leert sich nicht");
  });
  await schritt("Thema: schreiben, abhaken, Ergebnis", async () => {
    await gehe("/stapel/s0_0/thema");
    await seite.locator(".ueben-seite textarea").fill("Alles, was ich weiß");
    await los("Kernpunkte zeigen");
    await seite.locator(".kernpunkte button").first().click();
    await los("gewusst");
    await beiEnde("1 von 4.");
  });
  await schritt("Aufgaben: bearbeiten, vergleichen, Punkte", async () => {
    await gehe("/stapel/hart/aufgaben");
    await seite.locator(".ueben-start .listenzeile").first().click();
    soll(/^(30:00|29:5)/.test(await seite.locator(".aufgabe-uhr").textContent()), "die Uhr läuft nicht von dreißig Minuten herunter");
    await los("Fertig, vergleichen");
    await seite.locator(".kernpunkte button").first().click();
    await los("4 von 10 Punkten");
    await beiEnde("4 von 10.");
  });
}
