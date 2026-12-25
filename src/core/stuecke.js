/*
 * Listen, die der Abgleich Stück für Stück mischt: die Leistungen eines
 * Punktefachs und die Klausuren eines Fachs. Gälte die jüngere Liste als
 * Ganzes, verlöre ein Stück, das das andere Gerät ohne Netz eintrug.
 *
 * Jedes Stück trägt die Zeit seiner letzten Änderung (`geaendert`). Fehlt es,
 * sagt der Satz, warum:
 *   entfernt, klausurenWeg   jemand hat es gelöscht. Das gilt überall, auch
 *                            wenn das Stück inzwischen in einem anderen Fach liegt.
 *   heimgekehrt              es kam beim Zusammenlegen herüber und ging beim
 *                            Zurücknehmen wieder (faecherzusammen.js). Das gilt
 *                            nur für diesen Satz. Das Stück selbst steht dabei:
 *                            Hat ein anderes Gerät es inzwischen auch dort
 *                            weggenommen, wohin es ging, wäre es sonst verloren.
 */

export const STUECKE = { noten: ["leistungen", "entfernt"], subjects: ["klausuren", "klausurenWeg"] };

export const standVon = (x) => Number(x?.geaendert ?? x?.zeit ?? 0) || 0;
/** Zwei Verzeichnisse Kennung → Zeit, je Kennung gilt die spätere. */
export function spaeteste(a, b) {
  const raus = { ...a };
  for (const [id, t] of Object.entries(b || {})) raus[id] = Math.max(raus[id] ?? t, t);
  return raus;
}
/** Dasselbe für `heimgekehrt`: Kennung → Stück. */
export function juengste(a, b) {
  const raus = { ...a };
  for (const [id, x] of Object.entries(b || {})) if (!raus[id] || standVon(x) >= standVon(raus[id])) raus[id] = x;
  return raus;
}
const heimSeit = (satz, id) => (satz?.heimgekehrt?.[id] ? standVon(satz.heimgekehrt[id]) : -1);
/** Seit wann steht dieses Stück nicht mehr hier? -1, wenn nie. */
export const fortSeit = (satz, weg, id) => Math.max(satz?.[weg]?.[id] ?? -1, heimSeit(satz, id));
/** Das Stück, wie es in `satz` wieder gilt, auch wenn es dort schon einmal fort war. Nur knapp jünger: Jede Änderung von Hand geht vor. */
export function wiederIn(satz, weg, x) {
  const t = fortSeit(satz, weg, x.id);
  return t >= standVon(x) ? { ...x, geaendert: t + 1 } : x;
}

/** Dem Verweis nach bis zum Ende. Zeigen Grabsteine im Kreis aufeinander, kommt `f` selbst heraus. */
export function ende(f, von) {
  const gesehen = new Set();
  let x = f;
  while (x?.deleted && x.vereintMit && !gesehen.has(x.id)) { gesehen.add(x.id); x = von(x.vereintMit); }
  return x;
}

/*
 * Wer ein Fach löscht, hält fest, was er darin wusste: Leistungen, Klausuren und
 * die Fächer, die darin aufgegangen sind. Legte ein anderes Gerät ohne Netz etwas
 * hinein, ist das nicht mitgemeint, und das Fach lebt mit allem wieder auf.
 * Grabsteine ohne die Angabe (von vor dem 25.12.2026) bleiben tot.
 */
const zuUnrechtTot = (satz, id) => Boolean(satz.deleted) && Array.isArray(satz.geloeschtMit) && !satz.geloeschtMit.includes(id);
/** Kam mit `quelle` etwas in `satz`, das nicht mitgelöscht werden sollte? */
export const fehltIm = (satz, quelle, ablage) => { const [feld, weg] = STUECKE[ablage]; return zuUnrechtTot(satz, quelle.id)
  || (quelle[feld] || []).some((x) => zuUnrechtTot(satz, x.id) && !(quelle[weg]?.[x.id] >= standVon(x)) && !(satz[weg]?.[x.id] >= standVon(x))); };
export const WIEDER_DA = { deleted: false, geloeschtMit: undefined };

/**
 * Über alle Sätze:
 *   - Was irgendwo gelöscht wurde, ist es überall.
 *   - Kam in ein gelöschtes Fach ohne Netz noch etwas hinein, das der Löschende
 *     nicht kannte (`geloeschtMit`), lebt das Fach damit wieder auf.
 *   - Nach dem Zurücknehmen oder einer zurückgeholten Kopie kann ein Stück in
 *     zwei Fächern stehen. Es bleibt dort, woher es kam, mit der jüngsten Änderung.
 *   - Steht es nirgends mehr, obwohl es niemand gelöscht hat, kommt es dorthin
 *     zurück, wo es zuletzt war.
 * → geänderte Sätze. `saetze` muss alle enthalten, auch die Grabsteine.
 */
export function stueckeOrdnen(saetze, ablage, jetzt) {
  const [feld, weg] = STUECKE[ablage], neu = new Map(), wo = new Map();
  let geloescht = {};
  for (const s of saetze) if (s[weg]) geloescht = spaeteste(geloescht, s[weg]);
  for (const alt of saetze) {
    let s = alt;
    if (!s.vereintMit && (s[feld] || []).some((x) => zuUnrechtTot(s, x.id) && !(geloescht[x.id] >= standVon(x))))
      neu.set(s.id, s = { ...s, ...WIEDER_DA, updatedAt: jetzt });
    if (!s.deleted) for (const x of s[feld] || []) wo.set(x.id, [...(wo.get(x.id) || []), s.id]);
  }
  const nach = new Map(saetze.map((s) => [s.id, s])), von = (id) => neu.get(id) || nach.get(id);
  const ohne = (s, id, wegFeld, zeit) => neu.set(s.id, { ...s, [feld]: s[feld].filter((x) => x.id !== id), [wegFeld]: { ...s[wegFeld], [id]: zeit }, updatedAt: jetzt });
  for (const [id, orte] of wo) {
    const stueck = (s) => s[feld].find((x) => x.id === id), juengstes = Math.max(...orte.map((o) => standVon(stueck(von(o)))));
    if (geloescht[id] >= juengstes) { for (const o of orte) ohne(von(o), id, weg, geloescht[id]); continue; }
    if (orte.length < 2) continue;
    const [heim, ...rest] = orte.sort((a, b) => heimSeit(von(a), id) - heimSeit(von(b), id)
      || standVon(stueck(von(b))) - standVon(stueck(von(a))) || (a < b ? -1 : 1));
    const neuestes = orte.map((o) => stueck(von(o))).find((x) => standVon(x) === juengstes), h = von(heim), alt = stueck(h);
    if (standVon(alt) < juengstes) neu.set(heim, { ...h, updatedAt: jetzt,
      [feld]: h[feld].map((x) => (x === alt ? { ...neuestes, ...(alt.sorte === undefined ? {} : { sorte: alt.sorte }) } : x)) });
    for (const o of rest) ohne(von(o), id, "heimgekehrt", neuestes);
  }
  const heimatlos = new Map(), begraben = new Set(saetze.flatMap((s) => (von(s.id).deleted ? (von(s.id)[feld] || []).map((x) => x.id) : [])));
  for (const { id: ort } of saetze) for (const [id, x] of Object.entries(von(ort).heimgekehrt || {})) {
    if (wo.has(id) || begraben.has(id) || geloescht[id] >= standVon(x)) continue;
    const s = von(ort), ziel = s.deleted && s.vereintMit ? ende(s, von) : s, da = heimatlos.get(id);
    /* Lieber in ein lebendes Fach als ein gelöschtes dafür wecken. */
    if (ziel && (!da || Number(da.ziel.deleted || 0) - Number(ziel.deleted || 0) > 0 || (Boolean(da.ziel.deleted) === Boolean(ziel.deleted)
      && (standVon(x) - standVon(da.x) || (ziel.id < da.ziel.id ? 1 : -1)) > 0))) heimatlos.set(id, { x, ziel });
  }
  for (const { x, ziel } of heimatlos.values()) {
    const s = von(ziel.id);
    neu.set(s.id, { ...s, ...(s.deleted ? { ...WIEDER_DA, vereintMit: undefined } : {}), [feld]: [...(s[feld] || []), wiederIn(s, weg, x)], updatedAt: jetzt });
  }
  return [...neu.values()];
}
