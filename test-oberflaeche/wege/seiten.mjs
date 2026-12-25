/* Jede Seite geht auf, und keine ragt am kleinen Handy über den Rand. */
export const lage = { breite: 360, hoehe: 640, bestand: { schwierig: true } };

const SEITEN = ["/start", "/", "/faecher", "/fach/f0", "/fach/f1/ordner/o1", "/ordner/o1", "/suche/tangente", "/mehr", "/einstellungen", "/einstellungen/lernen", "/einstellungen/regeln", "/hilfe/datenschutz", "/einstellungen/stimme",
  "/einstellungen/erinnerung", "/einstellungen/aussehen", "/einstellungen/cloud", "/einstellungen/daten", "/einstellungen/erweitert", "/hilfe", "/statistik", "/auswertung", "/fehler",
  "/punkte", "/kalibrierung", "/pruefung", "/pruefung/p1", "/pruefung/p2", "/pruefung/p3", "/pruefung/neu/fach/f0", "/erklaeren", "/erklaeren/x1", "/erklaeren/neu/s0_0", "/tutor", "/tutor/mathe", "/papierkorb", "/stapel/s0_0", "/stapel/hart", "/stapel/hart/bearbeiten", "/neu", "/fragen", "/fragen/haerte", "/vorab/s0_0",
  "/abrufen/alle", "/abrufen/f0", "/abrufen/f0/stapel/s0_0/ganz",
  ...["karten", "lernen", "schreiben", "buchstabieren", "test", "zuordnen", "meteor", "thema", "aufgaben"].map((m) => "/stapel/s0_0/" + m)];

export async function pruefen({ seite, schritt, soll, warte, gehe }) {
  /* Wer steht über? Für die Meldung: Element und laufende Bewegung. */
  const messen = () => seite.evaluate(() => {
    const b = document.documentElement.clientWidth;
    const ueber = document.documentElement.scrollWidth - b;
    const wer = ueber <= 0 ? [] : [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > b + 0.5)
      .map((e) => e.tagName.toLowerCase() + "." + [...e.classList].join(".")).slice(0, 4);
    return { ueber, wer, kaputt: Boolean(document.querySelector("[role=alert] h2")), leer: !document.body.innerText.trim() };
  });
  const breit = [], kaputt = [];
  for (const s of SEITEN) {
    await gehe(s, 420);
    let m = await messen();
    /* Eine laufende Bewegung ist kein Fehler: nach einer Sekunde noch einmal. */
    if (m.ueber > 0 || m.leer) { await warte(1000); m = await messen(); }
    if (m.kaputt || m.leer) kaputt.push(s);
    if (m.ueber > 0) breit.push(s + " (" + m.ueber + ": " + m.wer.join(", ") + ")");
  }
  await schritt(SEITEN.length + " Seiten gehen auf", () => soll(!kaputt.length, "abgestürzt oder leer: " + kaputt.join(", ")));
  await schritt("keine ragt bei 360 Punkten über den Rand", () => soll(!breit.length, "zu breit: " + breit.join("; ")));
  /* Unter Uhr und Kerbe liegt ein ruhiger Rand, was auch gerade dahinter rollt. */
  await gehe("/start", 900);
  await seite.evaluate(() => window.scrollTo(0, 500)); await warte(400);
  const oben = await seite.evaluate(() => {
    const probe = document.body.appendChild(Object.assign(document.createElement("i"), { style: "position:fixed;top:0;height:var(--oben)" }));
    const rand = probe.offsetHeight;
    probe.remove();
    const frei = [2, rand / 2, rand - 2].flatMap((y) => [30, 180, 330].map((x) => document.elementFromPoint(x, y)))
      .filter((e) => !e?.closest(".kopf")).map((e) => (e?.className || e?.tagName) + "");
    return { rand, frei, gerollt: window.scrollY };
  });
  await schritt("Startseite: beim Rollen läuft nichts unter die Uhr", () => {
    soll(oben.rand > 0 && oben.gerollt > 300, "nicht prüfbar: " + JSON.stringify(oben));
    soll(!oben.frei.length, "unter der Uhr steht: " + oben.frei.join(", "));
  });

  await schritt("Startseite: Weitermachen, Lerntage, Vorschläge, dann die Gleichung", async () => {
    const lage = await seite.evaluate(() => [".weiter-reihe", ".start-woche", ".vorschlaege", ".gleichung"].map((w) => document.querySelector(w)?.getBoundingClientRect().top));
    soll(lage.every((y, i) => y !== undefined && (!i || y > lage[i - 1])), "in dieser Folge: " + lage);
    soll(!await seite.locator(".start-faecher").count(), "die Fächer stehen noch da");
  });
  await schritt("Gleichung: 1 bis 12 in zwei Reihen, der Rest unter „mehr“, nichts angeschnitten", async () => {
    const zahlen = () => seite.locator(".gleichung-zahlen button").evaluateAll((alle) => alle.map((b) => { const r = b.getBoundingClientRect(); return { text: b.textContent, y: Math.round(r.top), hoch: r.height, breit: r.width, drin: r.left >= 0 && r.right <= innerWidth }; }));
    const zu = await zahlen();
    soll(zu.map((z) => z.text).join() === "1,2,3,4,5,6,7,8,9,10,11,12,mehr", zu.map((z) => z.text).join());
    soll(new Set(zu.slice(0, 12).map((z) => z.y)).size === 2, "keine zwei Reihen");
    soll(zu.every((z) => z.drin && z.hoch >= 44 && z.breit >= 44), JSON.stringify(zu));
    await seite.getByRole("button", { name: "Mehr Zahlen" }).click();
    const auf = await zahlen();
    soll(auf.length === 26 && auf[24].text === "25" && auf.every((z) => z.drin), auf.map((z) => z.text).join());
    await seite.getByRole("button", { name: "17", exact: true }).click();
    soll((await seite.locator(".gleichung-zahl").first().innerText()) === "17", "17 steht nicht im Feld");
  });

  /* Markierbar ist nur, was man abschreiben oder weitergeben will. */
  const markierbar = async (weg, wahl) => {
    await gehe(weg, 900);
    return seite.locator(wahl).first().evaluate((e) => getComputedStyle(e).userSelect !== "none").catch(() => "fehlt");
  };
  const falsch = [];
  for (const [soll_, weg, wahl] of [
    [false, "/stapel/s0_0/lernen", "h1"], [false, "/mehr", "h1.seite-titel"], [false, "/mehr", ".zeile-name, .listenzeile"], [false, "/mehr", ".hauptleiste"],
    [false, "/fehler", ".kopf-titel"], [false, "/einstellungen/lernen", ".beschriftung, h2, .listenzeile"], [false, "/abrufen/alle", ".abruf-frage .frage"], [false, "/start", ".tagesfrage .frage"],
    [true, "/suche/tangente", "input"], [true, "/hilfe/tasten", ".hilfe-antwort p"]]) {
    const ist = await markierbar(weg, wahl);
    if (ist !== soll_) falsch.push(weg + " " + wahl + (ist === "fehlt" ? " fehlt" : soll_ ? " lässt sich nicht markieren" : " lässt sich markieren"));
  }
  await gehe("/stapel/s0_0/schreiben", 900);
  await seite.getByRole("button", { name: /Karten schreiben$/ }).click(); await warte(900);
  if (!await seite.locator(".frage").first().evaluate((e) => getComputedStyle(e).userSelect === "text").catch(() => false)) falsch.push("Kartentext beim Üben lässt sich nicht markieren");
  /* Lange eigene Texte und Rückmeldungen. Ihre Seiten brauchen einen weiten Vorlauf, geprüft wird die Stilregel. */
  falsch.push(...await seite.evaluate(() => [[".eigener-text", "p"], [".gespraech", "p"], [".kriterium", "p"], [".punkte-gruppe", "p"], [".aufgabe-text", "span"], [".luecken", "li"]]
    .filter(([huelle, innen]) => {
      const h = document.body.appendChild(document.createElement("div"));
      h.className = huelle.slice(1);
      const k = h.appendChild(document.createElement(innen));
      const zu = getComputedStyle(k).userSelect === "none";
      h.remove();
      return zu;
    }).map(([huelle]) => huelle + " lässt sich nicht markieren")));
  await schritt("Titel, Knöpfe und Leisten sind nicht markierbar, Eingaben, Hilfe und Kartentext schon", () => soll(!falsch.length, falsch.join(" · ")));
}
