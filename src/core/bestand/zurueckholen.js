/*
 * Papierkorb und Überschriebenes: ansehen, zurückholen, endgültig löschen.
 */

import { fachWohin } from "../fachverweis.js";
import { geloeschtUm, mitgegangen } from "../papierkorb.js";
import { unterlegenesInWorten } from "../unterlegen.js";
import { muster } from "./muster.js";
import { LADEN } from "./vorgaben.js";

export function zurueckholen(kern) {
  const { lesen, setze, schreibe, melde, jetzt, db } = kern;
  const { aendereIn } = muster(kern);

  /* ----------------------------- Papierkorb --------------------------- */

  async function papierkorbLesen() {
    const { folders, sets, cards } = await db.lesenMehrere(
      ["folders", "sets", "cards"], { mitGeloeschten: true });
    const drin = (x) => x.deleted && x.endgueltig !== geloeschtUm(x);
    return { ordner: folders.filter(drin), stapel: sets.filter(drin), karten: cards.filter(drin) };
  }

  const korbAlles = () => db.lesenMehrere(["folders", "sets", "cards"], { mitGeloeschten: true });

  /**
   * Holt Gelöschtes zurück. Ein Stapel bringt die Karten mit, die mit ihm
   * gelöscht wurden (derselbe Zeitstempel) — nicht aber Karten, die schon
   * vorher einzeln im Papierkorb lagen. Ein Ordner bringt alles mit, was
   * mit ihm ging. Die Antwort nimmt `zurueckInKorb`, falls es ein Versehen war.
   */
  async function wiederherstellen(art, kennung) {
    const alles = await korbAlles();
    const zeit = jetzt();
    const lebt = (r) => ({ ...r, deleted: false, geloescht: undefined, updatedAt: zeit });
    const da = new Set(alles.folders.filter((o) => !o.deleted).map((o) => o.id));
    const faecher = new Set(lesen().faecher.map((f) => f.id)), wohin = fachWohin(lesen().faecher);
    const teil = mitgegangen(alles, art, kennung);
    for (const o of teil.ordner) da.add(o.id);
    /* Ist der Ordner darüber oder das Fach weg, steht es danach frei. */
    const frei = (r) => ({ ...lebt(r), subjectId: faecher.has(r.subjectId) ? r.subjectId : wohin.get(r.subjectId) || null });
    const ordnerNeu = teil.ordner.map((o) => ({ ...frei(o), parentId: da.has(o.parentId) ? o.parentId : null }));
    const stapelNeu = teil.stapel.map((s) => ({ ...frei(s), folderId: da.has(s.folderId) ? s.folderId : null }));
    const kartenNeu = teil.karten.map(lebt);
    const dazu = (liste, neue) => { const ids = new Set(neue.map((r) => r.id)); return [...liste.filter((r) => !ids.has(r.id)), ...neue]; };
    setze({
      ordner: dazu(lesen().ordner, ordnerNeu),
      stapel: dazu(lesen().stapel, stapelNeu),
      karten: dazu(lesen().karten, kartenNeu),
    });
    await schreibe({ folders: ordnerNeu, sets: stapelNeu, cards: kartenNeu });
    melde();
    return teil;
  }

  /** Doch nicht zurückholen: Alles liegt wieder im Papierkorb, mit seiner alten Frist. */
  async function zurueckInKorb(teil) {
    const zeit = jetzt();
    const platz = (r) => Object.fromEntries(["folderId", "parentId", "subjectId"].filter((f) => f in r).map((f) => [f, r[f]]));
    const wieder = (jetzige, alte) => {
      const nach = new Map(alte.map((r) => [r.id, r]));
      return jetzige.filter((r) => nach.has(r.id)).map((r) => ({ ...r, ...platz(nach.get(r.id)), deleted: true, geloescht: geloeschtUm(nach.get(r.id)), updatedAt: zeit }));
    };
    const folders = wieder(lesen().ordner, teil.ordner), sets = wieder(lesen().stapel, teil.stapel), cards = wieder(lesen().karten, teil.karten);
    const ohne = (liste, weg) => { const ids = new Set(weg.map((r) => r.id)); return liste.filter((r) => !ids.has(r.id)); };
    setze({ ordner: ohne(lesen().ordner, folders), stapel: ohne(lesen().stapel, sets), karten: ohne(lesen().karten, cards) });
    await schreibe({ folders, sets, cards });
    melde();
  }

  /**
   * Aus dem Papierkorb nehmen, ohne zurückzuholen. Der Grabstein bleibt, bis
   * die Frist um ist: Fehlte er, brächte das nächste Gerät alles wieder.
   * `endgueltig` nennt das Löschen, für das es gilt — kommt der Eintrag über
   * ein anderes Gerät zurück und geht noch einmal, liegt er wieder im Korb.
   */
  async function endgueltigLoeschen(art, kennung) {
    /* Ohne Kennung: alles, der Papierkorb wird geleert. */
    const teil = art === "alles" ? await papierkorbLesen() : mitgegangen(await korbAlles(), art, kennung);
    const zeit = jetzt();
    const weg = (r) => ({ ...r, geloescht: geloeschtUm(r), endgueltig: geloeschtUm(r), updatedAt: zeit });
    await schreibe({ folders: teil.ordner.map(weg), sets: teil.stapel.map(weg), cards: teil.karten.map(weg) });
    melde();
  }

  /* Unterlegene Fassungen aus dem Abgleich (core/unterlegen.js). Zurückgeholt
     werden nur die geschriebenen Felder, als gewöhnliche neue Änderung. */
  const unterlegeneLesen = async () => unterlegenesInWorten(await db.all("ueberholt"));
  async function unterlegeneZurueck(kennung) {
    const u = (await db.all("ueberholt")).find((x) => x.id === kennung);
    const [lesbar] = u ? unterlegenesInWorten([u]) : [];
    const neu = lesbar && await aendereIn(LADEN[u.ablage], u.ablage, u.satzId,
      (alt) => ({ ...alt, ...Object.fromEntries(lesbar.felder.map(({ feld }) => [feld, u.satz[feld]])) }));
    if (!neu) return false;
    await db.remove("ueberholt", kennung);
    return true;
  }

  return {
    papierkorbLesen, wiederherstellen, zurueckInKorb, endgueltigLoeschen, unterlegeneLesen,
    unterlegeneZurueck,
  };
}
