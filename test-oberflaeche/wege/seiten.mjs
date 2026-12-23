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
}
