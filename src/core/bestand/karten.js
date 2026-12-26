/*
 * Karten und Abschnitte eines Stapels: anlegen, ändern, verschieben, ordnen.
 */

import * as model from "../model.js";
import * as gliedern from "../abschnitte.js";
import { kopienVon } from "../auswahl.js";
import { freigeben } from "../fsrs.js";
import { gleich } from "../feldzeit.js";
import { ersetzeIn, muster, verzeichnis } from "./muster.js";

/** Felder, deren Änderung eine Karte „überarbeitet" — sie gibt sie frei. */
const INHALT = ["term", "definition", "schritte", "art", "termImage", "defImage"];

export function karten(kern) {
  const { lesen, setze, schreibe, melde, jetzt, stapelAendern } = kern;
  const { naechste, zustaendeMit, toeneMitnehmen, toeneTauschen } = muster(kern);

  /* ------------------------------ Karten ------------------------------ */

  /* `abschnitt`: die neue Karte kommt ans Ende dieses Abschnitts. */
  async function karteAnlegen(setId, term = "", definition = "", abschnitt = null) {
    const k = { ...model.neueKarte(setId, term, definition, naechste(setId)),
      ...(abschnitt ? { abschnitt } : {}) };
    setze({ karten: [...lesen().karten, k] });
    await schreibe({ cards: [k] });
    if (abschnitt) await nachAnzeigeOrdnen(setId);
    melde();
    return k;
  }

  /**
   * Eine leere Karte mitten im Stapel, vor dem Eintrag `index` der Liste im
   * Editor (core/abschnitte.js). `angelegt(karte)` läuft sofort, noch vor dem
   * Schreiben — so kann das Feld im selben Tipp den Zeiger bekommen (am
   * iPhone geht sonst die Tastatur nicht auf).
   */
  async function karteEinfuegen(setId, index, angelegt = null) {
    const s = lesen().stapel.find((x) => x.id === setId);
    if (!s) return null;
    const liste = gliedern.gliederung(
      lesen().karten.filter((k) => k.setId === setId && !k.deleted), s.abschnitte || []);
    const { abschnitt, order } = gliedern.einfuegeStelle(liste, index);
    const k = { ...model.neueKarte(setId, "", "", order ?? naechste(setId)),
      ...(abschnitt ? { abschnitt } : {}) };
    setze({ karten: [...lesen().karten, k] });
    /* Kein Platz mehr zwischen den Nachbarn: dann doch alles neu zählen. */
    const folge = order === null ? gliedern.folgeVon(liste) : null;
    folge?.splice(index, 0, k.id);
    const geschrieben = schreibe({ cards: [k] });
    angelegt?.(k);
    await geschrieben;
    if (folge) await kartenGliedern(setId, folge);
    melde();
    return k;
  }

  /** `woher` gesetzt: Die Karten warten, bis sie durchgesehen sind (core/neuekarten.js). */
  async function kartenAnlegenViele(setId, paare, { woher = null } = {}) {
    const start = naechste(setId);
    const wartet = woher === null ? null : { seit: jetzt(), woher };
    const neue = paare.map((p, i) => {
      /* Jeder Einleseweg kommt hier vorbei (Text, Quizlet, Datei, Stapeldatei,
         Sprachmodell): {{…}} auf der Vorderseite heißt Lückentext. */
      const art = model.artBeimEinlesen(p.art, p.term);
      const definition = art === "cloze" && model.nurLueckenLoesungen(p.term, p.definition)
        ? "" : p.definition || "";
      return {
      ...model.neueKarte(setId, p.term || "", definition, start + i),
      termImage: p.termImage || null, defImage: p.defImage || null, hint: p.hint || "",
      // Lückentext, Rechenweg samt Schritten, Aufgabe.
      ...(art !== "frei" ? { art } : {}),
      ...(Array.isArray(p.schritte) ? { schritte: p.schritte } : {}),
      ...(p.starred ? { starred: true } : {}),
      ...(p.created_by ? { created_by: p.created_by } : {}),
      ...(p.abschnitt ? { abschnitt: p.abschnitt } : {}),
      ...(p.pflicht ? { pflicht: p.pflicht } : {}),
      ...(p.operator ? { operator: p.operator } : {}),
      ...(p.minuten ? { minuten: p.minuten } : {}),
      ...(p.masken ? { masken: p.masken } : {}),
      ...(p.diagramm ? { diagramm: p.diagramm } : {}),
      ...(wartet ? { wartet } : {}),
      };
    });
    setze({ karten: [...lesen().karten, ...neue] });
    await schreibe({ cards: neue });
    melde();
    return neue;
  }

  /**
   * Ändert eine Karte. Wird dabei ihr Inhalt überarbeitet, sind ihre
   * gesperrten Richtungen wieder frei — genau dafür ist die Sperre da: Die
   * Karte war zu groß, jetzt ist sie es vielleicht nicht mehr.
   */
  async function karteAendern(kennung, aenderung) {
    const alt = lesen().karten.find((k) => k.id === kennung);
    if (!alt) return;
    const zeit = jetzt();
    const neu = { ...alt, ...aenderung, updatedAt: zeit };
    const ueberarbeitet = INHALT.some((f) => f in aenderung && !gleich(aenderung[f], alt[f]));
    const frei = ueberarbeitet
      ? Object.values(lesen().zustaende)
        .filter((z) => z.cardId === kennung && z.gesperrt).map((z) => freigeben(z, zeit))
      : [];
    setze({
      karten: ersetzeIn(lesen().karten, [neu]),
      ...(frei.length ? { zustaende: { ...lesen().zustaende, ...verzeichnis(frei) } } : {}),
    });
    await schreibe({ cards: [neu], cardstates: frei });
    melde();
  }

  /** Mehrere Karten in einem Zug ändern, `aenderung` als Felder oder als Funktion der Karte; nur für Felder neben dem Inhalt. */
  async function kartenAendernViele(kennungen, aenderung) {
    const menge = new Set(kennungen);
    const zeit = jetzt();
    const neu = lesen().karten.filter((k) => menge.has(k.id)).map((k) => ({ ...k, ...(typeof aenderung === "function" ? aenderung(k) : aenderung), updatedAt: zeit }));
    if (!neu.length) return 0;
    setze({ karten: ersetzeIn(lesen().karten, neu) });
    await schreibe({ cards: neu });
    melde();
    return neu.length;
  }

  async function karteLoeschen(kennung) {
    const alt = lesen().karten.find((k) => k.id === kennung);
    if (!alt) return;
    setze({ karten: lesen().karten.filter((k) => k.id !== kennung) });
    await schreibe({ cards: [{ ...alt, deleted: true, geloescht: undefined, updatedAt: jetzt() }] });
    melde();
  }

  /** Kopien in einen Stapel — derselbe fuers Duplizieren. Lernstand neu. */
  async function kartenKopieren(kennungen, zielSetId) {
    const menge = new Set(kennungen);
    const vorlagen = lesen().karten.filter((k) => menge.has(k.id))
      .sort((a, b) => (a.setId === b.setId ? a.order - b.order : a.setId.localeCompare(b.setId)));
    if (!vorlagen.length) return [];
    const neue = kopienVon(vorlagen, zielSetId, {
      start: naechste(zielSetId), neueId: () => model.id("k"), jetzt: jetzt(),
    });
    setze({ karten: [...lesen().karten, ...neue] });
    await schreibe({ cards: neue });
    await toeneMitnehmen(vorlagen.map((v, i) => ({ alt: v.id, neu: neue[i].id })));
    melde();
    return neue;
  }

  /** Karten wechseln den Stapel. Sie bleiben dieselben, samt Lernstand. */
  async function kartenVerschieben(kennungen, zielSetId) {
    const ziel = lesen().stapel.find((s) => s.id === zielSetId);
    if (!ziel) return 0;
    const menge = new Set(kennungen);
    let stelle = naechste(zielSetId);
    const zeit = jetzt();
    const bewegt = lesen().karten
      .filter((k) => menge.has(k.id) && k.setId !== zielSetId)
      .sort((a, b) => a.order - b.order)
      .map((k) => ({ ...k, setId: zielSetId, order: stelle++, updatedAt: zeit }));
    if (!bewegt.length) return 0;
    const ids = new Set(bewegt.map((k) => k.id));
    const nach = zustaendeMit((z) => ids.has(z.cardId),
      { setId: zielSetId, subjectId: ziel.subjectId || null }, zeit);
    setze({
      karten: ersetzeIn(lesen().karten, bewegt),
      zustaende: { ...lesen().zustaende, ...verzeichnis(nach) },
    });
    await schreibe({ cards: bewegt, cardstates: nach });
    melde();
    return bewegt.length;
  }

  /**
   * Stapel zusammenführen (16.12.2026): Die Karten der Quellen ziehen in den
   * Ziel­stapel um, mit Kennung und Lernstand (Regel 36); jede Quelle wird ein
   * Abschnitt. Die leeren Quellen gehen in den Papierkorb. Ein Zug.
   */
  async function stapelZusammenfuehren(zielSetId, quellIds) {
    const ziel = lesen().stapel.find((s) => s.id === zielSetId);
    if (!ziel) return 0;
    const quellen = quellIds.map((id) => lesen().stapel.find((s) => s.id === id))
      .filter((q) => q && q.id !== zielSetId && !q.deleted);
    if (!quellen.length) return 0;
    const zeit = jetzt();
    const plan = gliedern.zusammenfuehrenPlan(ziel, quellen, lesen().karten, () => model.id("a"));
    const nach = new Map(plan.aenderungen.map((a) => [a.id, a]));
    const bewegt = lesen().karten.filter((k) => nach.has(k.id))
      .map((k) => ({ ...k, ...nach.get(k.id), updatedAt: zeit }));
    const zustaende = zustaendeMit((z) => nach.has(z.cardId),
      { setId: zielSetId, subjectId: ziel.subjectId || null }, zeit);
    const neuesZiel = { ...ziel, abschnitte: plan.abschnitte, updatedAt: zeit };
    const quellIdsWeg = new Set(quellen.map((q) => q.id));
    const graeber = quellen.map((q) => ({ ...q, deleted: true, updatedAt: zeit }));
    setze({
      karten: ersetzeIn(lesen().karten, bewegt),
      zustaende: { ...lesen().zustaende, ...verzeichnis(zustaende) },
      stapel: lesen().stapel.filter((s) => !quellIdsWeg.has(s.id))
        .map((s) => (s.id === zielSetId ? neuesZiel : s)),
    });
    await schreibe({ cards: bewegt, cardstates: zustaende, sets: [neuesZiel, ...graeber] });
    melde();
    return bewegt.length;
  }

  /** Mehrere Karten in den Papierkorb — als Grabsteine, wie eine einzelne. */
  async function kartenLoeschenViele(kennungen) {
    const menge = new Set(kennungen);
    const zeit = jetzt();
    const weg = lesen().karten.filter((k) => menge.has(k.id))
      .map((k) => ({ ...k, deleted: true, updatedAt: zeit }));
    if (!weg.length) return 0;
    setze({ karten: lesen().karten.filter((k) => !menge.has(k.id)) });
    await schreibe({ cards: weg });
    melde();
    return weg.length;
  }

  /** Neue Reihenfolge festlegen (Liste von Kartenkennungen). */
  /* ------------------------------ Abschnitte ----------------------------- */

  /*
   * Reihenfolge und Abschnitt aus der angezeigten Liste übernehmen (nach dem
   * Ziehen). `folge` enthält Karten und Abschnitte, siehe core/abschnitte.js.
   * Alles in einem Schreibvorgang: Eine halb übernommene Umsortierung stünde
   * sonst nach einem Neuladen anders da als zuvor.
   */
  async function kartenGliedern(setId, folge) {
    const { reihenfolge, abschnittVon, abschnitte: abschnittFolge } = gliedern.ausFolge(folge);
    const rang = new Map(reihenfolge.map((k, i) => [k, i]));
    const zeit = jetzt();
    /* Wurde eine Überschrift über eine andere gezogen, ändert sich auch die
       Reihenfolge der Abschnitte am Stapel. */
    const s = lesen().stapel.find((x) => x.id === setId);
    if (s?.abschnitte?.length) {
      const neu = gliedern.abschnitteOrdnen(s.abschnitte, abschnittFolge);
      if (neu.some((a, i) => a.id !== s.abschnitte[i].id)) {
        const stapelNeu = { ...s, abschnitte: neu, updatedAt: zeit };
        setze({ stapel: ersetzeIn(lesen().stapel, [stapelNeu]) });
        await schreibe({ sets: [stapelNeu] });
      }
    }
    const geaendert = lesen().karten
      .filter((k) => k.setId === setId && rang.has(k.id)
        && (k.order !== rang.get(k.id) || (k.abschnitt || null) !== abschnittVon.get(k.id)))
      .map((k) => ({ ...k, order: rang.get(k.id), abschnitt: abschnittVon.get(k.id), updatedAt: zeit }));
    if (!geaendert.length) return;
    setze({ karten: ersetzeIn(lesen().karten, geaendert) });
    await schreibe({ cards: geaendert });
    melde();
  }

  /* Die Reihenfolge an die Anzeige angleichen — nach jeder Änderung an den
     Abschnitten, damit Übungsmodi in derselben Folge abfragen. */
  async function nachAnzeigeOrdnen(setId) {
    const s = lesen().stapel.find((x) => x.id === setId);
    const karten = lesen().karten.filter((k) => k.setId === setId && !k.deleted);
    await kartenGliedern(setId, gliedern.folgeVon(gliedern.gliederung(karten, s?.abschnitte || [])));
  }

  async function abschnitteSetzen(setId, abschnitte) {
    await stapelAendern(setId, { abschnitte });
    await nachAnzeigeOrdnen(setId);
  }

  async function abschnittAnlegen(setId, titel = "") {
    const s = lesen().stapel.find((x) => x.id === setId);
    if (!s) return null;
    const a = { id: model.id("a"), titel };
    await abschnitteSetzen(setId, [...(s.abschnitte || []), a]);
    return a;
  }

  /**
   * Ein neuer Abschnitt vor dem Eintrag `index` der Liste. Die Karten darunter
   * gehören ihm, bis der nächste beginnt; nur sie bekommen einen Zeitstempel.
   */
  async function abschnittEinfuegen(setId, index, angelegt = null) {
    const s = lesen().stapel.find((x) => x.id === setId);
    if (!s) return null;
    const a = { id: model.id("a"), titel: "" }, karten = lesen().karten.filter((k) => k.setId === setId && !k.deleted);
    const folge = gliedern.folgeVon(gliedern.gliederung(karten, s.abschnitte || []));
    folge.splice(index, 0, gliedern.abschnittKennung(a.id));
    const { abschnittVon, abschnitte } = gliedern.ausFolge(folge), zeit = jetzt();
    const stapelNeu = { ...s, abschnitte: gliedern.abschnitteOrdnen([...(s.abschnitte || []), a], abschnitte), updatedAt: zeit };
    const umzug = karten.filter((k) => abschnittVon.get(k.id) === a.id).map((k) => ({ ...k, abschnitt: a.id, updatedAt: zeit }));
    setze({ stapel: ersetzeIn(lesen().stapel, [stapelNeu]), karten: ersetzeIn(lesen().karten, umzug) });
    const geschrieben = schreibe({ sets: [stapelNeu], cards: umzug });
    angelegt?.(a);
    await geschrieben;
    melde();
    return a;
  }

  async function abschnittUmbenennen(setId, id, titel) {
    const s = lesen().stapel.find((x) => x.id === setId);
    if (!s) return;
    await stapelAendern(setId, {
      abschnitte: (s.abschnitte || []).map((a) => (a.id === id ? { ...a, titel } : a)),
    });
  }

  async function abschnittRuecken(setId, id, richtung) {
    const s = lesen().stapel.find((x) => x.id === setId);
    if (!s) return;
    await abschnitteSetzen(setId, gliedern.abschnittRuecken(s.abschnitte || [], id, richtung));
  }

  /* Entfernt nur die Überschrift; die Karten gehen in den Abschnitt davor. */
  async function abschnittEntfernen(setId, id) {
    const s = lesen().stapel.find((x) => x.id === setId);
    if (!s) return;
    const { abschnitte, ziel } = gliedern.abschnittEntfernen(s.abschnitte || [], id);
    const zeit = jetzt();
    const umzug = lesen().karten.filter((k) => k.setId === setId && k.abschnitt === id)
      .map((k) => ({ ...k, abschnitt: ziel, updatedAt: zeit }));
    if (umzug.length) {
      setze({ karten: ersetzeIn(lesen().karten, umzug) });
      await schreibe({ cards: umzug });
    }
    await abschnitteSetzen(setId, abschnitte);
  }

  async function kartenOrdnen(reihenfolge) {
    const rang = new Map(reihenfolge.map((k, i) => [k, i]));
    const zeit = jetzt();
    const geaendert = lesen().karten
      .filter((k) => rang.has(k.id) && k.order !== rang.get(k.id))
      .map((k) => ({ ...k, order: rang.get(k.id), updatedAt: zeit }));
    if (!geaendert.length) return;
    setze({ karten: ersetzeIn(lesen().karten, geaendert) });
    await schreibe({ cards: geaendert });
    /* Gemischt wird innerhalb der Abschnitte: Die Übungen folgen `order`, die Seite den Überschriften. */
    for (const setId of new Set(geaendert.map((k) => k.setId)))
      if (lesen().stapel.find((s) => s.id === setId)?.abschnitte?.length) await nachAnzeigeOrdnen(setId);
    melde();
  }

  /**
   * Vorder- und Rückseite aller Karten eines Stapels tauschen, samt Aufnahmen,
   * Sprachen und Namen der Seiten. Lückentexte, Rechenwege und Aufgaben haben
   * keine zwei gleichen Seiten und bleiben, wie sie sind.
   */
  async function seitenTauschen(setId) {
    const zeit = jetzt();
    const s = lesen().stapel.find((x) => x.id === setId);
    if (!s) return;
    const zweiseitig = (k) => ["frei", "bild"].includes(model.kartenArt(k));
    const neu = lesen().karten.filter((k) => k.setId === setId && zweiseitig(k)).map((k) => ({
      ...k, term: k.definition, definition: k.term,
      termImage: k.defImage, defImage: k.termImage,
      termImageOriginal: k.defImageOriginal || null, defImageOriginal: k.termImageOriginal || null,
      updatedAt: zeit,
    }));
    if (!neu.length) return;
    /* „Begriff“ und „Erklärung“ heißen die Seiten von Haus aus; das sagt nichts über ihren Inhalt. */
    const eigeneNamen = !(s.termLabel === "Begriff" && s.defLabel === "Erklärung");
    const stapel = { ...s, termLang: s.defLang, defLang: s.termLang,
      ...(eigeneNamen ? { termLabel: s.defLabel, defLabel: s.termLabel } : {}), updatedAt: zeit };
    setze({ karten: ersetzeIn(lesen().karten, neu), stapel: ersetzeIn(lesen().stapel, [stapel]) });
    await schreibe({ cards: neu, sets: [stapel] });
    await toeneTauschen(neu.map((k) => k.id));
    melde();
  }

  return {
    karteAnlegen, karteEinfuegen, kartenAnlegenViele, karteAendern, kartenAendernViele, karteLoeschen,
    kartenKopieren, kartenVerschieben, stapelZusammenfuehren, kartenLoeschenViele, kartenGliedern,
    abschnittAnlegen, abschnittEinfuegen, abschnittUmbenennen, abschnittRuecken,
    abschnittEntfernen, kartenOrdnen, seitenTauschen,
  };
}
