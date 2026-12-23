/* global Buffer */
/* Einlesen: Text, Quizlet, Datei, Stapeldatei und die Übernahme vom Quizlet-Knopf. */
const datei = (name, inhalt, mimeType = "text/plain") => ({ name, mimeType, buffer: Buffer.from(inhalt) });

export async function pruefen({ seite, schritt, soll, warte, gehe, weg, knopf, neuLaden, ausDb }) {
  const lebend = async (ablage) => (await ausDb(ablage)).filter((x) => !x.deleted);
  const kartenVon = async (titel) => { const s = (await lebend("sets")).find((x) => x.title === titel); return s ? (await lebend("cards")).filter((k) => k.setId === s.id).sort((a, b) => a.order - b.order) : null; };
  const imBlatt = (n) => seite.locator(".dialog").last().getByRole("button", { name: n }).first();
  const oeffnen = async (vonWo, ...punkte) => {
    for (let i = 0; i < 3 && await seite.locator(".dialog").count(); i += 1) { await seite.keyboard.press("Escape"); await warte(250); }
    await gehe(vonWo, 600);
    await seite.keyboard.press("Alt+e"); await warte(300);
    for (const p of punkte) { await imBlatt(p).click(); await warte(400); }
  };
  const waehlen = async (...dateien) => { await seite.locator(".dialog input[type=file]").first().setInputFiles(dateien); await warte(600); };
  const feld = () => seite.getByLabel("Text der Karten");

  await schritt("Abgebrochenes Einlesen hinterlässt keinen leeren Stapel", async () => {
    const vorher = (await lebend("sets")).length;
    await oeffnen("/faecher", "Stapel", "Aus Text oder Liste");
    await feld().fill("la casa\tdas Haus"); await warte(200);
    await imBlatt("Schließen").click(); await warte(300);
    soll((await lebend("sets")).length === vorher, "es liegt ein Stapel mehr da");
  });
  await schritt("Text: lesen, richten, anlegen", async () => {
    await oeffnen("/faecher", "Stapel", "Aus Text oder Liste");
    await feld().fill("la casa\tdas Haus\nel perro\tder Hund\ndie Katze\tel gato\nel sol\tdie Sonne"); await warte(200);
    await imBlatt("Weiter mit 4 Karten").click(); await warte(300);
    await seite.getByLabel("Name des Stapels").fill("Klicktest Vokabeln");
    await imBlatt("Karte 3 richten").click(); await warte(300); await imBlatt("Seiten tauschen").click(); await warte(300);
    await imBlatt("Karte 4 richten").click(); await warte(300); await imBlatt("Weglassen").click(); await warte(300);
    await seite.getByLabel("Antwort 1").fill("das Haus, die Häuser");
    await imBlatt("3 Karten anlegen").click(); await warte(700);
    soll(/^\/stapel\//.test(await weg()), "Weg: " + await weg());
    const karten = await kartenVon("Klicktest Vokabeln");
    soll(JSON.stringify(karten?.map((k) => [k.term, k.definition])) === '[["la casa","das Haus, die Häuser"],["el perro","der Hund"],["el gato","die Katze"]]', JSON.stringify(karten?.map((k) => [k.term, k.definition])));
  });
  await schritt("Text: anders lesen", async () => {
    await oeffnen("/faecher", "Stapel", "Aus Text oder Liste");
    await feld().fill("uno # eins\ndos # zwei"); await warte(200);
    await imBlatt("Anders lesen").click(); await warte(300);
    await imBlatt("Eigenes Zeichen").click(); await seite.getByLabel("Zeichen zwischen Frage und Antwort").fill("#");
    await imBlatt("Fertig").click(); await warte(300);
    await imBlatt("Weiter mit 2 Karten").click(); await warte(300);
    soll(await seite.getByLabel("Antwort 2").inputValue() === "zwei", "gelesen: " + await seite.getByLabel("Antwort 2").inputValue());
    await imBlatt("Schließen").click(); await warte(200);
  });
  await schritt("Quizlet: gesicherte Seite", async () => {
    await oeffnen("/stapel/s0_0", "Aus Quizlet");
    const vorher = (await lebend("cards")).filter((k) => k.setId === "s0_0").length;
    await waehlen(datei("quizlet.html", '<html><head><title>Spanisch | Quizlet</title></head><body><div class="SetPageTerm-content"><span class="TermText">uno</span><span class="TermText">eins</span></div><div class="SetPageTerm-content"><span class="TermText">dos</span><span class="TermText">zwei</span></div></body></html>', "text/html"));
    await imBlatt("2 Karten anlegen").click(); await warte(600);
    soll((await lebend("cards")).filter((k) => k.setId === "s0_0").length === vorher + 2, "die Karten sind nicht im offenen Stapel");
  });
  await schritt("Quizlet: ein bloßer Link ist keine Karte", async () => {
    await oeffnen("/stapel/s0_0", "Aus Quizlet");
    await feld().fill("https://quizlet.com/de/12345/spanisch"); await warte(200);
    soll(await imBlatt("Bei Quizlet öffnen").count() === 1, "der Hinweis fehlt");
    soll(!await imBlatt(/Weiter mit/).count(), "aus dem Link wurde eine Karte");
  });
  await schritt("Datei: Tabelle wird Liste, Skript wird Fragen", async () => {
    await oeffnen("/faecher", "Stapel", /Aus einer Datei/);
    await waehlen(datei("Unidad 2.csv", "rojo;rot\nazul;blau\n", "text/csv"));
    soll(await seite.getByLabel("Name des Stapels").inputValue() === "Unidad 2", "der Stapel heißt nicht wie die Datei");
    await imBlatt("2 Karten anlegen").click(); await warte(600);
    soll((await kartenVon("Unidad 2"))?.length === 2, "die Karten fehlen");
    await oeffnen("/faecher", "Stapel", /Aus einer Datei/);
    await waehlen(datei("Romantik.md", "# Blaue Blume\nSymbol der Sehnsucht, zuerst bei Novalis.\n# Kunstmärchen\nHat anders als das Volksmärchen einen Verfasser.\n", "text/markdown"));
    await imBlatt(/Kunstmärchen/).click();
    await imBlatt("1 Frage übernehmen").click(); await warte(700);
    soll((await lebend("drafts")).some((d) => d.term === "Blaue Blume" && /Novalis/.test(d.quelle)), "der Entwurf fehlt");
    soll((await kartenVon("Romantik"))?.length === 0, "aus dem Skript wurden fertige Karten");
  });
  await schritt("Stapeldatei: mehrere auf einmal, neues Fach nur einmal", async () => {
    const eine = (titel) => datei(titel + ".json", JSON.stringify({ format: "anchor-stapel", fassung: 1, titel, fach: "Klickfach",
      karten: [{ vorderseite: "Was ist " + titel + "?", rueckseite: "Etwas.", abschnitt: "Teil A" }, { vorderseite: "Die {{Lücke}} zählt." }] }), "application/json");
    await oeffnen("/faecher", "Stapel", /Stapeldatei/);
    await waehlen(eine("Klick eins"), eine("Klick zwei"), datei("kaputt.json", "{ nein"));
    soll(await seite.locator(".auskunft.schlecht", { hasText: "kaputt.json" }).count() === 1, "die unlesbare Datei steht nicht da");
    await imBlatt("2 Stapel anlegen").click(); await warte(900);
    soll((await lebend("subjects")).filter((f) => f.name === "Klickfach").length === 1, "das Fach gibt es nicht genau einmal");
    soll(/^\/fach\//.test(await weg()), "Weg: " + await weg());
    const karten = await kartenVon("Klick eins");
    soll(karten?.length === 2 && karten[1].art === "cloze" && karten[0].abschnitt, "Art oder Abschnitt fehlt");
  });
  await schritt("Quizlet-Knopf: Übernahme in einen vorhandenen Stapel, Neuladen legt nichts doppelt an", async () => {
    await gehe("/quizlet/" + encodeURIComponent(JSON.stringify({ t: "Unidad 9", k: [["uno", "eins"], ["dos", "zwei"]] })), 700);
    soll(await weg() === "/quizlet", "die Karten stehen noch in der Adresse");
    await knopf("2 Karten anlegen").click(); await warte(700);
    soll((await kartenVon("Unidad 9"))?.length === 2, "die Karten fehlen");
    await neuLaden();
    soll((await lebend("sets")).filter((s) => s.title === "Unidad 9").length === 1, "der Stapel ist doppelt");
  });
}
