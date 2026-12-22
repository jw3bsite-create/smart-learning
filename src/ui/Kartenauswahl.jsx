/*
 * Mehrere Karten eines Stapels auf einmal: duplizieren, kopieren,
 * verschieben, löschen.
 *
 * Die Leiste steht oben und klebt beim Scrollen, damit man durch eine lange
 * Liste Häkchen setzen kann, ohne für die Aktion wieder hochzumüssen.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { anzahl } from "../core/util.js";
import { gehe } from "./wege.js";
import { fachStil } from "../core/aussehen.js";
import { Knopf, SymbolKnopf, Dialog, Pillen, Rueckfrage, Symbol } from "./basis.jsx";

/* ------------------------------ Zielwahl ------------------------------- */

/*
 * Wohin kopieren oder verschieben? Alle Fächer mit ihren Stapeln — auch
 * Fächer, die noch gar keinen Stapel haben. Sonst ließe sich ausgerechnet
 * dort nichts anlegen, wo man gerade anfangen will.
 *
 * Jedes Fach hat seinen eigenen Knopf für einen neuen Stapel. Der neue
 * Stapel gehört dann zu genau diesem Fach, ohne dass man die Auswahl
 * verlassen und alle Häkchen neu setzen muss.
 */
function Zielwahl({ art, setArt, vonSetId, aufWaehlen, aufAbbrechen }) {
  const { stapel, faecher, stapelAnlegen, stapelAendern } = useDaten();
  const [neuIn, setNeuIn] = useState(null);        // Fachkennung, "" für ohne Fach, null zu
  const [neuerName, setNeuerName] = useState("");
  const von = stapel.find((s) => s.id === vonSetId);

  const gruppen = useMemo(() => {
    const brauchbar = stapel.filter((s) => !s.deleted
      && !(art === "verschieben" && s.id === vonSetId));
    const sortiert = (liste) =>
      liste.sort((a, b) => (a.title || "").localeCompare(b.title || "", "de"));
    const mitFach = faecher
      .filter((f) => !f.deleted)
      .sort((a, b) => (a.name || "").localeCompare(b.name || "", "de"))
      .map((f) => ({ id: f.id, name: f.name, farbe: f.farbe, liste: sortiert(brauchbar.filter((s) => s.subjectId === f.id)) }));
    const bekannt = new Set(faecher.map((f) => f.id));
    const ohne = sortiert(brauchbar.filter((s) => !s.subjectId || !bekannt.has(s.subjectId)));
    return [...mitFach, { id: "", name: "Ohne Fach", liste: ohne }];
  }, [stapel, faecher, art, vonSetId]);

  const oeffnen = (fachId) => { setNeuIn(fachId); setNeuerName(""); };

  const neuAnlegen = async (e) => {
    e.preventDefault();
    const titel = neuerName.trim();
    if (!titel || neuIn === null) return;
    /* Im selben Fach landet der neue Stapel neben dem alten im Ordner;
       in einem anderen Fach gehört er dort nicht hin. */
    const gleichesFach = (von?.subjectId || "") === neuIn;
    const neu = await stapelAnlegen(titel, gleichesFach ? von?.folderId || null : null);
    if (neuIn) await stapelAendern(neu.id, { subjectId: neuIn });
    aufWaehlen(neu);
  };

  return (
    <Dialog titel="Wohin damit?" aufSchliessen={aufAbbrechen}>
      {/* Kopieren oder verschieben lässt sich hier noch umentscheiden. */}
      <Pillen label="Kopieren oder verschieben" wahl={[{ wert: "verschieben", name: "Verschieben" }, { wert: "kopieren", name: "Kopieren" }]} wert={art} setzen={setArt} />
      <p className="neben oben-12">{art === "kopieren" ? "Die Kopien lernst du neu, das Original bleibt." : "Der Lernstand zieht mit um."}</p>
      {gruppen.map((g) => (
        <section key={g.id || "ohne"} className="fach blatt-zeilen" style={fachStil(g.farbe)}>
          <h3 className="stapel-gruppe-kopf fach" style={fachStil(g.farbe)}>{g.name}</h3>
          {g.liste.map((s) => (
            <button key={s.id} type="button" onClick={() => aufWaehlen(s)}>
              <span className="dehnen">{s.title || "Ohne Titel"}</span>{s.id === vonSetId && <span className="neben">dieser Stapel</span>}
            </button>))}
          {neuIn === g.id ? (
            <form className="knopf-paar unten-12" onSubmit={neuAnlegen}>
              <input className="feld" autoFocus value={neuerName} placeholder="Name" aria-label={"Neuer Stapel, " + g.name} onChange={(e) => setNeuerName(e.target.value)} />
              <Knopf art="voll" type="submit" disabled={!neuerName.trim()}>Anlegen</Knopf>
            </form>
          ) : <button type="button" onClick={() => oeffnen(g.id)}><Symbol name="plus" groesse={22} />Neuer Stapel</button>}
        </section>))}
    </Dialog>
  );
}

/* ------------------------------- Leiste -------------------------------- */

export default function Auswahlleiste({ setId, ausgewaehlt, alleKennungen, setAusgewaehlt, aufBeenden }) {
  const { kartenKopieren, kartenVerschieben, kartenLoeschenViele } = useDaten();
  const [ziel, setZiel] = useState(null);          // "kopieren" | "verschieben" | null
  const [loescht, setLoescht] = useState(false);
  const [meldung, setMeldung] = useState(null);

  const zahl = ausgewaehlt.size;
  const alle = zahl > 0 && zahl === alleKennungen.length;

  const fertig = (text, zielStapel) => {
    setMeldung({ text, zielStapel });
    setAusgewaehlt(new Set());
  };

  const duplizieren = async () => {
    const neue = await kartenKopieren([...ausgewaehlt], setId);
    fertig(anzahl(neue.length, "Karte dupliziert", "Karten dupliziert")
      + ". Die Kopien stehen am Ende des Stapels.", null);
  };

  const zielGewaehlt = async (s) => {
    const art = ziel;
    setZiel(null);
    if (art === "kopieren") {
      const neue = await kartenKopieren([...ausgewaehlt], s.id);
      fertig(anzahl(neue.length, "Karte", "Karten") + " nach „" + s.title + "“ kopiert.", s);
    } else {
      const n = await kartenVerschieben([...ausgewaehlt], s.id);
      fertig(anzahl(n, "Karte", "Karten") + " nach „" + s.title + "“ verschoben.", s);
    }
  };

  const loeschen = async () => {
    const n = await kartenLoeschenViele([...ausgewaehlt]);
    setLoescht(false);
    fertig(anzahl(n, "Karte liegt", "Karten liegen") + " jetzt im Papierkorb.", null);
  };

  return (
    <>
      <div className="auswahl-leiste" role="toolbar" aria-label="Ausgewählte Karten">
        <div className="auswahl-kopf">
          <strong role="status">{meldung ? meldung.text : zahl ? anzahl(zahl, "Karte ausgewählt", "Karten ausgewählt") : "Tippe Karten an"}</strong>
          {meldung?.zielStapel
            ? <button type="button" className="textknopf" onClick={() => gehe("/stapel/" + meldung.zielStapel.id)}>Ansehen</button>
            : <button type="button" className="textknopf" onClick={() => { setMeldung(null); setAusgewaehlt(alle ? new Set() : new Set(alleKennungen)); }}>{alle ? "Keine" : "Alle"}</button>}
          <SymbolKnopf symbol="kreuz" titel="Auswahl beenden" onClick={aufBeenden} />
        </div>
        {zahl > 0 && (
          <div className="auswahl-tun">
            <Knopf art="klein" onClick={() => setZiel("verschieben")}>Verschieben</Knopf>
            <Knopf art="klein" onClick={() => setZiel("kopieren")}>Kopieren</Knopf>
            <Knopf art="klein" onClick={duplizieren}>Duplizieren</Knopf>
            <Knopf art="klein gefahr" onClick={() => setLoescht(true)}>Löschen</Knopf>
          </div>)}
      </div>

      {ziel && (
        <Zielwahl art={ziel} setArt={setZiel} vonSetId={setId}
          aufWaehlen={zielGewaehlt} aufAbbrechen={() => setZiel(null)} />
      )}
      {loescht && (
        <Rueckfrage titel={anzahl(zahl, "Karte löschen?", "Karten löschen?")}
          bestaetigung="In den Papierkorb"
          text="Sie liegen danach sechzig Tage im Papierkorb und lassen sich dort zurückholen, samt Lernstand."
          aufNein={() => setLoescht(false)} aufJa={loeschen} />
      )}
    </>
  );
}
