/*
 * Der Test eines Stapels: Fragen zusammenstellen und auswerten, ohne
 * Oberfläche. Gemischt werden Schreiben, Auswahl, „Stimmt das?“ und eine
 * Aufgabe zum Zuordnen mit vier oder fünf Paaren.
 */

import { fremdeKarten, seitenFuer, verschiedeneKarten } from "./kartenseiten.js";
import { urteilen } from "./text.js";
import { mische, ziehe } from "./util.js";

export const TEST_ARTEN = ["schreiben", "auswahl", "wahrFalsch", "zuordnen"];
export const TEST_HOECHSTENS = 50;

/** `arten`: { schreiben: true, … }. „beide“ wechselt die gefragte Seite ab. */
export function testBauen(karten, { anzahl = 20, arten = {}, richtung = "td", zufall = Math.random } = {}) {
  const gewaehlt = ziehe(karten, anzahl);
  const einzeln = TEST_ARTEN.filter((a) => a !== "zuordnen" && arten[a]);
  if (!einzeln.length) einzeln.push("auswahl");
  // Zuordnen kommt als eine Aufgabe mit mehreren Paaren, nicht je Karte.
  const paareZahl = arten.zuordnen && gewaehlt.length >= 4 ? Math.min(5, Math.max(4, Math.floor(gewaehlt.length / 4))) : 0;
  const passend = paareZahl ? verschiedeneKarten(gewaehlt, paareZahl) : [];
  const paare = passend.length >= 4 ? passend : [];

  const fragen = gewaehlt.filter((k) => !paare.includes(k)).map((karte, i) => {
    const r = richtung === "beide" ? (i % 2 ? "dt" : "td") : richtung;
    const seiten = seitenFuer(karte, r);
    const frage = { id: "f" + i + karte.id, art: einzeln[i % einzeln.length], karte, richtung: r, seiten };
    if (frage.art === "auswahl") {
      frage.wahl = mische([karte, ...fremdeKarten(karten, karte, r, 3)]).map((k) => {
        const s = seitenFuer(k, r);
        return { id: k.id, text: s.antwort, bild: s.antwortBild, richtig: k.id === karte.id };
      });
    }
    if (frage.art === "wahrFalsch") {
      const [fremd] = fremdeKarten(karten, karte, r, 1);
      const stimmt = zufall() < 0.5 || !fremd;
      const s = stimmt ? seiten : seitenFuer(fremd, r);
      frage.behauptung = { art: s.art, text: s.antwort, bild: s.antwortBild };
      frage.wahl = [{ id: "ja", text: "Stimmt", richtig: stimmt }, { id: "nein", text: "Stimmt nicht", richtig: !stimmt }];
    }
    return frage;
  });
  if (paare.length) {
    const r = richtung === "dt" ? "dt" : "td";
    fragen.push({ id: "zuordnen", art: "zuordnen", richtung: r,
      paare: paare.map((karte) => ({ karte, ...seitenFuer(karte, r) })),
      optionen: mische(paare).map((k) => { const s = seitenFuer(k, r); return { id: k.id, text: s.antwort, bild: s.antwortBild }; }) });
  }
  return mische(fragen);
}

/** Ist die Frage beantwortet? Beim Zuordnen erst mit allen Paaren. */
export function istBeantwortet(frage, antwort) {
  if (frage.art === "zuordnen") return frage.paare.every((p) => antwort?.[p.karte.id]);
  return typeof antwort === "string" && antwort.trim() !== "";
}

/**
 * `urteile`: je Frage (beim Zuordnen je Paar `<frage>:<karte>`)
 * { karte, richtung, gut }, `gut` null, solange eine lange Antwort offen ist:
 * Die bewertet der Mensch.
 */
export function testAuswerten(fragen, antworten, { regeln = {}, pflichtFuer = () => null } = {}) {
  const urteile = {};
  for (const f of fragen) {
    const antwort = antworten[f.id];
    if (f.art === "zuordnen") {
      for (const p of f.paare) urteile[f.id + ":" + p.karte.id] = { karte: p.karte, richtung: f.richtung, gut: antwort?.[p.karte.id] === p.karte.id };
      continue;
    }
    let gut;
    if (f.art === "schreiben") {
      const { status } = urteilen(antwort || "", f.seiten.antwort, { ...regeln, pflicht: pflichtFuer(f.karte, f.richtung) });
      gut = status === "selbst" ? null : status !== "falsch";
    } else gut = Boolean(f.wahl.find((w) => w.id === antwort)?.richtig);
    urteile[f.id] = { karte: f.karte, richtung: f.richtung, gut };
  }
  return urteile;
}

export function testStand(urteile) {
  const alle = Object.values(urteile);
  const richtig = alle.filter((u) => u.gut).length;
  return { gesamt: alle.length, richtig, offen: alle.filter((u) => u.gut === null).length, prozent: alle.length ? Math.round((100 * richtig) / alle.length) : 0 };
}
