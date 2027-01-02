/* Die Seitenleiste am PC: Aufbau, Maus, Auswahl, Anker, drei Stufen, Runde, Fensterbreiten (Regeln 291, 308 bis 312). */
import { finger } from "../hilfen.mjs";

export const lage = { pc: true };

export async function pruefen(w) {
  const { seite, kontext, schritt, soll, warte, gehe, weg, text } = w;
  const nav = seite.locator(".seitenleiste"), knopf = seite.locator(".leistenknopf");
  const offen = () => seite.evaluate(() => document.documentElement.dataset.leiste);
  const gemerkt = () => seite.evaluate(() => localStorage.getItem("kk:seitenleiste"));
  const kasten = (wahl) => seite.evaluate((x) => { const r = document.querySelector(x)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, b: r.width, h: r.height, r: r.right, u: r.bottom }; }, wahl);
  const zurSeite = () => seite.mouse.move(900, 20);
  const stelle = async (ziel) => { for (let i = 0; i < 3 && await offen() !== ziel; i += 1) { await seite.locator(".sl-griff").focus().catch(() => {}); if (await offen() === "zu") await knopf.click(); else await seite.locator(".sl-griff").press("Enter"); await warte(400); } await zurSeite(); soll(await offen() === ziel, "Stufe " + ziel + " nicht erreicht"); };
  const mitteVon = async (wahl) => { const k = await kasten(wahl); return [k.x + k.b / 2, k.y + k.h / 2]; };
  const gewaehlt = () => seite.evaluate(() => document.querySelector("[data-ziel]")?.dataset.ort);
  const wartendeRunde = async () => {
    await gehe("/abrufen/f0"); await seite.locator(".abrufen .einschaetzung").waitFor(); await warte(500);
    await seite.keyboard.press("2"); await seite.locator(".abrufen .bewertung").waitFor(); await warte(700);
    await seite.keyboard.press("3"); await seite.locator(".abrufen .einschaetzung").waitFor(); await warte(500);
  };

  await gehe("/start", 900);
  await schritt("Von oben nach unten: Name, sechs Seiten, höchstens fünf Fächer, ganz unten Abrufen", async () => {
    const t = (await nav.innerText()).split("\n").filter(Boolean);
    soll(t.slice(0, 8).join() === "Anchor,Start,Fächer,Stapel,Punkte,Fehlerheft,Mehr,Zuletzt gelernt" && t.at(-1) === "Abrufen", t.join());
    const faecher = await seite.locator(".sl-fach").count();
    soll(faecher >= 1 && faecher <= 5, faecher + " Fächer");
    soll(!/\d/.test(t.slice(8).join("")), "Zahlen neben den Fächern: " + t.join());
    soll(/das meiste/.test(await seite.locator(".sl-fach .nur-vorlesen").first().textContent()), "kein Text fürs Vorlesen");
  });
  await schritt("Die offene Seite hat Fläche und Strich auf gleicher Höhe, beide gleiten mit", async () => {
    for (const [name, ziel] of [["Fächer", "/faecher"], ["Punkte", "/punkte"], ["Fehlerheft", "/fehler"], ["Mehr", "/mehr"], ["Start", "/start"]]) {
      await nav.getByRole("button", { name, exact: true }).click(); await zurSeite(); await warte(900);
      soll((await weg()).startsWith(ziel), name + " führt nach " + await weg());
      const e = await kasten(".sl-eintrag[data-ziel]"), f = await kasten(".sl-flaeche"), s = await kasten(".sl-strich"), n = await kasten(".seitenleiste");
      soll(Math.abs(e.y - f.y) < 1 && Math.abs(e.y + e.h / 2 - s.y - s.h / 2) < 1 && s.x < n.r && s.r >= n.r, name + " " + JSON.stringify([e, f, s, n]));
      soll(await seite.locator(".seitenleiste [aria-current=page]").innerText() === name, "fürs Vorlesen gilt etwas anderes");
    }
  });
  await schritt("Ein Fach aus der Liste ist selbst markiert, jedes andere unter „Fächer“", async () => {
    await seite.locator(".sl-fach").first().click(); await warte(900);
    const name = await seite.locator(".sl-fach[data-ziel] .sl-wort").innerText();
    soll((await weg()).startsWith("/fach/") && (await text(".zwei-rechts h1")) === name, await weg() + " " + name);
    const drin = await seite.locator(".sl-fach .sl-wort").allInnerTexts();
    await gehe("/faecher", 900);
    const andere = (await seite.locator(".fach-streifen").allInnerTexts()).map((t) => t.split("\n")[0]).find((n) => !drin.includes(n));
    await seite.locator(".fach-streifen", { hasText: andere }).click(); await warte(900);
    soll(await seite.locator(".sl-eintrag[data-ziel]").innerText() === "Fächer", andere + " markiert " + await seite.locator(".sl-eintrag[data-ziel]").innerText());
  });
  await schritt("Am PC leuchtet der Ort, der zu sehen ist: Ein Stapel von der Startseite steht unter „Stapel“", async () => {
    await gehe("/start", 700); await seite.evaluate(() => { location.hash = "/stapel/s0_0"; }); await warte(900);
    soll(await gewaehlt() === "3", "markiert ist " + await gewaehlt());
  });
  await schritt("Unter der Maus werden Zeichen und Wort eine Spur größer und hell, ohne Fläche, und nichts verrutscht", async () => {
    await gehe("/start", 900);
    for (const wahl of ['.sl-eintrag[data-ort="1"]', '.sl-eintrag[data-ort="punkte"]', '.sl-eintrag[data-ort="4"]', ".sl-fach"]) {
      const mass = () => seite.locator(wahl).first().evaluate((e) => ["sl-bild", "sl-wort"].map((k) => { const x = e.querySelector("." + k), b = x.getBoundingClientRect(); return { b: b.width, x: b.x + (k === "sl-bild" ? b.width / 2 : 0), farbe: getComputedStyle(x).color, flaeche: getComputedStyle(e).backgroundColor }; }));
      await zurSeite(); await warte(400); const ruhig = await mass(); await seite.locator(wahl).first().hover(); await warte(400); const da = await mass();
      soll(Math.abs(da[0].b / ruhig[0].b - 1.12) < 0.01 && Math.abs(da[1].b / ruhig[1].b - 1.05) < 0.01, wahl + " " + JSON.stringify([ruhig, da]));
      soll([0, 1].every((i) => Math.abs(da[i].x - ruhig[i].x) < 0.6 && da[i].farbe !== ruhig[i].farbe && da[i].flaeche === ruhig[i].flaeche), wahl + " rückt oder bleibt blass: " + JSON.stringify([ruhig, da]));
    }
  });
  await schritt("Auf Überschrift und Linie bleibt nichts hell, und der Finger setzt keine Hervorhebung", async () => {
    for (const wohin of [".sl-titel", ".sl-mitte hr"]) {
      await seite.locator(".sl-fach").first().hover(); soll(await seite.locator("[data-maus]").count() === 1, "nicht hervorgehoben");
      await seite.mouse.move(...await mitteVon(wohin)); await warte(50); soll(!(await seite.locator("[data-maus]").count()), wohin + ": es bleibt hell");
    }
    await zurSeite(); const e = await kasten('.sl-eintrag[data-ort="3"]');
    const g = await finger(kontext, seite); await g.tippen({ x: e.x + 60, y: e.y + 20 }); await warte(900);
    soll(await weg() === "/" || (await weg()).startsWith("/stapel"), "der Finger öffnet nichts: " + await weg());
    soll(!(await seite.locator("[data-maus]").count()), "nach dem Finger bleibt etwas hängen");
  });
  await schritt("Die Auswahl startet beim Drücken, alles zugleich; geöffnet wird beim Loslassen", async () => {
    await gehe("/start", 900); const punkt = () => seite.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".sl-fach .sl-lot")).transform).f);
    await seite.mouse.move(...await mitteVon(".sl-fach")); await seite.mouse.down(); await warte(400);
    const id = await seite.locator(".sl-fach").first().getAttribute("data-ort"), f = await kasten(".sl-flaeche"), e = await kasten(".sl-fach"), s = await kasten(".sl-strich");
    soll(await gewaehlt() === id && await weg() === "/start", "beim Drücken: " + await gewaehlt() + " " + await weg());
    soll(Math.abs(f.y + f.h / 2 - e.y - e.h / 2) < 1 && Math.abs(s.y + s.h / 2 - e.y - e.h / 2) < 1 && await punkt() === 3, JSON.stringify([f, e, s]));
    const zeiten = await seite.evaluate(() => [".sl-flaeche", ".sl-strich", ".sl-lot", ".sl-eintrag:not([data-maus])"].map((x) => { const c = getComputedStyle(document.querySelector(x)); return c.transitionDuration.split(",")[0] + c.transitionTimingFunction.split("), ")[0].replace(")", ""); }));
    soll(new Set(zeiten).size === 1 && zeiten[0].startsWith("0.24s"), zeiten.join(" | "));
    await seite.mouse.up(); await warte(900); soll(await weg() === "/fach/" + id, await weg()); await zurSeite(); await warte(400);
    soll(await punkt() === 3, "der Punkt bleibt nicht unten");
  });
  await schritt("Gezogen wandert die Auswahl mit, Loslassen öffnet, weit daneben geschieht nichts", async () => {
    await gehe("/start", 900);
    await seite.mouse.move(...await mitteVon('[data-ort="1"]')); await seite.mouse.down();
    for (const o of ["3", "punkte", "fehler"]) { await seite.mouse.move(...await mitteVon(`[data-ort="${o}"]`), { steps: 4 }); await warte(60); soll(await gewaehlt() === o, o + ": " + await gewaehlt()); }
    soll(await weg() === "/start", "schon geöffnet"); await seite.mouse.up(); await warte(900); soll((await weg()).startsWith("/fehler"), await weg());
    await gehe("/start", 900); await seite.mouse.move(...await mitteVon('[data-ort="1"]')); await seite.mouse.down();
    await seite.mouse.move(...await mitteVon('[data-ort="4"]'), { steps: 4 }); await seite.mouse.move(273 + 120, 300, { steps: 4 }); await warte(50); soll(await gewaehlt() === "0", "kehrt nicht zurück"); await seite.mouse.up(); await warte(600);
    soll(await weg() === "/start" && await gewaehlt() === "0" && !(await seite.locator("[data-maus]").count()), await weg() + " " + await gewaehlt());
    const [x, y] = await mitteVon(".sl-abrufen"); await seite.mouse.move(...await mitteVon('[data-ort="4"]')); await seite.mouse.down(); await seite.mouse.move(x, y, { steps: 5 }); await warte(800);
    soll(!(await seite.locator(".dialog").count()), "der Zug öffnet die Auswahl"); await seite.mouse.move(...await mitteVon('[data-ort="4"]'), { steps: 5 }); await seite.mouse.up(); await warte(900);
    soll((await weg()).startsWith("/mehr"), "Loslassen nach dem Umweg: " + await weg());
  });
  await schritt("Auf Abrufen ziehen Wort und Anker zur Maus, der Knopf steht still, danach ruht alles", async () => {
    await gehe("/mehr", 900); await zurSeite(); await warte(600);
    const lage = () => seite.evaluate(() => [".sl-ziehwort", ".sl-haken", ".sl-schwung"].map((x) => { const m = new DOMMatrix(getComputedStyle(document.querySelector(x)).transform); return [m.e, m.f, Math.atan2(m.b, m.a) * 180 / Math.PI]; }));
    const k = await kasten(".sl-abrufen"); await seite.mouse.move(k.r - 4, k.u - 4, { steps: 3 }); await warte(1800);
    const da = await lage(), nachher = await kasten(".sl-abrufen");
    soll(da[0][0] > 2 && da[0][0] <= 2.5 && da[1][0] > 1.3 && da[1][0] <= 1.7 && Math.abs(da[2][2]) > 1 && Math.abs(da[2][2]) < 2.6, JSON.stringify(da));
    soll(JSON.stringify(k) === JSON.stringify(nachher), "der Knopf bewegt sich");
    const bilder = () => seite.evaluate(async () => { const echt = window.requestAnimationFrame; let n = 0; window.requestAnimationFrame = (f) => { n += 1; return echt(f); }; await new Promise((f) => { setTimeout(f, 300); }); window.requestAnimationFrame = echt; return n; });
    soll(await bilder() === 0, "es läuft weiter, obwohl die Maus ruht");
    await zurSeite(); await warte(2500); soll((await lage()).flat().every((x) => x === 0) && await bilder() === 0, JSON.stringify(await lage()));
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

  await schritt("Der Knopf schaltet breit und schmal, jedes Zeichen bleibt an seinem Platz, der Name steht daneben", async () => {
    for (const s of ["/start", "/stapel/s0_0"]) {
      await gehe(s, 900); await zurSeite();
      const orte = () => seite.evaluate(() => [...document.querySelectorAll(".sl-bild, .sl-haken")].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y].map(Math.round).join(); }).join(" "));
      const vorher = await orte();
      await knopf.click(); const mitten = await orte(); await warte(500); await zurSeite();
      soll(await offen() === "schmal" && Math.round((await kasten(".sl-grund")).r) === 77 && (await kasten(".sl-eintrag")).b === 52, s + ": " + await offen() + JSON.stringify(await kasten(".sl-grund")));
      soll(await orte() === vorher && mitten === vorher, s + ": Zeichen rücken " + vorher + " / " + await orte());
      soll(await seite.evaluate(() => !document.elementFromPoint(150, 150).closest(".seitenleiste")), "die Leiste fängt daneben Klicks ab");
      for (const wahl of ['[data-ort="1"]', ".sl-fach", ".sl-abrufen"]) {
        await seite.locator(wahl).first().hover(); await warte(250); const z = await kasten(wahl), m = await kasten(".sl-schild");
        soll(await seite.locator(".sl-schild").evaluate((e) => getComputedStyle(e).opacity) === "1" && m.x >= 77 && Math.abs(m.y + m.h / 2 - z.y - z.h / 2) < 1.5 && await text(".sl-schild") === await text(wahl + " .sl-wort"), wahl + " " + await text(".sl-schild"));
      }
      await zurSeite(); await knopf.click(); await warte(500); soll(await offen() === "auf" && await orte() === vorher, s + ": sie kommt nicht wieder");
    }
  });
  await schritt("Der Rand rastet gezogen an drei Stellen ein, geklickt geht er weiter, auch mit Pfeiltasten", async () => {
    await gehe("/start", 700); await seite.mouse.move(273, 500); await seite.mouse.down();
    for (const [x, soller] of [[200, "auf"], [120, "schmal"], [10, "zu"], [90, "schmal"], [300, "auf"], [60, "schmal"]]) { await seite.mouse.move(x, 500, { steps: 3 }); await warte(350); soll(await offen() === soller, x + ": " + await offen()); }
    await seite.mouse.up(); await warte(200); soll(await offen() === "schmal" && await gemerkt() === "schmal", "Loslassen zählt als Klick");
    await seite.mouse.click(77, 500); await warte(400); soll(await offen() === "zu", "Klick auf schmal: " + await offen());
    await knopf.click(); await warte(400); soll(await offen() === "auf", "von weg nicht breit");
    await seite.locator(".sl-griff").focus(); await seite.keyboard.press("ArrowLeft"); await warte(300); soll(await offen() === "schmal", "Pfeil links"); await seite.keyboard.press("ArrowRight"); await warte(300); soll(await offen() === "auf", "Pfeil rechts");
  });
  await schritt("Ganz weg holt die Maus am Fensterrand die Leiste über die Seite, ohne sie zu schieben", async () => {
    await stelle("zu"); await warte(400); const vorher = await kasten(".startseite");
    soll(!(await nav.isVisible()) && await seite.locator(".sl-rand").isVisible(), "kein Griff am Rand");
    await seite.mouse.move(5, 400, { steps: 3 }); await warte(500);
    soll(await nav.isVisible() && (await kasten(".sl-grund")).r === 273 && JSON.stringify(await kasten(".startseite")) === JSON.stringify(vorher) && await offen() === "zu", "kommt nicht oder schiebt");
    await knopf.hover(); await warte(600); soll(await nav.isVisible(), "auf dem Knopf verschwindet sie");
    await zurSeite(); await warte(700); soll(!(await nav.isVisible()), "bleibt stehen");
    await seite.mouse.move(5, 400, { steps: 3 }); await warte(400); await nav.getByRole("button", { name: "Stapel", exact: true }).click(); await warte(900);
    soll(await weg() === "/" || (await weg()).startsWith("/stapel"), await weg()); await zurSeite(); await warte(700); soll(!(await nav.isVisible()) && await gemerkt() === "zu", "bleibt danach stehen");
    await seite.keyboard.press("Control+b"); await warte(400); soll(await offen() === "auf", "Strg+B holt sie nicht breit");
  });
  await schritt("Wer früher zugeklappt hatte, beginnt mit „ganz weg“", async () => {
    await seite.evaluate(() => { localStorage.removeItem("kk:seitenleiste"); localStorage.setItem("kk:seitenleisteZu", "true"); }); await w.neuLaden(); await warte(500);
    soll(await offen() === "zu", await offen()); await knopf.click(); await warte(400); await w.neuLaden(); await warte(500); soll(await offen() === "auf", "die neue Wahl gilt nicht");
    await seite.evaluate(() => localStorage.removeItem("kk:seitenleisteZu"));
  });
  await schritt("Ein schneller Doppelklick und Strg+B mitten in der Bewegung enden sauber", async () => {
    await gehe("/start", 900); const vorher = await kasten(".startseite");
    await knopf.click(); await warte(90); await knopf.click({ force: true }); await warte(600);
    soll(await offen() === "auf" && JSON.stringify(await kasten(".startseite")) === JSON.stringify(vorher), "steht anders als vorher");
    await seite.keyboard.press("Control+b"); await warte(100); await seite.keyboard.press("Control+b"); await seite.keyboard.press("Control+b"); await warte(600);
    soll(await offen() === "schmal", "nach dreimal Strg+B: " + await offen());
    soll(!(await seite.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect.getKeyframes().some((b) => b.translate && b.translate !== "none")).length)), "es gleitet noch etwas");
    await seite.keyboard.press("Control+b"); await warte(500);
  });
  await schritt("Beim Schreiben klappt Strg+B nichts", async () => {
    await gehe("/stapel/s0_0", 900); await seite.getByPlaceholder("Neue Frage").focus(); await seite.keyboard.press("Control+b"); await warte(400);
    soll(await offen() === "auf", "klappt beim Schreiben");
  });
  await schritt("Eingeklappt: für die Tastatur weg, gemerkt, und beim Laden gleich richtig", async () => {
    await gehe("/mehr", 900); await stelle("zu"); await knopf.focus();
    for (let i = 0; i < 12; i += 1) { await seite.keyboard.press("Tab"); soll(!(await seite.evaluate(() => Boolean(document.activeElement.closest(".seitenleiste")))), "die Tabtaste landet in der Leiste"); }
    soll(await gemerkt() === "zu", "nicht gemerkt");
    await seite.addInitScript(() => { window.__lagen = new Set(); new MutationObserver(() => { const l = document.documentElement.dataset.leiste; if (l) window.__lagen.add(l); }).observe(document, { subtree: true, childList: true, attributes: true }); });
    await w.neuLaden(); await warte(500);
    soll(await seite.evaluate(() => [...window.__lagen].join()) === "zu", "beim Laden: " + await seite.evaluate(() => [...window.__lagen].join()));
  });
  await schritt("Auf keiner Seite verdeckt der Knopf etwas, und alles steht in der Mitte", async () => {
    const SEITEN = ["/start", "/stapel/s0_0", "/faecher", "/fach/f0", "/fach/f1/ordner/o1", "/ordner", "/suche", "/mehr", "/einstellungen/aussehen", "/statistik", "/auswertung", "/fehler", "/punkte", "/kalibrierung",
      "/pruefung", "/erklaeren", "/tutor", "/papierkorb", "/aehnlich", "/hilfe/klausurgewicht", "/abrufen/f1", "/stapel/s0_0/lernen", "/stapel/s0_0/karteikarten", "/stapel/s0_0/test", "/stapel/s0_0/zuordnen", "/stapel/s0_0/meteor", "/schnellrunde"];
    const falsch = [];
    for (const [breite, stufe] of [[1440, "zu"], [1100, "zu"], [1100, "schmal"]]) {
      await seite.setViewportSize({ width: breite, height: 900 });
      if (stufe === "schmal") { await gehe("/start", 500); await knopf.click(); await warte(300); await knopf.click(); await warte(300); }
      for (const s of SEITEN) {
        await gehe(s, 700); await zurSeite();
        const m = await seite.evaluate(() => {
          window.scrollTo(0, 0);
          const k = document.querySelector(".leistenknopf"), r = k.getBoundingClientRect();
          const darunter = [...document.querySelectorAll("button, a, input, h1, h2, p, img, svg, [role=button]")].filter((e) => !k.contains(e) && !e.contains(k) && !e.closest('.seitenleiste, .nur-vorlesen, [aria-hidden=true], [style*="display: none"]') && getComputedStyle(e).visibility !== "hidden")
            .filter((e) => { const x = e.getBoundingClientRect(); return x.width && x.height && x.left < r.right && x.right > r.left && x.top < r.bottom && x.bottom > r.top; }).map((e) => e.className || e.tagName);
          const voll = document.documentElement.clientWidth, platz = document.documentElement.dataset.leiste === "schmal" ? 77 : 0;
          const mitten = [...document.querySelectorAll(".buehne > *")].filter((e) => e.getClientRects().length && !e.closest('[style*="display: none"]')).map((e) => e.getBoundingClientRect()).filter((x) => x.width > 200).map((x) => Math.round(x.left + x.width / 2 - (voll + platz) / 2));
          return { darunter, mitten, quer: document.documentElement.scrollWidth - voll, oben: k.contains(document.elementFromPoint(r.x + 22, r.y + 22)) };
        });
        if (m.darunter.length || !m.oben || m.quer > 0 || m.mitten.some((x) => Math.abs(x) > 1)) falsch.push(breite + stufe + s + " " + JSON.stringify(m));
      }
    }
    await seite.setViewportSize({ width: 1440, height: 900 });
    soll(!falsch.length, falsch.join(" · "));
  });

  await schritt("In der Runde ist sie von selbst zu, danach wie vorher; aufgeklappt gilt es nur dort", async () => {
    await gehe("/start", 700); await stelle("auf");
    await wartendeRunde();
    soll(await offen() === "zu" && await gemerkt() === "auf", "in der Runde: " + await offen() + ", gemerkt: " + await gemerkt());
    await seite.mouse.move(5, 400, { steps: 3 }); await warte(500); soll(!(await nav.isVisible()), "kommt in der Runde am Rand hervor");
    await knopf.click(); await warte(500); soll(await offen() === "auf" && await gemerkt() === "auf", "lässt sich dort nicht öffnen");
    await seite.keyboard.press("Control+b"); await warte(400);
    soll(await offen() === "zu" && await gemerkt() === "auf", "merkt sich die Runde");
    await gehe("/mehr", 900); soll(await offen() === "auf", "danach zu");
  });
  await schritt("„Fortsetzen“ steht breit und schmal in der Leiste, nur bei „weg“ schwebt es in der Mitte", async () => {
    soll(/noch \d+ von \d+/.test(await text(".sl-los")) && await seite.locator(".sl-balken > span").count() > 1, await text(".sl-los"));
    soll(!(await seite.locator(".fortsetzen").count()), "steht zweimal");
    await stelle("schmal"); soll(!(await seite.locator(".fortsetzen").count()) && (await kasten(".sl-los")).b === 52, "schmal schwebt es");
    await seite.locator(".sl-los").hover(); await warte(200); soll(/^Fortsetzen: ./.test(await text(".sl-schild")), await text(".sl-schild"));
    await stelle("zu");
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
    for (let i = 0; i < 7; i += 1) {
      await seite.keyboard.press("Tab");
      const m = await seite.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { name: e.innerText.trim(), rand: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2 }; });
      soll(m.rand, m.name + " ohne Rand"); namen.push(m.name);
    }
    soll(namen.join() === "Anchor,Start,Fächer,Stapel,Punkte,Fehlerheft,Mehr", namen.join());
  });
  await schritt("Ruhige Oberfläche: Farben wechseln sofort, nichts bewegt sich", async () => {
    await seite.emulateMedia({ reducedMotion: "reduce" }); await warte(200);
    await seite.evaluate(() => { const echt = Element.prototype.animate; window.__bewegt = 0; Element.prototype.animate = function animate(...a) { window.__bewegt += 1; return echt.apply(this, a); }; });
    await seite.locator(".sl-abrufen").hover(); await nav.getByRole("button", { name: "Mehr", exact: true }).hover();
    await seite.locator(".sl-abrufen").hover(); await warte(100);
    soll(await seite.evaluate(() => [".sl-ziehwort", ".sl-haken", ".sl-schwung"].every((x) => !document.querySelector(x).style.transform)), "der Anker zieht trotzdem");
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
