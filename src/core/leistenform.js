/*
 * Die Form der Markierung auf der unteren Leiste: eine Kapsel, die über dem
 * Anker zum Kreis wird. Kommt sie ihm nahe, wächst zwischen beiden ein Hals,
 * dann umschließt sie ihn. Alles zusammen ist ein einziger Umriss mit einer
 * Farbe; zwei halb durchsichtige Formen übereinander sähe man als mehrere Kreise.
 *
 * Reine Rechnung in Punkten der Leiste; gezeichnet wird in ui/leistenzug.js.
 */

const klemme = (x, von, bis) => Math.max(von, Math.min(bis, x));
const mische = (a, b, t) => a + (b - a) * t;
const sanft = (t) => t * t * (3 - 2 * t);
const zahl = (x) => x.toFixed(2);
const punkt = (p) => zahl(p[0]) + " " + zahl(p[1]);
const amKreis = (mitte, winkel, r) => [mitte[0] + Math.cos(winkel) * r, mitte[1] + Math.sin(winkel) * r];

/** Halbmesser des Kreises um den Anker. */
export const KREIS = 18;
/** So weit reicht der Hals von Rand zu Rand, und so weit vorher färbt sich der Anker ein. */
const HALS = 13, FAERBT_AB = 14, FAERBT_BIS = 9.75;

/** Ein Rechteck mit ganz runden Enden um (x, y), im Uhrzeigersinn. */
export function kapsel(x, y, b, h) {
  const r = Math.min(b, h) / 2, w = b / 2 - r, s = h / 2 - r;
  const ecke = (dx, dy) => `A${zahl(r)} ${zahl(r)} 0 0 1 ${zahl(x + dx)} ${zahl(y + dy)}`;
  return `M${zahl(x - w)} ${zahl(y - s - r)}H${zahl(x + w)}${ecke(w + r, -s)}V${zahl(y + s)}${ecke(w, s + r)}H${zahl(x - w)}${ecke(-w - r, s)}V${zahl(y - s)}${ecke(-w, -s - r)}Z`;
}

/**
 * Der Hals zwischen zwei Kreisen, im selben Drehsinn wie die Kapsel, sonst
 * bliebe dort, wo sie sich decken, ein Loch. Leer, wenn sie zu weit
 * auseinanderstehen oder einer im anderen liegt.
 */
export function hals(m1, r1, m2, r2) {
  const dx = m2[0] - m1[0], dy = m2[1] - m1[1], d = Math.hypot(dx, dy);
  const offen = klemme((r1 + r2 + HALS - d) / HALS, 0, 1);
  if (offen < 0.25 || d <= Math.abs(r1 - r2) + 0.5) return "";
  /* `nah`: Je näher, desto breiter setzt er an. */
  const nah = klemme((r1 + r2 + 4 - d) / ((r1 + r2) * 0.42), 0, 1), v = mische(0.42, 1, sanft(nah));
  let u1 = 0, u2 = 0;
  if (d < r1 + r2) {
    u1 = Math.acos(klemme((r1 * r1 + d * d - r2 * r2) / (2 * r1 * d), -1, 1));
    u2 = Math.acos(klemme((r2 * r2 + d * d - r1 * r1) / (2 * r2 * d), -1, 1));
  }
  const richtung = Math.atan2(dy, dx), tangente = Math.acos(klemme((r1 - r2) / d, -1, 1)), schmal = mische(0.35, 1, offen);
  const w1 = (u1 + (tangente - u1) * v) * schmal, w2 = (u2 + (Math.PI - u2 - tangente) * v) * schmal;
  const a = amKreis(m1, richtung + w1, r1), b = amKreis(m1, richtung - w1, r1);
  const c = amKreis(m2, richtung + Math.PI - w2, r2), e = amKreis(m2, richtung + Math.PI + w2, r2);
  const zug = Math.min(1.25, Math.hypot(a[0] - c[0], a[1] - c[1]) / (r1 + r2)) * 1.15 * (1 - nah * 0.55);
  const ha = amKreis(a, richtung + w1 - Math.PI / 2, r1 * zug), hb = amKreis(b, richtung - w1 + Math.PI / 2, r1 * zug);
  const hc = amKreis(c, richtung + Math.PI - w2 + Math.PI / 2, r2 * zug), he = amKreis(e, richtung + Math.PI + w2 - Math.PI / 2, r2 * zug);
  return `M${punkt(b)}C${punkt(hb)} ${punkt(he)} ${punkt(e)}L${punkt(c)}C${punkt(hc)} ${punkt(ha)} ${punkt(a)}Z`;
}

/**
 * Wo die Plätze liegen. `senkrecht` ist die Leiste am PC; `quer` ist dort die
 * Mitte von links, am Telefon die von oben.
 */
export function leistenMasse(breite, senkrecht = false) {
  if (senkrecht) return { senkrecht, schritt: 78, erster: 41, quer: 42, b: 74, h: 72 };
  const schritt = (breite - 10) / 5;
  return { senkrecht, schritt, erster: 5 + schritt / 2, quer: 34, b: schritt, h: 58 };
}
export const platzVon = (i, m) => m.erster + i * m.schritt;
/** Der Reiter, über dem die Stelle liegt. */
export const reiterBei = (stelle, m, letzter = 4) => klemme(Math.round((stelle - m.erster) / m.schritt), 0, letzter);
/** Der Kreis um den Anker sitzt zehn Punkte über der Mitte seines Platzes: Darunter steht das Wort. */
export const ankerMitte = (m, anker = 2) => (m.senkrecht ? [m.quer, platzVon(anker, m) - 10] : [platzVon(anker, m), m.quer - 10]);

/**
 * Die Form an einer Stelle der Leiste.
 *
 *   umriss   Kapsel und Hals als ein Pfad
 *   mint     0 bis 1, wie weit die Farbe vom Gewählten zum Akzent übergegangen ist
 *   ruhe     0 bis 1, wie weit der Kreis um den Anker schon dieselbe Farbe hat;
 *            solange ein Hals da ist, immer 1
 *
 * `tempo` in Punkten je Bild dehnt die Kapsel, `gezogen` hebt sie leicht an.
 */
export function leistenForm(stelle, m, { tempo = 0, gezogen = false, anker = 2 } = {}) {
  const [ax, ay] = ankerMitte(m, anker), am = platzVon(anker, m), s = m.schritt;
  /* Nah am Anker zieht er sie an sich. */
  const roh = stelle - am, sog = klemme(Math.abs(roh) / (s * 0.42), 0, 1), laengs = am + roh * sanft(sog), d = Math.abs(laengs - am);
  const mint = sanft(1 - klemme((d - s * 0.1) / (s * 0.62), 0, 1));
  const dehnung = Math.min(0.12, Math.abs(tempo) * 0.006) * (1 - mint);
  const b = mische(m.b, KREIS * 2, mint) * (1 + dehnung) * (gezogen ? 1 + 0.03 * (1 - mint) : 1);
  const h = Math.min(b, mische(m.h, KREIS * 2, mint) * (1 - dehnung / 2));
  const x = m.senkrecht ? m.quer : laengs, y = m.senkrecht ? laengs - 10 * mint : mische(m.quer, m.quer - 10, mint);
  /* Der Hals setzt an dem runden Ende an, das zum Anker zeigt. */
  const ende = m.senkrecht ? [x, y] : [x + (laengs < am ? 1 : -1) * (b / 2 - h / 2), y];
  const luecke = Math.hypot(ax - ende[0], ay - ende[1]) - h / 2 - KREIS;
  return {
    umriss: kapsel(x, y, b, h) + (d > 0.5 ? hals(ende, h / 2, [ax, ay], KREIS) : ""),
    mint, ruhe: klemme((FAERBT_AB - luecke) / (FAERBT_AB - FAERBT_BIS), 0, 1), mitte: [x, y],
  };
}

/** Gleitet sie zwischen zwei Stellen nur, ohne die Form zu wechseln? Dann kann der Browser sie allein schieben. */
export function gleitetNur(von, nach, m, anker = 2) {
  const am = platzVon(anker, m);
  return (von - am) * (nach - am) > 0 && [von, nach].every((x) => { const f = leistenForm(x, m, { anker }); return f.mint === 0 && f.ruhe === 0; });
}

/* ------------------------- „Fortsetzen“ schrumpfen ----------------------- */

/** So weit muss man in eine Richtung rollen, bis „Fortsetzen“ die Größe wechselt. */
const WENDE = 32;

/**
 * Nach unten wird „Fortsetzen“ zum kleinen Knopf, nach oben wieder ganz.
 * `alt` ist `{ klein, wende }`, `y` die Scrollstelle, `hoechstens` die unterste.
 * Das Nachfedern darüber hinaus zählt nicht, kleines Zittern auch nicht.
 */
export function schrumpfStand(alt, y, hoechstens) {
  const hier = klemme(y, 0, Math.max(0, hoechstens));
  if (hier < 8) return { klein: false, wende: hier };
  const { klein, wende } = alt;
  if (!klein) return hier - wende > WENDE ? { klein: true, wende: hier } : { klein, wende: Math.min(wende, hier) };
  return wende - hier > WENDE ? { klein: false, wende: hier } : { klein, wende: Math.max(wende, hier) };
}
