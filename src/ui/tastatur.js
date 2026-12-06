/*
 * Tastatur am Telefon (6.12.2026, Nutzer: „die Leiste verschiebt sich
 * schlecht, wenn man was eintippt“).
 *
 * Safari am iPhone hält feste Elemente am Layout-Ausschnitt fest, nicht am
 * sichtbaren: Geht die Tastatur auf, steht die Navigierleiste mitten im Bild
 * oder hinter der Leiste über der Tastatur. Darum trägt das Wurzelelement
 * `tastatur-offen`, solange bei groben Zeigern ein Feld zum Tippen den Fokus
 * hat — schon beim Fokus, also bevor die Tastatur hochfährt. Die Leiste,
 * der +-Knopf und die Rundenleiste treten dann beiseite (stil.css).
 */

const TIPPBAR = new Set(["", "text", "search", "email", "password", "number", "tel", "url"]);

export function tippfeld(el) {
  if (!el || el.disabled || el.readOnly) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA") return true;
  if (tag === "INPUT") return TIPPBAR.has((el.getAttribute("type") || "").toLowerCase());
  if (tag === "MATH-FIELD") return true;
  return el.isContentEditable === true;
}

if (typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches) {
  const wurzel = document.documentElement;
  const setzen = () => wurzel.classList.toggle("tastatur-offen", tippfeld(document.activeElement));
  document.addEventListener("focusin", setzen);
  // Beim Wechsel von Feld zu Feld kommt erst focusout, dann focusin — kurz
  // warten, sonst blitzte die Leiste dazwischen auf.
  document.addEventListener("focusout", () => setTimeout(setzen, 60));
}
