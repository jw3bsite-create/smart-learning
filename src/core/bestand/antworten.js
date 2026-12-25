/*
 * Jede Antwort und was aus ihr folgt: der Übungsstand, der Termin (FSRS)
 * und das Zurücknehmen von beidem.
 */

import { fachWohin } from "../fachverweis.js";
import * as model from "../model.js";
import { bewerte } from "../scheduler.js";
import { standNachAntwort, standNachAenderung } from "../lernstand.js";
import { neuerZustand, freigeben, eigeneParameterAktiv } from "../fsrs.js";
import { istPlausibel } from "../kalibrierung.js";
import { aktiveMassnahmen } from "../massnahmen.js";
import { tagesSchluessel } from "../util.js";
import { verzeichnis } from "./muster.js";

export function antworten(kern) {
  const { lesen, setze, schreibe, melde, jetzt } = kern;

  /* ------------------------------ Lernstand --------------------------- */

  /**
   * Der Lernstand der sieben Übungsmodi — das alte Fächersystem.
   *
   * Zusätzlich wandert jede Übungsantwort als Review mit dem Vermerk
   * `practice` in die Historie. Sie füllt Statistik und Strähne, verschiebt
   * aber keinen Wiederholungstermin: Üben ist nicht Messen.
   */
  async function antwortVerbuchen(karte, richtung, qualitaet, zusatz = {}) {
    const zeit = jetzt();
    const vorherDa = Boolean(lesen().staende[karte.id]);
    const vorher = lesen().staende[karte.id] || model.neuerStand(karte.id, karte.setId);
    const nachher = bewerte(vorher, richtung === "dt" ? "dt" : "td", qualitaet, zeit);
    const derStapel = lesen().stapel.find((s) => s.id === karte.setId);
    const review = model.neuesReview({
      cardId: karte.id, richtung, setId: karte.setId,
      subjectId: zusatz.subjectId || derStapel?.subjectId || null,
      bewertung: qualitaet >= 2 ? 3 : qualitaet === 1 ? 2 : 1,
      antwortzeit: zusatz.antwortzeit || 0, erinnerungszeit: zusatz.erinnerungszeit || null,
      konfidenz: null, flag: "practice", modus: zusatz.modus || "uebung", zeit,
    });
    setze({
      staende: { ...lesen().staende, [karte.id]: nachher },
      reviews: [...lesen().reviews, review],
    });
    await schreibe({ progress: [nachher], reviews: [review] });
    melde();
    // Für „Rückgängig“ in den Karteikarten: was vorher galt (oder nichts).
    return { review, vorher: vorherDa ? vorher : null, kennung: karte.id };
  }

  /**
   * Nimmt eine Übungsantwort zurück (Karteikarten, 8.12.2026): die Antwort
   * mit Löschvermerk, der alte Übungsstand mit jetziger Zeit — wie
   * `abrufZuruecknehmen`, nur für `progress`. Termine waren nie berührt.
   */
  async function antwortZuruecknehmen({ review, vorher, kennung }) {
    if (!review) return;
    const zeit = jetzt();
    const weg = { ...review, deleted: true, updatedAt: zeit };
    const zurueck = { ...(vorher || model.neuerStand(kennung, review.setId)), updatedAt: zeit };
    setze({
      reviews: lesen().reviews.filter((r) => r.id !== review.id),
      staende: { ...lesen().staende, [kennung]: zurueck },
    });
    await schreibe({ reviews: [weg], progress: [zurueck] });
    melde();
  }

  /* --------------------------- Abrufen (FSRS) --------------------------- */

  /**
   * Verbucht einen Abruf: das Review und — wenn es zählt — den neuen
   * Kartenzustand, beides in einem Zug. Das ist der einzige Weg, auf dem sich
   * Wiederholungstermine ändern.
   *
   * `zaehlt`: Der Mensch sagt, dass er die Karte wirklich beantwortet hat,
   * auch wenn es für `istPlausibel` zu schnell ging.
   *
   * `statt`: ein früheres Ergebnis dieser Funktion, das durch dieses ersetzt
   * wird (andere Note, zählt doch). Mit der `zeit` von damals bleibt die
   * Reihenfolge, auch wenn die Karte seither schon wieder dran war. → null,
   * wenn sich der Lernstand dann nicht mehr rechnen lässt; geschrieben ist
   * dann nichts.
   */
  async function abrufVerbuchen({
    karte, stapel, richtung = "td", bewertung, konfidenz = null,
    antwortzeit = 0, eingabeLeer = false, flag = "normal", modus = "abrufen",
    fach = null, zeit = jetzt(), erinnerungszeit = null, kernpunkte = null, mitHinweis = false, zaehlt = false, statt = null,
  }) {
    // Der Termin rechnet mit allen früheren Antworten dieser Karte.
    if (kern.verlauf()) await kern.verlauf();
    const subjectId = fach?.id || stapel?.subjectId || null;
    const schluessel = karte.id + ":" + richtung;

    // Durchklicken wird festgehalten, zählt aber nicht (§5).
    const echt = zaehlt || istPlausibel({ antwortzeit });
    const wirklichesFlag = flag === "normal" && !echt ? "implausible" : flag;

    const review = model.neuesReview({
      cardId: karte.id, richtung, setId: karte.setId, subjectId,
      bewertung, antwortzeit, konfidenz, flag: wirklichesFlag, modus, zeit,
      ohneEingabe: eingabeLeer, erinnerungszeit, mitHinweis,
    });
    // Welche Maßnahmen galten (für die Auswertung, core/massnahmen.js).
    if (wirklichesFlag === "normal" || wirklichesFlag === "implausible")
      review.massnahmen = aktiveMassnahmen(lesen().einstellungen);
    // Mit welchen Parametern geplant wurde (core/optimierer.js).
    if (wirklichesFlag === "normal" && eigeneParameterAktiv()) review.planer = "eigen";
    // Kernpunkt-Abgleich (M1): Zahl, abgehakt, vorbelegt, gewählt.
    if (kernpunkte) review.kernpunkte = { ...kernpunkte, gewaehlt: bewertung };

    const derKarte = lesen().reviews.filter((r) => r.cardId === karte.id && r.richtung === richtung);
    const da = lesen().zustaende[schluessel], vorher = statt ? statt.vorher : da;
    const { einstellungen } = lesen();
    let neuerStand = null;
    let zuSchreiben = null;
    if (statt) {
      const stand = standNachAenderung({ stand: da, vorher, weg: statt.review, neu: review, antworten: derKarte, fach, einstellungen });
      if (!stand) return null;
      zuSchreiben = { ...stand, updatedAt: jetzt() };
      if (wirklichesFlag === "normal") neuerStand = zuSchreiben;
    } else if (wirklichesFlag === "normal") {
      const basis = vorher || neuerZustand(karte.id, richtung, karte.setId, subjectId, zeit);
      neuerStand = standNachAntwort({ basis, review, fach, einstellungen, historie: [...derKarte, review] });
      zuSchreiben = neuerStand;
    } else if (!vorher) {
      // Zustand unberührt lassen, aber die Zugehörigkeit festhalten, damit
      // die Karte in Übersichten auftaucht.
      zuSchreiben = neuerZustand(karte.id, richtung, karte.setId, subjectId, zeit);
    }

    const weg = statt ? [{ ...statt.review, deleted: true, updatedAt: jetzt() }] : [];
    setze({
      reviews: [...lesen().reviews.filter((r) => r.id !== statt?.review.id), review],
      ...(zuSchreiben ? { zustaende: { ...lesen().zustaende, [schluessel]: zuSchreiben } } : {}),
    });
    await schreibe({ reviews: [...weg, review], cardstates: zuSchreiben ? [zuSchreiben] : [] });
    melde();
    // `vorher` für „Rückgängig": der Zustand vor dieser Bewertung (oder keiner).
    return { review, zustand: neuerStand, vorher: vorher || null, schluessel };
  }

  /**
   * Nimmt eine Bewertung zurück — für den Fehlgriff, „Gut" statt „Nochmal".
   *
   * Die Bewertung wird gelöscht (mit Löschvermerk, damit auch andere Geräte
   * sie verwerfen), der Kartenzustand kehrt zu dem davor zurück, samt dem, was
   * seither anderswo dazukam. War die Karte vorher neu, wird sie wieder neu. Der zurückgeholte Zustand trägt
   * die jetzige Zeit: Er ist die jüngste Fassung, und der Abgleich soll ihn
   * übernehmen, nicht den verworfenen.
   */
  async function abrufZuruecknehmen({ review, schluessel, vorher }) {
    if (!review) return;
    if (kern.verlauf()) await kern.verlauf();
    const zeit = jetzt();
    const weg = { ...review, deleted: true, updatedAt: zeit };
    const [cardId, richtung] = schluessel.split(":");
    const stand = standNachAenderung({ stand: lesen().zustaende[schluessel], vorher, weg: review,
      antworten: lesen().reviews.filter((r) => r.cardId === cardId && r.richtung === richtung),
      fach: lesen().faecher.find((f) => f.id === (fachWohin(lesen().faecher).get(review.subjectId) || review.subjectId)), einstellungen: lesen().einstellungen });
    const zurueck = { ...(stand || vorher || neuerZustand(cardId, richtung, review.setId, review.subjectId, zeit)), updatedAt: zeit };
    setze({
      reviews: lesen().reviews.filter((r) => r.id !== review.id),
      zustaende: { ...lesen().zustaende, [schluessel]: zurueck },
    });
    await schreibe({ reviews: [weg], cardstates: [zurueck] });
    melde();
  }

  /**
   * Die Übungsmodi melden hierher. Sie füllen die Historie und die Strähne,
   * verschieben aber keinen Termin — Üben ist nicht Messen.
   */
  function uebungVerbuchen({ karte, stapel, richtung = "td", gewusst, antwortzeit = 0, modus }) {
    return abrufVerbuchen({
      karte, stapel, richtung, bewertung: gewusst ? 3 : 1,
      antwortzeit, flag: "practice", modus,
    });
  }

  /** Eine gesperrte Karte wieder freigeben — alle ihre Richtungen. */
  async function karteEntsperren(cardId, richtung = null) {
    const zeit = jetzt();
    const frei = Object.values(lesen().zustaende)
      .filter((z) => z.cardId === cardId && z.gesperrt && (!richtung || z.richtung === richtung))
      .map((z) => freigeben(z, zeit));
    if (!frei.length) return;
    setze({ zustaende: { ...lesen().zustaende, ...verzeichnis(frei) } });
    await schreibe({ cardstates: frei });
    melde();
  }

  /** Lernstand eines Stapels im neuen Sinne verwerfen. */
  async function zustandZuruecksetzen(setId) {
    const zeit = jetzt();
    const leer = Object.values(lesen().zustaende).filter((z) => z.setId === setId)
      .map((z) => ({ ...neuerZustand(z.cardId, z.richtung, z.setId, z.subjectId, zeit),
        spur: { n: 0, x: 0, ab: zeit } }));
    setze({ zustaende: { ...lesen().zustaende, ...verzeichnis(leer) } });
    await schreibe({ cardstates: leer });
    melde();
  }

  /** Ergebnis einer Sitzung festhalten — Grundlage für die Statistik. Mit derselben `id` noch einmal ersetzt es das frühere. */
  async function sitzungMerken(eintrag) {
    const zeit = jetzt();
    const rec = { id: model.id("z"), zeit, tag: tagesSchluessel(zeit), updatedAt: zeit, ...eintrag };
    setze({ sitzungen: [...lesen().sitzungen.filter((s) => s.id !== rec.id), rec] });
    await schreibe({ sessions: [rec] });
    return rec;
  }

  return {
    antwortVerbuchen, antwortZuruecknehmen, abrufVerbuchen, abrufZuruecknehmen,
    uebungVerbuchen, karteEntsperren, zustandZuruecksetzen, sitzungMerken,
  };
}
