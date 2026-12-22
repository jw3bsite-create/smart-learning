/* Der Ablauf beim Erklären (modes/Feynman.jsx), ohne Oberfläche. */

/** Darunter lohnt es sich nicht, prüfen zu lassen. */
export const WOERTER_MINDESTENS = 15;
/** Nach so vielen Runden wird nicht weiter nachgehakt. */
export const RUNDEN_HOECHSTENS = 5;

export const woerter = (text) => String(text || "").trim().split(/\s+/).filter(Boolean).length;

/** Wie es um eine Erklärung steht: "neu" | "ungeprueft" | "offen" | "fertig". */
export function lageVon(x) {
  if (!x?.fassungen?.length) return "neu";
  if (x.erledigt) return "fertig";
  return (x.offeneLuecken || []).length ? "offen" : "ungeprueft";
}

export function lageText(x) {
  const n = (x?.offeneLuecken || []).length;
  return { neu: "Noch leer", ungeprueft: "Nicht geprüft", fertig: "Nichts offen", offen: n + " offen" }[lageVon(x)];
}

/** Eine frühere Fassung in Worten; `lueckenZahl` ist null, wenn niemand geprüft hat. */
export function fassungText(f) {
  const n = woerter(f.text);
  const offen = f.lueckenZahl === null || f.lueckenZahl === undefined ? "nicht geprüft" : f.lueckenZahl === 0 ? "nichts offen" : f.lueckenZahl + " offen";
  return (n === 1 ? "ein Wort" : n + " Wörter") + ", " + offen;
}

export const genugRunden = (x) => (x?.runden || 0) >= RUNDEN_HOECHSTENS && (x?.offeneLuecken || []).length > 0;
