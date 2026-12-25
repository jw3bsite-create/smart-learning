/* Schneller als 1,5 Sekunden bewertet: Es zählt nicht, die App sagt es, und wer es wirklich wusste, zählt es doch. */
import { mitEigenen, rundeStellen, KARTEN } from "./abrufen-gross.mjs";
import { rundeSchnappschuss, rundenOrt } from "../../src/core/runde.js";
import { nachrechnen } from "../../src/core/lernstand.js";

export const lage = { roh: mitEigenen };

const KLEIN = ".tagesfrage", GROSS = ".abrufen", MELDUNG = ".abruf-meldung:not(.weg)";

export async function pruefen(w) {
  const { seite, schritt, soll, warte, schutzVorbei, knopf, text, ausDb } = w;
  /* Einschätzen und bewerten in einem Zug, wie mit 2 und 3 am PC: Klicks hielte der Tippschutz auf. */
  const schnell = async (wo) => {
    await seite.locator(wo + " .einschaetzung").waitFor();
    await seite.keyboard.press("2");
    await seite.locator(wo + " .bewertung").waitFor();
    await seite.keyboard.press("3");
  };
  const gelassen = async (wo) => {
    await warte(1100); await seite.locator(wo + " .einschaetzung button").nth(1).click();
    await seite.locator(wo + " .bewertung").waitFor(); await schutzVorbei();
    await seite.locator(wo + " .bewertung button").nth(2).click();
  };
  const antworten = async (id) => { await warte(400); return (await ausDb("reviews")).filter((r) => r.cardId === "gk_" + id && r.modus === "abrufen" && r.zeit > seit); };
  const stand = async (id) => (await ausDb("cardstates")).find((z) => z.id === "gk_" + id + ":td") || { reps: 0 };
  let seit = 0;
  const stellen = async (...karten) => { await rundeStellen(w, ...karten); seit = Date.now(); };
  const frage = (wo) => text(wo + (wo === KLEIN ? " .tagesfrage-frage .frage" : " .abruf-frage .frage"));
  const lage = (wo) => seite.evaluate((x) => [x + " .antwortpille", x + " .passend-text"].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return Math.round(b.y) + "+" + Math.round(b.height); }).join(" | "), wo);

  /* Sonst steht nach fünf Antworten „Genug für heute“ statt der nächsten Karte. */
  await seite.evaluate(() => localStorage.setItem("kk:abrufGroesse", '"frei"'));

  await schritt("Rundenende: „nicht gezählt“ an der Linie, „Diese Runde“ zählt sie doch", async () => {
    await stellen("fehler", "punkte");
    await warte(400); await seite.locator(".tagesfrage-frage").click();
    await gelassen(GROSS);
    await schnell(GROSS);
    await seite.locator(".tauch-welt text").first().waitFor();
    const unter = async () => (await seite.locator(".tauch-welt text").allTextContents()).map((t) => t.replace(/\s/g, " ")).join(", ");
    soll(/^10 Min\., nicht gezählt$/.test(await unter()), await unter());
    await knopf("Diese Runde ansehen").click();
    const zeile = seite.locator(".runden-zeile").nth(1);
    soll(/Zu schnell, zählt nicht/.test(await zeile.innerText()), await zeile.innerText());
    await zeile.locator(".listenzeile").click();
    await zeile.getByRole("button", { name: "Doch zählen" }).click(); await warte(400);
    soll(!/schnell/.test(await zeile.innerText()) && (await antworten("punkte"))[0].flag === "normal", await zeile.innerText());
    await knopf("Schließen").click(); await warte(300);
    soll(/^10 Min\., 10 Min\.$/.test(await unter()), "danach: " + await unter());
    await knopf(/^(Fertig|Aufhören)$/).click();
  });

  await schritt("In einer anderen Runde kam die Karte inzwischen wieder und war falsch: Doch gezählt oder umbewertet bleibt dieser Fehler im Plan", async () => {
    await stellen("kurz", "bild", "punkte");
    await schnell(KLEIN); await warte(400);
    await gelassen(KLEIN); await warte(400);
    const fachId = (await ausDb("sets")).find((s) => s.id === "gk").subjectId, ort = rundenOrt({ fachId });
    const staende = await ausDb("cardstates"), zustand = (k) => staende.find((z) => z.id === "gk_" + k + ":td");
    const andere = rundeSchnappschuss({ id: "rfach", ...ort, titel: "Fach", phase: "tippen", sitzung: { aufgaben: ["kurz", "bild", "lang"].map((k) => ({ schluessel: "gk_" + k + ":td", zustand: zustand(k) })) } });
    await seite.evaluate((r) => localStorage.setItem("kk:abrufRunden", JSON.stringify([r, ...JSON.parse(localStorage.getItem("kk:abrufRunden"))])), andere);
    await w.gehe(ort.weg);
    for (const id of ["kurz", "bild"]) {
      soll((await frage(GROSS)) === KARTEN[id][0], "in der anderen Runde: " + await frage(GROSS));
      await warte(1100); await seite.locator(GROSS + " .einschaetzung button").nth(1).click();
      await seite.locator(GROSS + " .bewertung").waitFor(); await schutzVorbei();
      await seite.locator(GROSS + " .bewertung button").nth(0).click(); await warte(400);
    }
    await knopf("Runde verlassen").click(); await seite.locator(KLEIN + " .einschaetzung").waitFor(); await schutzVorbei();
    await seite.locator(".tagesfrage-frage").click(); await gelassen(GROSS);
    await knopf("Diese Runde ansehen").click();
    const zeile = (n) => seite.locator(".runden-zeile").nth(n);
    await zeile(0).locator(".listenzeile").click();
    await zeile(0).getByRole("button", { name: "Doch zählen" }).click(); await warte(400);
    await zeile(1).locator(".listenzeile").click(); await schutzVorbei();
    await zeile(1).getByRole("button", { name: "Schwer" }).click(); await warte(400);
    for (const [id, noten] of [["kurz", "3,1"], ["bild", "2,1"]]) {
      const alle = (await ausDb("reviews")).filter((r) => r.cardId === "gk_" + id).sort((a, b) => a.zeit - b.zeit), z = await stand(id);
      soll(alle.map((r) => r.bewertung).join() === noten && alle.every((r) => r.flag === "normal"), id + ": " + JSON.stringify(alle.map((r) => [r.flag, r.bewertung])));
      const richtig = nachrechnen({ stand: { ...z, reps: 0 }, antworten: alle });
      soll(z.reps === 2 && z.last_review === alle[1].zeit && z.stability === richtig.stability && z.due === richtig.due, id + ": " + JSON.stringify([z.reps, z.stability, z.due - alle[1].zeit]) + " statt " + JSON.stringify([richtig.reps, richtig.stability, richtig.due - alle[1].zeit]));
    }
    await knopf("Schließen").click(); await knopf(/^(Fertig|Aufhören)$/).click();
  });

  for (const [wo, name] of [[KLEIN, "Startseite"], [GROSS, "Groß"]]) {
    await schritt(name + ": zu schnell steht da, „Doch zählen“ holt es nach, Rückgängig geht vorher und danach, nichts springt", async () => {
      await stellen("kurz", "bild", "lang", "punkte");
      if (wo === GROSS) { await warte(400); await seite.locator(".tagesfrage-frage").click(); await seite.locator(GROSS + " .einschaetzung").waitFor(); }
      await gelassen(wo);
      await seite.locator(wo + " .einschaetzung").waitFor();
      soll(!/schnell/.test(await text(wo + " " + MELDUNG)), "gelassen beantwortet und doch zu schnell: " + await text(wo + " " + MELDUNG));

      const { reps } = await stand("bild"), langVor = await stand("lang");
      await schnell(wo);
      await seite.locator(wo + " " + MELDUNG).getByText("Zu schnell, zählt nicht").waitFor({ timeout: 1000 });
      const [r] = await antworten("bild");
      soll(r?.flag === "implausible" && (await stand("bild")).reps === reps, "verbucht: " + JSON.stringify(r));

      await seite.locator(wo).getByRole("button", { name: "Rückgängig" }).click();
      await seite.locator(wo + " .bewertung").waitFor();
      soll((await frage(wo)) === KARTEN.bild[0] && !(await antworten("bild")).length, "Rückgängig: " + await frage(wo));
      await schutzVorbei(); await warte(1200);
      await seite.locator(wo + " .bewertung button").nth(2).click();
      await seite.locator(wo + " .einschaetzung").waitFor();
      soll(/^Gut/.test(await text(wo + " " + MELDUNG)) && (await antworten("bild"))[0]?.flag === "normal", "nach dem Zurücknehmen in Ruhe bewertet und doch nicht gezählt");

      await schnell(wo);
      await seite.locator(wo + " " + MELDUNG).getByText("Zu schnell, zählt nicht").waitFor({ timeout: 1000 });
      await warte(500);
      const [davor] = await antworten("lang"), steht = await lage(wo);
      await seite.locator(wo).getByRole("button", { name: "Doch zählen" }).click();
      await warte(300);
      soll(/^Gut/.test(await text(wo + " " + MELDUNG)) && (await lage(wo)) === steht, "danach: " + await text(wo + " " + MELDUNG) + ", davor " + steht + ", danach " + await lage(wo));
      const danach = await antworten("lang"), z = await stand("lang");
      soll(danach.length === 1 && danach[0].flag === "normal" && danach[0].zeit === davor.zeit && z.reps === langVor.reps + 1 && z.last_review === davor.zeit, JSON.stringify([danach, z]));
      await warte(5200);
      soll(!(await seite.locator(wo + " " + MELDUNG).count()) && (await lage(wo)) === steht, "ohne die Meldung rückt der Platz: " + steht + ", danach " + await lage(wo));

      await seite.keyboard.press("2"); await seite.locator(wo + " .bewertung").waitFor(); await schutzVorbei();
      if (wo === GROSS) await knopf("Runde verlassen").click();
    });
  }

  await schritt("Doppeltipp auf „Doch zählen“: Der zweite trifft „Rückgängig“ und nimmt nichts zurück", async () => {
    for (const [wo, id] of [[KLEIN, "fehler"], [GROSS, "lang"]]) {
      await stellen(id, "bild", "punkte");
      if (wo === GROSS) { await seite.locator(".tagesfrage-frage").click(); await seite.locator(GROSS + " .einschaetzung").waitFor(); }
      await schnell(wo); await warte(400);
      const b = await seite.locator(wo).getByRole("button", { name: "Doch zählen" }).boundingBox(), hier = [b.x + b.width * 0.2, b.y + b.height / 2];
      await seite.mouse.click(...hier); await warte(60); await seite.mouse.click(...hier);
      await warte(500);
      const da = await antworten(id);
      soll((await frage(wo)) !== KARTEN[id][0] && da.length === 1 && da[0].flag === "normal", wo + " steht wieder: " + await frage(wo) + ", " + JSON.stringify(da));
    }
    await knopf("Runde verlassen").click();
  });

  await schritt("Doch gezählt lässt sich auch noch zurücknehmen", async () => {
    await stellen("fehler", "lang", "punkte");
    const { reps, due } = await stand("fehler");
    await schnell(KLEIN);
    await seite.locator(KLEIN).getByRole("button", { name: "Doch zählen" }).click(); await schutzVorbei();
    await seite.locator(KLEIN).getByRole("button", { name: "Rückgängig" }).click();
    await seite.locator(KLEIN + " .bewertung").waitFor();
    soll((await frage(KLEIN)) === KARTEN.fehler[0] && !(await antworten("fehler")).length && (await stand("fehler")).reps === reps && (await stand("fehler")).due === due, JSON.stringify([await antworten("fehler"), await stand("fehler")]));
  });

  await schritt("Letzte Karte der Runde zu schnell: Über der nächsten Runde steht es noch, „Doch zählen“ und Rückgängig gelten der von eben", async () => {
    await stellen("kurz");
    const { reps } = await stand("kurz");
    await schnell(KLEIN);
    await seite.locator(KLEIN + " .einschaetzung").waitFor(); await warte(600);
    const naechste = await frage(KLEIN);
    soll(naechste !== KARTEN.kurz[0] && /Zu schnell, zählt nicht/.test(await text(KLEIN + " " + MELDUNG)), "über „" + naechste + "“ steht: " + await seite.locator(KLEIN + " " + MELDUNG).allInnerTexts());
    await seite.locator(KLEIN).getByRole("button", { name: "Doch zählen" }).click(); await warte(400);
    soll((await antworten("kurz"))[0].flag === "normal" && (await stand("kurz")).reps === reps + 1 && (await frage(KLEIN)) === naechste, JSON.stringify(await antworten("kurz")));
    await schutzVorbei();
    await seite.locator(KLEIN).getByRole("button", { name: "Rückgängig" }).click();
    await seite.locator(KLEIN + " .bewertung").waitFor();
    soll((await frage(KLEIN)) === KARTEN.kurz[0] && !(await antworten("kurz")).length, "zurück bei: " + await frage(KLEIN));
    await warte(400);
    const runden = () => seite.evaluate(() => JSON.parse(localStorage.getItem("kk:abrufRunden")).filter((r) => r.id !== "rfach").map((r) => [r.id, r.stelle, r.ergebnisse.length].join()).join(" "));
    soll((await runden()) === "rtest,0,0", "gemerkt: " + await runden());
    await schutzVorbei(); await seite.locator(KLEIN + " .bewertung button").nth(2).click(); await warte(600);
    soll((await frage(KLEIN)) !== KARTEN.kurz[0] && /^Gut/.test(await text(KLEIN + " " + MELDUNG)) && (await antworten("kurz")).length === 1, "danach: " + await frage(KLEIN));
    const sitzungen = (await ausDb("sessions")).filter((x) => x.zeit > seit);
    soll(sitzungen.length === 1 && sitzungen[0].gesamt === 1, "Sitzungen: " + JSON.stringify(sitzungen));
  });

  await schritt("Neu geladen mitten in der Lösung: Die Zeit davor zählt mit", async () => {
    await stellen("kurz", "lang");
    await warte(1600);
    await seite.locator(KLEIN + " .einschaetzung button").nth(1).click();
    await seite.locator(KLEIN + " .bewertung").waitFor();
    await seite.reload();
    await seite.locator(KLEIN + " .bewertung").waitFor();
    await seite.keyboard.press("3");
    await seite.locator(KLEIN + " .einschaetzung").waitFor();
    const [r] = (await antworten("kurz")).sort((a, b) => b.zeit - a.zeit);
    soll(r.flag === "normal" && r.antwortzeit > 1600, JSON.stringify(r));
  });

  await schritt("Groß bewertet und sofort geschlossen: Die Runde weiß trotzdem, was verbucht ist", async () => {
    await stellen("bild", "lang");
    await warte(400); await seite.locator(".tagesfrage-frage").click(); await warte(1100);
    await seite.locator(GROSS + " .einschaetzung button").nth(1).click();
    await seite.locator(GROSS + " .bewertung").waitFor(); await schutzVorbei();
    await seite.evaluate(async () => {
      /* Ein langsames Gerät: Eine halbe Sekunde lang kommt nichts anderes an die Antworten. */
      const db = await new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => f(q.result); });
      const ablage = db.transaction("reviews", "readwrite").objectStore("reviews"), bis = Date.now() + 500;
      const halten = () => { ablage.count().onsuccess = () => { if (Date.now() < bis) halten(); else db.close(); }; };
      halten();
      document.querySelectorAll(".abrufen .bewertung button")[2].click();
      await Promise.resolve();
      document.querySelector('.abrufen [aria-label="Runde verlassen"]').click();
    });
    await seite.locator(KLEIN + " .einschaetzung").waitFor(); await warte(800);
    const e = await seite.evaluate(() => JSON.parse(localStorage.getItem("kk:abrufRunden"))[0].ergebnisse.map((x) => Boolean(x.verbucht)));
    soll(e.length === 1 && e[0], "ohne Vermerk: " + JSON.stringify(e));
  });
}
