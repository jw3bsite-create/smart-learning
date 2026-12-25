/*
 * Änderungszeit je Feld — damit zwei Geräte denselben Eintrag ändern dürfen
 * (22.12.2026).
 *
 * Vorher gewann beim Abgleich der jüngere Eintrag als Ganzes: Wer am Handy
 * die Vorderseite und am PC die Rückseite einer Karte änderte, verlor eine
 * der beiden Änderungen, ohne Meldung. Jetzt trägt ein geänderter Eintrag
 *
 *   feldzeit: { stand, sonst, felder: { term: 1700…, … } }
 *
 *   felder  wann dieses Feld zuletzt geändert wurde
 *   sonst   die Zeit aller nicht genannten Felder
 *   stand   zu welchem `updatedAt` diese Angaben gehören
 *
 * Fehlt `feldzeit` oder passt `stand` nicht zum Eintrag, gilt `updatedAt` für
 * alle Felder. Das ist Absicht: Eine ältere Fassung der App kennt das Feld
 * nicht, schleppt es aber unverändert mit; ihre Änderungen verlören sonst
 * gegen die alten Zeiten.
 *
 * Zusammengeführt wird je Feld, die jüngere Änderung gewinnt. Das Ergebnis
 * hängt nicht davon ab, in welcher Reihenfolge die Geräte sich melden — alle
 * kommen beim selben Stand an.
 */

/** Felder, die nicht zum Inhalt gehören. */
const VERWALTUNG = new Set(["id", "updatedAt", "feldzeit"]);

/*
 * Felder, die nur zusammen einen Sinn ergeben, wechseln gemeinsam. Beim
 * Lernstand rechnet FSRS alle Größen in einem Zug; die Stabilität vom einen
 * Gerät und den Termin vom anderen zu nehmen ergäbe einen Stand, den es nie
 * gab. Ebenso bei den Stellen (core/stellen.js).
 */
const EINZELN = { cardstates: new Set(["setId", "subjectId", "deleted"]), stellen: new Set(["deleted"]) };
const GRUPPE = "*plan";
const gruppeVon = (ablage, feld) => (EINZELN[ablage] && !EINZELN[ablage].has(feld) ? GRUPPE : feld);

/** Gleicher Inhalt? Vergleicht Zahlen, Texte, Listen und einfache Objekte. */
export function gleich(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object")
    return Number.isNaN(a) && Number.isNaN(b);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => gleich(a[k], b[k]));
}

const inhaltsfelder = (...saetze) => {
  const alle = new Set();
  for (const s of saetze) for (const f of Object.keys(s || {})) if (!VERWALTUNG.has(f)) alle.add(f);
  return [...alle];
};

/** Gleicher Eintrag, wenn man Zeiten außer Acht lässt? */
export const inhaltGleich = (a, b) => Boolean(a && b)
  && inhaltsfelder(a, b).every((f) => gleich(a[f], b[f]));

/** Welche Felder sich zwischen zwei Fassungen unterscheiden. */
export const geaenderteFelder = (vorher, nachher) =>
  inhaltsfelder(vorher, nachher).filter((f) => !gleich(vorher?.[f], nachher?.[f]));

const zahl = (w) => (Number.isFinite(Number(w)) ? Number(w) : 0);

/** Wann wurde dieses Feld zuletzt geändert? */
function zeitVon(satz, ablage, feld) {
  const z = satz.feldzeit;
  const stand = zahl(satz.updatedAt);
  if (!z || typeof z !== "object" || z.stand !== satz.updatedAt) return stand;
  const g = gruppeVon(ablage, feld);
  return Math.min(stand, zahl(z.felder?.[g] ?? z.sonst ?? stand));
}

const juengste = (satz, ablage) =>
  inhaltsfelder(satz).reduce((m, f) => Math.max(m, zeitVon(satz, ablage, f)), 0);

/** Einen neueren Stempel geben, ohne dass die Felder als geändert gelten. */
export function hochstempeln(ablage, satz, updatedAt) {
  const zeiten = new Map(inhaltsfelder(satz).map((f) => [gruppeVon(ablage, f), zeitVon(satz, ablage, f)]));
  return mitZeiten({ ...satz, updatedAt }, zeiten);
}

/** Zeiten knapp ablegen: Die häufigste steht in `sonst`, nur Abweichler einzeln. */
function packen(zeiten, stand) {
  const zahlJe = new Map();
  for (const t of zeiten.values()) zahlJe.set(t, (zahlJe.get(t) || 0) + 1);
  let sonst = stand, meist = 0;
  for (const [t, n] of zahlJe) if (n > meist || (n === meist && t < sonst)) { sonst = t; meist = n; }
  const felder = {};
  for (const [f, t] of [...zeiten].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (t !== sonst) felder[f] = t;
  if (sonst === stand && !Object.keys(felder).length) return null;
  return { stand, sonst, felder };
}

function mitZeiten(satz, zeiten) {
  const rest = { ...satz };
  delete rest.feldzeit;
  const z = packen(zeiten, rest.updatedAt);
  return z ? { ...rest, feldzeit: z } : rest;
}

/**
 * Eine Änderung auf diesem Gerät stempeln.
 *
 * `vorher`   der Eintrag, von dem die Änderung ausging (was die App zeigte)
 * `nachher`  der geänderte Eintrag
 * `da`       was gerade in der Datenbank steht; weicht es von `vorher` ab,
 *            hat ein Abgleich oder ein zweites Fenster dazwischen geschrieben.
 *            Übernommen werden dann nur die wirklich geänderten Felder.
 *
 * Der neue Stempel liegt immer nach dem vorigen. Geht die Uhr dieses Geräts
 * nach, verlöre die Änderung sonst gegen den Stand, auf dem sie beruht.
 */
export function stempeln(ablage, vorher, nachher, da = vorher) {
  if (!da) return nachher;
  const basis = vorher || da;
  const felder = geaenderteFelder(basis, nachher);
  const updatedAt = Math.max(zahl(nachher.updatedAt), zahl(da.updatedAt) + 1);
  const satz = { ...da, updatedAt };
  const zeiten = new Map();
  const fremd = new Set(felder.map((f) => gruppeVon(ablage, f)));
  for (const f of inhaltsfelder(da, nachher)) {
    const g = gruppeVon(ablage, f);
    if (fremd.has(g)) {
      zeiten.set(g, updatedAt);
      if (nachher[f] === undefined) delete satz[f]; else satz[f] = nachher[f];
    } else zeiten.set(g, zeitVon(da, ablage, f));
  }
  return mitZeiten(satz, zeiten);
}

/**
 * Den Stand hier und den von anderswo zusammenführen.
 *
 * → { satz, wieDroben, verworfen }
 *   satz       was hier gelten soll
 *   wieDroben  er gleicht dem von anderswo, braucht also nicht hinaus
 *   verworfen  { hier: [Felder], droben: [Felder] } — wessen Werte wichen
 */
export function zusammenfuehren(ablage, hier, droben) {
  if (!hier) return { satz: droben, wieDroben: true, verworfen: { hier: [], droben: [] } };
  const satz = { id: droben.id };
  const zeiten = new Map();
  const verworfen = { hier: [], droben: [] };
  for (const f of inhaltsfelder(hier, droben)) {
    let th = zeitVon(hier, ablage, f), td = zeitVon(droben, ablage, f);
    /* Gelöscht hier, danach noch bearbeitet dort: Dann gilt die Bearbeitung.
       Lieber ein Eintrag zu viel als Geschriebenes, das verschwindet. Ging er in
       einem anderen auf (`vereintMit`), holt der es sich (stuecke.js); lebte er
       wieder auf, stünden zwei da. */
    if (f === "deleted" && Boolean(hier.deleted) !== Boolean(droben.deleted) && !(hier.deleted ? hier : droben).vereintMit) {
      if (hier.deleted) td = juengste(droben, ablage); else th = juengste(hier, ablage);
    }
    /* Gleiche Zeit, verschiedener Inhalt: Beide Geräte müssen denselben
       nehmen, sonst schickten sie sich ihren Stand endlos hin und her. */
    const vonDroben = td > th || (td === th
      && gruppenText(ablage, f, droben) >= gruppenText(ablage, f, hier));
    const quelle = vonDroben ? droben : hier;
    if (quelle[f] !== undefined) satz[f] = quelle[f];
    const g = gruppeVon(ablage, f);
    zeiten.set(g, Math.max(th, td));
    if (!gleich(hier[f], droben[f])) verworfen[vonDroben ? "hier" : "droben"].push(f);
  }
  const wieDroben = !verworfen.droben.length;
  const uh = zahl(hier.updatedAt), ud = zahl(droben.updatedAt);
  satz.updatedAt = wieDroben ? ud : Math.max(uh, ud + 1);
  if (!wieDroben && verworfen.hier.length) satz.updatedAt = Math.max(uh, ud) + 1;
  return { satz: mitZeiten(satz, zeiten), wieDroben, verworfen };
}

/** Text eines Werts, unabhängig von der Reihenfolge der Schlüssel (die Datenbank
    der Cloud sortiert sie um). */
export function festerText(w) {
  if (Array.isArray(w)) return "[" + w.map(festerText).join(",") + "]";
  if (w && typeof w === "object")
    return "{" + Object.keys(w).filter((k) => w[k] !== undefined).sort()
      .map((k) => JSON.stringify(k) + ":" + festerText(w[k])).join(",") + "}";
  return JSON.stringify(w) ?? "";
}

/** Der Vergleichstext eines Felds — bei Gruppen der ganzen Gruppe. */
function gruppenText(ablage, feld, satz) {
  const g = gruppeVon(ablage, feld);
  if (g !== GRUPPE) return festerText(satz[feld]);
  const teil = Object.keys(satz).filter((f) => !VERWALTUNG.has(f) && gruppeVon(ablage, f) === GRUPPE).sort();
  return festerText(teil.map((f) => [f, satz[f]]));
}
