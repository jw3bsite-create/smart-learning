/* Geräte verbinden und das Konto wechseln: Was wird gefragt, und was geht wohin? */

import { starteCloud } from "../../test/hilfen/cloud-nachbau.mjs";
import { cloudAnschliessen, oeffnen, CLOUD_ADRESSE, CLOUD_SCHLUESSEL } from "../hilfen.mjs";

export const lage = { leer: true };

const ICH = { id: "ich", email: "ich@example.org" }, ANDERE = { id: "andere", email: "andere@example.org" };
const KARTEN = { sets: [{ id: "s1", title: "Romantik", updatedAt: 1, createdAt: 1, richtungen: ["td"] }],
  cards: [{ id: "k1", setId: "s1", term: "Novalis", definition: "Blaue Blume", order: 0, updatedAt: 1 }] };
const EINRICHTEN = "?zugang=" + encodeURIComponent(Buffer.from(JSON.stringify({ url: CLOUD_ADRESSE, key: CLOUD_SCHLUESSEL })).toString("base64"));
/* So kommt man aus einer Mail zurück. */
const ausMail = (cloud, art) => { const s = cloud.sitzung(); return "#access_token=" + s.access_token + "&refresh_token=r&expires_in=86400&expires_at=" + s.expires_at + "&token_type=bearer&type=" + art; };

export async function pruefen({ adresse, schritt, soll, warte }) {
  /* Ein eigenes Gerät je Weg; `fragen()` nennt jede Rückfrage, die darauf erschien. */
  const geraet = async (cloud, bestand, fn) => {
    const o = await oeffnen({ adresse, bestand, vorher: (k) => k.addInitScript(() => {
      let zuletzt = "";
      setInterval(() => {
        const t = document.querySelector(".dialog h2, .dialog h1")?.innerText || "";
        if (t && t !== zuletzt) localStorage.setItem("fragen", JSON.stringify([...JSON.parse(localStorage.getItem("fragen") || "[]"), t]));
        zuletzt = t;
      }, 30);
    }) });
    const { seite } = o;
    await cloudAnschliessen(seite, cloud);
    const g = { ...o, fragen: () => seite.evaluate(() => JSON.parse(localStorage.getItem("fragen") || "[]")),
      oeffne: async (teil, pause = 1500) => { await seite.goto("about:blank"); await seite.goto(adresse + teil); await warte(pause); },
      klick: (name) => seite.locator(".dialog").getByRole("button", { name, exact: true }).click(),
      zeile: (name) => seite.locator(".listenzeile", { hasText: name }).first(),
      anmelden: async (email, knopf = "Anmelden") => { await seite.getByLabel("E-Mail").fill(email); await seite.getByLabel("Passwort", { exact: true }).fill("drei-zufaellige-woerter"); await seite.getByRole("button", { name: knopf, exact: true }).click(); },
      eintragen: async () => {
        await seite.evaluate(() => { window.location.hash = "/einstellungen/cloud"; });
        await seite.getByRole("button", { name: "Projekt eintragen" }).click();
        await seite.getByLabel("Adresse (Project URL)").fill(CLOUD_ADRESSE); await seite.getByLabel("Öffentlicher Schlüssel").fill(CLOUD_SCHLUESSEL);
        await seite.getByRole("button", { name: "Merken" }).click(); await seite.getByText("Dein Projekt antwortet.").waitFor();
      },
      fertig: () => seite.getByText("Zuletzt abgeglichen heute").waitFor({ timeout: 15000 }),
      ausDb: (ablage) => seite.evaluate((a) => new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => { const r = q.result.transaction(a).objectStore(a).getAll(); r.onsuccess = () => { q.result.close(); f(r.result.filter((x) => !x.deleted)); }; }; }), ablage) };
    try { await fn(g); soll(!o.fehler.length, o.fehler.join(" | ")); }
    /* Das Bild am Ende zeigt nur die gemeinsame Seite, darum steht hier, was dieses Gerät zeigte. */
    catch (f) { f.message = "zu sehen: " + (await seite.evaluate(() => location.hash + " " + document.body.innerText).catch(() => "")).replace(/\s+/g, " ").slice(0, 400) + " | " + f.message; throw f; }
    finally { await o.schliessen(); }
  };
  const titel = (cloud) => [...cloud.zeilen.values()].map((z) => z.daten.term || z.daten.title).filter(Boolean).sort().join(", ");
  const mitCloud = async (fn) => { const cloud = await starteCloud({ konto: ICH }); try { await fn(cloud); } finally { cloud.zu(); } };

  await schritt("Der eigene Link am zweiten Gerät: eine Frage mit der Adresse, dann anmelden", () => mitCloud(async (cloud) => {
    await geraet(cloud, null, async (g) => {
      await g.oeffne(EINRICHTEN);
      soll((await g.seite.locator(".dialog").innerText()).includes("klicktest.supabase.co"), "die Adresse fehlt");
      await g.klick("Nicht eintragen");
      await g.seite.getByRole("button", { name: "Projekt eintragen" }).waitFor();
      await g.oeffne(EINRICHTEN);
      await g.klick("Eintragen");
      await g.anmelden(ICH.email); await g.fertig();
      await g.oeffne(EINRICHTEN);
      await g.seite.getByText("schon eingetragen").waitFor();
      soll((await g.fragen()).join() === "Cloud eintragen?,Cloud eintragen?", "gefragt: " + (await g.fragen()).join(", "));
    });
  }));

  await schritt("Konto anlegen, Mail bestätigen, Passwort zurücksetzen am Gerät mit Karten: keine Frage", () => mitCloud(async (cloud) => {
    await geraet(cloud, KARTEN, async (g) => {
      await g.eintragen();
      await g.zeile("Neues Konto anlegen").click();
      await g.seite.getByText("kann technisch alles lesen").waitFor();
      await g.anmelden(ICH.email, "Konto anlegen");
      await g.seite.getByText("Bestätige es noch").waitFor();
      await g.oeffne(ausMail(cloud, "signup")); await g.fertig();
      soll(titel(cloud) === "Novalis, Romantik", "in der Cloud: " + titel(cloud));
      await g.zeile("Hier abmelden").click(); await g.klick("Abmelden");
      await g.seite.getByLabel("E-Mail").fill(ICH.email); await g.zeile("Passwort vergessen").click();
      await g.seite.getByText("ist ein Link unterwegs").waitFor();
      await g.oeffne(ausMail(cloud, "recovery"));
      await g.seite.locator(".dialog").getByText("Neues Passwort").first().waitFor();
      const f = (await g.fragen()).filter((x) => !["Dein Projekt", "Hier abmelden?"].includes(x) && !/Passwort/.test(x));
      soll(!f.length, "gefragt: " + f.join(", "));
    });
  }));

  await schritt("Passwort zurücksetzen: Leert die Bibliothek die Adresse erst spät, bleibt man trotzdem dort", () => mitCloud(async (cloud) => {
    await geraet(cloud, null, async (g) => {
      await g.eintragen();
      await g.seite.context().addInitScript(() => window.addEventListener("wolke-rueckkehr", () => { window.location.hash = ""; }));
      await g.oeffne(ausMail(cloud, "recovery"));
      await g.seite.locator(".dialog").getByText("Neues Passwort").first().waitFor();
      soll((await g.seite.evaluate(() => location.hash)) === "#/einstellungen/cloud", "gelandet auf " + await g.seite.evaluate(() => location.hash));
    });
  }));

  await schritt("Ein Link mit einer Anmeldung: erst fragen, nach dem Nein bleibt alles nur hier", () => mitCloud(async (cloud) => {
    await geraet(cloud, KARTEN, async (g) => {
      await g.eintragen();
      await g.oeffne(ausMail(cloud, "magiclink"), 3000);
      soll((await g.seite.locator(".dialog").innerText()).includes(ICH.email), "das Konto fehlt");
      await g.klick("Nein, abmelden"); await g.seite.getByLabel("E-Mail").waitFor();
      await g.oeffne("#/start", 3000);
      soll(!cloud.zeilen.size && !cloud.dateien.size, "es ging etwas hinaus: " + titel(cloud));
      soll((await g.ausDb("cards")).length === 1, "die Karte fehlt hier");
      await g.oeffne(ausMail(cloud, "magiclink"), 3000);
      await g.klick("Ja, mein Konto"); await g.fertig();
      soll(titel(cloud) === "Novalis, Romantik", "in der Cloud: " + titel(cloud));
      const vorher = (await g.fragen()).length;
      await g.oeffne(ausMail(cloud, "magiclink"), 3000);
      soll((await g.fragen()).length === vorher, "das verbundene Gerät fragt noch einmal");
    });
  }));

  await schritt("Kontowechsel: der andere findet nichts vor, der erste bekommt alles zurück", () => mitCloud(async (cloud) => {
    const zweite = await starteCloud({ konto: ANDERE });
    try {
      await geraet(cloud, KARTEN, async (g) => {
        const abmelden = async () => { await g.zeile("Hier abmelden").click(); await g.klick("Abmelden"); await g.seite.getByLabel("E-Mail").waitFor(); };
        /* „Zuletzt abgeglichen“ steht noch vom Vorgänger da: auf das neue Konto und dessen ersten Abgleich warten. */
        const gehoert = async (id) => {
          for (let i = 0; i < 60; i++) {
            const e = Object.fromEntries((await g.ausDb("settings")).map((x) => [x.key, x.value]));
            if (e.wolkeKonto?.id === id && e.wolkeZuletzt > 0) return;
            await warte(250);
          }
          throw new Error("das Gerät gehört noch nicht zu " + id);
        };
        /* Die Zahl steht erst da, wenn die Kopien gelesen sind. */
        const kopien = async () => { await g.oeffne("#/einstellungen/daten"); const wert = g.zeile("Kopien auf diesem Gerät").locator(".zeile-wert"); await wert.waitFor(); return wert.innerText(); };
        const hier = async () => (await g.ausDb("cards")).map((k) => k.term).sort().join(", ");
        await g.eintragen(); await g.anmelden(ICH.email); await g.fertig();
        await g.seite.evaluate(() => {
          localStorage.setItem("kk:thema:s1", '"angefangener Text"');
          return new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => {
            const t = q.result.transaction(["settings", "kilog", "cards"], "readwrite");
            t.objectStore("settings").put({ key: "ki", value: { anbieter: "openai", modell: "probe", schluessel: "kurz" } });
            t.objectStore("kilog").put({ id: "p1", zeit: 1, zweck: "x" });
            t.objectStore("cards").put({ id: "k2", setId: "s1", term: "nie in der Cloud", definition: "x", order: 1, updatedAt: 2 });
            t.oncomplete = () => { q.result.close(); f(); };
          }; });
        });
        await cloudAnschliessen(g.seite, zweite); await abmelden();
        /* Beim Abmelden gleicht Anchor noch ab; hier hat es die zweite Cloud nicht angenommen. */
        await g.anmelden(ANDERE.email);
        const laden = g.seite.waitForEvent("download");
        await g.seite.locator(".dialog").getByRole("button", { name: /neu beginnen/ }).click(); await laden; await gehoert(ANDERE.id);
        soll((await hier()) === "", "noch da: " + await hier());
        soll(!zweite.zeilen.size || !titel(zweite), "im anderen Konto gelandet: " + titel(zweite));
        soll(!(await g.ausDb("kilog")).length && !(await g.ausDb("settings")).find((s) => s.key === "ki").value, "Sprachmodell noch eingerichtet");
        soll(!(await g.seite.evaluate(() => localStorage.getItem("kk:thema:s1"))), "der angefangene Text ist noch da");
        const fremde = await kopien();
        soll(fremde === "keine", "fremde Kopien: " + fremde);
        await g.oeffne("#/einstellungen/cloud"); await abmelden();
        await cloudAnschliessen(g.seite, cloud); await g.anmelden(ICH.email);
        await g.seite.locator(".dialog").getByRole("button", { name: /neu beginnen/ }).click(); await gehoert(ICH.id);
        soll((await hier()) === "Novalis, nie in der Cloud", "zurück kam: " + await hier());
        soll(titel(cloud) === "Novalis, Romantik, nie in der Cloud", "in der Cloud: " + titel(cloud));
        soll((await g.seite.evaluate(() => localStorage.getItem("kk:thema:s1"))) === '"angefangener Text"', "der angefangene Text fehlt");
        const eigene = await kopien();
        soll(eigene === "1", "eigene Kopien: " + eigene);
      });
    } finally { zweite.zu(); }
  }));
}
