/*
 * Bilder und Aufnahmen liegen nicht in der Tabelle, sondern im Dateispeicher
 * des Projekts. Was zu tun ist, rechnet medienPlan in core/abgleich.js aus.
 */

import * as db from "./db.js";
import { tonSchluessel, tonTeile } from "./ton.js";
import { bilderDerKarte } from "./verpixeln.js";
import { medienPlan } from "./abgleich.js";

const SEITE = 1000;

/** Alle Dateinamen des Kontos. Der Server gibt je Antwort nur eine Seite. */
async function dateienDroben(eimer, benutzer, fehlerZu) {
  const namen = [];
  for (;;) {
    const { data, error } = await eimer.list(benutzer,
      { limit: SEITE, offset: namen.length, sortBy: { column: "name", order: "asc" } });
    if (error) throw fehlerZu(error);
    if (!data?.length) return namen;
    for (const d of data) namen.push(d.name);
  }
}

/** → { zahl, fehler, grund } — Misslungenes kommt beim nächsten Mal wieder dran. */
export async function medienAbgleichen({ k, benutzer, eimer: name, fehlerZu, melde }) {
  const { cards, drafts } = await db.lesenMehrere(["cards", "drafts"], { mitGeloeschten: true });
  const gebraucht = new Set();
  for (const karte of cards) {
    for (const b of bilderDerKarte(karte)) gebraucht.add(b);   // samt Originalen (verpixeln.js)
    if (!karte.deleted) for (const seite of ["t", "d"]) gebraucht.add(tonSchluessel(karte.id, seite));
  }
  for (const e of drafts) if (e.termImage) gebraucht.add(e.termImage);
  const lokal = await db.all("media", { mitGeloeschten: true });

  const eimer = k.storage.from(name);
  const plan = medienPlan({ lokal, droben: await dateienDroben(eimer, benutzer, fehlerZu), gebraucht });

  let zahl = 0, fehler = 0, grund = "";
  const misslungen = (f) => { fehler += 1; grund = grund || String(f?.message || f || "unbekannt"); };
  const nachId = new Map(lokal.map((m) => [m.id, m]));
  const oben = new Set();
  for (const { id, name: datei } of plan.hoch) {
    const blob = nachId.get(id)?.blob;
    if (!blob) continue;
    const { error } = await eimer.upload(benutzer + "/" + datei, blob, { upsert: true, contentType: blob.type });
    if (error) misslungen(error);
    else { oben.add(id); zahl += 1; melde("Lade hoch … " + zahl); }
  }
  for (const { id, name: datei, stand } of plan.runter) {
    const { data: blob, error } = await eimer.download(benutzer + "/" + datei);
    if (!blob) { misslungen(error); continue; }
    const ton = tonTeile(id);
    await db.put("media", ton
      ? { id, blob, type: blob.type, ton: true, cardId: ton.cardId, seite: ton.seite, updatedAt: stand, deleted: false }
      : { id, blob, type: blob.type, updatedAt: Date.now() });
    zahl += 1; melde("Hole … " + zahl);
  }
  /* Eine ersetzte Aufnahme erst wegräumen, wenn die neue droben ist. */
  const wartet = new Set(plan.hoch.filter((h) => !oben.has(h.id)).map((h) => h.id));
  const weg = plan.weg.filter((n) => ![...wartet].some((id) => n.startsWith(id + "@")));
  if (weg.length) {
    const { error } = await eimer.remove(weg.map((n) => benutzer + "/" + n));
    if (error) misslungen(error);
  }
  return { zahl, fehler, grund };
}
