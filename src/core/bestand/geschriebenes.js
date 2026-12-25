/*
 * Was man außer Karten schreibt: Entwürfe, Erklärungen, Prüfungen und Punkte.
 */

import * as model from "../model.js";
import * as noten from "../noten.js";
import { geloeschtMit } from "../fachverweis.js";
import { muster } from "./muster.js";

export function geschriebenes(kern) {
  const { lesen, setze, schreibe, melde, jetzt, db } = kern;
  const { tot, aendereIn, entferneAus, fuegeHinzu, naechste } = muster(kern);

  /* ------------------------------ Entwürfe ------------------------------ */

  const entwuerfeAnlegen = (neue) => fuegeHinzu("entwuerfe", "drafts", neue);
  const entwurfAendern = (kennung, aenderung) =>
    aendereIn("entwuerfe", "drafts", kennung, (e) => ({ ...e, ...aenderung }));
  const entwurfVerwerfen = (kennung) => entferneAus("entwuerfe", "drafts", kennung);

  /**
   * Aus einem Entwurf wird eine Karte.
   * `herkunft` hält fest, wer die Rückseite geschrieben hat — das ist die
   * einzige Zahl, an der später abzulesen ist, ob die App noch beim Lernen
   * hilft oder nur noch Decks füllt.
   */
  async function entwurfUebernehmen(entwurf, rueckseite, herkunft, zusatz = {}) {
    const karte = { ...model.karteAusEntwurf(entwurf, rueckseite, herkunft), order: naechste(entwurf.setId), ...zusatz };
    const alt = lesen().entwuerfe.find((e) => e.id === entwurf.id);
    setze({
      karten: [...lesen().karten, karte],
      entwuerfe: lesen().entwuerfe.filter((e) => e.id !== entwurf.id),
    });
    await schreibe({ cards: [karte], drafts: alt ? [tot(alt)] : [] });
    melde();
    return karte;
  }

  /** Doch noch nicht: Der Entwurf ist wieder da, die Karte daraus ganz weg. */
  async function entwurfZurueck(entwurf, karteId = null) {
    const zeit = jetzt();
    const wieder = { ...entwurf, deleted: false, updatedAt: zeit };
    const karte = karteId && lesen().karten.find((k) => k.id === karteId);
    setze({
      karten: karte ? lesen().karten.filter((k) => k !== karte) : lesen().karten,
      entwuerfe: [...lesen().entwuerfe.filter((e) => e.id !== entwurf.id), wieder],
    });
    await schreibe({ drafts: [wieder], cards: karte ? [{ ...tot(karte, zeit), geloescht: zeit, endgueltig: zeit }] : [] });
    melde();
  }

  /* ----------------------------- Erklärungen ---------------------------- */

  const erklaerungAnlegen = ({ thema, subjectId = null, setId = null }) =>
    fuegeHinzu("erklaerungen", "explanations", model.neueErklaerung({ thema, subjectId, setId }));
  /** Hängt eine überarbeitete Fassung an — nichts wird überschrieben. */
  const erklaerungFortschreiben = (kennung, text, luecken) =>
    aendereIn("erklaerungen", "explanations", kennung, (x) => model.mitFassung(x, text, luecken));
  const erklaerungLoeschen = (kennung) => entferneAus("erklaerungen", "explanations", kennung);

  /* --------------------------- Prüfungssimulation ----------------------- */

  const pruefungAnlegen = (angaben) => fuegeHinzu("pruefungen", "exams", model.neuePruefung(angaben));
  const pruefungAendern = (kennung, aenderung) =>
    aendereIn("pruefungen", "exams", kennung, (p) => ({ ...p, ...aenderung }));
  const pruefungLoeschen = (kennung) => entferneAus("pruefungen", "exams", kennung);

  /* ----------------------------- Punkte (Noten) ------------------------- */

  /*
   * Ein Datensatz je Fach und Halbjahr. Die Leistungen liegen als Liste
   * darin — sie gehoeren untrennbar zum Fach, und einzeln abgelegt waeren sie
   * beim Abgleich eine Quelle halber Zustaende.
   */
  const notenfachAnlegen = (angaben) => fuegeHinzu("notenfaecher", "noten", noten.neuesNotenfach(angaben));
  /** Mehrere Fächer in einem Zug, etwa aus dem vorigen Halbjahr. → die neuen Sätze */
  const notenfaecherAnlegen = (liste) => fuegeHinzu("notenfaecher", "noten", liste.map(noten.neuesNotenfach));
  /**
   * Eben Angelegtes zurücknehmen. Stehen bleibt, worin schon Punkte sind, und
   * was der Abgleich inzwischen mit demselben Fach vom anderen Gerät vereint
   * hat (`vereintMit`): Es ginge sonst auch dort verloren.
   */
  async function notenfaecherZuruecknehmen(kennungen) {
    const vereint = new Set((await db.all("noten", { mitGeloeschten: true })).map((n) => n.vereintMit).filter(Boolean));
    const weg = lesen().notenfaecher.filter((n) => kennungen.includes(n.id) && !vereint.has(n.id)
      && !n.leistungen?.length && (n.endpunkte ?? null) === null);
    if (!weg.length) return;
    const zeit = jetzt();
    setze({ notenfaecher: lesen().notenfaecher.filter((n) => !weg.includes(n)) });
    await schreibe({ noten: weg.map((n) => ({ ...tot(n, zeit), geloeschtMit: [] })) });
    melde();
  }
  const notenfachAendern = (kennung, aenderung) =>
    aendereIn("notenfaecher", "noten", kennung, (n) => ({ ...n, ...aenderung }));
  async function notenfachLoeschen(kennung) {
    const n = lesen().notenfaecher.find((x) => x.id === kennung);
    if (n) await entferneAus("notenfaecher", "noten", kennung, { geloeschtMit: geloeschtMit("noten", await db.all("noten", { mitGeloeschten: true }), n) });
  }

  /* Jede Leistung trägt ihren eigenen Stand (`geaendert`), gelöschte stehen
     in `entfernt` — damit der Abgleich zwei Geräte je Leistung
     zusammenführen kann (notenMischen in core/abgleich.js). */
  async function leistungAnlegen(fachId, angaben) {
    const l = { ...noten.neueLeistung(angaben), geaendert: jetzt() };
    await aendereIn("notenfaecher", "noten", fachId,
      (n) => ({ ...n, leistungen: [...(n.leistungen || []), l] }));
    return l;
  }
  const leistungAendern = (fachId, leistungId, aenderung) =>
    aendereIn("notenfaecher", "noten", fachId, (n) => ({
      ...n, leistungen: (n.leistungen || []).map((l) => (l.id === leistungId
        ? { ...l, ...aenderung, geaendert: jetzt() } : l)),
    }));
  const leistungLoeschen = (fachId, leistungId) =>
    aendereIn("notenfaecher", "noten", fachId, (n) => ({
      ...n, leistungen: (n.leistungen || []).filter((l) => l.id !== leistungId),
      entfernt: { ...(n.entfernt || {}), [leistungId]: jetzt() },
    }));
  /* Rückgängig nach dem Löschen: an derselben Stelle, mit neuer Kennung —
     die alte steht schon als gelöscht im Abgleich. */
  const leistungZurueck = (fachId, leistung, stelle) =>
    aendereIn("notenfaecher", "noten", fachId, (n) => {
      const leistungen = [...(n.leistungen || [])];
      leistungen.splice(stelle, 0, { ...noten.neueLeistung(leistung), geaendert: jetzt() });
      return { ...n, leistungen };
    });

  return {
    entwuerfeAnlegen, entwurfAendern, entwurfVerwerfen, entwurfUebernehmen, entwurfZurueck, erklaerungAnlegen,
    erklaerungFortschreiben, erklaerungLoeschen, pruefungAnlegen, pruefungAendern, pruefungLoeschen,
    notenfachAnlegen, notenfaecherAnlegen, notenfaecherZuruecknehmen, notenfachAendern, notenfachLoeschen, leistungAnlegen, leistungAendern, leistungLoeschen,
    leistungZurueck,
  };
}
