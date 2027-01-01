/* Die Seitenleiste am PC: Aufbau, Hervorhebung, Einklappen, Runde, Fensterbreiten (Regeln 308 bis 311). */
import { finger } from "../hilfen.mjs";

export const lage = { pc: true };

export async function pruefen(w) {
  const { seite, kontext, schritt, soll, warte, gehe, weg, text } = w;
  const nav = seite.locator(".seitenleiste"), knopf = seite.locator(".leistenknopf");
  const offen = () => seite.evaluate(() => document.documentElement.dataset.leiste);
  const gemerkt = () => seite.evaluate(() => localStorage.getItem("kk:seitenleisteZu"));
  const kasten = (wahl) => seite.evaluate((x) => { const r = document.querySelector(x)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, b: r.width, h: r.height, r: r.right, u: r.bottom }; }, wahl);
  const zurSeite = () => seite.mouse.move(900, 20);
  const wartendeRunde = async () => {
    await gehe("/abrufen/f0"); await seite.locator(".abrufen .einschaetzung").waitFor(); await warte(500);
    await seite.keyboard.press("2"); await seite.locator(".abrufen .bewertung").waitFor(); await warte(700);
    await seite.keyboard.press("3"); await seite.locator(".abrufen .einschaetzung").waitFor(); await warte(500);
  };

  await gehe("/start", 900);
  await schritt("Von oben nach unten: Name, Abrufen, vier Seiten, höchstens fünf Fächer, das letzte zuerst", async () => {
    const t = (await nav.innerText()).split("\n").filter(Boolean);
    soll(t.slice(0, 7).join() === "Anchor,Abrufen,Start,Fächer,Stapel,Mehr,Zuletzt gelernt", t.join());
    const faecher = await seite.locator(".sl-fach").count();
    soll(faecher >= 1 && faecher <= 5, faecher + " Fächer");
    soll(!/\d/.test(t.slice(7).join("")), "Zahlen neben den Fächern: " + t.join());
    soll(/das meiste/.test(await seite.locator(".sl-fach .nur-vorlesen").first().textContent()), "kein Text fürs Vorlesen");
  });
  await schritt("Die offene Seite hat Fläche und Strich auf gleicher Höhe, beide gleiten mit", async () => {
    for (const [name, ziel] of [["Fächer", "/faecher"], ["Mehr", "/mehr"], ["Start", "/start"]]) {
      await nav.getByRole("button", { name, exact: true }).click(); await zurSeite(); await warte(900);
      soll((await weg()).startsWith(ziel), name + " führt nach " + await weg());
      const e = await kasten(".sl-eintrag.an"), f = await kasten(".sl-flaeche:not(.maus)"), s = await kasten(".sl-strich"), n = await kasten(".seitenleiste");
      soll(Math.abs(e.y - f.y) < 1 && Math.abs(e.y + e.h / 2 - s.y - s.h / 2) < 1 && s.x < n.r && s.r >= n.r, name + " " + JSON.stringify([e, f, s, n]));
      soll(await seite.locator(".seitenleiste [aria-current=page]").innerText() === name, "fürs Vorlesen gilt etwas anderes");
    }
  });
  await schritt("Ein Fach aus der Liste ist selbst markiert, jedes andere unter „Fächer“", async () => {
    await seite.locator(".sl-fach").first().click(); await warte(900);
    const name = await seite.locator(".sl-fach.an > span").first().innerText();
    soll((await weg()).startsWith("/fach/") && (await text(".zwei-rechts h1")) === name, await weg() + " " + name);
    const drin = await seite.locator(".sl-fach > span:first-of-type").allInnerTexts();
    await gehe("/faecher", 900);
    const andere = (await seite.locator(".fach-streifen").allInnerTexts()).map((t) => t.split("\n")[0]).find((n) => !drin.includes(n));
    await seite.locator(".fach-streifen", { hasText: andere }).click(); await warte(900);
    soll(await seite.locator(".sl-eintrag.an").innerText() === "Fächer", andere + " markiert " + await seite.locator(".sl-eintrag.an").innerText());
  });
  await schritt("Die Fläche unter der Maus ist schwächer und geht mit ihr weg, der Finger setzt keine", async () => {
    await gehe("/start", 900);
    const sicht = () => seite.evaluate(() => getComputedStyle(document.querySelector(".sl-flaeche.maus")).opacity);
    await nav.getByRole("button", { name: "Stapel", exact: true }).hover(); await warte(400);
    const e = await kasten('.sl-eintrag[data-i="3"]'), f = await kasten(".sl-flaeche.maus");
    soll(await sicht() === "1" && Math.abs(e.y - f.y) < 1, "keine Fläche unter der Maus");
    const ferne = await seite.evaluate(() => {
      const c = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
      const hell = (w) => { c.fillStyle = getComputedStyle(document.querySelector(w)).backgroundColor; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).reduce((a, b) => a + b, 0); };
      const g = hell(".seitenleiste"); return [Math.abs(hell(".sl-flaeche.maus") - g), Math.abs(hell(".sl-flaeche:not(.maus)") - g)];
    });
    soll(ferne[0] > 0 && ferne[1] > ferne[0] * 1.5, "die offene Seite ist nicht deutlich stärker: " + ferne);
    await zurSeite(); await warte(400);
    soll(await sicht() === "0" && !(await seite.locator("[data-maus]").count()), "etwas bleibt hängen");
    const g = await finger(kontext, seite); await g.tippen({ x: e.x + 60, y: e.y + 20 }); await warte(900);
    soll((await weg()).startsWith("/stapel"), "der Finger öffnet nichts: " + await weg());
    soll(await sicht() === "0" && !(await seite.locator("[data-maus]").count()), "nach dem Finger bleibt etwas hängen");
  });
  await schritt("Unter der Maus wird ein Eintrag nur heller, sein Zeichen bleibt still stehen", async () => {
    await gehe("/start", 700);
    for (const wahl of ['.sl-eintrag[data-i="1"]', '.sl-eintrag[data-i="3"]', '.sl-eintrag[data-i="4"]', ".sl-fach"]) {
      const bild = seite.locator(wahl + " > svg").first(), stand = () => bild.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].join(); });
      await zurSeite(); await warte(200); const ruhig = await stand();
      await seite.locator(wahl).first().hover();
      for (let i = 0; i < 6; i += 1) { await warte(50); soll(await stand() === ruhig, wahl + " bewegt sich"); }
      soll(await seite.locator(wahl + "[data-maus]").count() === 1, wahl + " ist nicht hervorgehoben");
    }
  });
  await schritt("Der Anker pendelt unter der Maus einmal zu Ende und ruht dann", async () => {
    /* Mitgeschrieben statt im rechten Augenblick nachgesehen: So hält es auch auf einem langsamen Rechner. */
    await seite.evaluate(() => {
      const echt = Element.prototype.animate; window.schwuenge = [];
      Element.prototype.animate = function animate(...a) {
        const lauf = echt.apply(this, a);
        if (this.matches(".anker-schwung")) { const s = { ab: performance.now(), zuEnde: null }; window.schwuenge.push(s); lauf.finished.then(() => { s.zuEnde = true; }, () => { s.zuEnde = false; }); }
        return lauf;
      };
      window.animateZurueck = () => { Element.prototype.animate = echt; };
    });
    await zurSeite(); await warte(2200);
    for (const bis = Date.now() + 5000; Date.now() < bis;) { await seite.locator(".sl-abrufen").hover(); await zurSeite(); await warte(80); }
    await warte(1500);
    const l = await seite.evaluate(() => { window.animateZurueck(); return window.schwuenge; }), wie = JSON.stringify(l);
    soll(l.length >= 2 && l.every((s) => s.zuEnde) && l.every((s, i) => !i || s.ab - l[i - 1].ab >= 1850), wie);
  });
  await schritt("Abrufen gehalten zeigt die Auswahl, geklickt beginnt die Runde", async () => {
    await gehe("/mehr", 900);
    await seite.locator(".sl-abrufen").hover(); await seite.mouse.down(); await warte(800); await seite.mouse.up();
    await seite.locator(".dialog").waitFor(); soll((await weg()).startsWith("/mehr"), "die Runde begann trotzdem");
    await seite.keyboard.press("Escape"); await warte(500);
    await seite.locator(".sl-abrufen").click(); await seite.locator(".abrufen .einschaetzung").waitFor();
    soll((await weg()).startsWith("/abrufen"), await weg());
    await seite.goBack(); await warte(700);
  });

  await schritt("Der Knopf klappt ganz weg und wieder auf, die Seite steht danach mittig", async () => {
    for (const s of ["/start", "/stapel/s0_0"]) {
      await gehe(s, 900);
      await knopf.click(); await warte(500);
      soll(await offen() === "zu" && !(await nav.isVisible()), s + ": die Leiste steht noch da");
      const k = await kasten(".leistenknopf"); soll(k.x < 30 && k.y < 30, "der Knopf steht bei " + JSON.stringify(k));
      await knopf.click(); await warte(500);
      soll(await offen() === "auf" && await nav.isVisible() && (await kasten(".seitenleiste")).x === 0, s + ": sie kommt nicht wieder");
    }
  });
  await schritt("Ein schneller Doppelklick und Strg+B mitten in der Bewegung enden sauber", async () => {
    await gehe("/start", 900); const vorher = await kasten(".startseite");
    await knopf.click(); await warte(90); await knopf.click({ force: true }); await warte(600);
    soll(await offen() === "auf" && JSON.stringify(await kasten(".startseite")) === JSON.stringify(vorher), "steht anders als vorher");
    await seite.keyboard.press("Control+b"); await warte(100); await seite.keyboard.press("Control+b"); await seite.keyboard.press("Control+b"); await warte(600);
    soll(await offen() === "zu", "nach dreimal Strg+B offen");
    soll(!(await seite.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect.getKeyframes().some((b) => b.translate && b.translate !== "none")).length)), "es gleitet noch etwas");
    await seite.keyboard.press("Control+b"); await warte(500);
  });
  await schritt("Beim Schreiben klappt Strg+B nichts", async () => {
    await gehe("/stapel/s0_0", 900); await seite.getByPlaceholder("Neue Frage").focus(); await seite.keyboard.press("Control+b"); await warte(400);
    soll(await offen() === "auf", "klappt beim Schreiben");
  });
  await schritt("Eingeklappt: für die Tastatur weg, gemerkt, und beim Laden gleich richtig", async () => {
    await gehe("/mehr", 900); await knopf.focus(); await seite.keyboard.press("Enter"); await warte(500);
    for (let i = 0; i < 12; i += 1) { await seite.keyboard.press("Tab"); soll(!(await seite.evaluate(() => Boolean(document.activeElement.closest(".seitenleiste")))), "die Tabtaste landet in der Leiste"); }
    soll(await gemerkt() === "true", "nicht gemerkt");
    await seite.addInitScript(() => { window.__lagen = new Set(); new MutationObserver(() => { const l = document.documentElement.dataset.leiste; if (l) window.__lagen.add(l); }).observe(document, { subtree: true, childList: true, attributes: true }); });
    await w.neuLaden(); await warte(500);
    soll(await seite.evaluate(() => [...window.__lagen].join()) === "zu", "beim Laden: " + await seite.evaluate(() => [...window.__lagen].join()));
  });
  await schritt("Auf keiner Seite verdeckt der Knopf etwas, und alles steht in der Mitte", async () => {
    const SEITEN = ["/start", "/stapel/s0_0", "/faecher", "/fach/f0", "/fach/f1/ordner/o1", "/ordner", "/suche", "/mehr", "/einstellungen/aussehen", "/statistik", "/auswertung", "/fehler", "/punkte", "/kalibrierung",
      "/pruefung", "/erklaeren", "/tutor", "/papierkorb", "/aehnlich", "/hilfe/klausurgewicht", "/abrufen/f1", "/stapel/s0_0/lernen", "/stapel/s0_0/karteikarten", "/stapel/s0_0/test", "/stapel/s0_0/zuordnen", "/stapel/s0_0/meteor", "/schnellrunde"];
    const falsch = [];
    for (const breite of [1440, 1100]) {
      await seite.setViewportSize({ width: breite, height: 900 });
      for (const s of SEITEN) {
        await gehe(s, 700);
        const m = await seite.evaluate(() => {
          window.scrollTo(0, 0);
          const k = document.querySelector(".leistenknopf"), r = k.getBoundingClientRect();
          const darunter = [...document.querySelectorAll("button, a, input, h1, h2, p, img, svg, [role=button]")].filter((e) => !k.contains(e) && !e.contains(k) && !e.closest('.seitenleiste, .nur-vorlesen, [aria-hidden=true], [style*="display: none"]') && getComputedStyle(e).visibility !== "hidden")
            .filter((e) => { const x = e.getBoundingClientRect(); return x.width && x.height && x.left < r.right && x.right > r.left && x.top < r.bottom && x.bottom > r.top; }).map((e) => e.className || e.tagName);
          const voll = document.documentElement.clientWidth;
          const mitten = [...document.querySelectorAll(".buehne > *")].filter((e) => e.getClientRects().length && !e.closest('[style*="display: none"]')).map((e) => e.getBoundingClientRect()).filter((x) => x.width > 200).map((x) => Math.round(x.left + x.width / 2 - voll / 2));
          return { darunter, mitten, quer: document.documentElement.scrollWidth - voll, oben: k.contains(document.elementFromPoint(r.x + 22, r.y + 22)) };
        });
        if (m.darunter.length || !m.oben || m.quer > 0 || m.mitten.some((x) => Math.abs(x) > 1)) falsch.push(breite + s + " " + JSON.stringify(m));
      }
    }
    await seite.setViewportSize({ width: 1440, height: 900 });
    soll(!falsch.length, falsch.join(" · "));
  });

  await schritt("In der Runde ist sie von selbst zu, danach wie vorher; aufgeklappt gilt es nur dort", async () => {
    await gehe("/start", 700); if (await offen() === "zu") await knopf.click(); await warte(400);
    await wartendeRunde();
    soll(await offen() === "zu" && await gemerkt() === "false", "in der Runde: " + await offen() + ", gemerkt: " + await gemerkt());
    await knopf.click(); await warte(500); soll(await offen() === "auf" && await gemerkt() === "false", "lässt sich dort nicht öffnen");
    await seite.keyboard.press("Control+b"); await warte(400);
    soll(await offen() === "zu" && await gemerkt() === "false", "merkt sich die Runde");
    await gehe("/mehr", 900); soll(await offen() === "auf", "danach zu");
  });
  await schritt("„Fortsetzen“ steht offen in der Leiste, zu schwebend in der Mitte, nie zweimal", async () => {
    soll(/noch \d+ von \d+/.test(await text(".sl-los")) && await seite.locator(".sl-balken > span").count() > 1, await text(".sl-los"));
    soll(!(await seite.locator(".fortsetzen").count()), "steht zweimal");
    await knopf.click(); await warte(500);
    const b = await kasten(".fortsetzen"); soll(b && Math.abs(b.x + b.b / 2 - 720) < 1, "nicht mittig: " + JSON.stringify(b));
    soll(!(await seite.locator(".sl-los").isVisible()), "steht zweimal");
    await knopf.click(); await warte(500);
  });
  await schritt("Im niedrigen Fenster rollt nur die Mitte", async () => {
    await seite.setViewportSize({ width: 1440, height: 520 }); await warte(300);
    await seite.locator(".sl-fach").last().hover(); await seite.locator(".sl-los").hover(); await warte(300);
    soll(!(await seite.locator("[data-maus]").count()), "auf „Fortsetzen“ bleibt ein Eintrag hell");
    await seite.locator(".sl-mitte").hover(); await seite.mouse.wheel(0, 600); await warte(300);
    const m = await seite.evaluate(() => ({ gerollt: document.querySelector(".sl-mitte").scrollTop, drin: [".sl-name", ".sl-abrufen", ".sl-los"].every((x) => { const r = document.querySelector(x).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) }));
    soll(m.gerollt > 0 && m.drin, JSON.stringify(m));
    await seite.setViewportSize({ width: 1440, height: 900 });
  });
  await schritt("Der Name führt zur Startseite, auch aus der Runde, und die Runde bleibt offen", async () => {
    await gehe("/abrufen/f0", 900); await knopf.click(); await warte(500);
    await seite.locator(".sl-name").click(); await warte(900);
    soll(await weg() === "/start" && await offen() === "auf", await weg() + " " + await offen());
    await seite.locator(".sl-los").waitFor();
    await seite.evaluate(() => localStorage.removeItem("kk:abrufRunden")); await w.neuLaden();
  });
  await schritt("Mit der Tastatur: Jeder Eintrag ist zu erreichen und klar umrandet", async () => {
    await gehe("/start", 700); await knopf.focus(); const namen = [];
    for (let i = 0; i < 6; i += 1) {
      await seite.keyboard.press("Tab");
      const m = await seite.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { name: e.innerText.trim(), rand: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2 }; });
      soll(m.rand, m.name + " ohne Rand"); namen.push(m.name);
    }
    soll(namen.join() === "Anchor,Abrufen,Start,Fächer,Stapel,Mehr", namen.join());
  });
  await schritt("Ruhige Oberfläche: Farben wechseln sofort, nichts bewegt sich", async () => {
    await seite.emulateMedia({ reducedMotion: "reduce" }); await warte(200);
    await seite.evaluate(() => { const echt = Element.prototype.animate; window.__bewegt = 0; Element.prototype.animate = function animate(...a) { window.__bewegt += 1; return echt.apply(this, a); }; });
    await seite.locator(".sl-abrufen").hover(); await nav.getByRole("button", { name: "Mehr", exact: true }).hover();
    await seite.keyboard.press("Control+b"); await warte(100); await seite.keyboard.press("Control+b"); await warte(100);
    const m = await seite.evaluate(() => ({ n: window.__bewegt, dauer: getComputedStyle(document.querySelector(".sl-flaeche")).transitionDuration }));
    soll(!m.n && m.dauer.split(",").every((d) => parseFloat(d) < 0.01), JSON.stringify(m));
    await seite.emulateMedia({ reducedMotion: null });
  });
  await schritt("Unter 1100 Punkten steht die Leiste unten, darüber links; nie beide, nie keine", async () => {
    await w.neuLaden();
    for (const [breite, wo] of [[1099, ".hauptleiste"], [1100, ".seitenleiste"], [900, ".hauptleiste"], [1440, ".seitenleiste"]]) {
      await seite.setViewportSize({ width: breite, height: 900 }); await warte(400);
      const da = await seite.evaluate(() => [".hauptleiste", ".seitenleiste"].filter((x) => document.querySelector(x)));
      soll(da.join() === wo, breite + ": " + da.join());
      if (wo === ".hauptleiste") { const b = await kasten(wo); soll(b.y > 700 && Math.abs(b.x + b.b / 2 - breite / 2) < 1, breite + " " + JSON.stringify(b)); }
    }
  });
}
