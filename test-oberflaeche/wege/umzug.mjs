/* Der Umzug zwischen zwei Adressen (Regel 314): zwei Server sind für den Browser zwei getrennte Speicher. */
import { readFile } from "node:fs/promises";
import { starteCloud } from "../../test/hilfen/cloud-nachbau.mjs";
import { probebestand } from "../../werkzeug/probe/bestand.js";
import { cloudAnschliessen, oeffnen, server, CLOUD_ADRESSE, CLOUD_SCHLUESSEL } from "../hilfen.mjs";
export const lage = { pc: true };

const ABLAGEN = ["subjects", "folders", "sets", "cards", "cardstates", "reviews", "noten", "lernzeit", "sessions", "media"];
const zaehle = (seite) => seite.evaluate((namen) => new Promise((gut) => {
  const q = indexedDB.open("karteikasten");
  q.onsuccess = async () => {
    const t = q.result.transaction(namen), lies = (a) => new Promise((g) => { const r = t.objectStore(a).getAll(); r.onsuccess = () => g(r.result.filter((x) => !x.deleted).length); });
    const z = {}; for (const a of namen) z[a] = await lies(a);
    q.result.close(); gut(z);
  };
}), ABLAGEN);
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export async function pruefen({ seite, kontext, schritt, soll, warte, adresse, neuLaden }) {
  const neu = await server(), blatt = seite.locator(".dialog");
  const umziehen = async (knopf = "Mit allen Stapeln umziehen") => {
    const [fenster] = await Promise.all([kontext.waitForEvent("page"), blatt.getByRole("button", { name: knopf }).click()]);
    fenster.setDefaultTimeout(20000);
    await fenster.getByRole("heading", { name: "Alles ist angekommen" }).waitFor();
    return fenster;
  };
  let hier = null;
  try {
    await schritt("Ohne den Schalter ist vom Umzug nichts zu sehen", async () => {
      await warte(1300); soll(!(await seite.getByText("umgezogen").count()), "das Blatt steht da");
    });
    await schritt("Mit Schalter kommt das Blatt; „Später“ gilt für heute", async () => {
      await seite.goto(adresse + "?umzugsprobe=" + encodeURIComponent(neu.adresse)); await blatt.getByText("Anchor hat eine neue Adresse").waitFor();
      await blatt.getByRole("button", { name: "Später" }).click(); await neuLaden(); await warte(1000);
      soll(!(await blatt.count()), "fragt am selben Tag noch einmal");
      await seite.evaluate(() => localStorage.setItem("kk:umzugSpaeter", '"gestern"')); await neuLaden(); await blatt.waitFor();
    });
    await schritt("Ein blockiertes Fenster wird gemeldet, und es gibt den Weg mit der Datei", async () => {
      await seite.evaluate(() => { window.echt = window.open; window.open = () => null; });
      await blatt.getByRole("button", { name: "Mit allen Stapeln umziehen" }).click(); await blatt.getByText("nicht geöffnet").waitFor();
      await seite.evaluate(() => { window.open = window.echt; });
      await blatt.getByRole("button", { name: "Lieber mit einer Datei" }).click(); await blatt.getByText("die Datei antippen").waitFor();
      await blatt.getByRole("button", { name: "Später" }).click();
      await seite.evaluate(() => localStorage.setItem("kk:umzugSpaeter", '""')); await neuLaden(); await blatt.waitFor();
    });
    await schritt("Ein Tipp, und alles ist drüben, auch nach dem Neuladen", async () => {
      hier = await zaehle(seite); soll(hier.cards > 5 && hier.reviews > 5, "zu wenig zum Prüfen");
      const f = await umziehen(); soll(!f.url().includes("mitnahme"), "der Zufallswert steht noch in der Adresse");
      const da = await zaehle(f); soll(gleich(da, hier), JSON.stringify(da) + " statt " + JSON.stringify(hier));
      await f.getByRole("button", { name: "Weiterlernen" }).click(); await f.locator(".seitenleiste").waitFor(); await warte(600);
      soll(!(await f.getByText("umgezogen").count()), "die neue Adresse bietet den Umzug an");
      soll(gleich(await zaehle(f), hier), "nach dem Neuladen fehlt etwas"); await f.close();
      await blatt.getByText("Alles ist angekommen").waitFor(); await blatt.getByRole("button", { name: "Fertig" }).click();
    });
    await schritt("Danach steht hier „Du bist umgezogen“, gelöscht ist nichts, und es geht trotzdem weiter", async () => {
      await neuLaden(); await seite.getByRole("heading", { name: "Du bist umgezogen" }).waitFor();
      soll(gleich(await zaehle(seite), hier), "hier fehlt etwas");
      soll(await seite.getByRole("link", { name: "Neue Adresse öffnen" }).getAttribute("href") === neu.adresse, "falscher Link");
      await seite.getByRole("button", { name: "Trotzdem hier öffnen" }).click(); await seite.locator(".seitenleiste").waitFor();
    });
    await schritt("Noch einmal umziehen verdoppelt nichts", async () => {
      await seite.evaluate(() => sessionStorage.clear()); await neuLaden();
      await seite.getByRole("button", { name: "Noch einmal alles mitnehmen" }).click();
      const f = await umziehen(); soll(gleich(await zaehle(f), hier), "verdoppelt oder verloren"); await f.close();
      await blatt.getByRole("button", { name: "Fertig" }).click();
    });
    await schritt("Ohne das alte Fenster nimmt die neue Adresse nichts an", async () => {
      const f = await kontext.newPage();
      await f.goto(neu.adresse + "#mitnahme=" + "a".repeat(32) + "," + encodeURIComponent(new URL(adresse).origin));
      await f.getByRole("heading", { name: "Der Umzug hat nicht geklappt" }).waitFor(); await f.close();
    });
    await schritt("Mit der Datei: sichern, drüben „schon benutzt“, antippen, alles da", async () => {
      await seite.evaluate(() => sessionStorage.clear()); await neuLaden(); await seite.getByRole("button", { name: "Noch einmal alles mitnehmen" }).click();
      await blatt.getByRole("button", { name: "Lieber mit einer Datei" }).click();
      const [datei] = await Promise.all([seite.waitForEvent("download"), blatt.getByRole("button", { name: "Alles sichern" }).click()]);
      const inhalt = await readFile(await datei.path()), dritte = await server(), f = await kontext.newPage();
      try {
        await f.goto(dritte.adresse); await f.evaluate(() => localStorage.setItem("kk:erststart", '{"schritt":"willkommen"}')); await f.reload();
        await f.getByRole("button", { name: "Ich habe ein Konto oder eine Einladung" }).click();
        await f.locator("input[type=file]").setInputFiles({ name: "kaputt.json", mimeType: "application/json", buffer: Buffer.from("{") }); await f.getByRole("alert").waitFor();
        await f.locator("input[type=file]").setInputFiles({ name: "a.json", mimeType: "application/json", buffer: inhalt });
        await f.locator(".seitenleiste").waitFor({ timeout: 15000 }); await warte(500);
        soll(gleich(await zaehle(f), hier), JSON.stringify(await zaehle(f)) + " statt " + JSON.stringify(hier));
      } finally { await f.close(); dritte.schliessen(); }
    });
    await schritt("Mit Konto: erst abgleichen, drüben anmelden, alle Karten da, kein Passwort im Link", async () => {
      const ICH = { id: "ich", email: "ich@example.org" }, cloud = await starteCloud({ konto: ICH }), o = await oeffnen({ adresse, pc: true, bestand: probebestand() }), a = o.seite;
      const anmelden = async (s) => { await s.getByLabel("E-Mail").fill(ICH.email); await s.getByLabel("Passwort", { exact: true }).fill("drei-zufaellige-woerter"); await s.getByRole("button", { name: "Anmelden", exact: true }).first().click(); };
      try {
        await cloudAnschliessen(a, cloud);
        await a.evaluate(() => { location.hash = "/einstellungen/cloud"; });
        await a.getByRole("button", { name: "Projekt eintragen" }).click();
        await a.getByLabel("Adresse (Project URL)").fill(CLOUD_ADRESSE); await a.getByLabel("Öffentlicher Schlüssel").fill(CLOUD_SCHLUESSEL);
        await a.getByRole("button", { name: "Merken", exact: true }).click(); await anmelden(a); await warte(2500);
        await a.goto(adresse + "?umzugsprobe=" + encodeURIComponent(neu.adresse));
        const b = a.locator(".dialog"); await b.getByText("über dein Konto").waitFor();
        /* Ein Abgleich im Hintergrund kann dem Tipp zuvorkommen. */
        const weiter = b.getByRole("button", { name: "Neue Adresse öffnen" });
        await b.getByRole("button", { name: "Abgleichen", exact: true }).click({ timeout: 4000 }).catch(() => {});
        await weiter.waitFor({ timeout: 15000 });
        await o.kontext.route(CLOUD_ADRESSE + "/**", async (w) => { const r = await w.fetch({ url: w.request().url().replace(CLOUD_ADRESSE, "http://127.0.0.1:" + cloud.port) }); await w.fulfill({ response: r, headers: { ...r.headers(), "access-control-allow-origin": "*" } }); });
        const [f] = await Promise.all([o.kontext.waitForEvent("page"), weiter.click()]); f.setDefaultTimeout(15000);
        soll(!/wort|token|example/i.test(decodeURIComponent(f.url())), "zu viel im Link: " + f.url());
        await f.getByRole("button", { name: "Eintragen", exact: true }).click(); await anmelden(f);
        const soll2 = await zaehle(a); let da = null;
        for (let i = 0; i < 40; i += 1) { da = await zaehle(f); if (da.cards === soll2.cards && da.reviews === soll2.reviews) break; await warte(250); }
        soll(da.cards === soll2.cards && da.reviews === soll2.reviews && da.noten === soll2.noten, JSON.stringify(da) + " statt " + JSON.stringify(soll2));
        /* Die App auf dem iPhone: kein Link zum Öffnen, der Zugang geht über die Zwischenablage. */
        await f.close(); await o.kontext.grantPermissions(["clipboard-read", "clipboard-write"]);
        await o.kontext.addInitScript(() => { Object.defineProperty(navigator, "standalone", { get: () => true }); Object.defineProperty(navigator, "platform", { get: () => "MacIntel" }); Object.defineProperty(navigator, "maxTouchPoints", { get: () => 5 }); });
        await a.evaluate(() => localStorage.setItem("kk:umzugSpaeter", '""')); await a.reload();
        await b.getByText("den Link ins erste Feld einfügen").waitFor(); await warte(600);
        await b.getByRole("button", { name: "Abgleichen", exact: true }).click({ timeout: 4000 }).catch(() => {});
        await b.getByRole("button", { name: "Link kopieren" }).click({ timeout: 15000 }); await b.getByRole("button", { name: "Neue Adresse öffnen" }).waitFor();
        const link = await a.evaluate(() => navigator.clipboard.readText()); soll(link.startsWith(neu.adresse) && !/wort|token|example/i.test(decodeURIComponent(link)), "falscher Link: " + link);
        const vierte = await server();
        try {
          const h = await o.kontext.newPage(); h.setDefaultTimeout(15000); await h.goto(vierte.adresse); await h.evaluate(() => localStorage.setItem("kk:erststart", '{"schritt":"willkommen"}')); await h.reload();
          await h.getByRole("button", { name: "Ich habe ein Konto oder eine Einladung" }).click(); await h.getByText("Aus meinem Konto").click(); await h.getByRole("button", { name: "Projekt eintragen" }).click();
          await h.getByLabel("Adresse (Project URL)").fill(link); await h.getByText("kommen aus dem Link").waitFor();
          soll(await h.getByLabel("Öffentlicher Schlüssel").inputValue() === CLOUD_SCHLUESSEL && await h.getByLabel("Adresse (Project URL)").inputValue() === CLOUD_ADRESSE, "die Felder sind nicht gefüllt");
          await h.getByRole("button", { name: "Merken", exact: true }).click(); await anmelden(h); await h.locator(".seitenleiste").waitFor();
          /* Den Satz dazu zeigen die Einstellungen nicht auf localhost; geprüft werden die mitgebrachten Zahlen und die Karten. */
          const zahlen = await h.evaluate(() => JSON.parse(localStorage.getItem("anchor-umzug"))); soll(zahlen?.karten === soll2.cards && zahlen.stapel === soll2.sets, JSON.stringify(zahlen));
          let dort = null; for (let i = 0; i < 40; i += 1) { dort = await zaehle(h); if (dort.cards === soll2.cards && dort.reviews === soll2.reviews) break; await warte(250); }
          soll(dort.cards === soll2.cards && dort.reviews === soll2.reviews, JSON.stringify(dort)); await h.close();
        } finally { vierte.schliessen(); }
      } finally { await o.schliessen(); cloud.zu(); }
    });
    await schritt("Der versteckte Schalter: siebenmal auf „Beispieldaten“, und noch einmal zurück", async () => {
      const o = await oeffnen({ adresse, pc: true, bestand: probebestand() }), a = o.seite;
      const tippen = async (zahl) => { await a.evaluate(() => { location.hash = "/einstellungen/erweitert"; }); const h = a.getByRole("heading", { name: "Beispieldaten" }); await h.waitFor(); for (let i = 0; i < zahl; i += 1) await h.click(); };
      const probe = () => a.evaluate(() => localStorage.getItem("anchor-umzugsprobe"));
      try {
        await tippen(6); await warte(300); soll(!(await a.locator(".dialog").count()), "schon nach sechs"); await warte(1500);
        await tippen(7); await a.getByRole("button", { name: "Einschalten" }).click(); await a.locator(".dialog").getByText("Anchor hat eine neue Adresse").waitFor();
        soll(await probe() === "https://anchor-abi.web.app/", await probe());
        await a.locator(".dialog").getByRole("button", { name: "Später" }).click(); await warte(1600);
        await tippen(7); await a.getByRole("button", { name: "Ausschalten" }).click(); await warte(2000);
        soll(await probe() === null && !(await a.locator(".dialog").count()), "noch an");
      } finally { await o.schliessen(); }
    });
  } finally { neu.schliessen(); }
}
