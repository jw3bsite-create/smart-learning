/*
 * Bildmasken (3.12.2026, Wunsch des Nutzers: „Bildmasken statt Pinsel").
 *
 * Der Pinsel (Verpixeln) machte die Lösung in einem abfotografierten
 * Arbeitsblatt unkenntlich — als neues Bild, die Lösung war danach weg.
 * Masken sind Rechtecke **über** dem Bild, als Daten an der Karte: Beim
 * Fragen decken sie zu, beim Aufdecken im Abrufen heben sie sich und
 * zeigen, was darunter steht. Aus dem Foto mit Lösung wird so eine Karte,
 * die erst abfragt und dann die Lösung im Bild selbst zeigt.
 *
 * Form an der Karte: `masken: { <bildKennung>: [{ id, x, y, b, h }] }`,
 * alle Maße als Anteile des Bildes (0–1), damit sie auf jeder Größe passen.
 * Geschlüsselt nach Bild, nicht nach Seite: Das Vertauschen der Seiten und
 * das Kopieren der Karte nehmen die Masken dann von selbst mit. Ein neues
 * Bild an einer Seite nimmt die Masken des alten weg (`maskenOhneBild`).
 *
 * Kein neues Schema: Fehlt das Feld, hat die Karte keine Masken.
 */

/** Kleiner als das (Anteil der Bildseite) ist ein Tipper, keine Maske. */
export const KLEINSTE = 0.015;

const klemme = (x) => Math.min(1, Math.max(0, x));
const runde = (x) => Math.round(x * 10000) / 10000;

let zaehler = 0;
function neueId() {
  zaehler += 1;
  return "m" + Date.now().toString(36) + zaehler.toString(36);
}

/** Ein Rechteck aus zwei Punkten (Anteile), geklemmt; null, wenn zu klein. */
export function rechteckAusZug(a, b, id = neueId()) {
  const x1 = klemme(Math.min(a.x, b.x)), x2 = klemme(Math.max(a.x, b.x));
  const y1 = klemme(Math.min(a.y, b.y)), y2 = klemme(Math.max(a.y, b.y));
  if (x2 - x1 < KLEINSTE || y2 - y1 < KLEINSTE) return null;
  return { id, x: runde(x1), y: runde(y1), b: runde(x2 - x1), h: runde(y2 - y1) };
}

/** Eine Maske verschieben, ohne dass sie das Bild verlässt. */
export function verschieben(maske, dx, dy) {
  return {
    ...maske,
    x: runde(Math.min(1 - maske.b, Math.max(0, maske.x + dx))),
    y: runde(Math.min(1 - maske.h, Math.max(0, maske.y + dy))),
  };
}

/** Liegt der Punkt in der Maske? Die oberste (letzte) gewinnt. */
export function maskeBei(masken, p) {
  for (let i = (masken || []).length - 1; i >= 0; i--) {
    const m = masken[i];
    if (p.x >= m.x && p.x <= m.x + m.b && p.y >= m.y && p.y <= m.y + m.h) return m;
  }
  return null;
}

/** Nur gültige Masken; alles andere fällt still heraus. */
export function bereinigen(liste) {
  return (Array.isArray(liste) ? liste : [])
    .filter((m) => m && [m.x, m.y, m.b, m.h].every((v) => typeof v === "number" && Number.isFinite(v)))
    .filter((m) => m.b >= KLEINSTE && m.h >= KLEINSTE)
    .map((m) => ({ id: String(m.id || neueId()), x: klemme(m.x), y: klemme(m.y),
      b: Math.min(m.b, 1 - klemme(m.x)), h: Math.min(m.h, 1 - klemme(m.y)) }));
}

/** Die Masken eines Bildes an einer Karte. */
export function maskenFuer(karte, kennung) {
  if (!karte || !kennung || !karte.masken) return [];
  return bereinigen(karte.masken[kennung]);
}

/** Die Änderung an der Karte, wenn die Masken eines Bildes neu gesetzt werden. */
export function maskenSetzen(karte, kennung, liste) {
  const alle = { ...(karte?.masken || {}) };
  const sauber = bereinigen(liste);
  if (sauber.length) alle[kennung] = sauber; else delete alle[kennung];
  return { masken: Object.keys(alle).length ? alle : null };
}

/** Die Änderung, wenn ein Bild die Karte verlässt; null, wenn nichts zu tun ist. */
export function maskenOhneBild(karte, kennung) {
  if (!kennung || !karte?.masken?.[kennung]) return null;
  return maskenSetzen(karte, kennung, []);
}

/*
 * Bild → Masken über alle Karten, für die Anzeige. Ein Bild, das mehrere
 * Karten teilen (Kopien), nimmt die Masken der ersten Karte, die welche hat.
 * Zwischengespeichert je Kartenliste — die ändert sich nur mit den Daten.
 */
const LEER = new Map();
const zwischen = new WeakMap();

export function maskenVerzeichnis(karten) {
  if (!Array.isArray(karten)) return LEER;
  if (zwischen.has(karten)) return zwischen.get(karten);
  const v = new Map();
  for (const k of karten) {
    if (!k || k.deleted || !k.masken) continue;
    for (const [bild, liste] of Object.entries(k.masken)) {
      if (v.has(bild)) continue;
      const sauber = bereinigen(liste);
      if (sauber.length) v.set(bild, sauber);
    }
  }
  zwischen.set(karten, v);
  return v;
}

/*
 * Welches Bild die Lösungsseite zeigt (8.12.2026, Wunsch des Nutzers): ihr
 * eigenes, sonst das Fragebild noch einmal offen, wenn es Masken trägt —
 * dann steht die Lösung ja darunter. Ohne Masken nichts: Das Fragebild
 * ein zweites Mal zu zeigen, sagte nichts Neues.
 */
export function loesungsBild(seiten, verzeichnis) {
  if (!seiten) return null;
  if (seiten.antwortBild) return seiten.antwortBild;
  const f = seiten.frageBild;
  return f && verzeichnis?.get(f)?.length ? f : null;
}

/*
 * Antworten über den Masken (7.12.2026, Wunsch des Nutzers): Im Abrufen
 * steht über jeder Maske ein Feld. Das Getippte zählt als Eingabe der
 * Antwort — zusammengefasst in Reihenfolge der Masken, nummeriert, sobald
 * es mehrere sind. Bewertet wird weiter vom Menschen (Regel 1).
 */
export function maskenAntwort(liste, werte = {}) {
  const teile = (liste || []).map((m, i) => [i + 1, (werte[m.id] || "").trim()]);
  const gefuellt = teile.filter(([, t]) => t);
  if (!gefuellt.length) return "";
  if (teile.length === 1) return gefuellt[0][1];
  return gefuellt.map(([n, t]) => n + ": " + t).join(" · ");
}

/**
 * Diagramm beschriften (16.12.2026, Quizlet-Funktion aus der Liste des
 * Nutzers): ein Bild, Rechtecke über den Beschriftungen, je Rechteck ein
 * Begriff → je Begriff eine Karte. Alle Karten tragen dasselbe Bild mit
 * allen Masken (also verdeckt jede Karte alle Beschriftungen); gefragt wird
 * nach der Nummer, die `Bild` auf jede Maske schreibt. Darum werden die
 * Masken vorher in Lesereihenfolge gebracht (Zeile für Zeile, links nach
 * rechts), damit die Nummern dem Blick folgen. Leere Begriffe fallen weg,
 * ihre Maske bleibt (sie verdeckt weiter etwas).
 */
export function lesereihenfolge(masken, zeilenToleranz = 0.04) {
  return [...masken].sort((a, b) => {
    const ma = a.y + a.h / 2, mb = b.y + b.h / 2;
    if (Math.abs(ma - mb) > zeilenToleranz) return ma - mb;
    return a.x - b.x;
  });
}

export function diagrammKarten(kennung, masken, begriffe = {}) {
  const liste = lesereihenfolge(bereinigen(masken));
  return liste.map((m, i) => ({ m, i, begriff: String(begriffe[m.id] || "").trim() }))
    .filter((x) => x.begriff)
    .map(({ m, i, begriff }) => ({
      term: "Was steht bei " + (i + 1) + "?",
      definition: begriff,
      termImage: kennung,
      masken: { [kennung]: liste },
      diagramm: { maske: m.id, nummer: i + 1 },
    }));
}
