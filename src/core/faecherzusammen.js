/*
 * Zwei Fächer zu einem machen, „Inf“ und „IT“ zu „Informatik“. Reine Rechnung:
 * Bestand hinein, Änderungen heraus; geschrieben wird in bestand/zusammenlegen.js.
 *
 * Ein Fach steht an zwei Orten: als Lernfach (`subjects`, daran Stapel, Ordner
 * und Klausuren) und bei den Punkten (`noten`, ein Satz je Halbjahr, der nur
 * seinen Namen kennt und vielleicht ein Lernfach). Beides wird erfasst.
 *
 * Antworten und Zeitblöcke bleiben, wie sie sind (Regel 3); dass ihr altes Fach
 * heute ein anderes ist, sagt fachverweis.js.
 */

import { gleicheSorte, leistungenVereinen } from "./abgleich.js";
import { aehnlichHeissen, ausgeschrieben } from "./fachnamen.js";
import { geaenderteFelder, gleich } from "./feldzeit.js";
import { klausurenVereinen } from "./fachverweis.js";
import { klausurenVon } from "./klausuren.js";
import { HALBJAHR_IDS, ausstehendVon, fachPunkte, hatEigeneGewichte, mitVerhaeltnis, punkteText, sortenVon, verhaeltnisAus, verhaeltnisText, zahlZeigen } from "./noten.js";
import { lernfachZu } from "./punkteseite.js";
import { STUECKE, standVon } from "./stuecke.js";

const klein = (name) => String(name || "").trim().toLowerCase();
const nachId = (a, b) => (a.id < b.id ? -1 : 1);
const nachName = (feld) => (a, b) => a[feld].localeCompare(b[feld], "de");

/**
 * Was sich zusammenlegen lässt: jedes Lernfach mit seinen Punkten und jeder
 * Name, der nur bei den Punkten steht. Punkte mit anderem Namen gehören nur
 * dazu, wenn sie ähnlich heißen: Der Seminarkurs kann mit Informatik verknüpft
 * sein, ohne Informatik zu sein.
 * → [{ id, name, fach: Lernfach oder null, noten }]
 */
export function zusammenlegbar({ faecher, notenfaecher }) {
  const punkte = notenfaecher.filter((n) => !n.deleted && klein(n.fach)), lernfach = new Map(punkte.map((n) => [n.id, lernfachZu(n, faecher)]));
  const raus = faecher.map((f) => ({ id: "fach:" + f.id, name: f.name, fach: f, noten: punkte.filter((n) => lernfach.get(n.id) === f && aehnlichHeissen(n.fach, f.name)) }));
  for (const n of punkte) {
    const id = "name:" + klein(n.fach), f = lernfach.get(n.id);
    if (faecher.some((x) => klein(x.name) === klein(n.fach)) || raus.some((e) => e.id === id)) continue;
    raus.push({ id, name: n.fach.trim(), fach: f && aehnlichHeissen(n.fach, f.name) ? f : null, noten: punkte.filter((x) => klein(x.fach) === klein(n.fach)) });
  }
  return raus;
}

/** Der Eintrag, zu dem ein Punktefach gehört: der seines Namens, sonst der des Lernfachs. */
export const eintragZu = (eintraege, notenfachId) => eintraege.filter((e) => e.noten.some((n) => n.id === notenfachId))
  .sort((a, b) => Number(a.id.startsWith("fach:")) - Number(b.id.startsWith("fach:")))[0] || null;

/** Was zu den beiden Gewählten zusammen gehört, oder null. Bleibt `ziel`, gelten Farbe und Tageslimit von ihm. */
function paarVon(z, eins, zwei) {
  const alle = zusammenlegbar(z), [a, b] = [eins, zwei].map((id) => alle.find((e) => e.id === id));
  if (!a || !b || a === b) return null;
  const ziel = a.fach || b.fach, quelle = b.fach && b.fach !== ziel ? b.fach : null;
  const teile = [a, b, ...alle.filter((e) => e.fach && e.id.startsWith("fach:") && (e.fach === ziel || e.fach === quelle))];
  return { a, b, ziel, quelle, noten: [...new Set(teile.flatMap((e) => e.noten))].sort(nachId) };
}

/* ------------------------------ Widersprüche ----------------------------- */

const anteile = (n) => { const w = ["schriftlich", "muendlich", "praktisch"].map((a) => Math.max(0, Number(n.artGewicht?.[a] ?? 1))), s = w[0] + w[1] + w[2] || 1; return w.map((x) => Math.round((100 * x) / s)); };
const artText = (n) => { const v = verhaeltnisAus(n.artGewicht), p = anteile(n); return p[0] === p[1] && p[1] === p[2] ? "alle Arten gleich" : v === null ? p.join(" : ") : verhaeltnisText(v) + " schriftlich zu mündlich"; };
const genannteSorte = (n) => { const a = ausstehendVon(n); return a.sorte?.name || "Leistung"; };

/*
 * Was nur einmal gelten kann. `da`: Das Fach sagt dazu etwas. Sagen zwei
 * Verschiedenes (`text`), entscheidet der Mensch; sonst gilt, was dasteht.
 */
const FRAGEN = [
  { id: "gewichte", frage: "Welche Gewichtung gilt?",
    /* Ein leeres Fach mit den üblichen Gewichten sagt nichts. */
    da: (n, streit) => Boolean(n.leistungen?.length) || hatEigeneGewichte(n) || streit.some((s) => gleicheSorte(sortenVon(n), s)),
    text: (n, streit) => [artText(n), ...streit.map((s) => gleicheSorte(sortenVon(n), s)).filter(Boolean).map((s) => s.name + " zählt " + zahlZeigen(s.gewicht))].join(", "),
    nimm: (ziel, n) => ({ artGewicht: { ...n.artGewicht }, artGewichtEigen: hatEigeneGewichte(n),
      sorten: ziel.sorten.map((s) => ({ ...s, gewicht: gleicheSorte(sortenVon(n), s)?.gewicht ?? s.gewicht })) }) },
  { id: "zeugnis", frage: "Was steht auf dem Zeugnis?", da: (n) => (n.endpunkte ?? null) !== null, text: (n) => punkteText(n.endpunkte) + " Punkte", nimm: (_, n) => ({ endpunkte: n.endpunkte }) },
  { id: "klammer", frage: "Zählt das Fach mit?", da: () => true, text: (n) => (n.eingeklammert ? "Eingeklammert, zählt nicht" : "Zählt mit"), nimm: (_, n) => ({ eingeklammert: Boolean(n.eingeklammert) }) },
  /* Steht in beiden dieselbe Art aus, kommt beides noch: `alleZusammen`. */
  { id: "ausstehend", frage: "Was steht noch aus?", da: (n) => ausstehendVon(n).anzahl > 0,
    alleZusammen: (ziel, sagen) => {
      const a = sagen.map(ausstehendVon), sorte = a[0].sorte;
      return a.every((x) => (sorte ? x.sorte && gleicheSorte([sorte], x.sorte) : !x.sorte))
        ? { ausstehend: { anzahl: Math.min(20, a.reduce((n, x) => n + x.anzahl, 0)), sorte: sorte && gleicheSorte(ziel.sorten, sorte)?.id || null } } : null;
    }, text: (n) => ausstehendVon(n).anzahl + " × " + genannteSorte(n),
    nimm: (ziel, n) => { const a = ausstehendVon(n); return { ausstehend: { anzahl: a.anzahl, sorte: a.sorte && gleicheSorte(ziel.sorten, a.sorte)?.id || null } }; } },
];

/** Ein Halbjahr: aus mehreren Punktefächern eines. → { ziel, weg, offen: unbeantwortete und beantwortete Fragen } */
function halbjahrZusammen(gruppe, wahl, prozent, jetzt) {
  const [erstes, ...rest] = gruppe.map((n) => mitVerhaeltnis(n, prozent));
  /* Der Datenspeicher zeigt das Verhältnis aus den Einstellungen, gespeichert wird es nicht. */
  let ziel = { ...gruppe[0], sorten: sortenVon(erstes).map((s) => ({ ...s })) };
  if (!rest.length) return { ziel: gruppe[0], weg: [], fragen: [] };
  for (const n of rest) ziel = { ...ziel, ...leistungenVereinen(ziel, n, { alles: true, jetzt }) };
  const alle = [erstes, ...rest], streit = ziel.sorten.filter((s) => new Set(alle.map((n) => gleicheSorte(sortenVon(n), s)?.gewicht).filter((g) => g !== undefined)).size > 1);
  const fragen = [];
  for (const f of FRAGEN) {
    const sagen = alle.filter((n) => f.da(n, streit)), antworten = new Map(), summe = sagen.length > 1 && f.alleZusammen?.(ziel, sagen);
    if (summe) { ziel = { ...ziel, ...summe }; continue; }
    for (const n of sagen) { const t = f.text(n, streit); antworten.set(t, [...(antworten.get(t) || []), n]); }
    const id = ziel.halbjahr + ":" + f.id, gewaehlt = sagen.find((n) => n.id === wahl[id]);
    if (antworten.size > 1) fragen.push({ id, halbjahr: ziel.halbjahr, frage: f.frage, gewaehlt: gewaehlt?.id || null,
      wahl: [...antworten].map(([name, [n]]) => ({ wert: n.id, name, von: n.fach })).sort(nachName("von")) });
    const gilt = gewaehlt || (f.id === "gewichte" && sagen.find(hatEigeneGewichte)) || sagen[0];
    if (gilt && (antworten.size > 1 || f.id !== "klammer")) ziel = { ...ziel, ...f.nimm(ziel, gruppe.find((n) => n.id === gilt.id)) };
  }
  return { ziel, weg: gruppe.slice(1), fragen };
}

const jeHalbjahr = (noten) => [...new Set([...HALBJAHR_IDS, ...noten.map((n) => n.halbjahr)])]
  .map((h) => noten.filter((n) => n.halbjahr === h)).filter((g) => g.length);

/* ----------------------------- Zusammenlegen ----------------------------- */

/** Trägt schon ein drittes Fach diesen Namen? Mit ihm liefe das Ergebnis beim nächsten Abgleich von selbst zusammen. */
const besetzt = (z, { ziel, quelle, noten }, name) => z.faecher.some((f) => f !== ziel && f !== quelle && klein(f.name) === klein(name))
  || z.notenfaecher.some((n) => !n.deleted && klein(n.fach) === klein(name) && !noten.some((x) => x.id === n.id));

/** Was in der Vorschau steht, oder null, wenn es die beiden nicht (mehr) gibt. `z` ist der Bestand samt `einstellungen`. */
export function vorschau(z, { eins, zwei, name = "", wahl = {} }) {
  const paar = paarVon(z, eins, zwei);
  if (!paar) return null;
  const { a, b, ziel, quelle, noten } = paar, namen = [a.name, b.name, ziel?.name, quelle?.name].filter(Boolean);
  const kurz = noten.find((n) => n.kurz)?.kurz || namen.filter((n) => n.length <= 4).sort((x, y) => x.length - y.length)[0] || "";
  const lernfaecher = [ziel, quelle].filter(Boolean).map((f) => {
    const stapel = z.stapel.filter((s) => s.subjectId === f.id), ids = new Set(stapel.map((s) => s.id));
    return { name: f.name, farbe: f.farbe, stapel: stapel.length, karten: z.karten.filter((k) => ids.has(k.setId)).length,
      klausuren: klausurenVon(f).length };
  });
  const halbjahre = jeHalbjahr(noten).map((g) => {
    const { ziel: n, fragen } = halbjahrZusammen(g, wahl, z.einstellungen?.notenVerhaeltnis, 0);
    return { id: n.halbjahr, ziel: n.id, fragen, punkte: fragen.some((f) => !f.gewaehlt) ? null : fachPunkte(mitVerhaeltnis(n, z.einstellungen?.notenVerhaeltnis)).punkte,
      teile: g.map((x) => ({ id: x.id, name: x.fach, leistungen: x.leistungen?.length || 0, punkte: fachPunkte(mitVerhaeltnis(x, z.einstellungen?.notenVerhaeltnis)).punkte })).sort(nachName("name")) };
  });
  const klausuren = lernfaecher.reduce((n, f) => n + f.klausuren, 0);
  const ganzer = ausgeschrieben(namen);
  return { name: ganzer && !besetzt(z, paar, ganzer) ? ganzer : namen.sort((x, y) => y.length - x.length)[0], kurz, lernfaecher, halbjahre,
    amSelbenTag: Boolean(quelle) && klausurenVereinen(ziel, quelle).klausuren.length < klausuren,
    ganzesFach: Boolean(quelle) && [ziel, quelle].some((f) => klausurenVon(f).some((k) => !k.ordnerIds?.length && !k.stapelIds?.length)),
    besetzt: Boolean(name.trim()) && besetzt(z, paar, name), offen: halbjahre.some((h) => h.fragen.some((f) => !f.gewaehlt)) };
}

/**
 * Die Änderungen je Ablage, oder null: wenn es eines der beiden nicht mehr
 * gibt, der Name vergeben ist oder ein Widerspruch noch keine Antwort hat.
 * `wahl`: Frage aus der Vorschau → Kennung des Punktefachs, das gilt.
 */
export function zusammenlegen(z, { eins, zwei, name, kurz = "", wahl = {} }, jetzt = Date.now()) {
  const paar = paarVon(z, eins, zwei), neuerName = String(name || "").trim();
  if (!paar || !neuerName || besetzt(z, paar, neuerName)) return null;
  const { ziel, quelle, noten } = paar, um = { updatedAt: jetzt };
  const halbjahre = jeHalbjahr(noten).map((g) => halbjahrZusammen(g, wahl, z.einstellungen?.notenVerhaeltnis, jetzt));
  if (halbjahre.some((h) => h.fragen.some((f) => !f.gewaehlt))) return null;

  const subjectId = ziel?.id || noten.find((n) => n.subjectId)?.subjectId || null;
  const gemeinsam = { fach: neuerName, subjectId, kurz: String(kurz || "").trim() || null, ...um };
  const raus = { subjects: [], sets: [], folders: [], cards: [], cardstates: [], explanations: [], exams: [],
    /* Die Zeugnispunkte sind entschieden: Am Grabstein kämen sie zurück, sobald man sie im neuen Fach löscht (`notenVereinen`). */
    noten: halbjahre.flatMap((h) => [{ ...h.ziel, ...gemeinsam }, ...h.weg.map((n) => ({ ...n, ...gemeinsam, endpunkte: null, deleted: true, vereintMit: h.ziel.id }))]) };
  if (ziel) raus.subjects.push({ ...ziel, name: neuerName, ...um });
  if (quelle) {
    const { klausuren, ersetzt } = klausurenVereinen(ziel, quelle, jetzt), umzug = (liste) => liste.filter((r) => r.subjectId === quelle.id).map((r) => ({ ...r, subjectId: ziel.id, ...um }));
    Object.assign(raus.subjects[0], { frueher: [...new Set([...(ziel.frueher || []), quelle.id, ...(quelle.frueher || [])])], ...(klausurenVon(quelle).length ? { klausuren } : {}) });
    raus.subjects.push({ ...quelle, deleted: true, vereintMit: ziel.id, ...um });
    raus.sets = umzug(z.stapel); raus.folders = umzug(z.ordner); raus.explanations = umzug(z.erklaerungen); raus.exams = umzug(z.pruefungen);
    raus.cardstates = umzug(Object.values(z.zustaende));
    const stapel = new Set(raus.sets.map((s) => s.id));
    raus.cards = z.karten.filter((k) => stapel.has(k.setId) && ersetzt.has(k.zweckKlausur)).map((k) => ({ ...k, zweckKlausur: ersetzt.get(k.zweckKlausur), ...um }));
    raus.noten.push(...umzug(z.notenfaecher.filter((n) => !noten.some((x) => x.id === n.id))));
  }
  return raus;
}

/**
 * Doch nicht: ein Satz, wie er vorher war. Was seither daran geändert wurde,
 * bleibt. `heute` ist der jetzige Stand. Leistungen und Klausuren gehen einzeln:
 * Was herüberkam, ist `heimgekehrt`, sonst brächte es der Abgleich in dieses
 * Fach zurück; hat es inzwischen jemand geändert, zieht `stueckeOrdnen` es um.
 */
export function zurueckgenommen(ablage, vorher, nachher, heute, jetzt = Date.now()) {
  const satz = { ...heute, updatedAt: jetzt }, [feld] = STUECKE[ablage] || [];
  for (const f of geaenderteFelder(vorher, nachher)) {
    if (!gleich(heute[f], nachher[f]) || (f === feld && heute[f] && nachher[f])) continue;
    if (vorher[f] === undefined) delete satz[f]; else satz[f] = vorher[f];
  }
  if (!nachher[feld] || nachher.deleted) return satz;
  const je = (s) => new Map((s[feld] || []).map((x) => [x.id, x])), alte = je(vorher), damals = je(nachher), kamen = [...damals.values()].filter((x) => !alte.has(x.id));
  satz[feld] = (satz[feld] || []).flatMap((x) => {
    const da = damals.get(x.id), alt = alte.get(x.id);
    if (!da || standVon(x) > standVon(da)) return [x];
    if (!alt) return [];
    return [gleich(alt, da) ? x : { ...alt, geaendert: standVon(da) + 1 }];
  });
  const platz = new Map([...alte.keys()].map((id, i) => [id, i]));
  satz[feld].sort((a, b) => (platz.get(a.id) ?? platz.size) - (platz.get(b.id) ?? platz.size));
  if (!satz[feld].length && !vorher[feld]) delete satz[feld];
  if (kamen.length) satz.heimgekehrt = { ...satz.heimgekehrt, ...Object.fromEntries(kamen.map((x) => [x.id, standVon(x)])) };
  /* Eine Leistung von seither kann eine Sorte nennen, die erst herüberkam. */
  if (ablage === "noten") for (const s of sortenVon(heute)) if (!sortenVon(satz).some((x) => x.id === s.id) && satz.leistungen.some((l) => l.sorte === s.id)) satz.sorten = [...sortenVon(satz), s];
  return satz;
}
