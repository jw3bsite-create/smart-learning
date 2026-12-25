/*
 * Ordner, Stapel und Fächer: anlegen, ändern, ordnen, löschen.
 */

import * as model from "../model.js";
import * as fachordner from "../fachordner.js";
import { kopienVon } from "../auswahl.js";
import { geloeschtMit, fachWohin } from "../fachverweis.js";
import { klausurenGestempelt } from "../klausuren.js";
import { ersetzeIn, muster, verzeichnis } from "./muster.js";

export function ordnung(kern) {
  const { lesen, setze, schreibe, melde, jetzt, db } = kern;
  const { tot, aendereIn, fuegeHinzu, zustaendeMit, toeneMitnehmen } = muster(kern);
  /* Eine Seite kann noch ein Fach nennen, das der Abgleich gerade zusammengelegt hat. */
  const heutigesFach = (id) => fachWohin(lesen().faecher).get(id) || id;

  /* ------------------------------ Ordner ------------------------------ */

  /* `fachId` macht ihn zum Ordner in einem Fach (siehe core/fachordner.js). */
  async function ordnerAnlegen(name, parentId = null, fachId = null) {
    const o = { ...model.neuerOrdner(name || "Neuer Ordner", parentId),
      ...(fachId ? { subjectId: heutigesFach(fachId) } : {}) };
    setze({ ordner: [...lesen().ordner, o] });
    await schreibe({ folders: [o] });
    melde();
    return o;
  }

  async function ordnerAendern(kennung, aenderung) {
    const alt = lesen().ordner.find((o) => o.id === kennung);
    if (!alt) return;
    const neu = { ...alt, ...aenderung, updatedAt: jetzt() };
    setze({ ordner: ersetzeIn(lesen().ordner, [neu]) });
    await schreibe({ folders: [neu] });
    melde();
  }

  /**
   * Löscht einen Ordner samt allem darunter. Alles bekommt denselben
   * Zeitstempel — daran erkennt das Zurückholen, was zusammen weg ist.
   */
  async function ordnerLoeschen(kennung) {
    const zweig = model.ordnerZweig(lesen().ordner, kennung);
    const zeit = jetzt();
    const ordnerWeg = lesen().ordner.filter((o) => zweig.has(o.id));
    const stapelWeg = lesen().stapel.filter((s) => zweig.has(s.folderId));
    const ids = new Set(stapelWeg.map((s) => s.id));
    const kartenWeg = lesen().karten.filter((k) => ids.has(k.setId));
    const tot = (r) => ({ ...r, deleted: true, geloescht: zeit, updatedAt: zeit });
    setze({
      ordner: lesen().ordner.filter((o) => !zweig.has(o.id)),
      stapel: lesen().stapel.filter((s) => !zweig.has(s.folderId)),
      karten: lesen().karten.filter((k) => !ids.has(k.setId)),
    });
    await schreibe({
      folders: ordnerWeg.map(tot), sets: stapelWeg.map(tot), cards: kartenWeg.map(tot),
    });
    melde();
  }

  /**
   * Löst einen Fachordner auf: Seine Stapel und Unterordner rücken eine
   * Ebene hinauf, nur der Ordner selbst geht in den Papierkorb. Anders als
   * `ordnerLoeschen` verschwindet dabei kein Stapel und keine Karte.
   */
  async function ordnerAufloesen(kennung) {
    const plan = fachordner.aufloesenPlan(lesen().ordner, lesen().stapel, kennung, jetzt());
    if (!plan.ordner.length) return;
    const weg = new Set(plan.ordner.filter((o) => o.deleted).map((o) => o.id));
    setze({
      ordner: ersetzeIn(lesen().ordner.filter((o) => !weg.has(o.id)),
        plan.ordner.filter((o) => !o.deleted)),
      stapel: ersetzeIn(lesen().stapel, plan.stapel),
    });
    await schreibe({ folders: plan.ordner, sets: plan.stapel });
    melde();
  }

  /* ------------------------------ Stapel ------------------------------ */

  async function stapelAnlegen(titel, folderId = null) {
    const s = model.neuerStapel(titel || "Neuer Stapel", folderId);
    setze({ stapel: [...lesen().stapel, s] });
    await schreibe({ sets: [s] });
    melde();
    return s;
  }

  async function stapelAendern(kennung, was) {
    const alt = lesen().stapel.find((s) => s.id === kennung);
    if (!alt) return;
    const aenderung = was.subjectId ? { ...was, subjectId: heutigesFach(was.subjectId) } : was;
    const zeit = jetzt();
    const neu = { ...alt, ...aenderung, updatedAt: zeit };
    /* Wer das Fach wechselt, verlässt den Fachordner des alten Fachs. */
    if ("subjectId" in aenderung && !("folderId" in aenderung))
      neu.folderId = fachordner.ordnerNachFachwechsel(alt, lesen().ordner, aenderung.subjectId);
    const nach = "subjectId" in aenderung && (aenderung.subjectId || null) !== (alt.subjectId || null)
      ? zustaendeMit((z) => z.setId === kennung, { subjectId: aenderung.subjectId || null }, zeit)
      : [];
    setze({
      stapel: ersetzeIn(lesen().stapel, [neu]),
      ...(nach.length ? { zustaende: { ...lesen().zustaende, ...verzeichnis(nach) } } : {}),
    });
    await schreibe({ sets: [neu], cardstates: nach });
    melde();
  }

  async function stapelLoeschen(kennung) {
    const zeit = jetzt();
    const tot = (r) => ({ ...r, deleted: true, geloescht: zeit, updatedAt: zeit });
    const s = lesen().stapel.find((x) => x.id === kennung);
    const kartenWeg = lesen().karten.filter((k) => k.setId === kennung);
    setze({
      stapel: lesen().stapel.filter((x) => x.id !== kennung),
      karten: lesen().karten.filter((k) => k.setId !== kennung),
    });
    await schreibe({ sets: s ? [tot(s)] : [], cards: kartenWeg.map(tot) });
    melde();
  }

  /** Legt eine Kopie eines Stapels samt Karten an. */
  async function stapelVervielfaeltigen(kennung) {
    const vorlage = lesen().stapel.find((s) => s.id === kennung);
    if (!vorlage) return null;
    const kopie = {
      ...model.neuerStapel(vorlage.title + " (Kopie)", vorlage.folderId),
      description: vorlage.description, termLang: vorlage.termLang,
      defLang: vorlage.defLang, termLabel: vorlage.termLabel, defLabel: vorlage.defLabel,
      subjectId: vorlage.subjectId || null,
      ...(vorlage.richtungen ? { richtungen: vorlage.richtungen } : {}),
      // Die Karten nennen ihren Abschnitt; ohne die Liste stünden sie alle ohne Überschrift da.
      ...(vorlage.abschnitte ? { abschnitte: vorlage.abschnitte.map((a) => ({ ...a })) } : {}),
    };
    const alte = model.sortiereKarten(lesen().karten.filter((k) => k.setId === kennung));
    const neueKarten = kopienVon(alte, kopie.id, { start: 0, neueId: () => model.id("k"), jetzt: jetzt() });
    setze({ stapel: [...lesen().stapel, kopie], karten: [...lesen().karten, ...neueKarten] });
    await schreibe({ sets: [kopie], cards: neueKarten });
    await toeneMitnehmen(alte.map((k, i) => ({ alt: k.id, neu: neueKarten[i].id })));
    melde();
    return kopie;
  }

  /* ------------------------------- Fächer ------------------------------- */

  async function fachAnlegen(name, farbe = null, zusatz = {}) {
    const f = { ...model.neuesFach(name || "Neues Fach", farbe), ...zusatz };
    await fuegeHinzu("faecher", "subjects", f);
    return f;
  }
  const fachAendern = (kennung, aenderung) =>
    aendereIn("faecher", "subjects", kennung, (f) => ({ ...f, ...aenderung,
      ...(aenderung.klausuren ? klausurenGestempelt(f, aenderung.klausuren, jetzt()) : {}) }));

  /**
   * Fächer in eine eigene Reihenfolge bringen (Ziehen auf der Fächerseite,
   * 3.12.2026). Geschrieben wird nur, wessen Platz sich ändert — sonst
   * überschrieben die neuen Zeitstempel beim Abgleich Änderungen anderswo.
   */
  async function faecherOrdnen(reihenfolge) {
    const rang = new Map(reihenfolge.map((k, i) => [k, i]));
    const zeit = jetzt();
    const geaendert = lesen().faecher
      .filter((f) => rang.has(f.id) && f.reihenfolge !== rang.get(f.id))
      .map((f) => ({ ...f, reihenfolge: rang.get(f.id), updatedAt: zeit }));
    if (!geaendert.length) return;
    setze({ faecher: ersetzeIn(lesen().faecher, geaendert) });
    await schreibe({ subjects: geaendert });
    melde();
  }

  /** Das Fach verschwindet; die Stapel darin bleiben und werden fachlos. */
  async function fachLoeschen(kennung) {
    const zeit = jetzt();
    const f = lesen().faecher.find((x) => x.id === kennung);
    const mit = f && geloeschtMit("subjects", await db.all("subjects", { mitGeloeschten: true }), f);
    const stapelNeu = lesen().stapel.filter((s) => s.subjectId === kennung)
      .map((s) => ({ ...s, subjectId: null, updatedAt: zeit }));
    const nach = zustaendeMit((z) => z.subjectId === kennung, { subjectId: null }, zeit);
    /* Die Ordner des Fachs werden gewöhnliche Ordner: Sie stehen danach im
       Ordnerbaum unter „Stapel verwalten", samt ihren Stapeln. */
    const ordnerNeu = lesen().ordner.filter((o) => o.subjectId === kennung)
      .map((o) => ({ ...o, subjectId: null, updatedAt: zeit }));
    setze({
      faecher: lesen().faecher.filter((x) => x.id !== kennung),
      stapel: ersetzeIn(lesen().stapel, stapelNeu),
      ordner: ersetzeIn(lesen().ordner, ordnerNeu),
      zustaende: { ...lesen().zustaende, ...verzeichnis(nach) },
    });
    await schreibe({ subjects: f ? [{ ...tot(f, zeit), geloeschtMit: mit }] : [], sets: stapelNeu, folders: ordnerNeu,
      cardstates: nach });
    melde();
  }

  return {
    ordnerAnlegen, ordnerAendern, ordnerLoeschen, ordnerAufloesen, stapelAnlegen, stapelAendern,
    stapelLoeschen, stapelVervielfaeltigen, fachAnlegen, fachAendern, faecherOrdnen, fachLoeschen,
  };
}
