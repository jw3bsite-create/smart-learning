/*
 * Die Stelle in den Karteikarten hält, wenn sich der Stapel ändert
 * (22.12.2026). Vorher begann man bei jeder neuen, gelöschten oder abgehakten
 * Karte wieder bei Karte 1.
 */

/** Aus der gemerkten Auswahl („a,b,c:gemischt“) die Kennungen. */
export const auswahlIds = (auswahl) => String(auswahl || "").replace(/:gemischt$/, "").split(",").filter(Boolean);

/**
 * Passt die Folge an die Karten an, die es jetzt gibt.
 *
 * Fehlende fallen heraus, davor liegende rücken die Stelle entsprechend vor.
 * Neue kommen hinter die Karte, auf die sie im Stapel folgen, wenn die noch
 * aussteht, sonst ans Ende: Nichts wird übersprungen, und die Stelle bleibt.
 *
 * `vorher`, `jetzt`: Kennungen in Stapelfolge → { wv, stelle }
 */
export function standAnpassen({ wv, stelle, vorher, jetzt }) {
  const da = new Set(jetzt), kannte = new Set(vorher);
  const folge = wv.folge.filter((e) => da.has(e.id));
  const neueStelle = wv.folge.slice(0, stelle).filter((e) => da.has(e.id)).length;
  jetzt.forEach((id, i) => {
    if (kannte.has(id) || folge.some((e) => e.id === id)) return;
    const vorgaenger = jetzt[i - 1];
    const wo = folge.findIndex((e, j) => j >= neueStelle && e.id === vorgaenger);
    folge.splice(wo < 0 ? folge.length : wo + 1, 0, { id, grund: "erst" });
  });
  return { wv: { ...wv, folge }, stelle: neueStelle };
}
