/*
 * Der ganze Bestand auf einmal: als Datei sichern, aus einer Datei
 * einlesen, für ein anderes Konto leeren.
 */

import * as dbStandard from "../db.js";
import { blobAusDatenUrl } from "../datenurl.js";
import { pruefeUndRechne } from "../lernstand.js";
import { parameterSetzen } from "../fsrs.js";
import { FASSUNG, planDazulegen, planErsetzen, bilderZusammen, istEintrag } from "../sicherung.js";
import { inForm, einstellungenInForm } from "../form.js";
import { dateiUmstellen } from "../migrationen.js";
import { KONTO_SCHLUESSEL, PERSOENLICHE_EINSTELLUNGEN, PERSOENLICHE_EINTRAEGE, gleichesKonto } from "../konto.js";
import { STANDARD_EINSTELLUNGEN } from "./vorgaben.js";

export function kopie(kern) {
  const { lesen, setze, melde, jetzt, db, neuLaden, einlesen } = kern;

  /* --------------------------- Kontowechsel --------------------------- */

  /*
   * Für ein anderes Konto neu beginnen (core/konto.js): erst eine Kopie, die
   * dem bisherigen Konto gehört, dann in einem Zug alles leeren, was zur
   * Person gehört, und das Gerät an das neue binden. War das neue schon einmal
   * hier, liegt sein Stand von damals in dessen Kopie und kommt zurück, auch
   * was es nie in die Cloud schaffte; der Abgleich mischt danach. Vorlieben
   * der Anzeige bleiben. `merker`: die persönlichen Merker aus dem
   * Gerätespeicher → die des neuen Kontos von damals. Die Datei zum
   * Herunterladen erstellt die Oberfläche vorher über `alsSicherung`.
   */
  async function datenFuerKontowechselLeeren({ neu, merker = {} }) {
    if (kern.verlauf()) await kern.verlauf();
    const bisher = await db.getSetting(KONTO_SCHLUESSEL, null);
    await db.sicherungAnlegen("kontowechsel", { merker });
    await db.kopienZuordnen(bisher, neu);
    const frueher = await db.wechselkopie(neu);

    const wert = (key) => frueher?.wert(key) ?? null;
    const erinnerung = wert("erinnerung");
    const eigene = { ...STANDARD_EINSTELLUNGEN, ...wert("einstellungen") };
    const einstellungen = { ...lesen().einstellungen, ...Object.fromEntries(PERSOENLICHE_EINSTELLUNGEN.map((k) => [k, eigene[k]])) };
    const eintraege = {
      ...Object.fromEntries(PERSOENLICHE_EINTRAEGE.map((k) => [k, wert(k)])),
      erinnerung: erinnerung && { ...erinnerung, push: false },   // das Gerät ist beim Push-Dienst abgemeldet
      einstellungen, [KONTO_SCHLUESSEL]: { id: neu.id, email: neu.email || null },
      wolkeMarkeServer: 0, wolkeGesendet: 0, wolkeInventur: 0, wolkeZuletzt: 0, wolkeNachlese: false,
      browserSicherungTag: "", wolkeSicherungTag: "",
    };
    const ablagen = [...dbStandard.SYNCED, "sessions", "kilog", "ueberholt"];
    await db.ersetzeUndSchreibe({
      /* Bilder und Aufnahmen stehen in keiner Kopie; demselben Menschen nimmt sie niemand weg. */
      leeren: [...ablagen, "ausgang", ...(gleichesKonto(bisher, neu) ? [] : ["media"])],
      schreiben: {
        ...(frueher?.passt ? Object.fromEntries(ablagen.map((a) => [a, frueher.daten[a] || []])) : {}),
        settings: Object.entries(eintraege).map(([key, value]) => ({ key, value })),
      },
      ohneAusgang: true,
    });
    parameterSetzen(einstellungen.planerParameter?.w || null);
    setze({ ...(await einlesen()), einstellungen });
    return frueher?.merker || {};
  }

  /* ------------------------- Sicherung als Datei ---------------------- */

  /*
   * Die Sicherung, auf Wunsch ohne Medien. Gelesen wird in einem Zug, damit
   * die Datei einen Stand zeigt, der zusammenpasst.
   */
  async function alsSicherung({ mitMedien = true } = {}) {
    const felder = Object.entries(dbStandard.SICHERUNG_FELDER);
    const roh = await db.lesenMehrere(felder.map(([a]) => a), { mitGeloeschten: true });
    const eintraege = Object.fromEntries(felder.map(([ablage, feld]) => [feld, roh[ablage] || []]));
    const medien = mitMedien ? await db.all("media", { mitGeloeschten: true }) : [];
    const eingepackt = await Promise.all(medien.filter((m) => m.blob).map(async ({ blob, ...rest }) => ({
      ...rest,
      daten: await new Promise((fertig) => {
        const leser = new FileReader();
        leser.onload = () => fertig(leser.result);
        leser.onerror = () => fertig(null);
        leser.readAsDataURL(blob);
      }),
    })));
    return {
      fassung: FASSUNG, erzeugt: jetzt(), ...eintraege,
      bilder: eingepackt.filter((b) => b.daten), einstellungen: lesen().einstellungen,
      ohneMedien: !mitMedien, datenFassung: Number(await db.getSetting("datenFassung", 0)) || 0,
    };
  }

  /**
   * Liest eine Sicherung ein — `ersetzen` oder dazulegen.
   *
   * Vorher liegt immer eine Kopie des jetzigen Stands in der zweiten
   * Datenbank. Geschrieben wird in einem Zug: Bricht es ab, ist nichts
   * verändert. → Bericht { geschrieben, aelter, ungueltig, medien }
   */
  async function ausSicherung(daten, ersetzen = false) {
    if (!daten || !Array.isArray(daten.stapel)) throw new Error("Unbekanntes Format");
    const zeit = jetzt();

    // Die Bilder erst auspacken — das geht nicht innerhalb eines Zugs.
    const medien = [];
    let kaputt = 0;
    for (const b of daten.bilder || []) {
      if (!istEintrag(b) || typeof b.daten !== "string") continue;
      const blob = blobAusDatenUrl(b.daten);
      if (!blob) { kaputt += 1; continue; }
      const rest = { ...b };
      delete rest.daten;
      medien.push({ ...rest, blob, type: blob.type, updatedAt: b.updatedAt || zeit });
    }

    await db.sicherungAnlegen(ersetzen ? "vor-ersetzen" : "vor-dazulegen");

    const felder = Object.entries(dbStandard.SICHERUNG_FELDER);
    const vorhanden = await db.lesenMehrere(felder.map(([a]) => a), { mitGeloeschten: true });
    const ausDatei = dateiUmstellen(Object.fromEntries(felder.filter(([, feld]) => Array.isArray(daten[feld]))
      .map(([ablage, feld]) => [ablage, daten[feld].map((r) => inForm(ablage, r))])), daten.datenFassung, zeit);
    const schreiben = {};
    const bericht = { geschrieben: 0, aelter: 0, ungueltig: 0, medien: 0, medienKaputt: kaputt };
    for (const [ablage, feld] of felder) {
      // Fehlt ein Feld (ältere Datei), bleibt die Ablage, wie sie ist —
      // auch beim Ersetzen. Sonst verschwänden etwa alle Lernzeiten, nur
      // weil die Datei älter ist als diese Ablage.
      if (!Array.isArray(daten[feld])) continue;
      const plan = ersetzen
        ? planErsetzen(vorhanden[ablage], ausDatei[ablage], zeit)
        : planDazulegen(vorhanden[ablage], ausDatei[ablage]);
      schreiben[ablage] = plan.schreiben;
      bericht.geschrieben += plan.schreiben.length;
      bericht.aelter += plan.aelter || 0;
      bericht.ungueltig += plan.ungueltig || 0;
    }

    let leeren = [];
    /* Die Bilder hier weichen nur, wenn die aus der Datei vollständig da sind. */
    if (ersetzen && !daten.ohneMedien && !kaputt) {
      leeren = ["media"];
      schreiben.media = medien;
    } else if (medien.length) {
      const da = new Set((await db.all("media", { mitGeloeschten: true })).map((m) => m.id));
      schreiben.media = medien.filter((m) => !da.has(m.id));
    }
    bericht.medien = (schreiben.media || []).length;

    const aus = einstellungenInForm(daten.einstellungen, STANDARD_EINSTELLUNGEN);
    const einstellungen = ersetzen
      ? { ...STANDARD_EINSTELLUNGEN, ...aus, letzteSicherung: lesen().einstellungen.letzteSicherung }
      : { ...lesen().einstellungen,
        eigeneErscheinungsbilder: bilderZusammen(lesen().einstellungen.eigeneErscheinungsbilder,
          aus.eigeneErscheinungsbilder) };
    schreiben.settings = [{ key: "einstellungen", value: einstellungen }];

    await db.ersetzeUndSchreibe({ leeren, schreiben });
    parameterSetzen(einstellungen.planerParameter?.w || null);
    /* Kamen Antworten dazu, die der Lernstand hier noch nicht kennt? */
    const beruehrt = new Set((schreiben.reviews || []).map((r) => r.cardId + ":" + (r.richtung || "td")));
    /* Die Fächer, wie sie jetzt in der Datenbank stehen: Im Speicher liegen noch die von vorher. */
    const faecher = new Map((await db.all("subjects")).map((f) => [f.id, f]));
    await db.lernstaendeUmrechnen([...beruehrt], (x) => pruefeUndRechne({ ...x, einstellungen, fachVon: (id) => faecher.get(id) || null }));
    setze({ einstellungen });
    await neuLaden();
    melde();
    return bericht;
  }

  return {
    datenFuerKontowechselLeeren, alsSicherung, ausSicherung,
  };
}
