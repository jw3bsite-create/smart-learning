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

/** So weit wird beim Holen zurückgegriffen — gegen Zeilen, die gleichzeitig ankamen. */
export const UEBERLAPPUNG = 5 * 60 * 1000;

/**
 * Welche geholten Zeilen hier geschrieben werden: nur, was fehlt oder neuer
 * ist. `vorhanden` bildet Kennung auf `updatedAt` ab.
 */
export function zuUebernehmen(vorhanden, eintraege) {
  return eintraege.filter((e) => {
    const hier = vorhanden.get(e.id);
    return hier === undefined || (hier || 0) < (e.updatedAt || 0);
  });
}

/** Die neue Marke nach dem Holen: der späteste Serverstempel, nie rückwärts. */
export function neueMarke(alt, zeilen) {
  return zeilen.reduce((m, z) => Math.max(m, Number(z.geaendert) || 0), Number(alt) || 0);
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

const leistungsStand = (l) => Number(l?.geaendert ?? l?.zeit ?? 0) || 0;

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

  const entfernt = { ...(aelter.entfernt || {}) };
  for (const [id, t] of Object.entries(neuer.entfernt || {})) entfernt[id] = Math.max(entfernt[id] || 0, t);

  const je = new Map();
  for (const l of [...(aelter.leistungen || []), ...(neuer.leistungen || [])]) {
    if (!l?.id) continue;
    const alt = je.get(l.id);
    if (!alt || leistungsStand(l) >= leistungsStand(alt)) je.set(l.id, l);
  }
  const leistungen = [...je.values()]
    .filter((l) => !(entfernt[l.id] >= leistungsStand(l)))
    .sort((a, b) => (Number(a.zeit) || 0) - (Number(b.zeit) || 0) || String(a.id).localeCompare(String(b.id)));

  const ergebnis = {
    ...neuer,
    leistungen,
    ...(Object.keys(entfernt).length ? { entfernt } : {}),
  };
  if (inhalt(ergebnis) === inhalt(droben)) return { ...ergebnis, updatedAt: droben.updatedAt };
  return {
    ...ergebnis,
    updatedAt: Math.max(jetzt, hier.updatedAt || 0, (droben.updatedAt || 0) + 1),
  };
}

/** Ist nach dem Mischen hier etwas zu schreiben? */
export const notenGeaendert = (hier, gemischt) => !hier || inhalt(hier) !== inhalt(gemischt)
  || (hier.updatedAt || 0) !== (gemischt.updatedAt || 0);
