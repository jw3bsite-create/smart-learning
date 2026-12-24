/*
 * Das Ende einer Runde als Tauchgang: Jede Karte hängt als Linie so tief, wie
 * sie jetzt sitzt. Die Ansicht fährt an ihnen hinunter bis zur festesten, dort
 * hängt der Anker, und darunter schwimmt der Fisch.
 *
 * Zeiten, Kurven, Maße und Farben stammen aus der Vorlage des Nutzers vom
 * 24.12.2026. Gerechnet wird in ihrem Maß, einem Feld von 292 Punkten Breite;
 * `feld` sagt, wie groß es auf dem Bildschirm steht. Gezeichnet und bewegt wird
 * in ui/abrufen/Tauchgang.jsx.
 */

import { aussehenAus, farbenFuer } from "./aussehen.js";
import { FEDER, federlauf, gummi } from "./feder.js";
import { LANG_AB_TAGEN, tageKurz } from "./rundenende.js";
import { gross, zahlwort } from "./startseite.js";

export const BREITE = 292;
/** Hier steht die Ringoberkante des Ankers am Ende der Fahrt, von oben gemessen. */
export const HALT = 196;
/** Der Fisch zieht seine Runde so weit unter dem Anker. */
export const FISCH_UNTER_ANKER = 72;
export const FISCH_BREITE = 80;
/** Größe, Strichstärke und Linienbreite des Ankers. */
export const ANKER = { k: 1.9, w: 1.8, faden: 1.7 };
/** Die Fahrt: `delay` und Kurve der Vorlage. */
export const FAHRT = { delay: 120, easing: "cubic-bezier(.42, 0, .16, 1)" };
/** Die Tiere bleiben eine Spur zurück, so liegt Weite zwischen ihnen und den Linien. */
export const HINTEN = 0.88;

/*
 * Unter Wasser ist es immer dunkel, auch bei heller Farbwahl. Darum gelten hier
 * eigene Farben statt der Rollen, für die Schrift und die Knöpfe darauf ebenso.
 */
export const WASSER = {
  tag: ["#11505d", "#0a2e39"], nacht: ["#0b3140", "#061e28"], grund: "#020d12", tiefe: 700,
  linie: "#6ff5c5", anker: "#f7fbfa", schrift: "#b9d6d0", tiere: "#17505b",
};
const WASSER_ROLLEN = {
  "--grund": WASSER.grund, "--flaeche": "#0f2c36", "--leiste": "#17404a", "--gewaehlt": "#2b5a65", "--linie": "#1e4149",
  "--text": "#f7fbfa", "--neben": "#a9c9c3",
};
/** Der Akzent bleibt der gewählte, in seinem Ton für dunklen Grund: „Fertig“ sieht aus wie jeder andere Knopf. */
export function wasserRollen(einstellungen) {
  const f = farbenFuer(aussehenAus(einstellungen), false);
  return { ...WASSER_ROLLEN, "--akzent": f.akzent, "--auf-akzent": f.aufAkzent, "--akzent-text": f.akzentText };
}

const klammer = (x, von, bis) => Math.min(bis, Math.max(von, x));
const glatt = (x) => Math.round(x * 100) / 100;

/** So tief hängt eine Karte, die in `tage` Tagen wiederkommt. */
export const tiefe = (tage) => 70 + 150 * Math.log(1 + Math.max(0, tage));
export const fahrtDauer = (weg) => Math.min(2150, 1150 + weg * 1.9);
/** Zwischen 22 und 6 Uhr schläft er noch, während man abtaucht. */
export const istNacht = (zeit = Date.now()) => { const h = new Date(zeit).getHours(); return h >= 22 || h < 6; };

/**
 * Wie groß das Feld auf dem Bildschirm steht. Am Handy wächst alles mit der
 * Breite, am PC mit der Höhe, und das Feld wird breiter. `textOben`: Dort
 * beginnt der Text darunter. Wird es eng, hält die Fahrt früher, sonst
 * schwämme der Fisch hinter den Knöpfen; reicht das nicht, wird alles etwas
 * kleiner. Das richtet sich nach `textZuerst`, dem Text bei der Ankunft: Wächst
 * er später, soll das Bild nicht springen.
 */
export function feld({ breite, hoehe, textOben = hoehe, textZuerst = textOben }) {
  const f = breite < 600 ? Math.min(breite / BREITE, Math.max(0.85, textZuerst / 262)) : klammer(hoehe / 632, 0.9, 1.9);
  const b = Math.min(breite / f, 460);
  return { f, breite: b, links: (breite - b * f) / 2, luft: (breite / f - b) / 2, halt: klammer(textOben / f - 178, 58, HALT) };
}

/* ------------------------------- Die Linien ------------------------------ */

const ENG = 5;                 // bis hier in der Reihenfolge der Runde und alle beschriftet
const RAND = 16, RAND_WENIG = 52, WEIT = 90;
const MINDESTENS_AUSEINANDER = 4.4;
const TEXTE = 5, ZEILENABSTAND = 24;

/** So viele Linien passen nebeneinander. */
export const passen = (breite) => Math.floor((breite - 2 * RAND) / MINDESTENS_AUSEINANDER) + 1;
/** Strich, Punkt und Deckkraft werden ab 11 und ab 31 Karten feiner. */
export const feinheit = (n) => (n > 30 ? { strich: 1, punkt: 2.6, deckkraft: 0.42 } : n > 10 ? { strich: 1.2, punkt: 3.4, deckkraft: 0.58 } : { strich: 1.6, punkt: 4.6, deckkraft: 0.58 });

/** Gleichmäßig über die nach Tiefe sortierte Reihe, die festeste und die lockerste immer dabei. */
const auswahl = (reihe, hoechstens) => (reihe.length <= hoechstens ? reihe
  : Array.from({ length: hoechstens }, (_, i) => reihe[Math.round((i * (reihe.length - 1)) / (hoechstens - 1))]));

/** Die festeste in die Mitte, die anderen abwechselnd rechts und links davon. */
function gespitzt(reihe) {
  const links = [], rechts = [];
  reihe.forEach((l, i) => (i % 2 ? rechts : links).push(l));
  return [...links.reverse(), ...rechts];
}

/* Etwa so breit läuft die Schrift bei 13 Punkten. */
const textBreite = (text, schrift) => [...text].reduce((b, z) => b + (/[\d]/.test(z) ? 7.6 : /[ .,ilj1]/.test(z) ? 3.8 : 7.3), 0) * schrift;
const kasten = (t, schrift) => {
  const b = textBreite(t.text, schrift), x = t.an === "start" ? t.x : t.an === "end" ? t.x - b : t.x - b / 2;
  return { von: x, bis: x + b, oben: t.y - 10 * schrift, unten: t.y + 4 * schrift };
};
const schneidet = (a, b) => a.von < b.bis && b.von < a.bis && a.oben < b.unten && b.oben < a.unten;

/**
 * Die Beschriftung. `frei` prüft gegen Rand, Linien, Punkte, Anker und schon
 * Geschriebenes: Eine Zahl steht nie auf einer Linie oder einer anderen Zahl.
 */
function beschriften(linien, beste, { breite, punkt, schrift }) {
  const X = beste.x, Y = beste.y, texte = [];
  const frei = (t, abstand = 0) => {
    const k = kasten(t, schrift);
    return k.von >= 4 && k.bis <= breite - 4
      && !linien.some((l) => l !== t.von && l.x > k.von - punkt && l.x < k.bis + punkt && l.y + punkt > k.oben)
      && !schneidet(k, { von: X - 16, bis: X + 16, oben: Y, unten: Y + 38 })
      && !texte.some((a) => schneidet({ ...k, oben: k.oben - 1, unten: k.unten + 1 }, kasten(a, schrift)) || (abstand && a !== texte[0] && a.an === t.an && Math.abs(a.y - t.y) < abstand));
  };
  const am = (l, x, y, an) => ({ von: l, text: l.text, x: glatt(x), y: glatt(y), an });
  const amAnker = [am(beste, X + 28, Y + 28, "start"), am(beste, X - 28, Y + 28, "end"), am(beste, X, Y + 54, "middle")];
  if (linien.length <= ENG) {
    /* Alle beschriftet. Träfen sich zwei Texte, steht Gleiches auf gleicher Höhe
       nur einmal da, und der Rest rückt eine Zeile tiefer. */
    let bester = [], fehlen = Infinity;
    const reihe = linien.filter((l) => l !== beste).sort((a, b) => Math.abs(a.x - X) - Math.abs(b.x - X) || a.x - b.x);
    for (const eng of [false, true]) for (const anfang of amAnker) {
      texte.length = 0;
      if (!fehlen || !frei(anfang)) continue;
      texte.push(anfang);
      let ohne = 0;
      for (const l of reihe) {
        if (eng && texte.some((t) => t.text === l.text && t.von.y === l.y)) continue;
        const t = (eng ? [22, 38, 54] : [22]).map((dy) => am(l, l.x, l.y + dy, "middle")).find((k) => frei(k));
        if (t) texte.push(t); else ohne += 1;
      }
      if (ohne < fehlen) { fehlen = ohne; bester = [...texte]; }
    }
    return bester;
  }
  texte.push(amAnker[0]);
  for (const l of [...linien].sort((a, b) => b.y - a.y || Math.abs(b.x - X) - Math.abs(a.x - X))) {
    if (texte.length >= TEXTE) break;
    if (texte.some((t) => t.text === l.text)) continue;
    const t = l.x < X ? am(l, l.x - 9, l.y + 5, "end") : am(l, l.x + 9, l.y + 5, "start");
    if (frei(t, ZEILENABSTAND)) texte.push(t);
  }
  return texte;
}

/**
 * Das ganze Bild zu den Linien aus `rundenLinien`, im Maß der Vorlage.
 * `schrift` ist die Stufe Klein, Normal, Groß. `oben`: So hoch reicht, was
 * oben über dem Bild liegt (Uhr, „···“); darunter erst beginnen die Enden.
 *
 * Den Anker trägt die festeste Karte, die zählt. Zu schnell Beantwortetes hängt
 * nie tiefer als sie, sonst feierte das Ende, was die Runde nicht gebracht hat.
 */
export function tauchbild(alle, { breite = BREITE, halt = HALT, schrift = 1, oben = 0 } = {}) {
  const versatz = Math.max(0, oben + 12 - tiefe(0));
  const gezaehlt = alle.filter((l) => l.gezaehlt !== false);
  const tiefste = Math.max(0, ...(gezaehlt.length ? gezaehlt : alle).map((l) => l.neu));
  const karten = alle.map((l) => ({ schluessel: l.schluessel, zaehlt: l.gezaehlt !== false, tage: klammer(l.neu, 0, tiefste), text: l.wann ?? tageKurz(l.neu) }));
  /* Ohne Karten hängt der Anker allein da, und nichts fährt. */
  if (!karten.length) karten.push({ schluessel: "leer", zaehlt: true, tage: 0, text: "" });

  const wenig = karten.length <= ENG;
  const gezeigt = wenig ? karten
    : gespitzt(auswahl([...karten].sort((a, b) => b.tage - a.tage || b.zaehlt - a.zaehlt), passen(breite)));
  const n = gezeigt.length, mitte = (n - 1) / 2;
  const schritt = n < 2 ? 0 : wenig ? Math.min(WEIT, (breite - 2 * RAND_WENIG) / (n - 1)) : (breite - 2 * RAND) / (n - 1);
  const linien = gezeigt.map((l, i) => ({ ...l, x: glatt(breite / 2 + (i - mitte) * schritt), y: glatt(alle.length ? versatz + tiefe(l.tage) : halt) }));
  const beste = linien.filter((l) => l.tage === tiefste).sort((a, b) => b.zaehlt - a.zaehlt || Math.abs(a.x - breite / 2) - Math.abs(b.x - breite / 2))[0];

  const fein = feinheit(n), weg = Math.max(0, beste.y - halt);
  return {
    linien, beste, fein, ziel: glatt(weg), dauer: fahrtDauer(weg), hoehe: Math.ceil(beste.y + 60),
    texte: alle.length ? beschriften(linien, beste, { breite, punkt: fein.punkt, schrift }).sort((a, b) => a.x - b.x) : [],
  };
}

/* --------------------------------- Tiere --------------------------------- */

/**
 * Schwarm, Qualle und Kalmar mit ihrem Platz und wie weit sie treiben. Sie
 * bleiben neben den Linien: Reicht eine bis zu ihnen hinab, rücken sie
 * darunter. Am PC schwimmen sie im freien Wasser neben dem Feld. Am Ziel soll
 * die Qualle nicht hinter „···“ stehen (`oben` wie im tauchbild).
 */
export function tiere({ linien, ziel = 0 }, { breite = BREITE, luft = 0, oben = 0 } = {}) {
  const viele = linien.length > ENG, hinaus = Math.min(130, luft * 0.5), rechts = breite - BREITE + hinaus;
  const frei = (x, b, y) => Math.max(y, ...linien.filter((l) => l.x > x && l.x < x + b).map((l) => glatt(l.y + (viele ? 22 : 36))));
  const alle = [
    { art: "schwarm", x: (viele ? 6 : 14) - hinaus, y: viele ? 330 : 300, breite: viele ? 70 : 84, dx: viele ? 14 : 26, dy: -5, dauer: 17 },
    { art: "qualle", x: (viele ? 238 : 228) + rechts, y: viele ? 420 : 452, breite: viele ? 38 : 42, dx: -4, dy: -22, dauer: 9 },
    { art: "kalmar", x: (viele ? 5 : 14) - hinaus, y: 575, breite: viele ? 70 : 100, dx: viele ? -10 : -16, dy: 7, dauer: 13 },
  ].map((t) => ({ ...t, y: frei(t.x + Math.min(0, t.dx), t.breite + Math.abs(t.dx), t.y) }));
  alle[2].y = Math.max(alle[2].y, alle[0].y + 70);
  const q = alle[1], amZiel = q.y - ziel * HINTEN;
  if (amZiel + q.dy < oben && amZiel + q.breite * 1.5 > oben - 40) q.y += oben - amZiel - q.dy + 8;
  return alle;
}

/* -------------------------------- Der Fisch ------------------------------ */

export const RUNDE_MS = 17000, RUNDE_AB_MS = 820;
/**
 * Eine Runde des Fisches: eine liegende Acht unter dem Anker, an den Enden
 * wendet er. Je Schritt sein Platz (Mitte des Feldes = 0), wie breit er dabei
 * zu sehen ist und wie er sich neigt.
 */
export const ACHT = Array.from({ length: 97 }, (_, i) => {
  const p = (i / 96) * 2 * Math.PI, s = Math.sin(p), w = klammer(s * 3.4, -1, 1);
  return { x: 82 * Math.cos(p) - FISCH_BREITE / 2, y: 9 * Math.sin(2 * p), wende: Math.sin((w * Math.PI) / 2) || 0.02, neigung: -5 * Math.cos(2 * p) * Math.abs(s) };
});
/** Ohne Bewegung steht er hier. */
export const STILL = { x: 30, y: 0, wende: 1, neigung: 0 };

const WACH_IN_MS = 620;
/** Ab hier wacht er auf: nach zwei Dritteln der Fahrt, aber so, dass er bei der Ankunft wach ist. */
export const wachAb = (dauer) => Math.min(dauer * 0.66, FAHRT.delay + dauer - WACH_IN_MS);

/**
 * Der Schlafende `seit` Millisekunden nach dem ersten Blinzeln: Das Auge geht
 * auf, fällt einmal halb zu und geht ganz auf, das Licht kommt dabei wieder.
 * Schlafend leuchtet er schwächer, aber nie so schwach, dass sein Anker die
 * Farbe wechselt (fischbild.js).
 */
export function aufwachen(seit, { licht, miene }) {
  const p = seit / WACH_IN_MS, dunkel = Math.min(licht, Math.max(0.11, licht / 3));
  if (p >= 1) return { licht, miene, lid: 0 };
  if (p < 0) return { licht: dunkel, miene: "schlaeft", lid: 1 };
  const auf = p < 0.35 ? (p / 0.35) * 0.6 : p < 0.52 ? 0.6 - ((p - 0.35) / 0.17) * 0.3 : 0.3 + ((p - 0.52) / 0.48) * 0.7;
  return { licht: glatt(dunkel + (licht - dunkel) * p), miene: "muede", lid: glatt(Math.max(0, 0.86 * (1 - auf))) };
}

/* ------------------------------- Der Finger ------------------------------ */

/* Losgelassen gleitet es aus wie eine Liste: Das Tempo klingt gleichmäßig ab. */
const GLEITEN = { antwort: 1250, daempfung: 1 };
const GLEITET_NACH = GLEITEN.antwort / (2 * Math.PI);
const NACHGIEBIG = 120;

/** Wo die Ansicht steht, wenn der Finger sie nach `ort` zöge: Über die Enden hinaus gibt sie nur nach. */
export const amEnde = (ort, ende) => (ort < 0 ? -gummi(-ort, NACHGIEBIG) : ort > ende ? ende + gummi(ort - ende, NACHGIEBIG) : ort);

/** Losgelassen bei `ort` mit `tempo`: Bild für Bild der Weg, bis es steht, nie jenseits der Enden. */
export function auslauf(ort, tempo, ende) {
  const frei = ort + tempo * GLEITET_NACH, ziel = klammer(frei, 0, ende);
  const lauf = federlauf(ort, ziel, tempo, frei === ziel ? GLEITEN : FEDER.landen);
  return { ...lauf, orte: lauf.orte.map((o, i) => (i ? amEnde(o, ende) : o)) };
}

/* ---------------------------------- Satz --------------------------------- */

/**
 * Was unter dem Bild steht: `{ titel, satz }`. Ein Satz zur Runde, danach kurz,
 * was noch wartet; bis zwölf Karten in Worten, darüber in Ziffern. Gelobt wird
 * nur, was zählt: War alles zu schnell, steht das da. `probe`: Lauf aus
 * dem Papierkorb.
 */
export function tauchText(alle, { offen = 0, morgen = 0, uebung = false, probe = false } = {}) {
  if (probe) return { titel: "Probe zu Ende.", satz: "Gespeichert wurde nichts. Deine Termine bleiben, wie sie sind." };
  const linien = uebung ? alle : alle.filter((l) => l.gezaehlt !== false), n = linien.length;
  const zahl = (k) => (Math.max(alle.length, k) > 12 ? String(k) : zahlwort(k));
  const karten = (k) => gross(zahl(k)) + (k === 1 ? " Karte" : " Karten");
  const rest = offen ? " " + gross(zahlwort(offen)) + (offen === 1 ? " ist" : " sind") + " heute noch dran."
    : morgen ? " Morgen " + (morgen === 1 ? "wartet eine." : "warten " + zahlwort(morgen) + ".") : "";
  const text = (titel, satz) => ({ titel, satz: (satz + rest).trim() });
  if (!alle.length) return text("Runde zu Ende.", "Beantwortet hast du darin nichts.");
  if (uebung) return { titel: "Geschafft.", satz: karten(n) + " geübt. Deine Termine bleiben, wie sie sind." };
  if (!n) return text("Zu schnell.", alle.length === 1 ? "Die Karte zählt so nicht." : `Von den ${zahl(alle.length)} Karten zählt keine.`);
  const lange = linien.filter((l) => l.haelt && l.neu > LANG_AB_TAGEN).length, fester = linien.filter((l) => l.tiefer).length;
  const davon = (k, eins, viele) => (k === n ? "alle " + viele : zahl(k) + " " + (k === 1 ? eins : viele));
  const satz = () => {
    if (n === 1) {
      const { neu: t, haelt } = linien[0];
      if (t > 0 && !haelt) return "Eine Karte abgerufen, bald kommt sie wieder.";
      return t > 0 ? "Eine Karte hält jetzt " + (t === 1 ? "einen Tag" : tageKurz(t)) + "." : "Eine Karte, sie kommt heute noch einmal.";
    }
    if (lange) return `${karten(n)}, ${davon(lange, "hält", "halten")} länger als zwei Wochen.`;
    if (fester) return fester === n ? karten(n) + " sitzen fester als vorher." : `${karten(n)}, ${davon(fester, "sitzt", "sitzen")} fester als vorher.`;
    return karten(n) + " abgerufen, bald kommen sie wieder.";
  };
  return text("Genug für heute.", satz());
}
