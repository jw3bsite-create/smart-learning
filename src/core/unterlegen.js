/*
 * Unterlegene Fassungen in Worten. Ändern zwei Geräte dasselbe Feld, gewinnt
 * die jüngere Änderung; die andere liegt neunzig Tage in `ueberholt` (db.js).
 * Gezeigt wird nur, was jemand geschrieben hat — Reihenfolge, Farben und
 * andere Verwaltung nicht.
 */

const ART = {
  cards: "Karte", sets: "Stapel", folders: "Ordner", subjects: "Fach",
  drafts: "Entwurf", explanations: "Erklärung", exams: "Prüfung", noten: "Punkte",
};
const FELD = {
  term: "Frage", definition: "Antwort", hinweis: "Hinweis", beispiel: "Beispiel", pflicht: "Pflichtbegriffe",
  titel: "Name", title: "Name", name: "Name", beschreibung: "Beschreibung", description: "Beschreibung",
  text: "Text", thema: "Thema", rueckseite: "Antwort", frage: "Frage",
};
const kurz = (w) => { const t = String(w ?? "").replace(/\s+/g, " ").trim(); return t.length > 160 ? t.slice(0, 157) + " …" : t; };

/** Die lesbaren Einträge, jüngste zuerst: { id, zeit, art, name, felder: [{ feld, name, wert }] }. */
export function unterlegenesInWorten(liste) {
  return [...(liste || [])].sort((a, b) => (b.zeit || 0) - (a.zeit || 0)).flatMap((u) => {
    const felder = (u.felder || []).filter((f) => FELD[f] && typeof u.satz?.[f] === "string" && u.satz[f].trim())
      .map((f) => ({ feld: f, name: FELD[f], wert: kurz(u.satz[f]) }));
    if (!felder.length || !ART[u.ablage]) return [];
    const s = u.satz;
    return [{ id: u.id, zeit: u.zeit, art: ART[u.ablage], felder, name: kurz(s.title || s.titel || s.name || s.term || s.thema || ART[u.ablage]) }];
  });
}
