/*
 * Die Regeln des Abgleichs — ohne Netz und ohne Datenbank, darum prüfbar.
 *
 * Zwei Uhren sind im Spiel, und sie dürfen nicht verwechselt werden:
 *
 *   updatedAt / updated_at   wann etwas geändert wurde, auf dem Gerät.
 *                            Entscheidet, welcher Stand gewinnt.
 *   geaendert                wann eine Zeile beim Server ankam, von ihm
 *                            gestempelt. Entscheidet, was man schon geholt hat.
 *
 * Früher entschied die Geräteuhr beides. Dann holte ein Gerät nie, was ein
 * anderes offline geändert und erst später hochgeladen hatte: Dessen
 * Änderungszeit lag vor dem, was es schon gesehen hatte.
 */

import { VORSATZ } from "./ton.js";
import { gleich, zusammenfuehren, inhaltGleich, hochstempeln } from "./feldzeit.js";
import { klausurenMischen } from "./klausuren.js";
import { STUECKE, fortSeit, spaeteste, standVon, stueckeOrdnen, wiederIn } from "./stuecke.js";
import { ende, fachWohin, verweiseRichten, zuUnrechtTot } from "./fachverweis.js";
import { sortenVon } from "./noten.js";

/** So weit wird beim Holen zurückgegriffen — gegen Zeilen, die gleichzeitig ankamen. */
export const UEBERLAPPUNG = 5 * 60 * 1000;

/** Die neue Marke nach dem Holen: der späteste Serverstempel, nie rückwärts. */
export function neueMarke(alt, zeilen) {
  return zeilen.reduce((m, z) => Math.max(m, Number(z.geaendert) || 0), Number(alt) || 0);
}

/**
 * Die Regel des Abgleichs für jede Ablage: je Feld gewinnt die jüngere
 * Änderung (core/feldzeit.js); Leistungen und Klausuren mischen sich einzeln.
 */
export function mischen(ablage, hier, droben) {
  const z = zusammenfuehren(ablage, hier, droben);
  if (!STUECKE[ablage] || !hier) return z;
  const felder = [...STUECKE[ablage], "heimgekehrt"], n = ablage === "noten" && notenMischen(hier, droben);
  const stuecke = n ? Object.fromEntries(felder.filter((f) => n[f]).map((f) => [f, n[f]]))
    : gleich(z.satz.klausuren, droben.klausuren) ? klausurenMischen(droben, hier) : klausurenMischen(hier, droben);
  let satz = { ...z.satz, ...stuecke };
  const wieDroben = inhaltGleich(satz, droben);
  if (!wieDroben && satz.updatedAt <= (droben.updatedAt || 0))
    satz = hochstempeln(ablage, satz, (droben.updatedAt || 0) + 1);
  /* Sie gehen beim Mischen nicht verloren, also auch nichts aufheben. */
  const ohne = (l) => l.filter((f) => !felder.includes(f));
  return { satz, wieDroben, verworfen: { hier: ohne(z.verworfen.hier), droben: ohne(z.verworfen.droben) } };
}

/**
 * Dasselbe Fach im selben Halbjahr, auf zwei Geräten getrennt angelegt: Aus
 * beiden wird eines. Ziel ist überall die kleinere Kennung, darum einigen sich
 * die Geräte ohne Absprache. Das andere bleibt als Grabstein mit Verweis
 * (`vereintMit`) — trägt ein drittes Gerät dort noch eine Leistung nach, zieht
 * sie beim nächsten Mal um. → zu schreibende Sätze
 */
export function notenVereinen(alle, jetzt = Date.now()) {
  const nachId = new Map(alle.map((n) => [n.id, n]));
  const neu = new Map();
  const jetziger = (id) => neu.get(id) || nachId.get(id);
  const einziehen = (zielId, quelle) => {
    const ziel = jetziger(zielId);
    let mehr = leistungenVereinen(ziel, quelle);
    /* Eine Änderung an den Sorten des neuen Fachs kann die Liste von vor dem Zusammenlegen mitgebracht haben. */
    const sorten = mehr?.sorten || sortenVon(ziel), da = new Set(sorten.map((s) => s.id));
    const fehlt = sortenVon(quelle).flatMap((s) => [s, { ...s, id: s.id + "-" + quelle.id }])
      .filter((s) => !da.has(s.id) && (mehr?.leistungen || ziel.leistungen || []).some((l) => l.sorte === s.id));
    if (fehlt.length) mehr = { ...mehr, sorten: [...sorten, ...fehlt] };
    const punkte = ziel.endpunkte ?? quelle.endpunkte ?? null;
    if (mehr || punkte !== (ziel.endpunkte ?? null)) neu.set(zielId, { ...ziel, updatedAt: jetzt,
      ...(punkte === null ? {} : { endpunkte: punkte }), ...mehr });
  };
  for (const n of alle) {
    /* Das Ziel kann seither selbst in einem anderen aufgegangen sein. */
    const ziel = n.vereintMit && ende({ ...n, deleted: true }, jetziger);
    if (!ziel || ziel.id === n.id || (ziel.deleted && !zuUnrechtTot(ziel, n.id))) continue;
    if (ziel.deleted) neu.set(ziel.id, { ...ziel, deleted: false, geloeschtMit: undefined, updatedAt: jetzt });
    einziehen(ziel.id, n);
    /* Anderswo noch bearbeitet, lebte es wieder auf. Es bleibt zusammengelegt. */
    if (!n.deleted) neu.set(n.id, { ...n, deleted: true, endpunkte: null, updatedAt: jetzt });
  }
  const gruppen = new Map();
  for (const { id } of alle) {
    const n = jetziger(id);
    if (n.deleted || !String(n.fach || "").trim()) continue;
    const s = n.halbjahr + "|" + String(n.fach).trim().toLowerCase();
    gruppen.set(s, [...(gruppen.get(s) || []), n]);
  }
  for (const gruppe of gruppen.values()) {
    if (gruppe.length < 2) continue;
    const [ziel, ...rest] = gruppe.sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const q of rest) {
      einziehen(ziel.id, q);
      neu.set(q.id, { ...q, deleted: true, vereintMit: ziel.id, updatedAt: jetzt });
    }
  }
  for (const n of stueckeOrdnen(alle.map((x) => jetziger(x.id)), "noten", jetzt)) neu.set(n.id, n);
  return [...neu.values()];
}

/**
 * Was aus `quelle` in `ziel` noch fehlt oder dort jünger ist, dazu, was in
 * `quelle` seither gelöscht wurde. → { leistungen, sorten?, entfernt? } oder null
 * Gleich heißende Sorten werden eine; `alles` bringt auch unbenutzte mit und
 * holt zurück, was in einem der beiden schon einmal entfernt war.
 */
export function leistungenVereinen(ziel, quelle, { alles = false, jetzt = 0 } = {}) {
  const dort = new Map((ziel.leistungen || []).map((l) => [l.id, alles ? wiederIn({ entfernt: quelle.entfernt }, "entfernt", l, jetzt) : l]));
  const weg = Object.fromEntries([...dort.values()].filter((l) => quelle.entfernt?.[l.id] >= standVon(l)).map((l) => [l.id, quelle.entfernt[l.id]]));
  const kommt = (quelle.leistungen || []).filter((l) => l?.id && (alles || !(ziel.entfernt?.[l.id] >= standVon(l)))
    && (!dort.has(l.id) || standVon(l) > standVon(dort.get(l.id))));
  if (!alles && !kommt.length && !Object.keys(weg).length) return null;
  const sorten = sortenVon(ziel).map((s) => ({ ...s })), wohin = new Map(), vorher = sorten.length;
  for (const s of sortenVon(quelle)) {
    if (!alles && !kommt.some((l) => l.sorte === s.id)) continue;
    const da = gleicheSorte(sorten, s);
    const id = da ? da.id : sorten.some((x) => x.id === s.id) ? s.id + "-" + quelle.id : s.id;
    if (!sorten.some((x) => x.id === id)) sorten.push({ ...s, id });
    wohin.set(s.id, id);
  }
  for (const l of kommt) dort.set(l.id, { ...wiederIn(ziel, "entfernt", l, jetzt), ...(l.sorte ? { sorte: wohin.get(l.sorte) || l.sorte } : {}) });
  return { leistungen: [...dort.values()].filter((l) => !weg[l.id]).sort((a, b) => (Number(a.zeit) || 0) - (Number(b.zeit) || 0) || (a.id < b.id ? -1 : 1)),
    ...(Object.keys(weg).length ? { entfernt: { ...ziel.entfernt, ...weg } } : {}), ...(alles || sorten.length > vorher ? { sorten } : {}) };
}
const sortenName = (s) => s.art + "|" + String(s.name || "").trim().toLowerCase();
/** Die Sorte, die in `sorten` dieselbe ist: gleicher Name, bei Namenlosen gleiche Kennung. */
export const gleicheSorte = (sorten, s) => sorten.find((x) => sortenName(x) === sortenName(s) && (String(s.name || "").trim() || x.id === s.id)) || null;

/**
 * Waisen auffangen: Auf einem Gerät wird ein Stapel gelöscht, auf dem anderen
 * kommt ohne Netz eine Karte hinein. Beides für sich ist richtig, zusammen
 * ergab es eine Karte ohne Stapel, die nirgends mehr zu sehen war. Jetzt lebt
 * der Stapel mit dieser Karte wieder auf. Zeigt ein Stapel oder Ordner auf
 * etwas Gelöschtes, steht er danach frei. Ging sein Fach in einem anderen auf
 * (fachverweis.js), zieht er dorthin mit.
 *
 * `betroffen(id)`: Nur wovon gerade etwas ankam, wird angesehen.
 */
export function waisenAuffangen({ folders, sets, cards, subjects }, betroffen = () => true, jetzt = Date.now()) {
  const stapel = new Map(sets.map((s) => [s.id, s]));
  const totJe = (liste) => new Set(liste.filter((x) => x.deleted).map((x) => x.id));
  const gerichtet = verweiseRichten(subjects, jetzt), jetzige = new Map([...subjects, ...gerichtet].map((f) => [f.id, f]));
  const ordnerTot = totJe(folders), faecherTot = totJe([...jetzige.values()]), wohin = fachWohin([...jetzige.values()]);
  const neu = { folders: [], sets: [], cards: [], subjects: gerichtet };
  const zurueck = new Set();
  for (const k of cards) {
    const s = stapel.get(k.setId);
    if (k.deleted || !s?.deleted || !(betroffen(k.id) || betroffen(s.id))) continue;
    zurueck.add(s.id);
  }
  for (const s of sets) {
    if (s.deleted && !zurueck.has(s.id)) continue;
    if (!zurueck.has(s.id) && !betroffen(s.id) && !betroffen(s.folderId) && !betroffen(s.subjectId) && !wohin.has(s.subjectId)) continue;
    const frei = {};
    if (s.folderId && ordnerTot.has(s.folderId)) frei.folderId = null;
    if (s.subjectId && (faecherTot.has(s.subjectId) || wohin.has(s.subjectId))) frei.subjectId = wohin.get(s.subjectId) || null;
    if (zurueck.has(s.id)) { frei.deleted = false; frei.geloescht = undefined; }
    if (Object.keys(frei).length) neu.sets.push({ ...s, ...frei, updatedAt: jetzt });
  }
  for (const o of folders) {
    if (o.deleted || !(betroffen(o.id) || betroffen(o.parentId) || betroffen(o.subjectId) || wohin.has(o.subjectId))) continue;
    const frei = {};
    if (o.parentId && ordnerTot.has(o.parentId)) frei.parentId = null;
    if (o.subjectId && (faecherTot.has(o.subjectId) || wohin.has(o.subjectId))) frei.subjectId = wohin.get(o.subjectId) || null;
    if (Object.keys(frei).length) neu.folders.push({ ...o, ...frei, updatedAt: jetzt });
  }
  return neu;
}

/* ------------------------------- Medien -------------------------------- */

/*
 * Bilder haben eine Kennung je Datei und ändern sich nie: fehlt eins, wird
 * es übertragen, sonst nichts.
 *
 * Aufnahmen dagegen hängen an Karte und Seite und lassen sich neu einsprechen
 * oder löschen — die Kennung bleibt dieselbe. Darum trägt der Dateiname in
 * der Wolke den Stand mit: `ton_<karte>_<seite>@<updatedAt>`. Der jüngere
 * gewinnt, wie bei allem anderen; eine gelöschte Aufnahme ist ein Grabstein
 * und löscht die Datei droben, solange diese nicht jünger ist.
 */

export const istTonKennung = (id) => String(id || "").startsWith(VORSATZ);

/** Der Dateiname in der Wolke. */
export function drobenName(id, updatedAt) {
  return istTonKennung(id) ? id + "@" + (Number(updatedAt) || 0) : id;
}

/** Aus einem Dateinamen Kennung und Stand. */
export function drobenLesen(name) {
  const text = String(name || "");
  const at = text.lastIndexOf("@");
  if (istTonKennung(text) && at > 0)
    return { id: text.slice(0, at), stand: Number(text.slice(at + 1)) || 0, name: text };
  return { id: text, stand: 0, name: text };
}

/**
 * Was mit den Medien zu tun ist.
 *
 * `lokal`      Einträge der Ablage `media`: { id, updatedAt, deleted, blob }
 * `droben`     Dateinamen im Speicher der Wolke
 * `gebraucht`  Kennungen, die hier gebraucht werden (Bilder von Karten und
 *              Entwürfen, Aufnahmen vorhandener Karten)
 *
 * → { hoch: [{id, name}], runter: [{id, name, stand}], weg: [name] }
 */
export function medienPlan({ lokal, droben, gebraucht }) {
  const hier = new Map((lokal || []).map((m) => [m.id, m]));
  // Je Kennung nur der jüngste Stand droben; ältere Fassungen räumt `weg` fort.
  const oben = new Map();
  const weg = [];
  for (const d of (droben || []).map(drobenLesen)) {
    const bisher = oben.get(d.id);
    if (!bisher) { oben.set(d.id, d); continue; }
    if (d.stand > bisher.stand) { weg.push(bisher.name); oben.set(d.id, d); } else weg.push(d.name);
  }

  const hoch = [], runter = [];
  for (const m of hier.values()) {
    if (!gebraucht.has(m.id)) continue;
    const o = oben.get(m.id);
    if (m.deleted) {
      // Gelöscht und droben nicht jünger: droben auch weg.
      if (o && istTonKennung(m.id) && (m.updatedAt || 0) >= o.stand) { weg.push(o.name); oben.delete(m.id); }
      continue;
    }
    if (!m.blob) continue;
    if (!o) hoch.push({ id: m.id, name: drobenName(m.id, m.updatedAt) });
    else if (istTonKennung(m.id) && (m.updatedAt || 0) > o.stand) {
      hoch.push({ id: m.id, name: drobenName(m.id, m.updatedAt) });
      weg.push(o.name);
    }
  }
  for (const o of oben.values()) {
    if (!gebraucht.has(o.id)) continue;
    const m = hier.get(o.id);
    if (!m) runter.push({ id: o.id, name: o.name, stand: o.stand });
    else if (istTonKennung(o.id) && o.stand > (m.updatedAt || 0))
      runter.push({ id: o.id, name: o.name, stand: o.stand });
  }
  return { hoch, runter, weg: [...new Set(weg)] };
}

/* -------------------------------- Noten -------------------------------- */

/*
 * Noten zusammenführen statt überschreiben (3.12.2026, Nutzer: am Handy
 * eingetragene Noten kamen am PC nicht an).
 *
 * Ein Fach eines Halbjahres ist **ein** Datensatz mit allen Leistungen darin.
 * Nach der allgemeinen Regel gewinnt der jüngere Datensatz als Ganzes — trug
 * man am Handy eine Note ein und änderte am PC danach irgendetwas am selben
 * Fach (oder schickte das Handy seine Änderung erst später, weil iOS die App
 * beim Schließen sofort anhält), war die Note vom Handy weg.
 *
 * Darum hier je Leistung: Jede trägt `geaendert` (fehlt es, gilt `zeit`),
 * gelöschte stehen mit Zeit in `entfernt` am Fach. Von beiden Seiten wird
 * vereinigt; dieselbe Leistung nimmt den jüngeren Stand, eine entfernte
 * bleibt weg, solange sie danach nicht wieder geändert wurde. Die übrigen
 * Felder (Gewichte, Sorten, Zeugnispunkte …) kommen vom jüngeren Datensatz.
 */

/** Schlüssel sortiert — damit gleicher Inhalt gleichen Text ergibt. */
function geordnet(wert) {
  if (Array.isArray(wert)) return wert.map(geordnet);
  if (wert && typeof wert === "object")
    return Object.fromEntries(Object.keys(wert).sort().map((k) => [k, geordnet(wert[k])]));
  return wert;
}
const inhalt = (rec) => {
  if (!rec) return "";
  const rest = { ...rec };
  delete rest.updatedAt;
  return JSON.stringify(geordnet(rest));
};

/**
 * Führt den Stand hier und den geholten zusammen. `jetzt` stempelt das
 * Ergebnis, wenn es vom geholten abweicht — so geht es beim Schicken hinaus
 * und gewinnt droben. → der Datensatz, der hier gespeichert wird.
 */
export function notenMischen(hier, droben, jetzt = Date.now()) {
  if (!hier) return droben;
  if (!droben) return hier;
  const neuer = (droben.updatedAt || 0) >= (hier.updatedAt || 0) ? droben : hier;
  const aelter = neuer === droben ? hier : droben;

  const fort = { entfernt: spaeteste(aelter.entfernt, neuer.entfernt), heimgekehrt: spaeteste(aelter.heimgekehrt, neuer.heimgekehrt) };

  const je = new Map();
  for (const l of [...(aelter.leistungen || []), ...(neuer.leistungen || [])]) {
    if (!l?.id) continue;
    const alt = je.get(l.id);
    if (!alt || standVon(l) >= standVon(alt)) je.set(l.id, l);
  }
  const leistungen = [...je.values()]
    .filter((l) => fortSeit(fort, "entfernt", l.id) < standVon(l))
    .sort((a, b) => (Number(a.zeit) || 0) - (Number(b.zeit) || 0) || String(a.id).localeCompare(String(b.id)));

  const ergebnis = {
    ...neuer,
    leistungen,
    ...Object.fromEntries(Object.entries(fort).filter(([, w]) => Object.keys(w).length)),
  };
  if (inhalt(ergebnis) === inhalt(droben)) return { ...ergebnis, updatedAt: droben.updatedAt };
  return {
    ...ergebnis,
    updatedAt: Math.max(jetzt, hier.updatedAt || 0, (droben.updatedAt || 0) + 1),
  };
}
