/* Das große Abrufen steht offen, und inzwischen geschieht etwas: am anderen Gerät, über Nacht, durch Neuladen.
   Auf der Startseite steht danach die Runde, wie sie gespeichert ist, nicht die vom Bildschirm davor. */
import { cloudAnschliessen, oeffnen, warte, CLOUD_ADRESSE, CLOUD_SCHLUESSEL } from "../hilfen.mjs";
import { mitEigenen, rundeStellen, KARTEN } from "./abrufen-gross.mjs";
import { mitBekannter } from "./abrufen-bewertung.mjs";
import { terminKurz } from "../../src/core/rundenende.js";

export const lage = { roh: mitEigenen };

const KLEIN = ".tagesfrage", GROSS = ".abrufen";

/** Lässt die Uhr der Seite vorgehen, auch über ein Neuladen hinweg. */
const UHR = () => {
  const Echt = Date, vor = () => Number(sessionStorage.getItem("vor") || 0);
  window.Date = class extends Echt { constructor(...a) { if (a.length) super(...a); else super(Echt.now() + vor()); } static now() { return Echt.now() + vor(); } };
};
const vorstellen = (seite, ms) => seite.evaluate((plus) => { sessionStorage.setItem("vor", String(Number(sessionStorage.getItem("vor") || 0) + plus)); }, ms);
/** Weg gewesen und wieder da; danach gleicht die App ab. */
const wiederDa = async (seite) => { await seite.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); }); await warte(2500); };
/** Dieselben Griffe wie in `w`, für ein zweites Fenster. */
const griffe = (seite) => ({
  seite, knopf: (n) => seite.getByRole("button", { name: n }).first(), neuLaden: async () => { await seite.reload(); await warte(1300); },
  gehe: async (weg) => { await seite.evaluate((x) => { window.location.hash = x; }, weg); await warte(500); },
});
const anmelden = async ({ seite, gehe, knopf }) => {
  await gehe("/einstellungen/cloud"); await knopf("Projekt eintragen").click();
  await seite.getByLabel("Adresse (Project URL)").fill(CLOUD_ADRESSE); await seite.getByLabel("Öffentlicher Schlüssel").fill(CLOUD_SCHLUESSEL);
  await knopf("Merken").click(); await seite.getByText("Dein Projekt antwortet.").waitFor();
  await seite.getByLabel("E-Mail").fill("a@example.org"); await seite.getByLabel("Passwort", { exact: true }).fill("nur-zur-probe");
  await seite.getByRole("button", { name: "Anmelden", exact: true }).click();
  await knopf("Jetzt abgleichen").click({ timeout: 15000 });
  await seite.getByText("Zuletzt abgeglichen heute").waitFor({ timeout: 15000 });
};

export async function pruefen(w) {
  const { seite, schritt, soll, knopf, text, ausDb } = w;
  const frage = (s = seite) => s.locator(KLEIN + " .tagesfrage-frage .frage").innerText();
  const gross = async (s = seite) => { await s.locator(".tagesfrage-frage").click(); await s.locator(GROSS + " .abruf-unten").waitFor(); await warte(500); };
  const schliessen = async (s = seite) => { await s.getByRole("button", { name: "Runde verlassen" }).first().click(); await s.locator(KLEIN).waitFor(); await warte(500); };
  const aufdecken = async (s, wo) => { await warte(1100); await s.locator(wo + " .einschaetzung button").nth(1).click(); await s.locator(wo + " .bewertung").waitFor(); await warte(500); };
  const antworten = async (s, wo) => { await aufdecken(s, wo); await s.locator(wo + " .bewertung button").nth(2).click(); await warte(500); };
  const runde = (s = seite) => s.evaluate(() => { const r = JSON.parse(localStorage.getItem("kk:abrufRunden"))[0]; return { id: r.id, stelle: r.stelle, beantwortet: r.ergebnisse.length }; });
  const zahl = async (id) => (await ausDb("reviews")).filter((r) => r.cardId === id && r.modus === "abrufen" && r.zeit > Date.now() - 600000).length;
  const adresse = new URL(seite.url()).origin + "/", vorher = (k) => k.addInitScript(UHR);

  const ohneEinTipp = mitEigenen(), regeln = ohneEinTipp.settings.find((x) => x.key === "einstellungen");
  regeln.value = { ...regeln.value, einTipp: false };
  const zwei = await oeffnen({ adresse, bestand: ohneEinTipp });
  await schritt("Weiterschreiben nach dem Schließen: Die Zeit bis zum Aufdecken zählt von Anfang an", async () => {
    const s = zwei.seite, k = (n) => griffe(s).knopf(n);
    await rundeStellen(griffe(s), "bild", "lang");
    await gross(s);
    await warte(3000);
    await k("Antwort fertig").click();
    await s.locator(GROSS + " .einschaetzung").waitFor();
    await schliessen(s);
    await k("Weiterschreiben").click(); await warte(500);
    await k("Antwort fertig").click(); await s.locator(KLEIN + " .einschaetzung").waitFor();
    await antworten(s, KLEIN);
    const r = (await s.evaluate(() => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => {
      const a = q.result.transaction("reviews").objectStore("reviews").getAll(); a.onsuccess = () => { q.result.close(); f(a.result); }; }; }))).find((x) => x.cardId === "gk_bild");
    soll(r.erinnerungszeit > 3000 && r.erinnerungszeit <= r.antwortzeit, "verbucht: " + JSON.stringify(r));
  });
  await zwei.schliessen();

  const abends = await oeffnen({ adresse, vorher, bestand: mitEigenen() });
  await schritt("Über Nacht offen: Am Morgen steht die offene Karte vorn, danach gilt der neue Tag", async () => {
    const s = abends.seite;
    await rundeStellen(griffe(s), "bild", "punkte", "lang");
    await gross(s);
    await antworten(s, GROSS);
    await aufdecken(s, GROSS);
    await s.locator(GROSS + " .kernpunkte button").first().click();
    await vorstellen(s, await s.evaluate(() => { const m = new Date(); if (m.getHours() >= 4) m.setDate(m.getDate() + 1); m.setHours(7, 0, 0, 0); return m - new Date(); }));
    await wiederDa(s);
    await schliessen(s);
    soll((await frage(s)) === KARTEN.punkte[0], "am Morgen: " + await frage(s));
    soll(!(await s.locator(KLEIN + " .kernpunkte").count()), "die Lösung von gestern steht noch da");
    await antworten(s, KLEIN);
    const r = await runde(s);
    soll(r.id === "rtest" && r.stelle === 1 && r.beantwortet === 1, "die Runde von gestern ging weiter: " + JSON.stringify(r));
  });
  await abends.schliessen();

  /* Nur die eigenen Karten: Heute und an jedem anderen Tag steht gleich viel an, daran merkt es die App also nicht. */
  const wenige = mitBekannter();
  wenige.sets = wenige.sets.filter((x) => x.id === "gk");
  for (const was of ["cards", "cardstates", "reviews"]) wenige[was] = wenige[was].filter((x) => x.setId === "gk");
  const lange = await oeffnen({ adresse, vorher, bestand: wenige });
  await schritt("Die aufgedeckte Karte liegt über vier Uhr offen: Der Knopf rechnet mit dem neuen Tag, und so wird gespeichert", async () => {
    const s = lange.seite, wann = async () => (await s.locator(GROSS + " .bewertung-wann").allInnerTexts()).slice(1).join(" | ");
    await rundeStellen(griffe(s), "punkte", "lang");
    await gross(s);
    await aufdecken(s, GROSS);
    /* Beim ersten Mal ändert sich noch, was fällig ist, beim zweiten nur der Tag. */
    let steht = await wann();
    for (const mal of [1, 2]) {
      const davor = steht;
      await vorstellen(s, 20 * 86400000);
      await s.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); }); await warte(600);
      steht = await wann();
      soll(steht !== davor, mal + ". Mal noch vom alten Tag: " + steht);
    }
    await s.locator(GROSS + " .bewertung button").nth(2).click(); await warte(500);
    const z = await s.evaluate(() => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => {
      const a = q.result.transaction("cardstates").objectStore("cardstates").get("gk_punkte:td"); a.onsuccess = () => { q.result.close(); f(a.result); }; }; }));
    soll(terminKurz(z.due, z.last_review) === steht.split(" | ")[1], "gespeichert: " + terminKurz(z.due, z.last_review) + ", auf dem Knopf: " + steht);
  });
  await lange.schliessen();

  await schritt("Fehler von gestern groß neu geladen: Nach dem Schließen steht derselbe Fehler da", async () => {
    await rundeStellen(w, "kurz", "lang", "punkte");
    await seite.locator(".tagesfrage-fehler").click(); await seite.locator(".tagesfrage-stelle").waitFor(); await warte(500);
    const war = await frage();
    await gross();
    await w.neuLaden();
    soll((await text(".abruf-frage .frage")) === war, "groß nach dem Neuladen: " + await text(".abruf-frage .frage"));
    await schliessen();
    soll((await frage()) === war && /^Fehler 1 von/.test(await text(".tagesfrage-stelle")), "zurück: " + await frage());
    await knopf("Zurück zur Tagesfrage").click();
    soll((await frage()) === KARTEN.kurz[0], "die Tagesfrage kam nicht zurück: " + await frage());
  });

  await seite.addInitScript(UHR);
  const cloud = await cloudAnschliessen(seite);
  await rundeStellen(w, "kurz", "lang", "punkte");
  await anmelden(w);
  const o = await oeffnen({ adresse, vorher }), pc = o.seite;
  await cloudAnschliessen(pc, cloud);
  await anmelden(griffe(pc));
  /** Beide Uhren gehen gleich; `erst` schickt, das andere holt. */
  const abgleichen = async (erst, dann) => { await warte(2300); for (const s of [erst, dann]) await vorstellen(s, 40000); await wiederDa(erst); await wiederDa(dann); };
  for (const s of [seite, pc]) await griffe(s).gehe("/start");

  await schritt("Am anderen Gerät ging die Runde weiter: Nach dem Schließen steht deren nächste Karte da, nichts wird doppelt verbucht", async () => {
    soll((await frage()) === KARTEN.kurz[0] && (await frage(pc)) === KARTEN.kurz[0], "zu Beginn: " + await frage() + " / " + await frage(pc));
    await gross();
    await antworten(pc, KLEIN);
    await abgleichen(pc, seite);
    soll((await zahl("gk_kurz")) === 1, "die Antwort vom anderen Gerät kam nicht an");
    await schliessen();
    soll((await frage()) === KARTEN.lang[0], "nach dem Schließen: " + await frage());
    await antworten(seite, KLEIN);
    soll((await zahl("gk_kurz")) === 1 && (await runde()).beantwortet === 2, (await zahl("gk_kurz")) + "-mal verbucht, " + JSON.stringify(await runde()));
  });

  await schritt("Dasselbe bei den Fehlern von gestern", async () => {
    for (const s of [seite, pc]) { await s.locator(".tagesfrage-fehler").click(); await s.locator(".tagesfrage-stelle").waitFor(); }
    soll((await frage()) === KARTEN.fehler[0] && (await frage(pc)) === KARTEN.fehler[0], "erster Fehler: " + await frage() + " / " + await frage(pc));
    await warte(500);
    await gross();
    await antworten(pc, KLEIN);
    await abgleichen(pc, seite);
    soll((await zahl("gk_fehler")) === 1, "die Antwort vom anderen Gerät kam nicht an");
    await schliessen();
    soll((await frage()) !== KARTEN.fehler[0], "der beantwortete Fehler steht wieder da");
  });
  await o.schliessen();

  /* Beide lassen die Runde offen stehen: Nichts wird geschlossen, nichts neu geladen. */
  const eins = await oeffnen({ adresse, vorher, bestand: mitEigenen() }), a = eins.seite, cloud2 = await cloudAnschliessen(a);
  await rundeStellen(griffe(a), "kurz", "lang", "punkte", "bild", "fehler");
  await anmelden(griffe(a));
  const andres = await oeffnen({ adresse, vorher }), b = andres.seite;
  await cloudAnschliessen(b, cloud2);
  await anmelden(griffe(b));
  for (const s of [a, b]) await griffe(s).gehe("/start");
  const antwortenZu = (id) => a.evaluate((k) => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => {
    const r = q.result.transaction("reviews").objectStore("reviews").getAll(); r.onsuccess = () => { q.result.close(); f(r.result.filter((x) => x.cardId === k && x.modus === "abrufen" && x.zeit > Date.now() - 600000).map((x) => x.flag).join()); }; }; }), id);
  const grosse = (s) => s.locator(GROSS + " .abruf-frage .frage").innerText();
  const schonGesagt = (s, wo) => s.locator(wo + " .abruf-meldung, " + wo + "-meldung .abruf-meldung").getByText("Am anderen Gerät schon beantwortet").isVisible();

  await schritt("Offen auf der Startseite: Was am anderen Gerät beantwortet ist, macht Platz für die nächste Karte, und was dort wiederkommt, kommt auch hier", async () => {
    soll((await frage(a)) === KARTEN.kurz[0] && (await frage(b)) === KARTEN.kurz[0], "zu Beginn: " + await frage(a) + " / " + await frage(b));
    await aufdecken(a, KLEIN);
    await aufdecken(b, KLEIN);
    await b.locator(KLEIN + " .bewertung button").nth(0).click(); await warte(500);
    await abgleichen(b, a);
    soll((await frage(a)) === KARTEN.lang[0] && !(await a.locator(KLEIN + " .bewertung").count()), "nach dem Abgleich: " + await frage(a));
    soll(await schonGesagt(a, KLEIN), "es wird nicht gesagt");
    soll(!(await a.getByRole("button", { name: "Rückgängig" }).count()), "„Rückgängig“ für eine fremde Antwort");
    await antworten(a, KLEIN);
    soll((await antwortenZu("gk_kurz")) === "normal", "Antworten auf die erste Karte: " + await antwortenZu("gk_kurz"));
    const r = await a.evaluate(() => { const x = JSON.parse(localStorage.getItem("kk:abrufRunden")).find((y) => y.id === "rtest"); return { stelle: x.stelle, offen: x.aufgaben.slice(x.stelle).map((y) => y.s).join() }; });
    soll(r.stelle === 2 && r.offen.includes("gk_kurz:td"), "die Runde sprang zurück oder verlor die Wiedervorlage: " + JSON.stringify(r));
  });

  await schritt("Anderswo ging es mit einer anderen Karte weiter: Die aufgedeckte bleibt liegen, samt Häkchen", async () => {
    await abgleichen(a, b);
    soll((await frage(a)) === KARTEN.punkte[0] && (await frage(b)) === KARTEN.punkte[0], "beide: " + await frage(a) + " / " + await frage(b));
    await aufdecken(a, KLEIN);
    await a.locator(KLEIN + " .kernpunkte button").first().click();
    await warte(4000);         // solange die Meldung dasteht, ist ihr Platz der Weg zu den Fehlern
    await b.locator(".tagesfrage-fehler").click(); await b.locator(".tagesfrage-stelle").waitFor(); await warte(500);
    soll((await frage(b)) === KARTEN.fehler[0], "erster Fehler: " + await frage(b));
    await antworten(b, KLEIN);
    await abgleichen(b, a);
    soll((await antwortenZu("gk_fehler")) === "normal", "die Antwort kam nicht an");
    soll((await frage(a)) === KARTEN.punkte[0] && (await a.locator(KLEIN + ' .kernpunkte button[aria-pressed="true"]').count()) === 1, "die offene Karte ging verloren: " + await frage(a));
  });

  await schritt("Offen im großen Abrufen: dasselbe, und die anderswo beantwortete Karte wird nicht noch einmal verbucht", async () => {
    await a.locator(".tagesfrage-frage").click(); await a.locator(GROSS + " .bewertung").waitFor(); await warte(500);
    await griffe(b).knopf("Zurück zur Tagesfrage").click(); await warte(500);
    soll((await frage(b)) === KARTEN.punkte[0], "am anderen Gerät: " + await frage(b));
    await antworten(b, KLEIN);
    await abgleichen(b, a);
    const jetzt = await grosse(a);
    soll(jetzt !== KARTEN.punkte[0] && jetzt !== KARTEN.fehler[0], "nach dem Abgleich: " + jetzt);
    soll(await schonGesagt(a, GROSS), "es wird nicht gesagt");
    await antworten(a, GROSS);
    soll((await antwortenZu("gk_punkte")) === "normal", "Antworten: " + await antwortenZu("gk_punkte"));
    soll((await grosse(a)) !== KARTEN.fehler[0], "der anderswo beantwortete Fehler kommt noch einmal");
  });
  await andres.schliessen();
  await eins.schliessen();
}
