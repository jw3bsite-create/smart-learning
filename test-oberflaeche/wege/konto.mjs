/* Geräte verbinden und das Konto wechseln: Was wird gefragt, und was geht wohin? */

import { starteCloud } from "../../test/hilfen/cloud-nachbau.mjs";
import { cloudAnschliessen, oeffnen, CLOUD_ADRESSE, CLOUD_SCHLUESSEL } from "../hilfen.mjs";

export const lage = { leer: true };

const ICH = { id: "ich", email: "ich@example.org" };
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
    try { await fn(g); soll(!o.fehler.length, o.fehler.join(" | ")); } finally { await o.schliessen(); }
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
}
