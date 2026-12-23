/*
 * XML und HTML in einem Durchgang nach Elementen absuchen, ohne DOMParser
 * (den gibt es in den Prüfungen nicht).
 *
 * Suchmuster der Art `<w:p[\s\S]*?</w:p>` laufen bei jedem Anfang ohne Ende
 * bis zum Schluss der Datei: Ein paar Megabyte aus lauter Anfängen hielten den
 * Browser minutenlang an. Hier merkt sich die Suche, wo das nächste Ende steht.
 */

/** Die Stellen der Elemente dieser Namen: [name, anfang, ende]. */
function* stellen(s, namen) {
  const anfang = new RegExp("<(" + namen.join("|") + ")(?=[\\s/>])", "gi");
  const naechstes = new Map();
  for (let m = anfang.exec(s); m; m = anfang.exec(s)) {
    const name = m[1].toLowerCase();
    const zu = s.indexOf(">", m.index);
    if (zu < 0) return;
    if (s[zu - 1] === "/") { yield [name, m.index, zu + 1]; anfang.lastIndex = zu + 1; continue; }
    let e = naechstes.get(name);
    if (!e || (e.von >= 0 && e.von < zu)) {
      const ende = new RegExp("</" + name + "\\s{0,20}>", "gi");
      ende.lastIndex = zu;
      const t = ende.exec(s);
      e = t ? { von: t.index, bis: t.index + t[0].length } : { von: -1, bis: -1 };
      naechstes.set(name, e);
    }
    if (e.von < 0) { anfang.lastIndex = zu + 1; continue; }   // endet nie
    yield [name, m.index, e.bis];
    anfang.lastIndex = e.bis;
  }
}

/** Die Elemente als Text, von `<name` bis zu ihrem Ende; ein Element in einem anderen zählt nicht eigens. */
export const elemente = (s, ...namen) => Array.from(stellen(String(s || ""), namen), ([, von, bis]) => s.slice(von, bis));

/** Jedes dieser Elemente durch `durch(inhalt, name)` ersetzen; ohne Angabe fällt es weg. */
export function elementeErsetzen(s, namen, durch = () => "") {
  const raus = [];
  let o = 0;
  for (const [name, von, bis] of stellen(s, namen)) {
    raus.push(s.slice(o, von), durch(innen(s.slice(von, bis)), name));
    o = bis;
  }
  return o ? raus.join("") + s.slice(o) : s;
}

/** Was zwischen Anfang und Ende eines Elements steht. */
export function innen(element) {
  const zu = element.indexOf(">");
  const ende = element.lastIndexOf("</");
  return ende > zu ? element.slice(zu + 1, ende) : "";
}

/** Der Anfang eines Elements samt Angaben. */
export const kopfVon = (element) => element.slice(0, element.indexOf(">") + 1);

/** Kommentare streichen; einer ohne Ende bleibt stehen. */
export function ohneKommentare(s) {
  const raus = [];
  let o = 0;
  for (;;) {
    const von = s.indexOf("<!--", o);
    const bis = von < 0 ? -1 : s.indexOf("-->", von + 4);
    if (bis < 0) break;
    raus.push(s.slice(o, von));
    o = bis + 3;
  }
  return raus.join("") + s.slice(o);
}

/** Alles Übrige in spitzen Klammern streichen. */
export const ohneMarken = (s, durch = "") => s.replace(/<[^<>]+>/g, durch);
