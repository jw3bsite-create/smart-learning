/*
 * Obergrenzen für alles, was von außen hereinkommt. Eine riesige oder
 * absichtlich gebaute Datei soll abgelehnt werden, ehe sie den Speicher
 * füllt, und zwar mit einem Satz, der sagt, was zu tun ist.
 */

const MB = 1024 * 1024;
export const DATEI_MAX = 50 * MB;
/* Eine Sicherung trägt alle Bilder und Aufnahmen in sich. */
export const SICHERUNG_MAX = 400 * MB;
/* Was in einem Archiv zusammen herauskommen darf: Ein ZIP von einem Megabyte
   kann sich zu Gigabytes entpacken. */
export const ENTPACKT_MAX = 100 * MB;
export const SEITEN_MAX = 1000;
export const KARTEN_MAX = 5000;
export const FELD_MAX = 20_000;

/** Ein Fehler, dessen Text so in der Oberfläche stehen darf. */
export class ZuGross extends Error {}

/** Der Satz für den Menschen: der eigene bei einer Grenze, sonst `sonst`. */
export const fehlerSatz = (e, sonst) => (e instanceof ZuGross ? e.message : sonst);

export function dateiPruefen(datei, hoechstens = DATEI_MAX) {
  if (Number(datei?.size) > hoechstens) throw new ZuGross("Diese Datei ist größer als " + Math.round(hoechstens / MB) + " MB. So große liest Anchor nicht.");
  return datei;
}

/** Den Inhalt eines Stroms lesen, aber nie mehr als `hoechstens` Bytes. */
export async function begrenztLesen(strom, hoechstens) {
  const leser = strom.getReader();
  const stuecke = [];
  let laenge = 0;
  for (;;) {
    const { done, value } = await leser.read();
    if (done) break;
    laenge += value.length;
    if (laenge > hoechstens) {
      leser.cancel().catch(() => {});
      throw new ZuGross("Diese Datei wird beim Entpacken zu groß.");
    }
    stuecke.push(value);
  }
  const alles = new Uint8Array(laenge);
  let o = 0;
  for (const s of stuecke) { alles.set(s, o); o += s.length; }
  return alles;
}

const kurz = (s) => { const t = String(s || ""); return t.length > FELD_MAX ? t.slice(0, FELD_MAX) : t; };

/** Höchstens `KARTEN_MAX` Paare, keine Seite länger als `FELD_MAX` Zeichen. */
export function paareBegrenzen(paare) {
  const zuViele = paare.length > KARTEN_MAX;
  const liste = zuViele ? paare.slice(0, KARTEN_MAX) : paare;
  if (!liste.some((p) => (p.term?.length || 0) > FELD_MAX || (p.definition?.length || 0) > FELD_MAX)) return liste;
  return liste.map((p) => ({ ...p, term: kurz(p.term), definition: kurz(p.definition) }));
}
