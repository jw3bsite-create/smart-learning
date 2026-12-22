/*
 * Der Oberflächentest: die gebaute App in einem echten Browser.
 *
 * Die Prüfungen unter test/ sichern den rechnenden Kern und den Speicher.
 * Was sie nicht sehen: ob eine Seite überhaupt aufgeht, ob ein Knopf noch
 * dort ist, wo man ihn sucht, ob am Telefon etwas über den Rand ragt. Das
 * prüft dieser Lauf — am Handymaß, mit Tippen statt Klicken, in einem
 * frischen Browser ohne Daten.
 *
 *   npm run test:oberflaeche
 *
 * Gesteuert wird ein vorhandener Browser (Edge unter Windows, sonst Chrome);
 * es wird keiner heruntergeladen. Ein anderer: BROWSER_KANAL=chrome.
 */

import { preview } from "vite";
import { chromium } from "playwright-core";

const KANAL = process.env.BROWSER_KANAL || (process.platform === "win32" ? "msedge" : "chrome");
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

let fehlgeschlagen = 0;
async function schritt(name, fn) {
  try {
    await fn();
    console.log("✔ " + name);
  } catch (e) {
    fehlgeschlagen += 1;
    console.log("✖ " + name + "\n    " + String(e?.message || e).split("\n")[0]);
  }
}
function soll(bedingung, text) { if (!bedingung) throw new Error(text); }

const server = await preview({ preview: { port: 4179, strictPort: false }, logLevel: "silent" });
const adresse = server.resolvedUrls.local[0];
/* In der Cloud-Umgebung gibt es kein Edge, aber ein Chromium unter festem
   Pfad: BROWSER_PFAD=/opt/pw-browsers/chromium npm run test:oberflaeche */
const browser = await chromium.launch(process.env.BROWSER_PFAD
  ? { executablePath: process.env.BROWSER_PFAD, headless: true, args: ["--no-sandbox"] }
  : { channel: KANAL, headless: true });
const kontext = await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  locale: "de-DE", timezoneId: "Europe/Berlin",
});
const seite = await kontext.newPage();
const seitenfehler = [];
seite.on("pageerror", (e) => seitenfehler.push(String(e?.message || e)));
seite.on("console", (m) => { if (m.type() === "error") seitenfehler.push(m.text()); });

const gehe = async (weg) => {
  await seite.evaluate((w) => { window.location.hash = w; }, weg);
  await warte(700);
};
const ausDb = (ablage) => seite.evaluate((a) => new Promise((fertig) => {
  const q = indexedDB.open("karteikasten");
  q.onsuccess = () => {
    const r = q.result.transaction(a).objectStore(a).getAll();
    r.onsuccess = () => fertig(r.result.filter((x) => !x.deleted));
  };
}), ablage);

try {
  await seite.goto(adresse);

  await schritt("die Startseite geht auf und begrüßt einen leeren Bestand", async () => {
    await seite.getByText("Willkommen bei Anchor").waitFor({ timeout: 8000 });
  });

  await schritt("Beispieldaten lassen sich anlegen", async () => {
    await gehe("/einstellungen/erweitert");
    await seite.getByRole("button", { name: "Beispieldaten anlegen" }).click();
    for (let i = 0; i < 40 && (await ausDb("sets")).length === 0; i++) await warte(250);
    soll((await ausDb("sets")).length > 0, "keine Stapel angelegt");
    await gehe("/start");
    await seite.locator(".start-zahlen").waitFor({ timeout: 5000 });   // die Zeile fällig, neu, Minuten (17.12.2026)
  });

  await schritt("Abrufen: bewerten und die Bewertung zurücknehmen", async () => {
    // Die Beispieldaten entstehen zufällig: das erste Fach nehmen, in dem
    // wirklich etwas ansteht — und dessen erste Karte kein Rechenweg ist.
    // Dort führt Enter zum nächsten Schritt statt zum Aufdecken; je nachdem,
    // welches Fach zuerst kam, hing der Test vorher dreißig Sekunden.
    const faecher = await ausDb("subjects");
    let gefunden = false;
    for (const f of faecher) {
      await gehe("/abrufen/" + f.id);
      // Seit dem 15.12.2026 beginnt die Runde sofort (Größe im „···“), und
      // beim Tippen stehen die drei Einschätzungen schon in der Knopfzone
      // (f1). Ein Rechenweg zeigt stattdessen „Nächster Schritt“.
      if (!await seite.getByRole("button", { name: /Sicher|Nächster Schritt|Weg abschließen/ }).first()
        .waitFor({ timeout: 2500 }).then(() => true, () => false)) continue;
      if (await seite.getByRole("button", { name: /Nächster Schritt|Weg abschließen/ }).count()) continue;
      // Bei nur einer Karte ist die Runde nach der Bewertung vorbei und der
      // Zähler weg — hier geht es ums Weiterschalten.
      if (/\/\s*1$/.test(await seite.locator(".modus-kopf .mono").textContent())) continue;
      gefunden = true;
      break;
    }
    soll(gefunden, "in keinem Fach stand eine einfache Karte zum Abrufen an");
    const zaehler = seite.locator(".modus-kopf .mono");
    const vorher = await zaehler.textContent();
    await warte(900);                        // keine Antwort unter einer Sekunde zählt
    await seite.keyboard.press("Enter");     // Antwort fertig (Enter geht weiter über die Einschätzung)
    await seite.locator(".knopf-zone-raster .antwort:not(.note)").first().waitFor();
    await warte(600);                        // Tipp-Schutz
    await seite.keyboard.press("1");         // Einschätzung „sicher“ deckt auf
    await seite.locator(".knopf-zone .note").first().waitFor();
    await seite.keyboard.press("3");
    await seite.locator(".rueckgaengig-leiste").waitFor();
    soll((await zaehler.textContent()) !== vorher, "die Sitzung ging nicht weiter");
    await seite.getByRole("button", { name: "Rückgängig" }).click();
    await seite.locator(".knopf-zone .note").first().waitFor();
    soll((await zaehler.textContent()) === vorher, "nach dem Zurücknehmen nicht wieder bei derselben Karte");
  });

  /* Seit dem 1.12.2026: Ein Name aus einer Umstellung überdeckte in den
     Karteikarten eine Variable, und jedes Wischen stürzte ab (schwarze Seite). */
  await schritt("Karteikarten: wischen bewertet und blättert weiter", async () => {
    const stapel = (await ausDb("sets"))[0];
    await gehe("/stapel/" + stapel.id + "/karten");
    const buehne = seite.locator(".karten-buehne");
    await buehne.waitFor();
    const zahl = () => seite.locator("span.mono").filter({ hasText: /^noch \d+$/ }).first().textContent();
    const vorher = await zahl();
    const b = await buehne.boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await seite.mouse.move(x, y);
    await seite.mouse.down();
    for (let i = 1; i <= 10; i++) { await seite.mouse.move(x + i * 22, y); await warte(16); }
    await seite.mouse.up();
    await warte(900);
    soll(await buehne.count() === 1, "nach dem Wischen ist die Karte weg");
    soll((await zahl()) !== vorher, "das Wischen blätterte nicht weiter");
  });

  await schritt("Bearbeiten: eine neue Karte übersteht das Neuladen", async () => {
    const stapel = (await ausDb("sets"))[0];
    await gehe("/stapel/" + stapel.id + "/bearbeiten");
    await seite.getByRole("button", { name: "Karte hinzufügen" }).click();
    await warte(500);
    const felder = seite.locator(".karten-zeile textarea");
    const letzte = felder.nth((await felder.count()) - 2);   // Vorderseite der neuen Karte
    await letzte.fill("Oberflächentest");
    await seite.locator("h1").click();
    await warte(800);
    await seite.reload();
    await warte(1500);
    await gehe("/stapel/" + stapel.id + "/bearbeiten");
    const werte = await seite.locator(".karten-zeile textarea").evaluateAll((f) => f.map((x) => x.value));
    soll(werte.includes("Oberflächentest"), "die Karte ist nach dem Neuladen weg");
  });

  await schritt("Bearbeiten: eine Überschrift übersteht das Neuladen", async () => {
    const stapel = (await ausDb("sets"))[0];
    await gehe("/stapel/" + stapel.id + "/bearbeiten");
    await seite.getByRole("button", { name: "Überschrift" }).click();
    await seite.locator(".abschnitt-kopf input").last().fill("Abschnitt aus dem Test");
    await warte(800);
    await seite.reload();
    await warte(1500);
    await gehe("/stapel/" + stapel.id);
    await seite.getByText("Abschnitt aus dem Test").waitFor({ timeout: 4000 });
  });

  await schritt("am Handy ragt keine Seite über den Rand", async () => {
    const stapel = (await ausDb("sets"))[0];
    const wege = ["/start", "/", "/faecher", "/einstellungen", "/einstellungen/lernen",
      "/einstellungen/stimme", "/einstellungen/erinnerung", "/einstellungen/aussehen",
      "/einstellungen/cloud", "/einstellungen/daten", "/einstellungen/erweitert", "/hilfe",
      "/statistik", "/fehler", "/punkte",
      "/kalibrierung", "/pruefung", "/erklaeren", "/tutor", "/papierkorb",
      "/stapel/" + stapel.id, "/stapel/" + stapel.id + "/bearbeiten"];
    const zu = [];
    /* Wer steht über? Für die Meldung: Element und laufende Bewegung. */
    const messen = () => seite.evaluate(() => {
      const b = document.documentElement.clientWidth;
      const ueber = document.documentElement.scrollWidth - b;
      const wer = ueber <= 0 ? [] : [...document.querySelectorAll("body *")]
        .filter((e) => e.getBoundingClientRect().right > b + 0.5)
        .map((e) => e.tagName.toLowerCase() + "." + [...e.classList].join(".")
          + (getComputedStyle(e).animationName !== "none" ? " (" + getComputedStyle(e).animationName + ")" : ""))
        .slice(0, 4);
      return { ueber, wer };
    });
    for (const w of wege) {
      await gehe(w);
      let m = await messen();
      /* Steht etwas nur für einen Augenblick über (eine Bewegung, die gerade
         läuft), ist das kein Gestaltungsfehler. Darum ein zweites Mal nach
         einer Sekunde; erst was dann noch übersteht, zählt. Das Kurze wird
         genannt, damit man es zuordnen kann. */
      if (m.ueber > 0) {
        const kurz = m;
        await warte(1000);
        m = await messen();
        if (m.ueber <= 0) console.log("  (kurz zu breit: " + w + ", " + kurz.ueber + " Punkte, " + kurz.wer.join(", ") + ")");
      }
      if (m.ueber > 0) zu.push(w + " (" + m.ueber + " Punkte: " + m.wer.join(", ") + ")");
    }
    soll(!zu.length, "zu breit: " + zu.join(", "));
  });

  await schritt("jede Seite geht auf, ohne abzustürzen", async () => {
    const stapel = (await ausDb("sets"))[0];
    const wege = ["karten", "lernen", "schreiben", "buchstabieren", "test", "zuordnen", "meteor"]
      .map((m) => "/stapel/" + stapel.id + "/" + m);
    const kaputt = [];
    for (const w of wege) {
      await gehe(w);
      await warte(500);
      if (await seite.locator("[role=alert] h2").count()) kaputt.push(w);
    }
    soll(!kaputt.length, "abgestürzt: " + kaputt.join(", "));
  });

  /* Die Sicherheitsregel sperrte das Programm der Texterkennung, und niemand
     merkte es (22.12.2026). Ohne Sprachdatei, die käme aus dem Netz. */
  await schritt("Texterkennung: Programm und Kern starten unter der Sicherheitsregel", async () => {
    const antwort = await seite.evaluate(() => new Promise((f) => {
      const eigene = new URL("ocr/", document.baseURI).href;
      const w = new Worker(eigene + "worker.min.js");
      w.onmessage = (e) => { if (e.data.status !== "progress") { w.terminate(); f(e.data.status); } };
      w.onerror = (e) => f("Fehler: " + e.message);
      w.postMessage({ workerId: "w", jobId: "j", action: "load",
        payload: { options: { lstmOnly: true, corePath: eigene.slice(0, -1), logging: false } } });
      setTimeout(() => f("keine Antwort"), 15000);
    }));
    soll(antwort === "resolve", "Antwort: " + antwort);
  });

  await schritt("keine Fehler in der Konsole", async () => {
    soll(!seitenfehler.length, seitenfehler.slice(0, 3).join(" | "));
  });
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

console.log(fehlgeschlagen ? "\n" + fehlgeschlagen + " Schritt(e) fehlgeschlagen." : "\nAlles bestanden.");
process.exit(fehlgeschlagen ? 1 : 0);
