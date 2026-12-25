/*
 * Zufällige Folgen auf mehreren Geräten: zusammenlegen, zurücknehmen, löschen,
 * umbenennen, eintragen, Klausuren ändern, eine Kopie zurückholen, dazwischen
 * hier und da ein Abgleich. Danach gleichen alle ab, und es gilt:
 *   - Was niemand gelöscht hat, ist noch da: Leistungen, Klausuren, Stapel.
 *   - Nichts steht doppelt, kein Stapel nennt ein totes Fach.
 *   - Alle Geräte zeigen dasselbe, und der Ausgang ist leer.
 */
import assert from "node:assert/strict";

/* eslint-disable no-undef -- A, b, db … gibt es auf dem Gerät */
const NAMEN = ["Inf", "IT", "Informatik", "TI", "Technik", "Mathe", "Netze"];

const anfang = async () => {
  for (const name of wert) {
    const f = await A.fachAnlegen(name), s = await A.stapelAnlegen("Stapel " + name);
    await A.stapelAendern(s.id, { subjectId: f.id });
    await A.karteAnlegen(s.id, name, "x");
    await A.fachAendern(f.id, { klausuren: [{ id: "k" + name, name: "k" + name, datum: 1830000000000 + name.length * 86400000, ordnerIds: [], stapelIds: [] }] });
    for (const halbjahr of name === "TI" ? ["12.1"] : ["12.1", "12.2"]) {
      const n = await A.notenfachAnlegen({ fach: name, halbjahr, subjectId: f.id });
      await A.leistungAnlegen(n.id, { punkte: 7 });
    }
  }
  await db.sicherungAnlegen("probe");
};

/** Ein Schritt. → was dabei bewusst verschwand: Kennungen von Leistungen, Klausuren, Stapeln, Fächern */
const tun = async () => {
  const { tat, z, name, tag } = wert, s = b.lesen(), eines = (l, i) => l[z[i] % (l.length || 1)];
  const f = eines(s.faecher, 0), n = eines(s.notenfaecher, 0), kl = f?.klausuren || [];
  const alles = (x) => [...x.stapel.map((q) => q.id), ...x.faecher.flatMap((q) => [q.id, ...(q.klausuren || []).flatMap((k) => [k.id, ...Object.keys(k.mit || {})])]), ...x.notenfaecher.flatMap((q) => q.leistungen.map((l) => l.id))];
  const frei = !s.faecher.some((x) => x.name === name) && !s.notenfaecher.some((x) => x.fach === name);
  if (tat === "zusammen") {
    const paare = s.faecher.flatMap((x) => s.faecher.filter((y) => y !== x).map((y) => [x, y])), p = eines(paare, 0);
    if (!p) return [];
    const wer = p.map((x) => "fach:" + x.id), wahl = {};
    globalThis.zurueck = await A.faecherZusammenlegen({ eins: wer[0], zwei: wer[1], name: frei ? name : p[0].name, kurz: "", wahl }) || globalThis.zurueck;
  } else if (tat === "zuruecknehmen") {
    const tu = globalThis.zurueck; globalThis.zurueck = null;
    if (tu) await tu();
  } else if (tat === "fachLoeschen" && f) {
    await A.fachLoeschen(f.id);
    return [f.id, ...(f.frueher || []), ...kl.flatMap((k) => [k.id, ...Object.keys(k.mit || {})])];
  } else if (tat === "punkteLoeschen" && n) {
    await A.notenfachLoeschen(n.id);
    return n.leistungen.map((l) => l.id);
  } else if (tat === "umbenennen" && f && frei) await A.fachAendern(f.id, { name });
  else if (tat === "punkteUmbenennen" && n && frei) await A.notenfachAendern(n.id, { fach: name });
  else if (tat === "eintragen" && n) await A.leistungAnlegen(n.id, { punkte: z[1] % 16 });
  else if (tat === "leistungAendern" && n?.leistungen.length) await A.leistungAendern(n.id, eines(n.leistungen, 1).id, { punkte: z[2] % 16 });
  else if (tat === "leistungLoeschen" && n?.leistungen.length) { const l = eines(n.leistungen, 1); await A.leistungLoeschen(n.id, l.id); return [l.id]; }
  else if (tat === "klausurNeu" && f) await A.fachAendern(f.id, { klausuren: [...kl, { id: "k" + z[1], name: "k" + z[1], datum: tag, ordnerIds: [], stapelIds: [] }] });
  else if (tat === "klausurAendern" && kl.length) { const k = eines(kl, 1); await A.fachAendern(f.id, { klausuren: kl.map((x) => (x === k ? { ...k, datum: tag } : x)) }); }
  else if (tat === "klausurLoeschen" && kl.length) { const k = eines(kl, 1); await A.fachAendern(f.id, { klausuren: kl.filter((x) => x !== k) }); return [k.id, ...Object.keys(k.mit || {})]; }
  else if (tat === "stapel" && f) { const x = await A.stapelAnlegen("S" + z[1]); await A.stapelAendern(x.id, { subjectId: f.id }); }
  else if (tat === "sichern") await db.sicherungAnlegen("probe");
  else if (tat === "kopie") {
    const k = eines(await db.sicherungen(), 0), vorher = alles(s);
    if (!k) return [];
    await A.ausSicherung(await db.kopieAlsSicherung(k.id), true);
    globalThis.zurueck = null;
    const da = new Set(alles(b.lesen()));
    return vorher.filter((x) => !da.has(x));
  }
  return [];
};

const bestand = () => {
  const s = b.lesen();
  return { faecher: s.faecher.map((f) => ({ id: f.id, name: f.name, frueher: f.frueher || [], klausuren: (f.klausuren || []).map((k) => [k.id, k.name, k.datum, Object.keys(k.mit || {})]) })).sort((x, y) => (x.id < y.id ? -1 : 1)),
    stapel: s.stapel.map((x) => [x.id, x.subjectId || null]).sort(),
    noten: s.notenfaecher.map((n) => ({ id: n.id, fach: n.fach, halbjahr: n.halbjahr, subjectId: n.subjectId, endpunkte: n.endpunkte ?? null, leistungen: n.leistungen.map((l) => [l.id, l.punkte]).sort() })).sort((x, y) => (x.id < y.id ? -1 : 1)),
    staende: Object.values(s.zustaende).map((x) => [x.id, x.subjectId]).sort() };
};
const kennungen = (s) => [...s.stapel.map(([id]) => id), ...s.faecher.flatMap((f) => f.klausuren.flatMap(([id, , , mit]) => [id, ...mit])), ...s.noten.flatMap((n) => n.leistungen.map(([id]) => id))];

const TATEN = ["zusammen", "zusammen", "zusammen", "zuruecknehmen", "zuruecknehmen", "fachLoeschen", "punkteLoeschen", "umbenennen", "punkteUmbenennen", "eintragen", "eintragen",
  "leistungAendern", "leistungLoeschen", "klausurNeu", "klausurAendern", "klausurAendern", "klausurLoeschen", "stapel", "sichern", "kopie", "abgleich", "abgleich", "abgleich", "abgleich"];

/** Eine Folge mit fester Saat. → die Schritte, zum Nachstellen; wirft, wenn etwas nicht stimmt. */
export async function folge({ cloud, geraete, saat, laenge = 12, taten = TATEN, spur = null }) {
  let zahl = (saat * 48271 + 11) % 2147483647;
  const wuerfel = (n) => { zahl = (zahl * 48271) % 2147483647; return zahl % n; };
  const wer = geraete.slice(0, 2 + (wuerfel(3) === 0 && geraete.length > 2 ? 1 : 0)), schritte = [];
  cloud.zeilen.clear();
  await Promise.all(wer.map((g, i) => g(async () => { globalThis.zurueck = null; await leeren(wert); }, saat * 3 + i + 1)));
  await wer[0](anfang, ["Inf", "IT", "TI"]);
  const alleAb = async (mal) => { for (let i = 0; i < mal; i++) for (const g of wer) await g.abgleich(); };
  await alleAb(2);
  const da = new Set(kennungen(await wer[0](bestand))), weg = new Set(), von = new Set();
  const merken = async (g) => { for (const id of kennungen(await g(bestand))) da.add(id); };
  try {
    for (let i = 0; i < laenge; i++) {
      const nr = wuerfel(wer.length), tat = taten[wuerfel(taten.length)];
      const w = { tat, z: [wuerfel(1e6), wuerfel(1e6), wuerfel(1e6)], name: NAMEN[wuerfel(NAMEN.length)], tag: 1830000000000 + wuerfel(6) * 86400000 };
      schritte.push(nr + " " + tat);
      if (tat === "abgleich") { await wer[nr].abgleich(); await spur?.(schritte.at(-1), wer); continue; }
      const ging = await wer[nr](tun, w);
      for (const id of ging) weg.add(id);
      /* Von Hand gelöscht und danach nirgends mehr angefasst. */
      if (tat === "leistungLoeschen" || tat === "klausurLoeschen") for (const id of ging) von.add(id);
      if (tat === "kopie" || tat === "leistungAendern" || tat === "klausurAendern") von.clear();
      await merken(wer[nr]);
      await spur?.(schritte.at(-1), wer);
    }
    await alleAb(3);
    await spur?.("Ende", wer);
    const staende = await Promise.all(wer.map((g) => g(bestand)));
    for (const s of staende.slice(1)) assert.deepEqual(s, staende[0], "die Geräte zeigen Verschiedenes");
    const [s] = staende, ids = kennungen(s), leben = new Set(s.faecher.map((f) => f.id));
    assert.deepEqual([...da].filter((id) => !weg.has(id) && !ids.includes(id)), [], "verschwunden, ohne dass es jemand gelöscht hat");
    /* Eine Klausur, die in einer anderen aufging (`mit`), darf daneben noch einmal einzeln stehen. */
    const einzeln = [...s.stapel.map(([id]) => id), ...s.faecher.flatMap((f) => f.klausuren.map(([id]) => id)), ...s.noten.flatMap((n) => n.leistungen.map(([id]) => id))];
    assert.deepEqual(einzeln.filter((id, i) => einzeln.indexOf(id) !== i), [], "doppelt");
    assert.deepEqual(einzeln.filter((id) => von.has(id)), [], "gelöscht und doch wieder da");
    assert.deepEqual([...s.stapel, ...s.staende].filter(([, f]) => f && !leben.has(f)), [], "an einem toten Fach");
    const plaetze = s.noten.map((n) => n.halbjahr + n.fach.toLowerCase());
    assert.equal(new Set(plaetze).size, plaetze.length, "zwei Punktefächer gleichen Namens");
    for (const g of wer) assert.equal(await g(async () => (await db.ausgangLesen()).length), 0, "nichts geht endlos hin und her");
  } catch (e) { e.message = "Saat " + saat + ": " + schritte.join(", ") + "\n" + e.message; throw e; }
}
