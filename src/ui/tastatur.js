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
 *
 * Fokus allein reicht nicht (6.12.2026, Nutzer: nach Start → Fächer → Start
 * war die Leiste weg): Die Startseite setzt den Fokus von sich aus in den
 * Lernsnack, und am iPhone geht dabei keine Tastatur auf. Darum zählt nur,
 * wenn der sichtbare Ausschnitt dabei deutlich kleiner ist als das Fenster.
 * Ohne visualViewport bleibt es beim Fokus.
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

/*
 * Ist die Tastatur sichtbar? (10.12.2026, Nutzer mit Bildschirmfoto: im
 * Abrufen stand die Knopfzone bei offener Tastatur mitten im Bild.) In der
 * installierten App am iPhone schrumpft `innerHeight` mit der Tastatur mit,
 * der Vergleich damit sah dann nichts. Darum zählt die größte je gesehene
 * Höhe des sichtbaren Ausschnitts (je Ausrichtung) als Maßstab.
 */
let hoechste = { quer: 0, hoch: 0 };
export function tastaturSichtbar() {
  if (typeof window === "undefined") return false;
  const vv = window.visualViewport;
  if (!vv) return true;
  const h = vv.height * (vv.scale || 1);
  const lage = window.innerWidth > (window.screen?.height || 0) * 0.9 ? "quer" : "hoch";
  hoechste[lage] = Math.max(hoechste[lage], h);
  return window.innerHeight - h > 120 || hoechste[lage] - h > 150;
}

/** Tastatur offen und ein Tippfeld im Fokus (nur bei groben Zeigern). */
export function tastaturOffen() {
  if (typeof window === "undefined" || !window.matchMedia?.("(pointer: coarse)").matches) return false;
  return tippfeld(document.activeElement) && tastaturSichtbar();
}

if (typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches) {
  const wurzel = document.documentElement;
  const vv = window.visualViewport;
  tastaturSichtbar();             // Maßstab gleich beim Start nehmen
  const setzen = () => wurzel.classList.toggle("tastatur-offen", tastaturOffen());
  document.addEventListener("focusin", setzen);
  vv?.addEventListener("resize", setzen);
  window.addEventListener("hashchange", () => setTimeout(setzen, 60));
  // Beim Wechsel von Feld zu Feld kommt erst focusout, dann focusin — kurz
  // warten, sonst blitzte die Leiste dazwischen auf.
  document.addEventListener("focusout", () => setTimeout(setzen, 60));
}
