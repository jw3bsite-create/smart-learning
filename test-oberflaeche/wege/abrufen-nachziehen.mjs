/* Beide Geräte haben dieselbe Runde offen, und dieses deckt eine Karte erst auf, nachdem das andere sie beantwortet
   hat. Sein gespeicherter Stand ist dann jünger als die Antwort und weiß trotzdem nichts von ihr. */
import { cloudAnschliessen, finger, oeffnen, warte, vorstellen, UHR } from "../hilfen.mjs";
import { mitEigenen, rundeStellen, KARTEN } from "./abrufen-gross.mjs";
import { anmelden, griffe, wiederDa } from "./abrufen-geraete.mjs";

export const lage = { roh: mitEigenen };

const KLEIN = ".tagesfrage", GROSS = ".abrufen";
const FRAGE = { [KLEIN]: KLEIN + " .tagesfrage-frage .frage", [GROSS]: GROSS + " .abruf-frage .frage" };

export async function pruefen(w) {
  const { schritt, soll } = w;
  const adresse = new URL(w.seite.url()).origin + "/", vorher = (k) => k.addInitScript(UHR);
  /** Zwei Geräte mit derselben Runde auf der Startseite. */
  const zuZweit = async (tun) => {
    const eins = await oeffnen({ adresse, vorher, bestand: mitEigenen() }), a = eins.seite, cloud = await cloudAnschliessen(a);
    await rundeStellen(griffe(a), "kurz", "lang", "punkte", "bild");
    await anmelden(griffe(a));
    const andres = await oeffnen({ adresse, vorher }), b = andres.seite;
    try {
      await cloudAnschliessen(b, cloud);
      await anmelden(griffe(b));
      for (const s of [a, b]) await griffe(s).gehe("/start");
      await tun(a, b, eins.kontext);
    } finally { await eins.schliessen(); await andres.schliessen(); }
  };
  const frage = (s, wo) => s.locator(FRAGE[wo]).innerText();
  const gross = async (s) => { await s.locator(".tagesfrage-frage").click(); await s.locator(GROSS + " .abruf-unten").waitFor(); await warte(500); };
  const aufdecken = async (s, wo) => { await warte(1100); await s.locator(wo + " .einschaetzung button").nth(1).click(); await s.locator(wo + " .bewertung").waitFor(); await warte(500); };
  const antworten = async (s, wo) => { await aufdecken(s, wo); await s.locator(wo + " .bewertung button").nth(2).click(); await warte(500); };
  const holt = async (s) => { await vorstellen(s, 40000); await wiederDa(s); };
  const verbucht = (s, id) => s.evaluate((k) => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => {
    const r = q.result.transaction("reviews").objectStore("reviews").getAll(); r.onsuccess = () => { q.result.close(); f(r.result.filter((x) => x.cardId === k && !x.deleted && x.modus === "abrufen").map((x) => x.flag).join()); }; }; }), id);

  for (const [fall, wo, dann, danach] of [
    ["groß, dann schließen", GROSS, async (a) => { await a.getByRole("button", { name: "Runde verlassen" }).first().click(); await warte(900); }, KLEIN],
    ["groß, dann neu laden", GROSS, (a) => griffe(a).neuLaden(), GROSS],
    ["Startseite, dann neu laden", KLEIN, (a) => griffe(a).neuLaden(), KLEIN],
  ]) await schritt("Nach dem anderen Gerät aufgedeckt, " + fall + ": Die Karte kommt nicht wieder und zählt einmal", () => zuZweit(async (a, b) => {
    if (wo === GROSS) await gross(a);
    await antworten(b, KLEIN);
    await warte(2300);
    await aufdecken(a, wo);
    await warte(2300);
    await holt(b); await holt(a);
    soll((await frage(a, wo)) === KARTEN.lang[0], "nach dem Abgleich: " + await frage(a, wo));
    await dann(a);
    soll((await frage(a, danach)) === KARTEN.lang[0], "danach: " + await frage(a, danach));
    await antworten(a, danach);
    soll((await verbucht(a, "gk_kurz")) === "normal" && (await verbucht(a, "gk_lang")) === "normal", "verbucht: " + await verbucht(a, "gk_kurz") + " / " + await verbucht(a, "gk_lang"));
    /* Die Geräte schieben sich den Stand nicht hin und her: Ohne weiteres Zutun bleibt er, wie er ist. */
    const stand = (s) => s.evaluate(() => localStorage.getItem("kk:abrufRunden"));
    await warte(2300);
    for (const s of [a, b, a]) await holt(s);
    const [vonA, vonB] = [await stand(a), await stand(b)];
    for (const s of [b, a, b]) await holt(s);
    soll((await stand(a)) === vonA && (await stand(b)) === vonB, "der Stand ändert sich von selbst");
  }));

  await schritt("Nach „Rückgängig“ und Neuladen steht die nächste Karte da, nicht die am anderen Gerät beantwortete", () => zuZweit(async (a, b) => {
    await antworten(b, KLEIN);
    await warte(2300);
    await antworten(a, KLEIN);                    // weiß es noch nicht: zwei echte Antworten
    await vorstellen(b, 40000); await wiederDa(b);
    await vorstellen(a, 40000); await wiederDa(a, 1500);
    await a.getByRole("button", { name: "Rückgängig" }).first().click();
    await warte(1200);
    soll((await frage(a, KLEIN)) === KARTEN.lang[0], "nach „Rückgängig“: " + await frage(a, KLEIN));
    await griffe(a).neuLaden();
    soll((await frage(a, KLEIN)) === KARTEN.lang[0], "nach dem Neuladen: " + await frage(a, KLEIN));
    soll((await verbucht(a, "gk_kurz")) === "normal", "verbucht: " + await verbucht(a, "gk_kurz"));
  }));

  await schritt("Der Finger liegt noch auf „Unsicher“, und die Karte wechselt: Loslassen gilt nicht für die nächste", () => zuZweit(async (a, b, kontext) => {
    await antworten(b, KLEIN);
    await warte(2300);
    await holt(b);
    const f = await finger(kontext, a), r = await a.locator(KLEIN + " .einschaetzung button").nth(1).boundingBox();
    await f.auf({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    await holt(a);
    soll((await frage(a, KLEIN)) === KARTEN.lang[0], "nach dem Abgleich: " + await frage(a, KLEIN));
    soll(!(await a.locator(".antwort-marke.da").count()), "die Markierung steht noch auf der nächsten Karte");
    await f.los();
    await warte(700);
    soll(!(await a.locator(KLEIN + " .bewertung").count()), "die nächste Karte wurde aufgedeckt");
    await antworten(a, KLEIN);
    soll((await verbucht(a, "gk_lang")) === "normal", "danach lässt sie sich nicht beantworten");
  }));
}
