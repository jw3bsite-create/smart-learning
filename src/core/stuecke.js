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
 *                            nur für diesen Satz.
 */

export const STUECKE = { noten: ["leistungen", "entfernt"], subjects: ["klausuren", "klausurenWeg"] };

export const standVon = (x) => Number(x?.geaendert ?? x?.zeit ?? 0) || 0;
/** Zwei Verzeichnisse Kennung → Zeit, je Kennung gilt die spätere. */
export function spaeteste(a, b) {
  const raus = { ...a };
  for (const [id, t] of Object.entries(b || {})) raus[id] = Math.max(raus[id] ?? t, t);
  return raus;
}
/** Seit wann steht dieses Stück nicht mehr hier? -1, wenn nie. */
export const fortSeit = (satz, weg, id) => Math.max(satz?.[weg]?.[id] ?? -1, satz?.heimgekehrt?.[id] ?? -1);
/** Das Stück, wie es in `satz` wieder gilt, auch wenn es dort schon einmal fort war. */
export function wiederIn(satz, weg, x, jetzt = 0) {
  const t = fortSeit(satz, weg, x.id);
  return t >= standVon(x) ? { ...x, geaendert: Math.max(jetzt, t + 1) } : x;
}

/**
 * Über alle Sätze: Was irgendwo gelöscht wurde, ist es überall. Und nach dem
 * Zurücknehmen kann ein Stück in zwei Fächern stehen, wenn ein anderes Gerät es
 * noch im gemeinsamen änderte: Es gehört dorthin, woher es kam, mit der
 * jüngsten Änderung. → geänderte Sätze
 */
export function stueckeOrdnen(saetze, ablage, jetzt) {
  const [feld, weg] = STUECKE[ablage], neu = new Map(), wo = new Map();
  let geloescht = {};
  for (const s of saetze) {
    if (s[weg]) geloescht = spaeteste(geloescht, s[weg]);
    if (!s.deleted) for (const x of s[feld] || []) wo.set(x.id, [...(wo.get(x.id) || []), s.id]);
  }
  const nach = new Map(saetze.map((s) => [s.id, s])), von = (id) => neu.get(id) || nach.get(id);
  const ohne = (s, id, wegFeld, zeit) => neu.set(s.id, { ...s, [feld]: s[feld].filter((x) => x.id !== id), [wegFeld]: { ...s[wegFeld], [id]: zeit }, updatedAt: jetzt });
  for (const [id, orte] of wo) {
    const stueck = (s) => s[feld].find((x) => x.id === id), juengstes = Math.max(...orte.map((o) => standVon(stueck(von(o)))));
    if (geloescht[id] >= juengstes) { for (const o of orte) ohne(von(o), id, weg, geloescht[id]); continue; }
    if (orte.length < 2 || !orte.some((o) => von(o).heimgekehrt?.[id] !== undefined)) continue;
    const [heim, ...rest] = orte.sort((a, b) => (von(a).heimgekehrt?.[id] ?? -1) - (von(b).heimgekehrt?.[id] ?? -1) || (a < b ? -1 : 1));
    const neuestes = orte.map((o) => stueck(von(o))).find((x) => standVon(x) === juengstes), h = von(heim), alt = stueck(h);
    if (standVon(alt) < juengstes) neu.set(heim, { ...h, updatedAt: jetzt,
      [feld]: h[feld].map((x) => (x === alt ? { ...neuestes, ...(alt.sorte === undefined ? {} : { sorte: alt.sorte }) } : x)) });
    for (const o of rest) ohne(von(o), id, "heimgekehrt", juengstes);
  }
  return [...neu.values()];
}
