/*
 * Zwei Fächer zusammenlegen (core/faecherzusammen.js) und es zurücknehmen.
 */

import { zurueckgenommen, zusammenlegen } from "../faecherzusammen.js";
import { STUECKE, stueckeOrdnen } from "../stuecke.js";
import { LADEN } from "./vorgaben.js";

const jeAblage = (saetze, fn) => Object.fromEntries(Object.entries(saetze).map(([a, liste]) => [a, fn(liste, a)]));

export function zusammenlegenBefehl(kern) {
  const { lesen, zeigen, schreibe, melde, jetzt, db } = kern;
  const da = (ablage, id) => { const w = lesen()[LADEN[ablage]]; return Array.isArray(w) ? w.find((r) => r.id === id) : w[id]; };

  /**
   * Erst die Kopie des ganzen Bestands, dann alles in einem Zug. Ohne Kopie
   * geschieht nichts. → eine Funktion zum Zurücknehmen, oder null
   */
  async function faecherZusammenlegen(plan) {
    await db.sicherungAnlegen("zusammenlegen");
    const nachher = zusammenlegen(lesen(), plan, jetzt());
    if (!nachher) return null;
    const vorher = jeAblage(nachher, (liste, a) => liste.map((r) => da(a, r.id)));
    if (!await uebergehen(nachher, vorher)) return null;
    return async () => {
      /* Was gelöscht ist, steht nur noch in der Datenbank. */
      const tote = await db.holen(jeAblage(nachher, (liste) => liste.filter((r) => r.deleted).map((r) => r.id)));
      const zeit = jetzt(), heute = jeAblage(nachher, (liste, a) => liste.map((r) => da(a, r.id) || tote[a].find((t) => t.id === r.id)));
      const nach = jeAblage(nachher, (liste, a) => liste.map((r, i) => heute[a][i] && zurueckgenommen(a, vorher[a][i], r, heute[a][i], zeit)).filter(Boolean));
      const alle = await db.lesenMehrere(Object.keys(STUECKE), { mitGeloeschten: true });
      for (const [a, liste] of Object.entries(alle)) {
        const jetzige = new Map([...liste, ...nach[a]].map((r) => [r.id, r]));
        for (const r of stueckeOrdnen([...jetzige.values()], a, zeit)) {
          if (!nach[a].some((x) => x.id === r.id)) heute[a].push(jetzige.get(r.id));
          nach[a] = [...nach[a].filter((x) => x.id !== r.id), r];
        }
      }
      return uebergehen(nach, jeAblage(heute, (l) => l.filter(Boolean)));
    };
  }

  /** Zeigen und schreiben; misslingt das Schreiben, zeigt die App wieder, was gespeichert ist. */
  async function uebergehen(nach, von) {
    zeigen(nach);
    const gut = await schreibe(nach);
    if (gut) melde(); else zeigen(von);
    return gut;
  }

  return { faecherZusammenlegen };
}
