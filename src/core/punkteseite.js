/*
 * Die Punkte-Seite: welche Säulen dastehen, was Ausprobiertes bewirkt, was
 * eine nächste Leistung bringen müsste und wie sich Gewichte verschieben.
 * Gerechnet wird überall mit den Regeln aus noten.js; gezeichnet in
 * ui/punkte/. Nichts hier schreibt etwas.
 */

import {
  ABI_MAX, ART_IDS, ARTEN, HALBJAHR_IDS, JE_HALBJAHR, PRUEFUNGEN, PUNKTE_MAX, PUNKTE_MIN,
  abiStand, alsNote, ausstehendVon, fachBestfall, fachPunkte, faecherIm, gesamtSchnitt, gewichteAusVerhaeltnis, gewichtVon, halbjahrBedarf, halbjahrSchnitt, halbjahrZiel,
  hatEigeneGewichte, hatPunkte, klammerWirkung, leistungsName, naechsteArbeit, noteKomma, ohneNamen, punkteText, sortenVon, verhaeltnisAus, verhaeltnisText, zaehltMit, zahlZeigen,
} from "./noten.js";

/** Immer mit einer Stelle: „12,0“. So springt die große Zahl nicht. */
export const mitKomma = (x) => (x === null || x === undefined ? "–" : (Math.round(x * 10) / 10).toFixed(1).replace(".", ","));

/* ------------------------------- Kürzel -------------------------------- */

const UEBLICH = { ethik: "Eth", seminarkurs: "Sem", sport: "Spo", religion: "Rel", physik: "Ph", informatik: "Inf",
  biologie: "Bio", geschichte: "Ge", philosophie: "Phil", geographie: "Geo", psychologie: "Psy", sozialkunde: "Soz" };

/** Kurze Namen für unter die Säulen, jeder nur einmal, in derselben Folge. `eigene` gehen vor. */
export function kuerzel(namen, eigene = []) {
  const vergeben = new Set();
  return namen.map((roh, i) => {
    const name = String(roh || "").trim();
    const erst = eigene[i] || UEBLICH[name.toLowerCase()] || (name.length <= 4 ? name : name.slice(0, 2));
    let kurz = erst;
    for (let n = erst.length + 1; vergeben.has(kurz.toLowerCase()) && n <= Math.min(5, name.length); n += 1) kurz = name.slice(0, n);
    vergeben.add(kurz.toLowerCase());
    return kurz;
  });
}

/** „Klassenarbeit 2“ → „KA 2“, „Mündlich 1“ → „Mdl 1“, „GFS 1“ bleibt. */
export function leistungKurz(name) {
  const [, wort, zahl] = /^(.*?)\s*(\d+)?$/.exec(String(name || "").trim());
  const fest = { klassenarbeit: "KA", klausur: "KL", test: "T", schriftlich: "Schr", "mündlich": "Mdl", praktisch: "Pr" }[wort.toLowerCase()];
  const kurz = fest || (wort.length <= 4 ? wort : wort.slice(0, 3));
  return kurz + (zahl ? " " + zahl : "");
}

/* ------------------------------ Halbjahr ------------------------------- */

/** Die Fächer mit ausprobierten Punkten: `probe` = { <notenfach>: Punkte }. */
export const mitProbe = (alle, probe) => (alle || []).map((n) => (probe?.[n.id] === undefined ? n : { ...n, endpunkte: probe[n.id] }));

/**
 * Ein Halbjahr mit seinen Säulen. Hat es noch keine Punkte (`leer`), steht
 * blass dahinter das letzte Halbjahr davor (`hinter`), und groß da steht
 * der Schnitt, den das Ziel verlangt.
 */
export function halbjahrLage({ alle, halbjahr, ziele = {}, probe = {} }) {
  const jetzt = mitProbe(alle, probe);
  const faecher = faecherIm(jetzt, halbjahr), echt = faecherIm(alle, halbjahr);
  const schnitt = halbjahrSchnitt(faecher), vorher = halbjahrSchnitt(echt);
  const leer = vorher === null && schnitt === null;
  const davor = HALBJAHR_IDS.slice(0, HALBJAHR_IDS.indexOf(halbjahr)).reverse().find((h) => halbjahrSchnitt(faecherIm(alle, h)) !== null) || null;
  const alt = davor ? faecherIm(alle, davor) : [];
  const gleich = (n) => alt.find((a) => a.fach.trim().toLowerCase() === n.fach.trim().toLowerCase());
  /* Eingeklammerte stehen am Ende, wie in der Liste darunter. */
  const hinten = (a, b) => Number(Boolean(a.eingeklammert)) - Number(Boolean(b.eingeklammert));
  const gezeigt = [...(faecher.length ? faecher : alt)].sort(hinten), echte = [...echt].sort(hinten);
  const kurz = kuerzel(gezeigt.map((n) => n.fach), gezeigt.map((n) => n.kurz));
  return {
    halbjahr, leer, schnitt, vorher, genau: halbjahrSchnitt(faecher, { genau: true }),
    ziel: halbjahrZiel(alle, halbjahr, ziele),
    hinter: leer ? davor : null, davorSchnitt: davor ? halbjahrSchnitt(alt) : null,
    saeulen: gezeigt.map((n, i) => {
      const punkte = faecher.length ? fachPunkte(n).punkte : null;
      const sonst = leer ? fachPunkte(gleich(n)).punkte : fachPunkte(echte[i]).punkte;
      return { id: faecher.length ? n.id : null, name: n.fach || "Ohne Namen", kurz: kurz[i], punkte, sonst, notenfach: n,
        klammer: Boolean(n.eingeklammert), probiert: faecher.length > 0 && probe[n.id] !== undefined && probe[n.id] !== sonst };
    }),
  };
}

/** Was die Fächer ohne Note fürs Halbjahresziel bringen müssen, als Satz. */
export function offeneSatz(bedarf) {
  if (!bedarf?.offen) return "";
  const eins = bedarf.offen === 1;
  if (bedarf.offeneBrauchen <= 0) return "Dein Ziel hast du schon, egal was in " + (eins ? "dem Fach ohne Note" : "den Fächern ohne Note") + " kommt.";
  if (bedarf.offeneBrauchen > PUNKTE_MAX) return "Auch mit 15 Punkten in " + (eins ? "dem Fach ohne Note" : "allen " + bedarf.offen + " Fächern ohne Note")
    + " kommst du höchstens auf " + punkteText(bedarf.bestfall) + ".";
  return (eins ? "Das Fach ohne Note braucht" : "Die " + bedarf.offen + " Fächer ohne Note brauchen im Schnitt") + " " + punkteText(bedarf.offeneBrauchen) + " Punkte für dein Ziel.";
}

/** Unter den Fächern: der genaue Schnitt, die Note dazu und der Schnitt über alles. */
export function schnittSatz(alle, lage) {
  if (lage.schnitt === null) return "";
  const weicht = Math.abs(lage.genau - lage.schnitt) >= 0.05;
  const alles = gesamtSchnitt(alle), mehrere = new Set((alle || []).filter((n) => n && !n.deleted && fachPunkte(n).punkte !== null).map((n) => n.halbjahr)).size > 1;
  return "Das ist etwa Note " + noteKomma(alsNote(lage.schnitt)) + (weicht ? ", ungerundet " + mitKomma(lage.genau) + " Punkte" : "") + "."
    + (mehrere && alles ? " Über alle Halbjahre stehst du bei " + mitKomma(alles.punkte) + ", Note " + noteKomma(alsNote(alles.punkte)) + "." : "")
    + " Ein Richtwert, nicht deine Abiturnote.";
}

/* -------------------------------- Abitur -------------------------------- */

/** Die Hochrechnung aus vier Halbjahresschnitten und den Prüfungen. */
export const abiPunkte = (schnitte, pruefung) => schnitte.reduce((a, x) => a + x * JE_HALBJAHR, 0) + pruefung * PRUEFUNGEN;

/**
 * Das Abi als fünf Säulen: vier Halbjahre und die Prüfungen. Was vor dem
 * laufenden Halbjahr liegt, steht fest; der Rest ist hochgerechnet und lässt
 * sich ausprobieren (`probe` = { <Stelle>: Schnitt }).
 */
export function abiLage({ alle, ziele = {}, laufend, probe = {} }) {
  const stand = abiStand(alle, ziele.abi ?? null, laufend);
  const grenze = HALBJAHR_IDS.indexOf(laufend);
  const grund = [...stand.halbjahre.map((h) => h.schnitt ?? stand.schnitt ?? 0), stand.schnitt ?? 0];
  const werte = grund.map((w, i) => probe[i] ?? w);
  const saeulen = werte.map((w, i) => {
    const h = stand.halbjahre[i];
    const lage = !h || h.schnitt === null ? "offen" : i < grenze ? "fest" : "laufend";
    return { id: i, name: h ? h.id : "Prüfungen", kurz: h ? h.id : "Prüfung", punkte: w, sonst: grund[i], lage, probiert: probe[i] !== undefined && Math.abs(probe[i] - grund[i]) > 0.01 };
  });
  const hoch = stand.hochgerechnet === null && !Object.keys(probe).length ? null : abiPunkte(werte.slice(0, 4), werte[4]);
  return { ...stand, saeulen, wert: hoch, max: ABI_MAX };
}

/** Unter den Abi-Zeilen: Noten dazu und was ab jetzt im Schnitt nötig ist. */
export function abiSatz(lage) {
  if (lage.wert === null) return "Trag deine ersten Punkte ein, dann rechnet Anchor hoch, wo du landest.";
  const n = lage.noetig;
  const noetig = n === null || n === undefined ? "" : n <= 0 ? " Dein Ziel hast du schon sicher."
    : n > PUNKTE_MAX ? " Dein Ziel ist mit dieser Rechnung nicht mehr erreichbar, ein niedrigeres passt besser."
      : " Für dein Ziel brauchst du ab jetzt " + punkteText(n) + " im Schnitt.";
  return "Eine grobe Hochrechnung, nicht deine Abiturnote. Hochgerechnet wäre das eine " + noteKomma(lage.note)
    + (lage.zielNote === null ? "." : ", dein Ziel eine " + noteKomma(lage.zielNote) + ".") + noetig;
}

/* --------------------------------- Fach --------------------------------- */

/**
 * Womit sich eine Leistung eintragen lässt: die Sorten des Fachs, und jede
 * Art, für die es keine Sorte gibt.
 */
export function eintragsArten(notenfach) {
  const sorten = sortenVon(notenfach);
  return [
    ...sorten.map((s) => ({ id: s.id, name: ohneNamen(s) ? "Ohne Namen" : s.name, art: s.art, sorte: s.id, gewicht: s.gewicht, ...(ohneNamen(s) ? { ohneNamen: true } : {}) })),
    ...ART_IDS.filter((a) => !sorten.some((s) => s.art === a)).map((a) => ({ id: "art-" + a, name: ARTEN[a].name, art: a, sorte: null, gewicht: 1 })),
  ];
}

/** Vorgewählt wird nie eine Art ohne Namen, solange es andere gibt. */
export const benannte = (arten) => { const mit = arten.filter((a) => !a.ohneNamen); return mit.length ? mit : arten; };

/** Der Eintrag, zu dem eine vorhandene Leistung gehört, sonst ihre Art für sich. */
export function artVonLeistung(notenfach, leistung) {
  const arten = eintragsArten(notenfach);
  return arten.find((a) => (leistung.sorte ? a.sorte === leistung.sorte : !a.sorte && a.art === leistung.art))
    || { id: "eigen", name: "Andere", art: leistung.art, sorte: null, gewicht: gewichtVon(leistung) };
}

const alsLeistung = (eintrag, punkte, id = "neu") => ({ id, art: eintrag.art, sorte: eintrag.sorte, gewicht: eintrag.gewicht, punkte, was: "" });
/* Ausprobiertes soll sichtbar wirken, auch wenn das Zeugnis schon feststeht. */
const zusammen = (notenfach, leistungen) => ({ ...notenfach, leistungen, endpunkte: null });

/** Wie viel jede Leistung am Fach ausmacht, 0–1; ohne Punkte null. */
export function anteile(notenfach) {
  const sorten = sortenVon(notenfach);
  const mit = (notenfach?.leistungen || []).filter(hatPunkte);
  const jeArt = {};
  for (const l of mit) jeArt[l.art] = (jeArt[l.art] || 0) + gewichtVon(l, sorten);
  const artGewicht = (a) => (jeArt[a] > 0 ? Math.max(0, Number(notenfach.artGewicht?.[a] ?? 1)) : 0);
  const alle = Object.keys(jeArt).reduce((s, a) => s + artGewicht(a), 0);
  return new Map((notenfach?.leistungen || []).map((l) => [l.id, !hatPunkte(l) ? null
    : alle > 0 && jeArt[l.art] > 0 ? (gewichtVon(l, sorten) / jeArt[l.art]) * (artGewicht(l.art) / alle) : 0]));
}

/**
 * Ein Fach mit seinen Säulen. `werte` sind ausprobierte Punkte je Leistung,
 * `geplant` = { eintrag, punkte } stellt eine gestrichelte dazu.
 */
export function fachLage(notenfach, { werte = {}, geplant = null } = {}) {
  const probiert = Boolean(geplant) || Object.keys(werte).length > 0;
  const leistungen = (notenfach.leistungen || []).map((l) => (werte[l.id] === undefined ? l : { ...l, punkte: werte[l.id] }));
  if (geplant) leistungen.push(alsLeistung(geplant.eintrag, geplant.punkte));
  const jetzt = probiert ? zusammen(notenfach, leistungen) : notenfach;
  const stand = fachPunkte(jetzt), wie = anteile({ ...notenfach, leistungen });
  const ohne = fachPunkte(probiert ? zusammen(notenfach, notenfach.leistungen || []) : notenfach).punkte;
  return {
    punkte: stand.punkte, genau: stand.gerechnet, vonHand: stand.vonHand, ohne, probiert,
    saeulen: leistungen.filter(hatPunkte).map((l) => {
      const name = leistungsName({ ...notenfach, leistungen }, l);
      return { id: l.id, name, kurz: l.id === "neu" ? "Neu" : leistungKurz(name), punkte: l.punkte, anteil: wie.get(l.id), neu: l.id === "neu" };
    }),
  };
}

/** Die kleinste Punktzahl, mit der das Fach eine Stufe steigt, oder null. */
export function noetigFuerMehr(notenfach, eintrag) {
  const stand = fachPunkte(zusammen(notenfach, notenfach.leistungen || [])).punkte;
  for (let x = PUNKTE_MIN; x <= PUNKTE_MAX; x += 1) {
    const p = fachPunkte(zusammen(notenfach, [...(notenfach.leistungen || []), alsLeistung(eintrag, x)])).punkte;
    if (stand === null || p > stand) return stand === null ? null : x;
  }
  return null;
}

/** Womit „Was brauche ich?“ beginnt: die erste Art, mit der es noch hinaufgeht. */
export function planBeginn(notenfach) {
  const arten = benannte(eintragsArten(notenfach));
  const eintrag = arten.find((a) => noetigFuerMehr(notenfach, a) !== null) || arten[0];
  return { eintrag, punkte: planPunkte(notenfach, eintrag) };
}
export const planPunkte = (notenfach, eintrag) => noetigFuerMehr(notenfach, eintrag) ?? (fachPunkte(notenfach).punkte === null ? 10 : PUNKTE_MAX);

/** Was fürs Ziel in diesem Fach noch nötig ist, als Satz; "" ohne Ziel. */
export function bedarfSatz(notenfach, faecherDesHalbjahres, ziel) {
  if (notenfach.eingeklammert) {
    const w = klammerWirkung(faecherDesHalbjahres, notenfach);
    return w.differenz === null ? "Das Fach zählt nirgends mit." : "Das Fach zählt nirgends mit. Mitgezählt wäre dein Schnitt " + zahlZeigen(Math.round(w.mit * 100) / 100) + " statt " + zahlZeigen(Math.round(w.ohne * 100) / 100) + ".";
  }
  if (ziel === null || ziel === undefined || ziel > PUNKTE_MAX) return "";
  const fuer = "Für dein Ziel, " + punkteText(ziel) + " im Schnitt, ";
  const stand = fachPunkte(notenfach);
  if (stand.punkte === null) {
    const b = halbjahrBedarf(faecherDesHalbjahres, ziel)?.offeneBrauchen;
    if (b === null || b === undefined) return "";
    if (b <= 0) return "Dein Ziel erreichst du auch ohne dieses Fach.";
    return b > PUNKTE_MAX ? "Dein Ziel, " + punkteText(ziel) + " im Schnitt, geht auch mit 15 Punkten hier nicht ganz auf." : fuer + "brauchst du hier etwa " + punkteText(Math.ceil(b * 2) / 2) + " Punkte.";
  }
  if (stand.punkte >= ziel) return "Mit " + punkteText(stand.punkte) + " Punkten liegst du über deinem Ziel, " + punkteText(ziel) + " im Schnitt.";
  const n = naechsteArbeit(notenfach, ziel);
  if (!n) return "";
  const wo = n.anzahl > 1 ? "in den " + n.anzahl + " ausstehenden Leistungen" : "in der nächsten Leistung (" + n.name + ")";
  if (n.sicher) return "Dein Ziel, " + punkteText(ziel) + " im Schnitt, ist hier sicher.";
  if (n.unerreichbar) return "Dein Ziel, " + punkteText(ziel) + " im Schnitt, ist hier nicht mehr erreichbar. Auch 15 Punkte " + wo + " reichen nicht.";
  return fuer + "brauchst du " + wo + (n.anzahl > 1 ? " je " : " ") + n.punkte + " Punkte.";
}

/* ------------------------------ Gewichtung ------------------------------ */

/** Diese Arten stehen im Balken: alle mit Punkten, mindestens zwei. */
export function teileVon(notenfach) {
  const da = ART_IDS.filter((a) => (notenfach.leistungen || []).some((l) => l.art === a && hatPunkte(l)));
  for (const a of ART_IDS) if (da.length < 2 && !da.includes(a)) da.push(a);
  const arten = ART_IDS.filter((a) => da.includes(a));
  const g = arten.map((a) => Math.max(0, Number(notenfach.artGewicht?.[a] ?? 1)));
  const summe = g.reduce((a, b) => a + b, 0) || 1;
  const prozente = g.map((x) => Math.round((100 * x) / summe));
  prozente[prozente.length - 1] = 100 - prozente.slice(0, -1).reduce((a, b) => a + b, 0);
  return { arten, prozente };
}

const FEST = 5, MINDEST = 10;
/**
 * Den Griff nach Teil `i` um `d` Prozentpunkte verschieben, in Fünferschritten.
 * Der erste Griff lässt das Verhältnis der übrigen untereinander stehen.
 */
export function schieben(prozente, i, d) {
  const a = [...prozente];
  const rasten = (x) => Math.round(x / FEST) * FEST;
  if (i === 0 && a.length > 2) {
    const rest = a[1] + a[2] || 1, neu = Math.max(MINDEST, Math.min(100 - 2 * MINDEST, rasten(a[0] + d)));
    const mitte = Math.max(MINDEST, Math.min(100 - neu - MINDEST, ((100 - neu) * a[1]) / rest));
    return [neu, mitte, 100 - neu - mitte];
  }
  const beide = a[i] + a[i + 1], neu = Math.max(MINDEST, Math.min(beide - MINDEST, rasten(a[i] + d)));
  a[i] = neu; a[i + 1] = beide - neu;
  return a;
}

/**
 * Aus Prozenten die Gewichte der Arten. Eine Art, die gerade fehlt, richtet
 * sich nach der anderen: Praktisch zählt wie mündlich, bis man es ändert —
 * sonst zählte die erste praktische Leistung später fast nichts.
 */
export function gewichteAus(arten, prozente, bisher = {}) {
  const p = Object.fromEntries(arten.map((a, i) => [a, prozente[i]]));
  if (arten.length === 2 && arten[0] === "schriftlich") return gewichteAusVerhaeltnis(p.schriftlich);
  const rund = (x) => Math.round(x * 100) / 100;
  const m = p.muendlich ?? p.praktisch;
  return { schriftlich: p.schriftlich === undefined ? Number(bisher.schriftlich ?? 1) : rund(p.schriftlich / m),
    muendlich: rund((p.muendlich ?? m) / m), praktisch: rund((p.praktisch ?? m) / m) };
}

/** Die Gewichtung in Worten: „alle gleich“, „2 : 1“, „50 : 30 : 20“. */
export function gewichtungsText(notenfach) {
  const { arten, prozente } = teileVon(notenfach);
  if (Math.max(...prozente) - Math.min(...prozente) <= 1) return "alle gleich";
  const v = verhaeltnisAus(notenfach.artGewicht);
  return arten.length === 2 && arten[0] === "schriftlich" && v !== null ? verhaeltnisText(v) : prozente.join(" : ");
}

/**
 * Die Gewichtung eines Fachs für alle: Ein Verhältnis schriftlich zu mündlich
 * gilt ab dann überall (`verhaeltnis`), drei eigene Gewichte und die Sorten
 * gehen an jedes Fach des Halbjahres. → { verhaeltnis, aenderungen }
 */
export function fuerAlleFaecher(notenfach, faecherDesHalbjahres) {
  const v = verhaeltnisAus(notenfach.artGewicht), gleich = { schriftlich: 1, muendlich: 1, praktisch: 1 };
  const verhaeltnis = v === null ? undefined : Math.abs(v - 50) < 0.01 ? null : v;
  const art = v === null ? { artGewicht: { ...notenfach.artGewicht }, artGewichtEigen: true } : { artGewicht: gleich, artGewichtEigen: false };
  return { verhaeltnis, aenderungen: faecherDesHalbjahres.map((f) => ({ id: f.id,
    vorher: { artGewicht: { ...(f.artGewicht || gleich) }, artGewichtEigen: hatEigeneGewichte(f), sorten: sortenVon(f).map((x) => ({ ...x })) },
    aenderung: { ...art, sorten: sortenVon(notenfach).map((x) => ({ ...x })) } })) };
}

/** Wie die zweite schriftliche Sorte gegen die erste zählt (Test gegen Klassenarbeit). */
export function sortenPaar(notenfach) {
  const [eins, zwei] = sortenVon(notenfach).filter((s) => s.art === "schriftlich");
  return eins && zwei && eins.gewicht > 0 ? { eins, zwei, verhaeltnis: zwei.gewicht / eins.gewicht } : null;
}
export const mitSortenPaar = (notenfach, verhaeltnis) => {
  const paar = sortenPaar(notenfach);
  return sortenVon(notenfach).map((s) => (paar && s.id === paar.zwei.id ? { ...s, gewicht: Math.round(paar.eins.gewicht * verhaeltnis * 100) / 100 } : { ...s }));
};

/**
 * Der Satz zum Rot im Balken. Ohne Eintrag unter „Noch ausstehend“ gilt ein Fach als fertig, auch
 * mitten im Halbjahr. Dass es selbst mit lauter 15 nicht mehr geht, stimmt darum erst, wenn das
 * Halbjahr vorbei ist, das Zeugnis feststeht oder gesagt ist, was noch kommt.
 */
export function rotSatz(alle, laufend) {
  if (Math.round(abiStand(alle).verschenkt) <= 0) return "";
  const offen = alle.some((n) => !n.deleted && zaehltMit(n) && HALBJAHR_IDS.indexOf(n.halbjahr) >= HALBJAHR_IDS.indexOf(laufend)
    && fachPunkte(n).vonHand === null && !ausstehendVon(n).anzahl && (fachBestfall(n) ?? PUNKTE_MAX) < PUNKTE_MAX);
  return offen ? "Rot ist dir bisher entgangen." : "Rot holst du auch mit lauter 15 nicht mehr.";
}

/** Welches Lernfach zu einem Notenfach gehört: verknüpft, sonst gleicher Name. */
export const lernfachZu = (notenfach, faecher) => faecher.find((f) => f.id === notenfach?.subjectId)
  || faecher.find((f) => f.name.trim().toLowerCase() === String(notenfach?.fach || "").trim().toLowerCase()) || null;

/** Was zu einem Lernfach gehört. Der gleiche Name gilt nur in Halbjahren, in denen keines verknüpft ist. */
export function notenfaecherZu(notenfaecher, faecher, fachId) {
  const da = (notenfaecher || []).filter((n) => n && !n.deleted), verknuepft = da.filter((n) => n.subjectId === fachId);
  return [...verknuepft, ...da.filter((n) => n.subjectId !== fachId && lernfachZu(n, faecher)?.id === fachId && !verknuepft.some((v) => v.halbjahr === n.halbjahr))];
}

/** Die Punkte je Lernfach (Mittel seiner Halbjahre), für die Gewichtung der Fragen. */
export function punkteJeFach(notenfaecher, faecher) {
  return Object.fromEntries(faecher.flatMap((f) => {
    const w = notenfaecherZu(notenfaecher, faecher, f.id).map((n) => fachPunkte(n).punkte).filter((x) => x !== null);
    return w.length ? [[f.id, w.reduce((a, b) => a + b, 0) / w.length]] : [];
  }));
}

/**
 * Die Farbe jedes Notenfachs: die seines Lernfachs. Fächer ohne Karten nehmen
 * der Reihe nach, was von `vorrat` übrig ist, überall gleich.
 */
export function notenFarben(notenfaecher, faecher, vorrat) {
  const vergeben = new Set(faecher.map((f) => (f.farbe || "").toLowerCase()));
  const frei = vorrat.filter((f) => !vergeben.has(f));
  const reihe = frei.length ? frei : vorrat;
  const schluessel = (n) => n.fach.trim().toLowerCase();
  const ohne = [...new Set(notenfaecher.filter((n) => !n.deleted && !lernfachZu(n, faecher)).map(schluessel))].sort((a, b) => a.localeCompare(b, "de"));
  return new Map(notenfaecher.map((n) => [n.id, lernfachZu(n, faecher)?.farbe || reihe[Math.max(0, ohne.indexOf(schluessel(n))) % reihe.length]]));
}
