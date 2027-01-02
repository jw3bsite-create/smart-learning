/* Der erste Start auf den anderen Wegen: überspringen, anmelden, selbst schreiben, am PC, und noch einmal ansehen mit vorhandenen Karten. */
import { starteCloud } from "../../test/hilfen/cloud-nachbau.mjs";
import { probebestand } from "../../werkzeug/probe/bestand.js";
import { cloudAnschliessen, oeffnen, CLOUD_ADRESSE, CLOUD_SCHLUESSEL } from "../hilfen.mjs";

export const lage = {};
const ICH = { id: "ich", email: "ich@example.org" };
const WISCHT = new Set(["settings", "stellen", "ausgang"]);       // die Uhr der Bühne schreibt hier auch sonst

export async function pruefen({ adresse, schritt, soll, warte }) {
  const geraet = async (art, fn) => {
    const o = await oeffnen({ adresse, abitur: true, ...art });
    const { seite } = o;
    const g = { ...o, kurz: (name) => seite.getByRole("button", { name, exact: true }).first().click(),
      titel: (name) => seite.getByRole("heading", { name }).waitFor({ timeout: 8000 }),
      merker: (s) => seite.evaluate((x) => JSON.parse(localStorage.getItem("kk:" + x) || "null"), s),
      alles: () => seite.evaluate(() => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = async () => {
        const db = q.result, aus = {}; for (const a of db.objectStoreNames) aus[a] = await new Promise((g2) => { const r = db.transaction(a).objectStore(a).getAll(); r.onsuccess = () => g2(r.result); }); db.close(); f(aus); }; })) };
    try { await fn(g); soll(!o.fehler.length, o.fehler.join(" | ")); }
    catch (f) { f.message = "zu sehen: " + (await seite.evaluate(() => location.hash + " " + document.body.innerText).catch(() => "")).replace(/\s+/g, " ").slice(0, 300) + " | " + f.message; throw f; }
    finally { await o.schliessen(); }
  };

  await schritt("Alles überspringen: kein Fach, kein Jahr, keine Hinweise", () => geraet({ breite: 360, hoehe: 640 }, async (g) => {
    await g.kurz("Loslegen"); await g.kurz("Ich lerne für etwas anderes"); await g.kurz("Weiter"); await g.kurz("Weiter ohne Fach");
    soll(await g.seite.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "ragt hinaus");
    await g.kurz("Überspringen"); await g.kurz("Später, im Browser weiter"); await g.seite.locator(".hinweis-karte").waitFor(); await g.kurz("Überspringen");
    await g.seite.locator(".start-leer").waitFor(); await warte(300);
    soll(!(await g.alles()).subjects.length && (await g.merker("abitur")).jahr === null && !(await g.seite.locator(".hinweisrunde").count()), "etwas blieb");
  }));

  await schritt("Selbst schreiben am PC, nur mit Tasten: Der Stapel liegt im Fach, danach kommen die Hinweise links an der Leiste", () => geraet({ pc: true }, async (g) => {
    const { seite } = g, t = (x) => seite.keyboard.press(x);
    await g.titel("Lernen, was bleibt."); await t("Enter"); await g.titel("Wann machst du Abitur?"); await t("Escape"); await g.titel("Lernen, was bleibt.");
    await t("Enter"); await g.titel("Wann machst du Abitur?"); await t("Enter"); await g.titel("Wann machst du Abitur?");
    await seite.locator(".abi-jahre .pille").nth(1).focus(); await t("Space"); await warte(200); await seite.evaluate(() => document.activeElement.blur()); await t("Enter");
    await g.titel("Welche Fächer hast du?"); await seite.getByRole("button", { name: "Physik", exact: true }).focus(); await t("Space");
    await g.kurz("Weiter mit 1 Fach"); await seite.getByText("Selbst schreiben").click();
    await seite.waitForFunction(() => /^#\/stapel\/.+\/bearbeiten/.test(location.hash));
    await warte(600);
    const { subjects, sets } = await g.alles();
    soll(subjects.length === 1 && sets.length === 1 && sets[0].subjectId === subjects[0].id, "Stapel ohne Fach");
    soll((await g.merker("erststart")).schritt === "hinweise" && !(await seite.locator(".hinweisrunde").count()), "Hinweise mitten im Schreiben");
    await seite.evaluate(() => { location.hash = "/start"; });
    /* Der Stapel ist noch leer: Erst kommt die Rückfrage dazu, dann erst die Hinweise. */
    await seite.locator(".dialog").getByText("Leeren Stapel löschen?").waitFor(); await warte(500);
    soll(!(await seite.locator(".hinweisrunde").count()), "Hinweise liegen über der Rückfrage");
    await g.kurz("Behalten"); await seite.locator(".hinweisrunde.links").waitFor(); await warte(700);
    for (let i = 0; i < 5; i += 1) {
      const m = await seite.evaluate(() => { const k = document.querySelector(".hinweis-karte").getBoundingClientRect(), l = document.querySelector(".seitenleiste").getBoundingClientRect(); return { rechts: k.left > l.right, drin: k.top >= 0 && k.bottom <= innerHeight, fokus: document.activeElement.closest(".hinweis-karte") !== null }; });
      soll(m.rechts && m.drin && m.fokus, i + 1 + ": " + JSON.stringify(m));
      await t(i % 2 ? "Enter" : "ArrowRight"); await warte(500);
    }
    soll(!(await seite.locator(".hinweisrunde").count()) && (await seite.evaluate(() => location.hash)) === "#/start", "nicht zu Ende");
  }));

  /* Je Bild: wie hoch der Anker hängt, wie weit die Ansicht gefahren ist, wie die Schnur steht. */
  const mitschreiben = (seite, namen, abstand, dauer) => seite.evaluate(async ([liste, alle, ms]) => {
    const lage = () => { const m = (w) => new DOMMatrix(getComputedStyle(document.querySelector(w)).transform), l = m(".af-lot"); return { y: Math.hypot(l.e, l.f), k: -m(".af-welt").f, w: Math.atan2(l.b, l.a) * 180 / Math.PI }; };
    const bilder = [lage()], anfang = performance.now(); let i = 0;
    while (performance.now() - anfang < ms) {
      if (i < liste.length && performance.now() - anfang >= i * alle) { const n = liste[i]; i += 1; [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === n || b.getAttribute("aria-label") === n || b.title === n).click(); }
      await new Promise(requestAnimationFrame); bilder.push(lage());
    }
    return bilder;
  }, [namen, abstand, dauer]);
  const groesster = (b, k) => Math.max(...b.slice(1).map((x, i) => Math.abs(x[k] - b[i][k])));

  await schritt("Am PC fährt das Wasser mit jedem Schritt tiefer: ein Element, ein Ruck, kleines Schwingen, danach Ruhe", () => geraet({ pc: true }, async (g) => {
    const { seite } = g;
    await warte(300); await seite.evaluate(() => { document.querySelector(".ankerfeld").dataset.selbes = "ja"; });
    const b = await mitschreiben(seite, ["Loslegen"], 0, 1500), von = b[0], bis = b.at(-1);
    soll(bis.k > von.k + 400, "fährt nicht: " + von.k + " → " + bis.k);
    soll(Math.min(...b.map((x) => x.y)) < von.y - 3, "kein Ruck nach oben");
    const neigt = Math.max(...b.map((x) => Math.abs(x.w))); soll(neigt > 0.4 && neigt < 1.5, "neigt sich um " + neigt);
    await g.kurz("Ich lerne für etwas anderes");
    /* Schnell vor und zurück: Es lenkt um, statt zu springen. */
    const s = await mitschreiben(seite, ["Weiter", "Weiter ohne Fach", "Zurück", "Weiter ohne Fach", "Zurück", "Zurück"], 160, 2200);
    soll(groesster(s, "k") < 330 && groesster(s, "w") < 1, "springt: " + groesster(s, "k") + ", " + groesster(s, "w"));
    soll(await seite.evaluate(() => document.querySelector(".ankerfeld").dataset.selbes === "ja"), "das Feld ist neu entstanden");
    /* Steht alles, wird auch nichts mehr geschrieben. */
    await warte(4200);
    const n = await seite.evaluate(() => new Promise((f) => { let x = 0; const h = new MutationObserver((l) => { x += l.length; }); h.observe(document.querySelector(".ankerfeld"), { subtree: true, attributes: true }); setTimeout(() => { h.disconnect(); f(x); }, 400); }));
    soll(n === 0, "rechnet weiter: " + n);
    soll((await seite.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".af-lot")).transform).b)) === 0, "hängt schief");
  }));

  await schritt("Mit weniger Bewegung steht das Wasser sofort am Ziel, und kein Tier treibt", () => geraet({ pc: true }, async (g) => {
    const { seite } = g;
    await seite.emulateMedia({ reducedMotion: "reduce" }); await warte(200);
    const b = await mitschreiben(seite, ["Loslegen"], 0, 300);
    soll(new Set(b.map((x) => Math.round(x.k))).size === 2 && b.every((x) => x.w === 0), "bewegt sich");
    soll(!(await seite.evaluate(() => document.querySelector(".ankerfeld").getAnimations({ subtree: true }).length)), "ein Tier treibt");
  }));

  /* Am Handy, je Bild: welche Seiten wie weit zu sehen sind, wo sie stehen und wo die Kamera ist. */
  const zusehen = (seite, plan, dauer) => seite.evaluate(async ([liste, ms]) => {
    const deckt = (e) => Number(getComputedStyle(e).opacity), bilder = [], anfang = performance.now(); let i = 0;
    while (performance.now() - anfang < ms) {
      if (i < liste.length && performance.now() - anfang >= liste[i][0]) { const n = liste[i][1]; i += 1; [...document.querySelectorAll(".erst-blatt:not(.alt) button")].find((b) => b.innerText.trim().startsWith(n) || b.title === n || b.getAttribute("aria-label") === n).click(); }
      await new Promise(requestAnimationFrame);
      bilder.push({ blaetter: [...document.querySelectorAll(".erst-blatt")].map((b) => ({ name: b.dataset.bild, deckt: deckt(b) * deckt(b.firstElementChild), oben: Math.round(b.getBoundingClientRect().top), still: b.inert })),
        wasser: getComputedStyle(document.querySelector(".tauchfeld")).display !== "none", kamera: new DOMMatrix(getComputedStyle(document.querySelector(".tf-welt")).transform).f });
    }
    return bilder;
  }, [plan, dauer]);
  const sauber = (b, ziel) => {
    const doppelt = b.find((x) => x.blaetter.filter((y) => y.deckt > 0.02).length > 1); soll(!doppelt, "zwei Seiten zugleich: " + JSON.stringify(doppelt));
    const laut = b.find((x) => x.blaetter.length > 1 && x.blaetter.filter((y) => !y.still).length !== 1); soll(!laut, "alte Seite nicht stillgelegt: " + JSON.stringify(laut));
    const e = b.at(-1); soll(e.blaetter.length === 1 && e.blaetter[0].name === ziel && e.blaetter[0].deckt === 1 && e.blaetter[0].oben === 0 && e.wasser === (ziel === "willkommen"), "steht nicht richtig: " + JSON.stringify(e));
  };

  for (const [breite, hoehe] of [[390, 844], [360, 640]]) await schritt(`Am Handy taucht die Kamera einmal ab, sonst wechseln die Seiten ruhig (${breite} × ${hoehe})`, () => geraet({ breite, hoehe }, async (g) => {
    const { seite } = g, geht = async (plan, ziel, dauer = 1100) => { const b = await zusehen(seite, plan, dauer); sauber(b, ziel); return b; };
    const tief = -1.4 * hoehe;
    const hin = await geht([[0, "Loslegen"]], "abi"); soll(Math.min(...hin.map((x) => x.kamera)) < tief * 0.8, "fährt nicht");
    soll(await seite.evaluate(() => document.activeElement.tagName + document.activeElement.innerText) === "H1Wann machst du Abitur?", "Fokus nicht in der neuen Seite");
    await geht([[0, "Zurück"]], "willkommen");
    /* Unterwegs umgelenkt geht es weiter, wo die Kamera ist. */
    await geht([[0, "Loslegen"], [280, "Zurück"]], "willkommen", 1500);
    await geht([[0, "Loslegen"], [150, "Zurück"], [300, "Loslegen"], [600, "Zurück"], [750, "Loslegen"]], "abi", 2000);
    await seite.getByRole("button", { name: "2028", exact: true }).click();
    const ruhig = await geht([[0, "Weiter"]], "faecher", 700); soll(ruhig.every((x) => !x.wasser && x.blaetter.every((y) => !y.oben)), "beim ruhigen Wechsel bewegt sich etwas");
    await geht([[0, "Zurück"], [60, "Weiter"], [130, "Zurück"], [450, "Weiter"]], "faecher", 1300);
    await seite.evaluate(() => scrollTo(0, 400)); const rollte = await seite.evaluate(() => scrollY);
    const b = await geht([[0, "Weiter"]], "karten", 700); soll(b.filter((x) => x.blaetter.some((y) => y.name === "faecher" && y.deckt > 0.1)).every((x) => x.blaetter.find((y) => y.name === "faecher").oben === -rollte), "die alte Seite springt an den Anfang");
    soll(await seite.evaluate(() => scrollY) === 0, "die neue beginnt nicht oben");
    await geht([[0, "Zurück"], [40, "Zurück"], [420, "Zurück"]], "willkommen", 1700);
    await geht([[0, "Ich habe"]], "schon"); await geht([[0, "Zurück"]], "willkommen");
    /* Mittendrin neu geladen steht der nächste Schritt gleich da. */
    await seite.evaluate(() => { [...document.querySelectorAll("button")].find((x) => x.innerText === "Loslegen").click(); }); await warte(250); await seite.reload(); await g.titel("Wann machst du Abitur?");
    sauber(await zusehen(seite, [], 100), "abi");
  }));

  await schritt("Am Handy schwingt nur das Willkommen, ohne Rechnung im Skript; mit weniger Bewegung steht alles", () => geraet({}, async (g) => {
    const { seite } = g, regt = () => seite.evaluate(() => document.querySelector(".erststart").getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
    soll(await regt() === 3, "bewegt sich: " + await regt());
    soll(await seite.evaluate(() => new Promise((f) => { let x = 0; const h = new MutationObserver((l) => { x += l.length; }); h.observe(document.querySelector(".erststart"), { subtree: true, attributes: true, childList: true }); setTimeout(() => { h.disconnect(); f(x); }, 400); })) === 0, "rechnet in Ruhe");
    soll(await seite.evaluate(() => ![...document.querySelectorAll(".erststart, .erststart *")].some((x) => getComputedStyle(x).position === "fixed")), "etwas steht fest");
    await zusehen(seite, [[0, "Loslegen"]], 1100); soll(await regt() === 0, "unten bewegt sich noch etwas");
    await seite.emulateMedia({ reducedMotion: "reduce" }); await warte(100);
    const b = await zusehen(seite, [[0, "Zurück"]], 250); sauber(b, "willkommen"); soll(b.slice(1).every((x) => x.blaetter.length === 1) && await regt() === 0, "bewegt sich trotzdem");
  }));

  await schritt("Mitbringen bis zum Ende: Der Stapel liegt im Fach, auf der Startseite warten die Hinweise", () => geraet({}, async (g) => {
    const { seite } = g;
    await g.kurz("Loslegen"); await g.kurz("Ich lerne für etwas anderes"); await g.kurz("Weiter"); await g.kurz("Englisch"); await g.kurz("Weiter mit 1 Fach");
    await seite.getByText("Mitbringen").click(); await seite.locator(".dialog").getByText("Aus Text oder Liste").click();
    await seite.locator(".dialog textarea").first().fill("to become\twerden\nto get\tbekommen"); await warte(400);
    await seite.locator(".dialog .knopf.voll").last().click(); await warte(500);
    if (await seite.locator(".dialog .knopf.voll").count()) await seite.locator(".dialog .knopf.voll").last().click();
    await seite.waitForFunction(() => location.hash.startsWith("#/stapel/")); await warte(600);
    const { subjects, sets, cards } = await g.alles();
    soll(subjects.length === 1 && sets[0].subjectId === subjects[0].id && cards.length === 2, [subjects.length, sets.length, cards.length].join());
    await g.kurz("Zurück"); await g.titel("Hol dir Anchor auf den Home-Bildschirm.");
    /* Mit eigenen Karten steht beim iPhone, wie sie mitkommen. */
    soll(!(await seite.locator(".home-mitnehmen").count()), "auf Android sind sie schon da");
    await g.kurz("iPhone"); await g.kurz("Cloud einrichten"); await seite.waitForFunction(() => location.hash === "#/einstellungen/cloud"); await seite.locator(".hauptleiste").waitFor();
    await seite.evaluate(() => { location.hash = "/start"; }); await g.kurz("Später, im Browser weiter"); await seite.locator(".hinweis-karte").waitFor();
  }));

  await schritt("Schon benutzt, mit Konto: anmelden, die Karten kommen, der Rest entfällt", async () => {
    const cloud = await starteCloud({ konto: ICH });
    try {
      await geraet({}, async (g) => {
        const { seite } = g;
        await cloudAnschliessen(seite, cloud);
        await g.kurz("Ich habe ein Konto oder eine Einladung"); await g.titel("Willkommen zurück."); await g.seite.getByText("Aus meinem Konto").click(); await g.titel("Dein Konto");
        await g.kurz("Zurück"); await g.titel("Willkommen zurück."); await g.seite.getByText("Aus meinem Konto").click();
        await g.kurz("Projekt eintragen");
        await seite.getByLabel("Adresse (Project URL)").fill(CLOUD_ADRESSE); await seite.getByLabel("Öffentlicher Schlüssel").fill(CLOUD_SCHLUESSEL);
        await g.kurz("Merken"); await seite.getByLabel("E-Mail").fill(ICH.email);
        await seite.getByLabel("Passwort", { exact: true }).fill("drei-zufaellige-woerter"); await g.kurz("Anmelden");
        await seite.locator(".hauptleiste").waitFor({ timeout: 8000 }); await warte(800);
        soll((await g.merker("erststart")).schritt === "fertig" && !(await seite.locator(".hinweisrunde, .erststart").count()), "es geht noch weiter");
      });
    } finally { cloud.zu(); }
  });

  await schritt("Eingeladen, noch kein Konto: gleich anlegen, Mail bestätigen, und die Einführung entfällt", async () => {
    const cloud = await starteCloud({ konto: ICH });
    try {
      await geraet({}, async (g) => {
        const { seite } = g;
        await cloudAnschliessen(seite, cloud);
        await g.kurz("Ich habe ein Konto oder eine Einladung"); await seite.getByText("Aus meinem Konto").click(); await g.titel("Dein Konto"); await g.kurz("Projekt eintragen");
        await seite.getByLabel("Adresse (Project URL)").fill("https://anchor.beispiel.de/?zugang=" + encodeURIComponent(Buffer.from(JSON.stringify({ url: CLOUD_ADRESSE, key: CLOUD_SCHLUESSEL })).toString("base64"))); await g.kurz("Merken");
        await seite.getByText("Neues Konto anlegen").click();
        await seite.getByLabel("E-Mail").fill(ICH.email); await seite.getByLabel("Passwort", { exact: true }).fill("drei-zufaellige-woerter"); await g.kurz("Konto anlegen");
        await seite.getByText("Bestätige es noch").waitFor(); if (process.env.BILD) await seite.screenshot({ path: process.env.BILD });
        /* So kommt man aus der Mail zurück. */
        const s = cloud.sitzung(); await seite.goto("about:blank");
        await seite.goto(adresse + "#access_token=" + s.access_token + "&refresh_token=r&expires_in=86400&expires_at=" + s.expires_at + "&token_type=bearer&type=signup");
        await seite.getByText("Deine Adresse ist bestätigt").waitFor();
        await seite.evaluate(() => { location.hash = "/start"; }); await seite.locator(".hauptleiste").waitFor({ timeout: 8000 }); await warte(600);
        soll((await g.merker("erststart")).schritt === "fertig" && !(await seite.locator(".hinweisrunde, .erststart").count()), "die Einführung kommt trotzdem");
      });
    } finally { cloud.zu(); }
  });

  await schritt("Aus der Mail zurück, während der erste Start bei der Anmeldung steht: Das Fenster für das neue Passwort kommt", async () => {
    const cloud = await starteCloud({ konto: ICH });
    try {
      await geraet({}, async (g) => {
        const { seite } = g;
        await cloudAnschliessen(seite, cloud);
        await g.kurz("Ich habe ein Konto oder eine Einladung"); await seite.getByText("Aus meinem Konto").click(); await g.kurz("Projekt eintragen");
        await seite.getByLabel("Adresse (Project URL)").fill(CLOUD_ADRESSE); await seite.getByLabel("Öffentlicher Schlüssel").fill(CLOUD_SCHLUESSEL); await g.kurz("Merken"); await seite.getByLabel("E-Mail").waitFor();
        let verspaetet = 0;
        /* Die Bibliothek der Cloud kommt spät: Die Anmeldeseite des ersten Starts steht dann schon, wenn die Rückkehr fertig ist. */
        await seite.route(/\/assets\/dist-[^/]*\.js/, async (w) => { verspaetet += 1; await warte(1200); await w.continue(); });
        for (const art of ["recovery", "signup"]) {
          await seite.evaluate(() => { localStorage.removeItem("karteikasten-anmeldung"); localStorage.setItem("kk:erststart", '{"schritt":"konto"}'); });
          const s = cloud.sitzung(); await seite.goto("about:blank");
          await seite.goto(adresse + "#access_token=" + s.access_token + "&refresh_token=r&expires_in=86400&expires_at=" + s.expires_at + "&token_type=bearer&type=" + art);
          await (art === "recovery" ? seite.locator(".dialog").getByText("Neues Passwort").first() : seite.getByText("Deine Adresse ist bestätigt")).waitFor({ timeout: 10000 }); await warte(500);
          soll(await seite.evaluate(() => location.hash) === "#/einstellungen/cloud", "gelandet auf " + await seite.evaluate(() => location.hash));
        }
        soll(verspaetet, "die Bibliothek heißt anders, hier wird nichts mehr geprüft");
      });
    } finally { cloud.zu(); }
  });

  await schritt("Ein Zugang aus einem Link geht vor: Der erste Start verdeckt die Anmeldung nicht", () => geraet({}, async (g) => {
    await g.seite.goto("about:blank");
    await g.seite.goto(adresse + "?zugang=" + encodeURIComponent(Buffer.from(JSON.stringify({ url: CLOUD_ADRESSE, key: CLOUD_SCHLUESSEL })).toString("base64")));
    await g.seite.locator(".dialog").getByText("Cloud eintragen?").waitFor();
    await g.kurz("Eintragen"); await g.seite.getByLabel("E-Mail").waitFor();
  }));

  const bestand = probebestand();
  await schritt("Mit Karten kommt nichts von selbst; noch einmal ansehen ändert nichts", () => geraet({ bestand }, async (g) => {
    const { seite } = g;
    /* Beim ersten Öffnen war das Gerät leer, erst danach kamen die Karten. */
    await seite.locator(".hauptleiste").waitFor(); soll(!(await seite.locator(".erststart, .hinweisrunde").count()), "erster Start trotz Karten");
    await seite.evaluate(() => { location.hash = "/einstellungen"; }); await warte(1500);
    const bild = async () => JSON.stringify(Object.fromEntries(Object.entries(await g.alles()).filter(([a]) => !WISCHT.has(a))));
    const merker = () => seite.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((s) => /erststart|abitur/.test(s)).map((s) => [s, localStorage.getItem(s)])));
    const vorher = await bild(), vorherMerker = await merker();
    await seite.getByText("Einführung noch einmal ansehen").click(); await g.titel("Lernen, was bleibt.");
    soll(!(await seite.getByText("Ich habe ein Konto oder eine Einladung").count()), "bietet die Anmeldung an");
    await g.kurz("Einführung schließen"); await seite.getByText("Einführung noch einmal ansehen").click();
    await g.kurz("Loslegen"); await seite.locator(".abi-jahre .pille").nth(2).click(); await g.kurz("Weiter");
    soll(await seite.locator(".erst-fach[aria-pressed=true]").count() > 0, "eigene Fächer nicht gezeigt");
    await seite.locator(".erst-fach[aria-pressed=false]").first().click(); await seite.locator(".erst-fuss .knopf").click();
    await seite.getByText("Selbst schreiben").click(); await g.kurz("Später, im Browser weiter"); await seite.locator(".hinweis-karte").waitFor();
    for (let i = 0; i < 5; i += 1) { await seite.locator(".hinweis-fuss .knopf").click(); await warte(150); }
    await warte(2500);
    soll(await merker() === vorherMerker, "Merker geändert: " + await merker()); soll(await bild() === vorher, "Bestand geändert");
    await seite.reload(); await warte(1200); soll(!(await seite.locator(".erststart, .hinweisrunde").count()), "kommt nach dem Neuladen wieder");
  }));

  await schritt("Nach drei Runden einmal das Konto, danach nie wieder; die Cloud erklärt sich einmal", () => geraet({ bestand: { ...bestand,
    sessions: [1, 2, 3].map((i) => ({ id: "z" + i, modus: "abrufen", setId: null, gesamt: 5, richtig: 4, createdAt: i, updatedAt: i })) } }, async (g) => {
    const { seite } = g, blatt = seite.locator(".dialog");
    await blatt.getByText("Auch am PC weiterlernen?").waitFor({ timeout: 6000 });
    await blatt.getByRole("button", { name: "Jetzt nicht" }).click(); await warte(500);
    await seite.reload(); await warte(2600); soll(!(await seite.locator(".dialog").count()), "fragt wieder");
    await seite.evaluate(() => { location.hash = "/einstellungen/cloud"; }); await seite.getByText("Am Handy anfangen, am PC weitermachen.").waitFor();
    await g.kurz("Erst mal ohne"); await warte(500); await seite.evaluate(() => { location.hash = "/einstellungen/cloud"; });
    await g.kurz("Was macht die Cloud?"); await seite.getByText("Neues Gerät: Anmelden, und deine Karten sind da.").waitFor();
  }));

}
