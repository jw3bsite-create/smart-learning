/*
 * Der Umzug von Fenster zu Fenster (Regel 314): Die alte Adresse schickt der
 * neuen den ganzen Bestand, ohne Datei und ohne Server.
 *
 *   alt  öffnet die neue Adresse; hinter dem # stehen ein Zufallswert und die eigene Adresse
 *   neu  „bereit“
 *   alt  „kopf“ mit Fassung und Zahlen, dann „teil“ um „teil“
 *   neu  bestätigt jedes Stück („da“), übernimmt erst, wenn alle da sind, und meldet „fertig“
 *
 * Beide Seiten nehmen nur an, was aus dem richtigen Fenster, von der richtigen
 * Adresse und mit dem Zufallswert kommt, und schreiben nur an diese Adresse.
 * Bis zum letzten Stück liegt alles im Arbeitsspeicher: Reißt es ab, ist auf
 * keiner Seite etwas verändert, und es beginnt von vorn.
 */

const KENNWORT = "anchor-umzug";
const MARKE = "mitnahme=";
const SAETZE_JE_STUECK = 500;
const ZEICHEN_JE_STUECK = 2_000_000;
const BYTES_JE_STUECK = 8_000_000;

const ursprung = (adresse) => { try { return new URL(adresse).origin; } catch { return ""; } };
const istLokal = (u) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(u);

/** Darf diese Adresse hierher schicken? Nur die alte; am eigenen Rechner auch der eigene Rechner (zum Prüfen). */
export const darfSchicken = (von, hier, alt) => von !== ursprung(hier) && (von === ursprung(alt) || (istLokal(von) && istLokal(ursprung(hier))));

export const zufallswert = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Hinter dem #: So steht der Zufallswert in keinem Protokoll eines Servers. */
export const mitnahmeLink = (ziel, zufall, hier) => ziel + "#" + MARKE + zufall + "," + encodeURIComponent(ursprung(hier));

/** → { zufall, von } oder null, auch bei fremder Herkunft. */
export function mitnahmeLesen(hash, hier, alt) {
  const m = /^#mitnahme=([0-9a-f]{32}),([^,]+)$/.exec(String(hash || ""));
  if (!m) return null;
  let von = "";
  try { von = decodeURIComponent(m[2]); } catch { return null; }
  return darfSchicken(von, hier, alt) ? { zufall: m[1], von } : null;
}

/** Den Bestand in Stücke teilen, die der Browser ohne Stocken hinüberreicht. `ablagen`: { name: [Sätze] } */
export function inStuecke(ablagen) {
  const stuecke = [];
  for (const [ablage, saetze] of Object.entries(ablagen)) {
    let stueck = [], schwere = 0;
    const grenze = ablage === "media" ? BYTES_JE_STUECK : ZEICHEN_JE_STUECK;
    for (const s of saetze) {
      const wiegt = ablage === "media" ? s.blob?.size || 0 : JSON.stringify(s).length;
      if (stueck.length && (stueck.length >= SAETZE_JE_STUECK || schwere + wiegt > grenze)) { stuecke.push({ ablage, saetze: stueck }); stueck = []; schwere = 0; }
      stueck.push(s); schwere += wiegt;
    }
    if (stueck.length) stuecke.push({ ablage, saetze: stueck });
  }
  return stuecke;
}

/** Nachrichten eines bestimmten Fensters von einer bestimmten Adresse mit diesem Zufallswert, und nur die. */
function leitung({ hier, fenster, adresse, zufall }) {
  const wartende = new Set(), schlange = [];
  const auf = (e) => {
    const d = e.data;
    if (e.origin !== adresse || e.source !== fenster || !d || d.wer !== KENNWORT || d.zufall !== zufall || typeof d.art !== "string") return;
    for (const w of wartende) if (w.arten.includes(d.art)) { w.gut(d); return; }
    schlange.push(d);
  };
  hier.addEventListener("message", auf);
  return {
    sende: (art, mehr = {}) => fenster.postMessage({ wer: KENNWORT, zufall, art, ...mehr }, adresse),
    /** Auf eine dieser Nachrichten warten. Bricht ab, wenn das andere Fenster zugeht oder zu lange schweigt. */
    warte: (arten, frist) => new Promise((gut, schlecht) => {
      const i = schlange.findIndex((d) => arten.includes(d.art));
      if (i >= 0) { gut(schlange.splice(i, 1)[0]); return; }
      const bis = Date.now() + frist;
      const w = { arten, gut: (d) => { ende(); gut(d); } };
      const uhr = setInterval(() => {
        if (fenster.closed) { ende(); schlecht(new Error("zu")); } else if (Date.now() > bis) { ende(); schlecht(new Error("still")); }
      }, 250);
      const ende = () => { clearInterval(uhr); wartende.delete(w); };
      wartende.add(w);
    }),
    zu: () => hier.removeEventListener("message", auf),
  };
}

const FRISTEN = { oeffnen: 60_000, stueck: 30_000, uebernehmen: 600_000 };

/**
 * Die alte Seite. `paket`: { kopf, ablagen }. → was die neue meldet: { stimmt, zahlen }
 * Fehler: „zu“ (Fenster geschlossen), „still“ (keine Antwort) oder der Grund der neuen Seite.
 */
export async function hinueberschicken({ hier = window, fenster, adresse, zufall, paket, fortschritt = () => {}, fristen = FRISTEN }) {
  const l = leitung({ hier, fenster, adresse: ursprung(adresse), zufall });
  const antwort = async (arten, frist) => {
    const d = await l.warte([...arten, "fehler"], frist);
    if (d.art === "fehler") throw new Error(String(d.grund || "still"));
    return d;
  };
  try {
    await antwort(["bereit"], fristen.oeffnen);
    const { kopf, ablagen } = await paket();
    const stuecke = inStuecke(ablagen);
    l.sende("kopf", { kopf: { ...kopf, stuecke: stuecke.length } });
    await antwort(["weiter"], fristen.stueck);
    for (let nr = 0; nr < stuecke.length; nr += 1) {
      l.sende("teil", { nr, ...stuecke[nr] });
      const d = await antwort(["da"], fristen.stueck);
      if (d.nr !== nr) throw new Error("still");
      fortschritt((nr + 1) / stuecke.length);
    }
    const e = await antwort(["fertig"], fristen.uebernehmen);
    return { stimmt: e.stimmt === true, zahlen: e.zahlen };
  } finally { l.zu(); }
}

/**
 * Die neue Seite. `pruefeKopf(kopf)` gibt einen Grund zurück, wenn es nicht geht;
 * `uebernehmen({ kopf, ablagen })` schreibt und zählt nach → { stimmt, zahlen }.
 */
export async function entgegennehmen({ hier = window, fenster, von, zufall, erlaubt, pruefeKopf = () => null, uebernehmen, fortschritt = () => {}, fristen = FRISTEN }) {
  const l = leitung({ hier, fenster, adresse: von, zufall });
  try {
    l.sende("bereit");
    const { kopf } = await l.warte(["kopf"], fristen.oeffnen);
    const grund = !kopf || !Number.isInteger(kopf.stuecke) || kopf.stuecke < 0 ? "unlesbar" : pruefeKopf(kopf);
    if (grund) throw new Error(grund);
    l.sende("weiter");
    const ablagen = {};
    for (let nr = 0; nr < kopf.stuecke; nr += 1) {
      const d = await l.warte(["teil"], fristen.stueck);
      if (d.nr !== nr || !erlaubt.includes(d.ablage) || !Array.isArray(d.saetze)) throw new Error("unlesbar");
      const ziel = (ablagen[d.ablage] ||= []);
      for (const s of d.saetze) ziel.push(s);
      l.sende("da", { nr });
      fortschritt((nr + 1) / kopf.stuecke);
    }
    const ergebnis = await uebernehmen({ kopf, ablagen });
    l.sende("fertig", ergebnis);
    return ergebnis;
  } catch (f) {
    if (!fenster.closed) l.sende("fehler", { grund: ["zu", "still", "unlesbar", "aelter"].includes(f.message) ? f.message : "schreiben" });
    throw f;
  } finally { l.zu(); }
}
