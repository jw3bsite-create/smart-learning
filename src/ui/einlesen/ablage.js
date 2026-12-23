/*
 * Was hineingezogen wird: Dateien, ganze Ordner samt Unterordnern oder Text.
 * → [{ inhalt, dateiname }]
 */

import { istStapelDateiname } from "../../core/stapeldatei.js";
import { dateiPruefen } from "../../core/grenzen.js";

async function ordnerLesen(eintrag, dateien) {
  if (eintrag.isFile) {
    const f = await new Promise((gut, schlecht) => eintrag.file(gut, schlecht));
    if (istStapelDateiname(f.name)) dateien.push(f);
    return;
  }
  if (!eintrag.isDirectory) return;
  const leser = eintrag.createReader();
  for (;;) {
    const teil = await new Promise((gut, schlecht) => leser.readEntries(gut, schlecht));
    if (!teil.length) return;
    for (const e of teil) await ordnerLesen(e, dateien);
  }
}

export const dateienLesen = (dateien) => Promise.all([...dateien].map(async (f) => ({ inhalt: await dateiPruefen(f).text(), dateiname: f.name || "" })));

export async function abgelegtes(dt) {
  const stuecke = [...(dt.items || [])].filter((i) => i.kind === "file");
  const text = dt.getData?.("text/plain") || "";
  /* Die Einträge vor dem ersten `await` holen: Danach ist die Liste leer. */
  const eintraege = stuecke.map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  const dateien = eintraege.length ? [] : [...(dt.files || [])].filter((f) => istStapelDateiname(f.name));
  for (const e of eintraege) await ordnerLesen(e, dateien);
  if (dateien.length) return dateienLesen(dateien);
  return !stuecke.length && text.trim() ? [{ inhalt: text, dateiname: "" }] : [];
}
