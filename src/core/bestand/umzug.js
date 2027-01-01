/*
 * Der Umzug von Adresse zu Adresse (Regel 314): den Bestand hergeben und am
 * Ziel aufnehmen. Hinüber kommt er über core/umzugspost.js.
 */

import * as dbStandard from "../db.js";
import { mischen } from "../abgleich.js";
import { nachlesen } from "../abgleichlauf.js";
import { blobAusDatenUrl, medienTypErlaubt } from "../datenurl.js";
import { einstellungenInForm, inForm } from "../form.js";
import { parameterSetzen } from "../fsrs.js";
import { dateiUmstellen, LETZTE } from "../migrationen.js";
import { FASSUNG, bilderZusammen, istEintrag } from "../sicherung.js";
import { STANDARD_EINSTELLUNGEN } from "./vorgaben.js";

const ABLAGEN = Object.keys(dbStandard.SICHERUNG_FELDER);
/** Was ankommen darf. Schlüssel liegen in `settings` und kommen nie mit (Regeln 154, 283). */
export const UMZUGSABLAGEN = [...ABLAGEN, "media"];
const SYNCED = new Set(dbStandard.SYNCED);
const lebt = (r) => !r.deleted;

/** Warum dieser Bestand hier nicht hineinpasst, oder null. „aelter“: Hier läuft noch eine ältere Fassung. */
export const umzugspruefung = (kopf) => (!(Number(kopf.fassung) > 0) ? "unlesbar"
  : kopf.fassung > FASSUNG || Number(kopf.datenFassung) > LETZTE ? "aelter" : null);

/* Sitzungen und Medien kennt der Abgleich nicht: Es gilt der jüngere Satz, und nichts geht als Änderung hinaus. */
const regel = (ablage, hier, dort) => (SYNCED.has(ablage) ? mischen(ablage, hier, dort)
  : { satz: hier && (hier.updatedAt || 0) >= (dort.updatedAt || 0) ? hier : dort, wieDroben: true, verworfen: { hier: [], droben: [] } });

export function umzug(kern) {
  const { lesen, setze, melde, jetzt, db, neuLaden } = kern;

  /** Alles, was auch in „Alles sichern“ steht; Bilder und Aufnahmen als Dateien. */
  async function umzugspaket() {
    const roh = await db.lesenMehrere(ABLAGEN, { mitGeloeschten: true });
    const media = (await db.all("media")).filter((m) => m.blob);
    return {
      kopf: { fassung: FASSUNG, erzeugt: jetzt(), datenFassung: Number(await db.getSetting("datenFassung", 0)) || 0, einstellungen: lesen().einstellungen },
      ablagen: { ...roh, media },
    };
  }

  /**
   * Aufnehmen: Was hier schon liegt, wird mit den Regeln des Abgleichs
   * zusammengeführt, nie überschrieben und nie verdoppelt. Vorher entsteht eine
   * Kopie, geschrieben wird der Bestand in einem Zug, danach wird jede
   * angekommene Kennung in der Datenbank gesucht.
   * → { stimmt, zahlen: { stapel, karten, antworten, bilder }, fehlt }
   */
  async function umzugAufnehmen({ kopf, ablagen }) {
    if (kern.verlauf()) await kern.verlauf();
    const zeit = jetzt();
    const gueltig = Object.fromEntries(ABLAGEN.map((a) => [a, (ablagen[a] || []).filter(istEintrag).map((r) => inForm(a, r))]));
    const saetze = dateiUmstellen(gueltig, kopf.datenFassung, zeit);
    const media = (ablagen.media || []).filter((m) => istEintrag(m) && m.blob instanceof Blob && m.blob.size && medienTypErlaubt(m.blob.type))
      .map(({ id, blob, updatedAt, ...rest }) => ({ ...inForm("media", rest), id, blob, type: blob.type, updatedAt: Number(updatedAt) || zeit }));

    const vorher = await db.lesenMehrere(["sets", "cards", "subjects", "reviews"]);
    const leer = !Object.values(vorher).some((l) => l.length);
    await db.sicherungAnlegen("vor-umzug");

    /* Die Dateien zuerst und für sich: Bricht es danach ab, liegen nur ein paar unbenutzte Bilder da. */
    const hier = new Map((await db.all("media", { mitGeloeschten: true })).map((m) => [m.id, m]));
    for (const m of media) if (regel("media", hier.get(m.id) || null, m).satz === m) await db.put("media", m);
    const geaendert = await db.einspielen(saetze, regel, { jetzt: zeit });
    await nachlesen(Object.fromEntries(Object.entries(geaendert).map(([a, l]) => [a, new Set(l)])), false);
    /* Für ein Konto, das hier schon abgleicht: beim nächsten Mal alles vergleichen, dann geht hinaus, was droben fehlt. */
    await db.setSetting("wolkeInventur", 0);

    const aus = einstellungenInForm(kopf.einstellungen, STANDARD_EINSTELLUNGEN), jetzige = lesen().einstellungen;
    const einstellungen = leer ? { ...STANDARD_EINSTELLUNGEN, ...aus }
      : { ...jetzige, eigeneErscheinungsbilder: bilderZusammen(jetzige.eigeneErscheinungsbilder, aus.eigeneErscheinungsbilder) };
    await db.setSetting("einstellungen", einstellungen);
    parameterSetzen(einstellungen.planerParameter?.w || null);
    setze({ einstellungen });
    await neuLaden();
    melde();

    const da = await db.lesenMehrere([...ABLAGEN, "media"], { mitGeloeschten: true });
    let fehlt = 0;
    for (const a of UMZUGSABLAGEN) {
      const ids = new Set(da[a].map((r) => r.id));
      for (const r of ablagen[a] || []) if (!istEintrag(r) || (lebt(r) && !ids.has(r.id))) fehlt += 1;
    }
    const zahl = (a) => (ablagen[a] || []).filter(lebt).length;
    return { stimmt: fehlt === 0, fehlt, zahlen: { stapel: zahl("sets"), karten: zahl("cards"), antworten: zahl("reviews"), bilder: zahl("media") } };
  }

  /** Dasselbe aus einer Sicherungsdatei: zusammenführen und nachzählen. Die Datei ist vorher mit `pruefeSicherung` geprüft. */
  function umzugAusDatei(daten) {
    const ablagen = Object.fromEntries(Object.entries(dbStandard.SICHERUNG_FELDER).map(([a, feld]) => [a, Array.isArray(daten[feld]) ? daten[feld] : []]));
    ablagen.media = (Array.isArray(daten.bilder) ? daten.bilder : []).map(({ daten: inhalt, ...rest } = {}) => ({ ...rest, blob: blobAusDatenUrl(inhalt) }));
    return umzugAufnehmen({ kopf: { fassung: daten.fassung, datenFassung: daten.datenFassung, einstellungen: daten.einstellungen }, ablagen });
  }

  return { umzugspaket, umzugAufnehmen, umzugAusDatei };
}
