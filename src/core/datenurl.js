/*
 * `data:`-Adressen in Dateien verwandeln, ohne Netz.
 *
 * Vorher lief das über `fetch("data:…")`. Die Sicherheitsregel der gebauten
 * App lässt das nicht zu; jedes Bild einer Sicherung ging beim
 * Wiederherstellen still verloren (22.12.2026, an der gebauten App gefunden).
 */

/* Nur Bilder und Töne: Alles andere hat in der Ablage nichts zu suchen. */
const ERLAUBT = /^(image\/(png|jpe?g|gif|webp|avif|bmp|heic|heif|svg\+xml)|(audio|video)\/(webm|mp4|mpeg|ogg|wav|x-wav|aac|x-m4a|mp3))$/;

export const medienTypErlaubt = (typ) => ERLAUBT.test(String(typ || "").trim().toLowerCase().split(";")[0]);

/** → Blob, oder null, wenn die Adresse kaputt ist oder keine Mediendatei trägt. */
export function blobAusDatenUrl(adresse) {
  const kopf = /^data:([^,]*?);base64,/i.exec(String(adresse || "").slice(0, 200));
  if (!kopf) return null;
  const typ = kopf[1].trim().toLowerCase();
  if (!medienTypErlaubt(typ)) return null;
  try {
    const roh = atob(adresse.slice(kopf[0].length));
    if (!roh.length) return null;
    const bytes = new Uint8Array(roh.length);
    for (let i = 0; i < roh.length; i++) bytes[i] = roh.charCodeAt(i);
    return new Blob([bytes], { type: typ });
  } catch (e) {
    return null;
  }
}
