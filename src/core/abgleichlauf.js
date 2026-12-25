/*
 * Der Ablauf eines Abgleichs (22.12.2026 aus cloud.js herausgelöst und neu
 * gebaut). Regeln in core/abgleich.js, Zeiten je Feld in core/feldzeit.js,
 * der Ausgang in core/db.js.
 *
 *   1. Holen      alles, was seit der Marke beim Server ankam, Seite für
 *                 Seite über den letzten Schlüssel statt über eine Zählung:
 *                 Ändert ein anderes Gerät währenddessen etwas, rückte beim
 *                 Zählen die Liste auf, und übersprungene Zeilen kamen nie an.
 *   2. Nachlesen  was erst zusammen auffällt: Waisen, doppelte Notenfächer,
 *                 Lernstände, in denen Antworten des anderen Geräts fehlen.
 *   3. Inventur   einmal nach der Umstellung und dann alle vier Wochen: ein
 *                 Vergleich von Kennung und Stand aller Einträge. Was droben
 *                 fehlt, geht hinaus; was hier fehlt, wird geholt.
 *   4. Schicken   der Ausgang. Ein Vermerk verschwindet erst, wenn der Server
 *                 genau diese Fassung angenommen hat.
 */

import * as db from "./db.js";
import { UEBERLAPPUNG, neueMarke, mischen, waisenAuffangen, notenVereinen } from "./abgleich.js";
import { stempeln } from "./feldzeit.js";
import { pruefeUndRechne } from "./lernstand.js";
import { medienAbgleichen } from "./medienabgleich.js";
import { inForm } from "./form.js";
import { fachWohin } from "./fachverweis.js";

const SEITE = 1000;
const BROCKEN = 500;
const BROCKEN_BYTES = 1_500_000;
/* Mehr nimmt die Datenbank je Eintrag nicht an (`karteikasten_groesse` in wolke.sql). */
const EINTRAG_BYTES = 3_900_000;
const bytesVon = (text) => new TextEncoder().encode(text).length;
export const INVENTUR_ALLE = 28 * 24 * 3600 * 1000;

export const nachAussen = (arten, ablage, satz) => {
  const { id, updatedAt, deleted, ...rest } = satz;
  return { id, art: arten[ablage], daten: rest, updated_at: updatedAt || Date.now(), deleted: Boolean(deleted) };
};

export const nachInnen = (zeile, ablage) => inForm(ablage, {
  ...(zeile.daten && typeof zeile.daten === "object" && !Array.isArray(zeile.daten) ? zeile.daten : {}),
  id: String(zeile.id), updatedAt: Number(zeile.updated_at) || 0, deleted: Boolean(zeile.deleted),
});

const inAnfuehrung = (w) => '"' + String(w).replace(/([\\"])/g, "\\$1") + '"';

/**
 * Alle Zeilen ab einer Marke, lückenlos und je Seite: weiter geht es hinter
 * der letzten gesehenen Zeile (Stempel, Art, Kennung). Eine Zeile, die sich
 * währenddessen ändert, bekommt einen neueren Stempel und kommt später noch
 * einmal dran.
 */
async function* seiten({ k, tabelle, spalten, ab, fehlerZu }) {
  let letzte = null;
  for (;;) {
    let frage = k.from(tabelle).select(spalten);
    if (!letzte) frage = frage.gt("geaendert", ab);
    else {
      const art = inAnfuehrung(letzte.art), id = inAnfuehrung(letzte.id), g = Number(letzte.geaendert);
      frage = frage.or("geaendert.gt." + g
        + ",and(geaendert.eq." + g + ",art.gt." + art + ")"
        + ",and(geaendert.eq." + g + ",art.eq." + art + ",id.gt." + id + ")");
    }
    const { data, error } = await frage
      .order("geaendert", { ascending: true }).order("art", { ascending: true }).order("id", { ascending: true })
      .limit(SEITE);
    if (error) throw fehlerZu(error);
    if (!data?.length) return;
    yield data;
    /* Weiter bis zur leeren Seite: Manche Projekte begrenzen eine Antwort auf
       weniger Zeilen, als wir verlangen. */
    letzte = data[data.length - 1];
  }
}

const fuegeZu = (ziel, quelle) => {
  for (const [ablage, ids] of Object.entries(quelle)) {
    const menge = (ziel[ablage] ||= new Set());
    for (const id of ids) menge.add(id);
  }
};

async function holen(umfeld, ab, beruehrt, speichereMarke) {
  const { arten } = umfeld;
  const ablageZu = Object.fromEntries(Object.entries(arten).map(([a, b]) => [b, a]));
  let marke = ab.marke;
  for await (const zeilen of seiten({ ...umfeld, spalten: "*", ab: ab.von })) {
    const geholt = {};
    for (const z of zeilen) if (ablageZu[z.art]) (geholt[ablageZu[z.art]] ||= []).push(nachInnen(z, ablageZu[z.art]));
    fuegeZu(beruehrt, await db.einspielen(geholt, mischen));
    marke = neueMarke(marke, zeilen);
    await speichereMarke(marke);
  }
  return marke;
}

/** Änderungen, die der Abgleich selbst vornimmt: gestempelt wie die des Nutzers. */
async function schreibeNach(aenderungen, bisher, beruehrt) {
  const vorher = new Map(), hinaus = {};
  for (const [ablage, liste] of Object.entries(aenderungen)) for (const neu of liste) {
    const alt = bisher[ablage].get(neu.id) || null;
    vorher.set(ablage + "|" + neu.id, alt);
    (hinaus[ablage] ||= []).push(stempeln(ablage, alt, neu));
  }
  await db.schreibeMehrere(hinaus, { vorher });
  fuegeZu(beruehrt, Object.fromEntries(Object.entries(hinaus).map(([a, l]) => [a, l.map((r) => r.id)])));
}

const jeKennung = (liste) => new Map(liste.map((r) => [r.id, r]));

/** Schritt 2. `alles`: Ein früherer Lauf brach hier ab, darum alles ansehen. */
async function nachlesen(beruehrt, alles) {
  const kam = (...ablagen) => alles || ablagen.some((a) => beruehrt[a]?.size);

  if (kam("folders", "sets", "cards", "subjects")) {
    const bestand = await db.lesenMehrere(["folders", "sets", "cards", "subjects"], { mitGeloeschten: true });
    const ids = new Set(["folders", "sets", "cards", "subjects"].flatMap((a) => [...(beruehrt[a] || [])]));
    const neu = waisenAuffangen(bestand, alles ? () => true : (id) => ids.has(id));
    await schreibeNach(neu, Object.fromEntries(Object.keys(neu).map((a) => [a, jeKennung(bestand[a])])), beruehrt);
  }
  /* Was sonst noch ein Fach nennt, das in einem anderen aufging. */
  const subjects = (await db.lesenMehrere(["subjects"], { mitGeloeschten: true })).subjects, wohin = fachWohin(subjects);
  if (wohin.size) {
    const mitFach = ["cardstates", "explanations", "exams", "noten"];
    const da = alles || beruehrt.subjects?.size ? await db.lesenMehrere(mitFach)
      : await db.holen(Object.fromEntries(mitFach.map((a) => [a, [...(beruehrt[a] || [])]])));
    const um = Object.fromEntries(mitFach.map((a) => [a, da[a].filter((r) => !r.deleted && wohin.has(r.subjectId))
      .map((r) => ({ ...r, subjectId: wohin.get(r.subjectId), updatedAt: Date.now() }))]));
    await schreibeNach(um, Object.fromEntries(mitFach.map((a) => [a, jeKennung(da[a])])), beruehrt);
  }
  if (kam("noten")) {
    const { noten } = await db.lesenMehrere(["noten"], { mitGeloeschten: true });
    await schreibeNach({ noten: notenVereinen(noten) }, { noten: jeKennung(noten) }, beruehrt);
  }
  if (kam("reviews", "cardstates")) {
    const schluessel = new Set(beruehrt.cardstates || []);
    if (beruehrt.reviews?.size) {
      const { reviews } = await db.holen({ reviews: [...beruehrt.reviews] });
      for (const r of reviews) schluessel.add(r.cardId + ":" + (r.richtung || "td"));
    }
    if (alles) for (const z of (await db.lesenMehrere(["cardstates"])).cardstates) schluessel.add(z.id);
    const einstellungen = await db.getSetting("einstellungen", null) || {};
    const faecher = jeKennung((await db.lesenMehrere(["subjects"])).subjects);
    const neu = await db.lernstaendeUmrechnen([...schluessel], (x) => pruefeUndRechne({ ...x, einstellungen,
      fachVon: (id) => faecher.get(id) || null }));
    fuegeZu(beruehrt, { cardstates: neu });
  }
}

/** Schritt 3. → true, wenn droben etwas steht, das hier fehlt oder älter ist. */
async function inventur(umfeld) {
  const { arten } = umfeld;
  const droben = new Map();
  for await (const zeilen of seiten({ ...umfeld, spalten: "art,id,updated_at,geaendert,deleted", ab: 0 }))
    for (const z of zeilen) droben.set(z.art + "|" + z.id, { stand: Number(z.updated_at) || 0, tot: z.deleted });
  await db.ausgangFuellen((ablage, satz) => {
    const schluessel = arten[ablage] + "|" + satz.id;
    const d = droben.get(schluessel);
    droben.delete(schluessel);
    if (d && d.stand > (satz.updatedAt || 0)) droben.set(schluessel, { ...d, neuer: true });
    return !d || d.stand < (satz.updatedAt || 0);
  });
  const bekannt = new Set(Object.values(arten));
  return [...droben].some(([s, d]) => bekannt.has(s.slice(0, s.indexOf("|"))) && (d.neuer || !d.tot));
}

/** Schritt 4. → { geschickt, abgewiesen } */
async function schicken({ k, arten, fehlerZu, melde }) {
  const vermerke = await db.ausgangLesen();
  let geschickt = 0, abgewiesen = false, zuGross = 0;
  for (let i = 0; i < vermerke.length;) {
    const teil = vermerke.slice(i, i + BROCKEN);
    const ids = {};
    for (const v of teil) (ids[v.ablage] ||= []).push(v.satz);
    const saetze = await db.holen(ids);
    const nach = new Map(Object.entries(saetze).flatMap(([a, l]) => l.map((r) => [a + "|" + r.id, r])));
    const zeilen = [], fassungen = [];
    let bytes = 0, genommen = 0;
    for (const v of teil) {
      const satz = nach.get(v.id);
      const zeile = satz && nachAussen(arten, v.ablage, satz);
      const gross = zeile ? bytesVon(JSON.stringify(zeile)) : 0;
      /* Er bliebe sonst jedes Mal hängen und hielte alles dahinter auf. Der
         Vermerk bleibt: Wird der Eintrag kleiner, geht er mit. */
      if (gross > EINTRAG_BYTES) { zuGross += 1; genommen += 1; continue; }
      if (zeilen.length && bytes + gross > BROCKEN_BYTES) break;
      genommen += 1; bytes += gross;
      if (zeile) zeilen.push(zeile);
      fassungen.push({ ablage: v.ablage, satz: v.satz, updatedAt: satz?.updatedAt });
    }
    if (zeilen.length) {
      const { data, error } = await k.rpc("karteikasten_schreiben", { zeilen });
      if (error) throw fehlerZu(error);
      /* Nahm der Server nicht alles an, steht dort inzwischen Neueres. Die
         Vermerke bleiben; nach dem nächsten Holen ist beides gemischt. */
      if (typeof data === "number" && data < zeilen.length) abgewiesen = true;
      else await db.ausgangAbhaken(fassungen);
      geschickt += zeilen.length;
      melde("Schicke Änderungen … " + geschickt + "/" + vermerke.length);
    } else await db.ausgangAbhaken(fassungen);
    i += genommen;
  }
  return { geschickt, abgewiesen, zuGross };
}

/**
 * Ein ganzer Lauf. `umfeld`: { k, benutzer, tabelle, eimer, arten, fehlerZu, melde }
 * → { geholt, geschickt, zuGross, bilder, medienFehler, zeit, betroffen }
 */
export async function abgleichLaufen(umfeld) {
  const { melde } = umfeld;
  const beruehrt = {};
  const zahl = async (name) => Number(await db.getSetting(name, 0)) || 0;
  let marke = await zahl("wolkeMarkeServer");
  let geschickt = 0, zuGross = 0;
  let abgebrochen = Boolean(await db.getSetting("wolkeNachlese", false));

  const holeAlles = async (von) => {
    melde("Hole Änderungen …");
    let vermerkt = false;
    marke = await holen(umfeld, { marke, von }, beruehrt, async (m) => {
      /* Die Marke rückt je Seite vor, damit ein Abbruch bei langem Holen nicht
         von vorn beginnt. Dafür steht fest, dass das Nachlesen noch aussteht. */
      if (m === marke) return;
      if (!vermerkt) { await db.setSetting("wolkeNachlese", true); vermerkt = true; }
      await db.setSetting("wolkeMarkeServer", m);
    });
    await nachlesen(beruehrt, abgebrochen);
    abgebrochen = false;
    if (vermerkt || await db.getSetting("wolkeNachlese", false)) await db.setSetting("wolkeNachlese", false);
  };

  await holeAlles(Math.max(0, marke - UEBERLAPPUNG));

  if (Date.now() - await zahl("wolkeInventur") > INVENTUR_ALLE) {
    melde("Vergleiche den ganzen Bestand …");
    if (await inventur(umfeld)) await holeAlles(0);
    await db.setSetting("wolkeInventur", Date.now());
  }

  melde("Schicke Änderungen …");
  for (let runde = 0; runde < 3; runde++) {
    const e = await schicken(umfeld);
    geschickt += e.geschickt; zuGross = e.zuGross;
    if (!e.abgewiesen) break;
    await holeAlles(Math.max(0, marke - UEBERLAPPUNG));
  }

  melde("Gleiche Bilder und Aufnahmen ab …");
  let bilder = 0, medienFehler = "";
  try {
    const m = await medienAbgleichen(umfeld);
    bilder = m.zahl;
    if (m.fehler) medienFehler = m.fehler + (m.fehler === 1 ? " Datei" : " Dateien") + " nicht übertragen (" + m.grund + ")";
  } catch (e) {
    medienFehler = String(e?.message || e);
  }

  const zeit = Date.now();
  await db.setSetting("wolkeGesendet", zeit);
  await db.setSetting("wolkeZuletzt", zeit);
  const betroffen = Object.fromEntries(Object.entries(beruehrt).map(([a, s]) => [a, [...s]]));
  const geholt = Object.values(betroffen).reduce((n, l) => n + l.length, 0);
  return { geholt, geschickt, zuGross, bilder, medienFehler, zeit, betroffen };
}
