/*
 * Punkte und Schnitte der Kursstufe.
 *
 * Baden-Württemberg rechnet in der Kursstufe nicht mit Noten, sondern mit
 * Punkten von 0 bis 15. Diese Datei rechnet damit und übersetzt am Ende in
 * die geläufige Notenzahl — nicht umgekehrt.
 *
 * Warum das überhaupt in eine Lern-App gehört: Der Lernstand sagt, wie gut
 * eine Karte sitzt. Die Punkte sagen, ob das Lernen ankommt. Beides
 * nebeneinander zu sehen ist der einzige Weg zu merken, dass man ein Fach
 * fleißig übt und trotzdem abrutscht — oder dass ein Fach ohne Karten am
 * besten läuft und die Karten anderswo nötiger wären.
 *
 * **Was hier ausdrücklich nicht gerechnet wird:** die Abiturnote. Sie entsteht
 * in Baden-Württemberg aus Block I (den Halbjahresleistungen, teils doppelt
 * gewichtet, mit Einbringungspflichten) und Block II (den Prüfungen). Welche
 * Kurse in welcher Zahl eingebracht werden müssen, steht in der Verordnung
 * für den jeweiligen Jahrgang. Die kennt diese Datei nicht, und sie rät sie
 * nicht. Was sie liefert, ist der schlichte Durchschnitt aller erfassten
 * Halbjahresleistungen — nützlich als Richtwert, und in der Oberfläche auch
 * genau so bezeichnet.
 *
 * Seit dem 25. November 2026 (Wunsch des Nutzers) gibt es dazu Ziele mit
 * einer groben Hochrechnung auf 900 Punkte — ganz unten in dieser Datei,
 * mit ihren Annahmen. Auch das ist keine Abiturnote, nur ein Gerüst.
 */

import { id, jetzt } from "./model.js";

/** Die vier Halbjahre der Kursstufe, in ihrer Reihenfolge. */
export const HALBJAHRE = [
  { id: "12.1", stufe: "TGG12", teil: "1. Halbjahr", kurz: "1. HJ", name: "TGG12 · 1. Halbjahr" },
  { id: "12.2", stufe: "TGG12", teil: "2. Halbjahr", kurz: "2. HJ", name: "TGG12 · 2. Halbjahr" },
  { id: "13.1", stufe: "TGG13", teil: "1. Halbjahr", kurz: "1. HJ", name: "TGG13 · 1. Halbjahr" },
  { id: "13.2", stufe: "TGG13", teil: "2. Halbjahr", kurz: "2. HJ", name: "TGG13 · 2. Halbjahr" },
];

export const HALBJAHR_IDS = HALBJAHRE.map((h) => h.id);

export const istHalbjahr = (was) => HALBJAHR_IDS.includes(was);

/** Die drei Arten von Leistungen. */
export const ARTEN = {
  schriftlich: { name: "Schriftlich", kurz: "S" },
  muendlich: { name: "Mündlich", kurz: "M" },
  praktisch: { name: "Praktisch", kurz: "P" },
};

export const ART_IDS = Object.keys(ARTEN);

/**
 * Sorten von Leistungen innerhalb einer Art — Klassenarbeit, Test, GFS …
 *
 * Jede Sorte trägt ein Gewicht, das für alle Leistungen dieser Sorte gilt:
 * Wer einmal festlegt „ein Test zählt halb so viel wie eine Klassenarbeit“,
 * muss es nicht bei jedem Test neu eintippen. Die Zahlen sind ein Vorschlag
 * zum Ändern; was an der eigenen Schule gilt, steht in keiner Datei.
 *
 * Ein Fach ohne eigene Liste (alle, die vor dem 24.11.2026 angelegt wurden)
 * bekommt diese hier.
 */
export const STANDARD_SORTEN = [
  { id: "klassenarbeit", name: "Klassenarbeit", art: "schriftlich", gewicht: 1 },
  { id: "test", name: "Test", art: "schriftlich", gewicht: 0.5 },
];

/** Punkte liegen zwischen null und fünfzehn. */
export const PUNKTE_MIN = 0;
export const PUNKTE_MAX = 15;

/* ===================================================================== */
/*  Datensätze                                                           */
/* ===================================================================== */

/**
 * Ein Fach in einem Halbjahr.
 *
 * Ein Datensatz je Fach **und** Halbjahr, nicht ein Fach mit vier Fächern
 * darin: So bleibt jede Zeile für sich änderbar, und der Abgleich zwischen
 * zwei Geräten kann nicht ein ganzes Schuljahr auf einmal überschreiben, wenn
 * beide am selben Tag etwas eingetragen haben.
 */
export function neuesNotenfach({ halbjahr, fach, subjectId = null, sorten = null, artGewicht = null,
  artGewichtEigen = null }) {
  return {
    id: id("n"),
    halbjahr,
    fach: String(fach || "").trim(),
    subjectId,                 // Verknüpfung mit einem Lernfach, freiwillig
    leistungen: [],
    /* Wie die drei Arten gegeneinander zählen. Alle gleich, bis der Nutzer es
       ändert — was an einer Schule gilt, steht in keiner Datei, die wir haben. */
    artGewicht: { schriftlich: 1, muendlich: 1, praktisch: 1, ...(artGewicht || {}) },
    // Eigene Gewichte stechen das Verhältnis aus den Einstellungen (mitVerhaeltnis).
    ...(artGewichtEigen === null ? {} : { artGewichtEigen: !!artGewichtEigen }),
    sorten: (sorten || STANDARD_SORTEN).map((x) => ({ ...x })),
    endpunkte: null,           // von Hand gesetzt, sticht die Rechnung
    createdAt: jetzt(), updatedAt: jetzt(), deleted: false,
  };
}

/**
 * Eine Leistung. Ohne Punkte (`null`) ist sie angelegt, aber noch nicht
 * eingetragen — sie zählt dann nicht mit, statt mit null Punkten den Schnitt
 * zu verhageln, bis man die Zahl eingetippt hat.
 */
export function neueLeistung({ art = "schriftlich", punkte = null, gewicht = 1, was = "", sorte = null } = {}) {
  return {
    id: id("l"),
    art: ART_IDS.includes(art) ? art : "schriftlich",
    punkte: punkte === null || punkte === undefined || punkte === "" ? null : begrenze(punkte),
    gewicht: Math.max(0, zahl(gewicht, 1)),
    sorte: sorte || null,
    was: String(was || ""),
    zeit: jetzt(),
  };
}

export function neueSorte({ name = "", art = "schriftlich", gewicht = 1 } = {}) {
  return {
    id: id("s"),
    name: String(name || ""),
    art: ART_IDS.includes(art) ? art : "schriftlich",
    gewicht: Math.max(0, zahl(gewicht, 1)),
  };
}

/** Die Sorten eines Fachs — ältere Fächer ohne eigene Liste nehmen die üblichen. */
export function sortenVon(notenfach) {
  return Array.isArray(notenfach?.sorten) ? notenfach.sorten : STANDARD_SORTEN;
}

/**
 * Das Gewicht, mit dem eine Leistung zählt: das ihrer Sorte, wenn sie eine
 * hat — sonst ihr eigenes. Wird eine Sorte gelöscht, zählt das Gewicht, das
 * die Leistung beim Zuordnen mitbekommen hat.
 */
export function gewichtVon(leistung, sorten = []) {
  const sorte = leistung?.sorte ? (sorten || []).find((x) => x.id === leistung.sorte) : null;
  return Math.max(0, zahl(sorte ? sorte.gewicht : leistung?.gewicht, 1));
}

/**
 * Die Bezeichnung einer Leistung: was eingetragen ist, sonst durchgezählt —
 * „Klassenarbeit 1“, „Test 2“, „Mündlich 3“. Gezählt wird in der Reihenfolge
 * des Eintragens, getrennt nach Sorte; wird eine gelöscht, rücken die
 * anderen nach.
 */
export function leistungsName(notenfach, leistung) {
  const eigen = String(leistung?.was || "").trim();
  if (eigen) return eigen;
  const sorten = sortenVon(notenfach);
  const sorte = leistung?.sorte ? sorten.find((x) => x.id === leistung.sorte) : null;
  const ohneSorte = (l) => !sorten.some((x) => x.id === l.sorte);
  const gleich = (l) => (sorte ? l.sorte === sorte.id : l.art === leistung.art && ohneSorte(l));
  const reihe = (notenfach?.leistungen || []).filter(gleich);
  const stelle = reihe.findIndex((l) => l.id === leistung.id);
  const grund = (sorte && sorte.name.trim()) || ARTEN[leistung?.art]?.name || "Leistung";
  return grund + " " + ((stelle < 0 ? reihe.length : stelle) + 1);
}

/**
 * Eine Zahl, wie sie getippt wird: „0,5“ und „0.5“ gelten gleich. Leer oder
 * Unfug gibt `null` — das Feld behält dann, was es hatte.
 */
export function zahlLesen(text) {
  const roh = String(text ?? "").trim().replace(",", ".");
  if (!roh || roh === "." || roh === "-") return null;
  const n = Number(roh);
  return Number.isFinite(n) ? n : null;
}

/** Und zurück: 0.5 → „0,5“. */
export function zahlZeigen(wert) {
  if (wert === null || wert === undefined || wert === "") return "";
  return String(wert).replace(".", ",");
}

/* ===================================================================== */
/*  Rechnen                                                              */
/* ===================================================================== */

function zahl(wert, ersatz = 0) {
  const n = typeof wert === "string" ? Number(wert.replace(",", ".")) : Number(wert);
  return Number.isFinite(n) ? n : ersatz;
}

/** Hält eine Punktzahl im erlaubten Bereich. */
export function begrenze(punkte) {
  return Math.min(PUNKTE_MAX, Math.max(PUNKTE_MIN, zahl(punkte, 0)));
}

/** Eingetragen, nicht nur angelegt. */
export const hatPunkte = (l) => l?.punkte !== null && l?.punkte !== undefined && l?.punkte !== "";

/**
 * Der Schnitt einer Art — gewichtetes Mittel der einzelnen Leistungen.
 * `null`, wenn es in dieser Art nichts gibt: Eine Art ohne Leistungen soll
 * den Schnitt nicht nach unten ziehen, sondern gar nicht mitzählen.
 */
export function artSchnitt(leistungen, art, sorten = []) {
  const eigene = (leistungen || []).filter((l) => l && l.art === art && hatPunkte(l));
  if (!eigene.length) return null;
  let summe = 0, gewicht = 0;
  for (const l of eigene) {
    const g = gewichtVon(l, sorten);
    summe += begrenze(l.punkte) * g;
    gewicht += g;
  }
  return gewicht > 0 ? summe / gewicht : null;
}

/* ---------------- Schriftlich zu mündlich, für alle Fächer ----------------
 * Einstellung `notenVerhaeltnis` (17.12.2026, Wunsch des Nutzers): der Anteil
 * der schriftlichen Leistungen in Prozent, der Rest gilt für mündliche (und
 * praktische, die zählen wie mündliche). `null` heißt: alle Arten gleich, wie
 * bisher. Ein Fach mit eigenen Gewichten behält sie.
 */
export const VERHAELTNISSE = [
  { prozent: 50, name: "1 : 1" },
  { prozent: 60, name: "60 : 40" },
  { prozent: 2 / 3 * 100, name: "2 : 1" },
  { prozent: 70, name: "70 : 30" },
  { prozent: 75, name: "3 : 1" },
];

/** Hat das Fach eigene Gewichte? Ohne Vermerk: wenn sie nicht alle gleich sind. */
export function hatEigeneGewichte(notenfach) {
  if (notenfach?.artGewichtEigen !== undefined && notenfach?.artGewichtEigen !== null)
    return !!notenfach.artGewichtEigen;
  const w = ART_IDS.map((a) => Math.max(0, zahl(notenfach?.artGewicht?.[a], 1)));
  return w.some((x) => x !== w[0]);
}

/** Die Gewichte der Arten aus einem Anteil Schriftlich (0–100). */
export function gewichteAusVerhaeltnis(prozent) {
  const s = Math.min(100, Math.max(0, zahl(prozent, 50)));
  /* Mündlich ist eins, damit im Fach „2 / 1 / 1“ steht statt Prozenten. */
  if (s >= 100) return { schriftlich: 1, muendlich: 0, praktisch: 0 };
  const g = Math.round((s / (100 - s)) * 100) / 100;
  return { schriftlich: g, muendlich: 1, praktisch: 1 };
}

/** Das Fach mit dem Verhältnis aus den Einstellungen, außer es hat eigene Gewichte. */
export function mitVerhaeltnis(notenfach, prozent) {
  if (prozent === null || prozent === undefined || prozent === "" || hatEigeneGewichte(notenfach))
    return notenfach;
  return { ...notenfach, artGewicht: gewichteAusVerhaeltnis(prozent), artGewichtEigen: false };
}

/** Der Anteil schriftlich (0–100) aus den Gewichten eines Fachs — oder `null`,
 *  wenn praktisch anders zählt als mündlich und es darum kein Verhältnis ist. */
export function verhaeltnisAus(artGewicht) {
  const s = Math.max(0, zahl(artGewicht?.schriftlich, 1));
  const m = Math.max(0, zahl(artGewicht?.muendlich, 1));
  const p = Math.max(0, zahl(artGewicht?.praktisch, 1));
  if (Math.abs(m - p) > 1e-9 || s + m === 0) return null;
  return (s / (s + m)) * 100;
}

/** Text zu einem Anteil: „2 : 1“, sonst „62 : 38“. */
export function verhaeltnisText(prozent) {
  const genannt = VERHAELTNISSE.find((v) => Math.abs(v.prozent - prozent) < 0.01);
  if (genannt) return genannt.name;
  const s = Math.round(Math.min(100, Math.max(0, zahl(prozent, 50))));
  return s + " : " + (100 - s);
}

/**
 * Die Punktzahl eines Fachs.
 *
 * Erst je Art mitteln, dann die Arten nach ihrem Gewicht zusammenfassen — und
 * nicht alle Leistungen in einen Topf. Sonst zöge ein Fach mit zwölf mündlichen
 * Kleinigkeiten und einer Klausur den Schnitt dorthin, wo die Menge liegt,
 * statt dorthin, wo das Gewicht liegt.
 *
 * Eine von Hand gesetzte Endpunktzahl sticht alles: Am Ende zählt, was auf dem
 * Zeugnis steht, nicht was wir uns ausgerechnet haben.
 */
export function fachPunkte(notenfach) {
  const leistungen = notenfach?.leistungen || [];
  const proArt = {};
  const sorten = sortenVon(notenfach);
  for (const art of ART_IDS) proArt[art] = artSchnitt(leistungen, art, sorten);

  let summe = 0, gewicht = 0;
  for (const art of ART_IDS) {
    if (proArt[art] === null) continue;
    const g = Math.max(0, zahl(notenfach?.artGewicht?.[art], 1));
    summe += proArt[art] * g;
    gewicht += g;
  }
  const gerechnet = gewicht > 0 ? summe / gewicht : null;

  const vonHand = notenfach?.endpunkte === null || notenfach?.endpunkte === undefined
    ? null : begrenze(notenfach.endpunkte);

  const genau = vonHand !== null ? vonHand : gerechnet;
  /* Auf dem Zeugnis stehen ganze Punkte, und ab ,5 wird aufgerundet: Wer auf
     12,5 steht, hat 13 (Wunsch des Nutzers, 3.12.2026). Mit diesen Punkten
     rechnen Halbjahr, Abi, Ziele und Bedarf — so zählt es auch wirklich.
     Der genaue Schnitt bleibt als `genau` daneben, für die Anzeige. */
  const punkte = vonHand !== null ? vonHand : zeugnisPunkte(gerechnet);
  return {
    proArt,
    gerechnet,
    vonHand,
    punkte,
    genau,
    anzahl: leistungen.filter(hatPunkte).length,
    gerundet: punkte,
  };
}

/**
 * Ganze Zeugnispunkte: ab ,5 aufgerundet. Die kleine Zugabe fängt
 * Rechenreste ab — 12,4999999 aus drei Dritteln ist eigentlich 12,5.
 */
export function zeugnisPunkte(x) {
  if (x === null || x === undefined || !Number.isFinite(x)) return null;
  return Math.min(PUNKTE_MAX, Math.max(PUNKTE_MIN, Math.floor(x + 0.5 + 1e-9)));
}

/*
 * Wie die Fachpunkte angezeigt werden (`einstellungen.punkteAnzeige`):
 * "gerundet" nur die Zeugnispunkte, "genau" nur der Schnitt, "beide" die
 * Zeugnispunkte und klein daneben der genaue Schnitt, wenn er abweicht.
 * Gerechnet wird in allen dreien mit den Zeugnispunkten.
 */
export const PUNKTE_ANZEIGEN = [
  { id: "beide", name: "Beides" },
  { id: "gerundet", name: "Gerundet" },
  { id: "genau", name: "Genau" },
];

/** Was neben der Zahl eines Fachs (oder Schnitts) steht: → { haupt, neben }. */
export function punkteAnzeige(stand, art = "beide") {
  if (!stand || stand.punkte === null) return { haupt: null, neben: null };
  if (art === "genau") return { haupt: stand.genau, neben: null };
  const weicht = stand.genau !== null && Math.abs(stand.genau - stand.punkte) > 1e-9;
  return { haupt: stand.punkte, neben: art === "beide" && weicht ? stand.genau : null };
}

/**
 * Der Schnitt eines Halbjahres: jedes Fach zählt einmal.
 *
 * Fächer ohne eine einzige Leistung bleiben außen vor — sie stünden sonst mit
 * null Punkten da, und ein gerade erst angelegtes Fach würde den Schnitt
 * verhageln.
 */
/*
 * Eingeklammert (Wunsch des Nutzers, 1.12.2026): Ein Fach, dessen Note
 * vielleicht nicht eingebracht wird (etwa der Seminarkurs), zählt in keinem
 * Schnitt, keinem Ziel und keiner Hochrechnung mit — es bleibt aber sichtbar,
 * und `klammerWirkung` sagt, was es mitgezählt bewirkte.
 */
export const zaehltMit = (f) => Boolean(f) && !f.deleted && !f.eingeklammert;

/** Was ein eingeklammertes Fach am Halbjahresschnitt änderte, zählte es mit. */
export function klammerWirkung(faecherDesHalbjahres, fach) {
  const ohne = halbjahrSchnitt(faecherDesHalbjahres);
  const mit = halbjahrSchnitt((faecherDesHalbjahres || []).map((f) =>
    (f?.id === fach?.id ? { ...f, eingeklammert: false } : f)));
  return { ohne, mit, differenz: ohne !== null && mit !== null ? mit - ohne : null };
}

/* `genau`: aus den genauen Fachschnitten statt aus den Zeugnispunkten —
   nur zum Ansehen (Anzeige „Genau“/„Beides“); Ziele und Abi rechnen mit
   den Zeugnispunkten. */
export function halbjahrSchnitt(faecher, { genau = false } = {}) {
  const werte = (faecher || [])
    .filter(zaehltMit)
    .map((f) => fachPunkte(f)[genau ? "genau" : "punkte"])
    .filter((p) => p !== null);
  if (!werte.length) return null;
  return werte.reduce((a, b) => a + b, 0) / werte.length;
}

/**
 * Der Schnitt über alle Halbjahre.
 *
 * Gemittelt wird über die einzelnen Halbjahresleistungen, nicht über die vier
 * Halbjahresschnitte: Ein Halbjahr mit drei Fächern und eines mit zehn dürfen
 * nicht gleich schwer wiegen.
 */
export function gesamtSchnitt(alleFaecher, { genau = false } = {}) {
  const werte = (alleFaecher || [])
    .filter((f) => zaehltMit(f) && istHalbjahr(f.halbjahr))
    .map((f) => fachPunkte(f)[genau ? "genau" : "punkte"])
    .filter((p) => p !== null);
  if (!werte.length) return null;
  return {
    punkte: werte.reduce((a, b) => a + b, 0) / werte.length,
    leistungen: werte.length,
  };
}

/**
 * Punkte in die geläufige Notenzahl.
 *
 * N = (17 − P) / 3 — die Umrechnung, die auch hinter der Tabelle
 * 15 Punkte = 1+, 5 Punkte = 4, 0 Punkte = 6 steht.
 *
 * **Das ist nicht die Abiturnote.** Die entsteht aus Block I und Block II nach
 * der Verordnung des jeweiligen Jahrgangs; diese Zahl ist ein Richtwert für
 * den eigenen Stand.
 */
export function alsNote(punkte) {
  if (punkte === null || punkte === undefined) return null;
  const n = (17 - begrenze(punkte)) / 3;
  return Math.min(6, Math.max(1, n));
}

/** Für die Anzeige: „2,3" statt „2.3333333". */
export function noteText(punkte) {
  const n = alsNote(punkte);
  return n === null ? "—" : n.toFixed(1).replace(".", ",");
}

export function punkteText(punkte) {
  if (punkte === null || punkte === undefined) return "—";
  const gerundet = Math.round(punkte * 10) / 10;
  return String(gerundet).replace(".", ",");
}

/**
 * Wie eine Punktzahl einzuordnen ist — für die Farbe in der Anzeige.
 * Fünf Punkte sind die Schwelle, unter der ein Kurs als nicht bestanden gilt.
 */
export function punkteStufe(punkte) {
  if (punkte === null || punkte === undefined) return "leer";
  if (punkte < 5) return "schlecht";
  if (punkte < 8) return "wacklig";
  if (punkte < 11) return "solide";
  return "gut";
}

/* ===================================================================== */
/*  Zusammenstellen                                                      */
/* ===================================================================== */

/** Die Fächer eines Halbjahres, alphabetisch. */
export function faecherIm(alle, halbjahr) {
  return (alle || [])
    .filter((f) => f && !f.deleted && f.halbjahr === halbjahr)
    .sort((a, b) => (a.fach || "").localeCompare(b.fach || "", "de"));
}

/** Alle Fachnamen, die irgendwo vorkommen — für Vorschläge beim Anlegen. */
export function bekannteFaecher(alle) {
  const namen = new Set();
  for (const f of alle || [])
    if (f && !f.deleted && (f.fach || "").trim()) namen.add(f.fach.trim());
  return [...namen].sort((a, b) => a.localeCompare(b, "de"));
}

/**
 * Was sich in ein Halbjahr übernehmen lässt: die Fächer der anderen
 * Halbjahre (mit Sorten, Gewichten und Verknüpfung, vom nächstgelegenen
 * Halbjahr) und die Lernfächer, die dort noch fehlen. Was im Halbjahr schon
 * steht, kommt nicht noch einmal.
 */
export function uebernahmeVorschlaege(alle, halbjahr, lernfaecher = []) {
  const schluessel = (name) => String(name || "").trim().toLowerCase();
  const schon = new Set(faecherIm(alle, halbjahr).map((f) => schluessel(f.fach)));
  const ziel = HALBJAHR_IDS.indexOf(halbjahr);
  /* Näher dran zuerst, bei gleichem Abstand das frühere Halbjahr — es ist
     das, was man gerade hinter sich hat. */
  const abstand = (hj) => {
    const i = HALBJAHR_IDS.indexOf(hj);
    if (i < 0 || ziel < 0) return 99;
    return Math.abs(i - ziel) * 2 + (i > ziel ? 1 : 0);
  };
  const nachName = new Map();
  const andere = (alle || [])
    .filter((f) => f && !f.deleted && f.halbjahr !== halbjahr && (f.fach || "").trim())
    .sort((a, b) => abstand(a.halbjahr) - abstand(b.halbjahr));
  for (const f of andere) {
    const k = schluessel(f.fach);
    if (schon.has(k) || nachName.has(k)) continue;
    nachName.set(k, {
      fach: f.fach.trim(), subjectId: f.subjectId || null, herkunft: f.halbjahr,
      sorten: sortenVon(f).map((x) => ({ ...x })), artGewicht: { ...(f.artGewicht || {}) },
      artGewichtEigen: hatEigeneGewichte(f),
    });
  }
  for (const lf of lernfaecher || []) {
    if (!lf || lf.deleted || !(lf.name || "").trim()) continue;
    const k = schluessel(lf.name);
    if (schon.has(k)) continue;
    const da = nachName.get(k);
    if (da) { if (!da.subjectId) da.subjectId = lf.id; continue; }
    nachName.set(k, { fach: lf.name.trim(), subjectId: lf.id, herkunft: "lernfach", sorten: null, artGewicht: null });
  }
  return [...nachName.values()].sort((a, b) => a.fach.localeCompare(b.fach, "de"));
}

/**
 * Der Verlauf eines Fachs über die Halbjahre.
 * Zeigt, ob es aufwärts oder abwärts geht — die Zahl, die man eigentlich
 * sehen will und die in keiner einzelnen Note steht.
 */
export function verlaufVon(alle, fachname) {
  return HALBJAHR_IDS.map((hj) => {
    const treffer = (alle || []).find((f) =>
      f && !f.deleted && f.halbjahr === hj
      && (f.fach || "").trim().toLowerCase() === String(fachname).trim().toLowerCase());
    const stand = treffer ? fachPunkte(treffer) : null;
    return { halbjahr: hj, punkte: stand ? stand.punkte : null, genau: stand ? stand.genau : null };
  });
}

/** Übersicht über alle vier Halbjahre — für die Gesamtansicht. */
export function uebersicht(alle) {
  const halbjahre = HALBJAHRE.map((h) => {
    const faecher = faecherIm(alle, h.id);
    return {
      ...h,
      faecher,
      anzahl: faecher.length,
      schnitt: halbjahrSchnitt(faecher),
      schnittGenau: halbjahrSchnitt(faecher, { genau: true }),
    };
  });
  const gesamt = gesamtSchnitt(alle);
  const genau = gesamtSchnitt(alle, { genau: true });
  return { halbjahre, gesamt: gesamt && { ...gesamt, genau: genau?.punkte ?? null } };
}

/* ===================================================================== */
/*  Ziele und was dafür noch nötig ist (seit dem 25. November 2026)      */
/* ===================================================================== */

/*
 * Vom Nutzer ausdrücklich gewünscht, obwohl „keine Notenvorhersage“ auf der
 * Liste dessen stand, was nicht gebaut wird (CLAUDE.md, Ausnahme vom
 * 25.11.2026): ein Ziel fürs Abi und je Halbjahr, ein Balken, der sich
 * füllt, und was ab jetzt nötig ist.
 *
 * **Ein grobes Gerüst, kein Abiturrechner.** Angenommen wird:
 *   - Block I (höchstens 600): jedes Halbjahr zählt gleich, sein Schnitt × 10
 *     (15 Punkte → 150). Einbringungspflichten und doppelt zählende Kurse
 *     kennt die Rechnung nicht.
 *   - Block II (höchstens 300): die Prüfungen, geschätzt mit dem Schnitt × 20.
 * Gesamtpunkte in die Abiturnote nach der üblichen Formel N = 17/3 − P/180.
 * Die Oberfläche sagt das dazu.
 */

export const ABI_MAX = 900;
export const JE_HALBJAHR = 10;      // Schnitt × 10 → höchstens 150 je Halbjahr
export const PRUEFUNGEN = 20;       // Schnitt × 20 → höchstens 300 für Block II

/** Gesamtpunkte (0–900) in die Abiturnote, zwischen 1,0 und 6,0. */
export function abiNote(punkte) {
  if (punkte === null || punkte === undefined) return null;
  return Math.min(6, Math.max(1, 17 / 3 - punkte / 180));
}

/** Die Gesamtpunkte, die zu einer Abiturnote gehören (Richtwert). */
export function abiPunkteFuer(note) {
  const n = zahl(note, NaN);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(ABI_MAX, Math.max(0, (17 / 3 - n) * 180)));
}

/** Halbjahrespunkte (0–15) aus einer Note, umgekehrt zu `alsNote`. */
export function punkteFuerNote(note) {
  const n = zahl(note, NaN);
  if (!Number.isFinite(n)) return null;
  return Math.min(PUNKTE_MAX, Math.max(PUNKTE_MIN, 17 - 3 * n));
}

export const noteKomma = (n) => (n === null || n === undefined ? "—" : n.toFixed(1).replace(".", ","));

/**
 * Verschenkte Punkte eines Halbjahres (Wunsch des Nutzers, 25.11.2026): was
 * die eingetragenen Noten unter 15 liegen, umgelegt auf alle Fächer des
 * Halbjahres. Fächer ohne Note verschenken noch nichts. Gleich 15 minus dem
 * Besten, was noch geht (`halbjahrBedarf(...).bestfall`).
 */
export function halbjahrVerschenkt(faecher) {
  const alle = (faecher || []).filter(zaehltMit);
  if (!alle.length) return 0;
  let verloren = 0;
  for (const f of alle) {
    const best = fachBestfall(f);
    if (best !== null) verloren += PUNKTE_MAX - best;
  }
  return verloren / alle.length;
}

/*
 * Noch ausstehende Leistungen eines Fachs (Wunsch des Nutzers, 26.11.2026):
 * Nicht jedes Fach hat eine Arbeit je Halbjahr — mal kommt noch eine GFS,
 * mal kommen drei Klassenarbeiten. `notenfach.ausstehend = { anzahl, sorte }`.
 * Ohne Eintrag gilt das Fach als so, wie es steht.
 */
export function ausstehendVon(notenfach) {
  const a = notenfach?.ausstehend;
  const anzahl = Math.max(0, Math.min(20, Math.round(zahl(a?.anzahl, 0))));
  const sorten = sortenVon(notenfach);
  const sorte = sorten.find((x) => x.id === a?.sorte) || sorten.find((x) => x.art === "schriftlich") || null;
  return { anzahl, sorte };
}

/** Das Fach mit `anzahl` weiteren Leistungen der ausstehenden Sorte, je `punkte`. */
function mitWeiteren(notenfach, anzahl, punkte, sorte) {
  const extra = Array.from({ length: anzahl }, (_, i) => ({
    id: "probe-" + i, art: sorte?.art || "schriftlich", punkte, sorte: sorte?.id || null, gewicht: sorte?.gewicht ?? 1,
  }));
  return { ...notenfach, leistungen: [...(notenfach.leistungen || []), ...extra] };
}

/**
 * Das Beste, was ein Fach noch erreichen kann: 15 Punkte in allen
 * ausstehenden Leistungen. Ohne Noten `null`, mit festen Zeugnispunkten diese.
 */
export function fachBestfall(notenfach) {
  const stand = fachPunkte(notenfach);
  if (stand.punkte === null) return null;
  if (stand.vonHand !== null) return stand.vonHand;
  const { anzahl, sorte } = ausstehendVon(notenfach);
  if (!anzahl) return stand.punkte;
  return fachPunkte(mitWeiteren(notenfach, anzahl, PUNKTE_MAX, sorte)).punkte;
}

/**
 * Wo das Abi steht: was die Halbjahre schon eingebracht haben, was
 * hochgerechnet herauskäme und was ab jetzt im Schnitt nötig ist.
 */
export function abiStand(alle, ziel = null, laufend = null) {
  const halbjahre = HALBJAHRE.map((h) => ({ id: h.id, schnitt: halbjahrSchnitt(faecherIm(alle, h.id)) }));
  const mit = halbjahre.filter((h) => h.schnitt !== null);
  const erreicht = mit.reduce((a, h) => a + h.schnitt * JE_HALBJAHR, 0);
  const gesamt = gesamtSchnitt(alle);
  const schnitt = gesamt ? gesamt.punkte : null;
  const offeneHalbjahre = HALBJAHRE.length - mit.length;
  /* Was noch kommt, in „Schnitt-Einheiten“: offene Halbjahre und die Prüfungen. */
  const rest = offeneHalbjahre * JE_HALBJAHR + PRUEFUNGEN;
  const hochgerechnet = schnitt === null ? null : erreicht + schnitt * rest;
  /* Verschenkt: je Halbjahr (15 − Bestfall) × 10. Rot am rechten Ende des Balkens. */
  const verschenkt = HALBJAHRE.reduce((a, h) => a + halbjahrVerschenkt(faecherIm(alle, h.id)) * JE_HALBJAHR, 0);
  const zielPunkte = ziel === null || ziel === undefined ? null : Number(ziel);
  /* Was ab jetzt im Schnitt nötig ist. Mit bekanntem laufendem Halbjahr
     zählt es als offen, auch wenn schon Noten darin stehen (25.11.2026):
     Vorher galt es als fertig, und mit zwei Noten in 12.1 stand dort
     „ab jetzt 14,9 P“ — als wäre 12.1 schon vorbei. Gemeint ist der Schnitt
     über alle offenen Halbjahre und die Prüfungen, nicht je Arbeit. */
  const noetig = zielPunkte === null ? null
    : laufend ? halbjahrZielAusAbi(alle, laufend, zielPunkte)
      : (zielPunkte - erreicht) / rest;
  return {
    halbjahre, erreicht, schnitt, hochgerechnet, rest, offeneHalbjahre, verschenkt,
    ziel: zielPunkte, noetig,
    note: abiNote(hochgerechnet), zielNote: abiNote(zielPunkte),
  };
}

/**
 * Was ein Halbjahr für sein Ziel noch braucht: Fächer ohne Punkte im
 * Schnitt so viel, dass das Halbjahr aufs Ziel kommt — die Fächer, die
 * schon darüber liegen, gleichen aus.
 */
export function halbjahrBedarf(faecher, ziel) {
  const alle = (faecher || []).filter(zaehltMit);
  if (ziel === null || ziel === undefined || !alle.length) return null;
  const punkte = alle.map((f) => fachPunkte(f).punkte);
  const bekannt = punkte.filter((p) => p !== null);
  const offen = punkte.length - bekannt.length;
  const summe = bekannt.reduce((a, b) => a + b, 0);
  const besteSumme = alle.map(fachBestfall).filter((p) => p !== null).reduce((a, b) => a + b, 0);
  return {
    offen,
    /* Im Schnitt nötig für die Fächer ohne Punkte. */
    offeneBrauchen: offen ? (Number(ziel) * alle.length - summe) / offen : null,
    schnitt: bekannt.length ? summe / bekannt.length : null,
    /* Das Beste, was noch geht: 15 Punkte in jedem offenen Fach. */
    bestfall: (besteSumme + PUNKTE_MAX * offen) / alle.length,
  };
}

/**
 * Welche Punktzahl die nächste Klassenarbeit (die erste schriftliche Sorte)
 * braucht, damit das Fach aufs Ziel kommt. Ganze Punkte, wie sie unter
 * einer Arbeit stehen. `null`, wenn das Fach noch nichts hat oder die
 * Zeugnispunkte schon feststehen.
 */
export function naechsteArbeit(notenfach, ziel) {
  if (ziel === null || ziel === undefined || !notenfach) return null;
  if (notenfach.endpunkte !== null && notenfach.endpunkte !== undefined) return null;
  if (fachPunkte(notenfach).punkte === null) return null;
  /* Mit eingetragenen ausstehenden Leistungen: was jede davon braucht (alle
     gleich gerechnet); sonst eine Arbeit der ersten schriftlichen Sorte. */
  const aus = ausstehendVon(notenfach);
  const anzahl = aus.anzahl || 1;
  const sorte = aus.sorte;
  const mit = (x) => fachPunkte(mitWeiteren(notenfach, anzahl, x, sorte)).punkte;
  const z = Number(ziel) - 1e-9;
  const name = sorte?.name || "Arbeit";
  if (mit(PUNKTE_MIN) >= z) return { sicher: true, name, anzahl };
  if (mit(PUNKTE_MAX) < z) return { unerreichbar: true, name, anzahl };
  for (let x = PUNKTE_MIN; x <= PUNKTE_MAX; x += 1) if (mit(x) >= z) return { punkte: x, name, anzahl };
  return { unerreichbar: true, name, anzahl };
}

/**
 * Das Ziel eines Halbjahres aus dem Abi-Ziel (Wunsch des Nutzers, 25.11.2026):
 * der Schnitt, der ab diesem Halbjahr bis zum Abi nötig ist — die früheren
 * Halbjahre eingerechnet. Liegt 12.1 über dem Nötigen, sinkt das Ziel für
 * 12.2, liegt es darunter, steigt es. Kann über 15 liegen (nicht mehr
 * erreichbar); die Anzeige sagt das.
 */
export function halbjahrZielAusAbi(alle, halbjahr, abiZiel) {
  if (abiZiel === null || abiZiel === undefined) return null;
  const stelle = HALBJAHR_IDS.indexOf(halbjahr);
  if (stelle < 0) return null;
  const vorher = HALBJAHR_IDS.slice(0, stelle)
    .map((hj) => halbjahrSchnitt(faecherIm(alle, hj)))
    .filter((p) => p !== null)
    .reduce((a, p) => a + p * JE_HALBJAHR, 0);
  /* Ein früheres Halbjahr ohne Punkte zählt, als käme es noch: mit dabei. */
  const fehlendVorher = HALBJAHR_IDS.slice(0, stelle)
    .filter((hj) => halbjahrSchnitt(faecherIm(alle, hj)) === null).length;
  const rest = (HALBJAHR_IDS.length - stelle + fehlendVorher) * JE_HALBJAHR + PRUEFUNGEN;
  return Math.max(0, (Number(abiZiel) - vorher) / rest);
}

/** Das Ziel, das für ein Halbjahr gilt: das eigene, sonst das aus dem Abi-Ziel. */
export function halbjahrZiel(alle, halbjahr, ziele = {}) {
  const eigenes = ziele?.[halbjahr];
  if (eigenes !== null && eigenes !== undefined) return { wert: Number(eigenes), automatisch: false };
  const aus = halbjahrZielAusAbi(alle, halbjahr, ziele?.abi ?? null);
  return aus === null ? { wert: null, automatisch: false } : { wert: aus, automatisch: true };
}

/**
 * Das Halbjahr, das gerade läuft: selbst gewählt (Tipp bei den Punkten),
 * sonst das jüngste mit eingetragenen Punkten, sonst das erste mit Fächern.
 */
export function laufendesHalbjahr(alle, gewaehlt = null) {
  return HALBJAHRE.find((x) => x.id === gewaehlt)
    || [...HALBJAHRE].reverse().find((x) => halbjahrSchnitt(faecherIm(alle, x.id)) !== null)
    || HALBJAHRE.find((x) => faecherIm(alle, x.id).length) || HALBJAHRE[0];
}

/** Die Punkte eines Lernfachs über alle Halbjahre und im jüngsten, oder null. */
export function punkteZuLernfach(notenfaecher, subjectId) {
  const mitPunkten = (notenfaecher || [])
    .filter((n) => n && !n.deleted && n.subjectId === subjectId)
    .map((n) => ({ halbjahr: n.halbjahr, punkte: fachPunkte(n).punkte }))
    .filter((x) => x.punkte !== null)
    .sort((a, b) => a.halbjahr.localeCompare(b.halbjahr));
  if (!mitPunkten.length) return null;
  return {
    schnitt: mitPunkten.reduce((s, x) => s + x.punkte, 0) / mitPunkten.length,
    juengste: mitPunkten[mitPunkten.length - 1],
    anzahl: mitPunkten.length,
  };
}

/** Die Punkte je Lernfach (Mittel seiner Halbjahre), für die Gewichtung der Fragen. */
export function punkteJeFach(notenfaecher) {
  const nach = {};
  for (const n of notenfaecher || []) {
    if (!n || n.deleted || !n.subjectId) continue;
    const { punkte } = fachPunkte(n);
    if (punkte !== null) (nach[n.subjectId] ||= []).push(punkte);
  }
  return Object.fromEntries(Object.entries(nach).map(([id, w]) => [id, w.reduce((a, b) => a + b, 0) / w.length]));
}
