/*
 * Ein Stapel: im Kopf seine Linien und die gewählte Frage, darunter der
 * große Knopf zum Abrufen, dann die Karten.
 *
 * Was hier gerechnet wird, steht in core/stapelseite.js und core/lote.js.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDaten } from "../../core/store.jsx";
import { heuteAnstehend, rueckkehrStand, stapelStand } from "../../core/warteschlange.js";
import { stapelHerkunft } from "../../core/fachordner.js";
import { loteVon, lotText } from "../../core/lote.js";
import { abrufKnopf, kartenFolge, knopfSatz, nachVorn, KARTEN_FOLGEN } from "../../core/stapelseite.js";
import { aufgabeTeile, frageText } from "../../core/aufgabenteile.js";
import { alsKlartext } from "../../core/formel.js";
import { seitenFuer } from "../../core/kartenseiten.js";
import { istRelevant, kartenArt, richtungenFuer, ruht } from "../../core/model.js";
import { neueKarten, wofuerAenderung, wofuerVorher } from "../../core/neuekarten.js";
import { rundenOrt, rundeBegonnen } from "../../core/runde.js";
import { fachStil } from "../../core/aussehen.js";
import { tagesSchluessel } from "../../core/util.js";
import { sprich } from "../../core/speech.js";
import { stapelGeoeffnet } from "../zuletzt.js";
import { rundeLaden, useRundeHier } from "../runde.js";
import { groesseFuerRunde } from "../rundenwahl.js";
import { gehe, zurueck, erstellenOeffnen } from "../wege.js";
import { zugehen } from "../aufgehen.js";
import { useSeiteZuziehen } from "../zuziehen.js";
import { useStets } from "../bedienung.js";
import { AnStelle, useStelle } from "../stelle.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { useKurzmeldung } from "../Kurzmeldung.jsx";
import { Kopf, useVorbei } from "../Seite.jsx";
import { FrageInhalt, Passend } from "../Frage.jsx";
import { Knopf, Pillen, SymbolKnopf, WahlBlatt } from "../basis.jsx";
import Formel, { Vorderseite } from "../Formel.jsx";
import Auswahlleiste from "../Kartenauswahl.jsx";
import Linienfeld from "../Linienfeld.jsx";
import NeuePruefen from "../neuekarten/NeuePruefen.jsx";
import { useKlausurwahl } from "../neuekarten/Klausurwahl.jsx";
import Kartenliste from "./Kartenliste.jsx";
import AndersUeben from "./AndersUeben.jsx";
import NeueZeile from "./NeueZeile.jsx";
import StapelMenue from "./StapelMenue.jsx";

/** So lange klappt eine herausgenommene Karte zu, dann ist sie weg. */
const ZUKLAPPEN_MS = 420;

/** „Mathe › Analysis, 24 Karten“; jede Stufe führt an ihren Ort. */
function Unterzeile({ stufen, zahl }) {
  return (
    <p className="stapel-ort">
      {stufen.map((s, i) => <React.Fragment key={s.id}>{i > 0 && " › "}<button type="button" onClick={() => gehe(s.weg)}>{s.name}</button></React.Fragment>)}
      {stufen.length > 0 && ", "}{zahl === 0 ? "noch keine Karten" : zahl === 1 ? "eine Karte" : zahl + " Karten"}
    </p>
  );
}

/** Was der große Knopf heute verspricht: `{ satz, text, tun, blatt }`. */
function useAbrufen(stapel, karten) {
  const { zustaende, faecher, stapelAendern } = useDaten();
  const [fachWahl, setFachWahl] = useState(false);
  const fach = faecher.find((f) => f.id === stapel?.subjectId);
  const dran = useMemo(() => (fach ? heuteAnstehend({ karten, zustaende, fach, faecherVon: () => faecher,
    stapelVon: (id) => (id === stapel.id ? stapel : null) }) : null), [karten, zustaende, fach, faecher, stapel]);
  const hier = stapel && fach && !ruht(stapel) ? rundenOrt({ fachId: fach.id, stapelAuswahl: [stapel.id] }).basis : null;
  useRundeHier(hier && rundeBegonnen(rundeLaden(hier)) ? hier : null);
  if (!stapel) return null;
  if (!fach) {
    return { satz: "Ohne Fach kommt dieser Stapel im Abrufen nicht dran.", text: "Fach wählen", tun: () => setFachWahl(true),
      blatt: fachWahl && (faecher.length
        ? <WahlBlatt titel="Welches Fach?" wahl={faecher.map((f) => ({ wert: f.id, name: f.name }))} wert={null}
          setzen={(id) => stapelAendern(stapel.id, { subjectId: id })} aufSchliessen={() => setFachWahl(false)} />
        : <WahlBlatt titel="Welches Fach?" wahl={[{ wert: "neu", name: "Erstes Fach anlegen" }]} wert={null}
          setzen={() => gehe("/faecher")} aufSchliessen={() => setFachWahl(false)} />) };
  }
  if (ruht(stapel)) {
    const { faellig } = rueckkehrStand(karten, zustaende, stapel);
    const seit = Math.max(0, Math.floor((Date.now() - stapel.ruht.seit) / 86400000));
    return { satz: "Ruht seit " + (seit === 0 ? "heute" : seit === 1 ? "gestern" : seit + " Tagen") + ". Holst du ihn zurück, "
      + (faellig === 1 ? "ist eine Karte" : "sind " + faellig + " Karten") + " fällig.",
    text: "Zurück ins Abrufen holen", tun: () => stapelAendern(stapel.id, { ruht: null }) };
  }
  const { basis, weg } = rundenOrt({ fachId: fach.id, stapelAuswahl: [stapel.id] });
  const offen = rundeBegonnen(rundeLaden(basis));
  const { text, menge } = abrufKnopf(dran.gesamt);
  return { text: offen ? "Runde fortsetzen" : text, darunter: true,
    satz: offen ? "" : knopfSatz({ ...dran, heute: dran.gesamt, naechste: stapelStand(karten, zustaende, stapel, Date.now(), fach).naechste }),
    tun: () => { if (!offen && menge) groesseFuerRunde(menge); gehe(weg); } };
}

/** Alles offen auf Papier: eine schlichte Tabelle, nur beim Drucken. */
function Druckbild({ stapel, karten }) {
  return (
    <div className="nur-druck">
      <h1>{stapel.title}</h1>
      <table><tbody>{karten.map((k) => <tr key={k.id}><td><Vorderseite karte={k} /></td><td className="absaetze"><Formel text={kartenArt(k) === "mehrschritt" ? seitenFuer(k, "td").antwort : k.definition} /></td></tr>)}</tbody></table>
    </div>
  );
}

/** `amPC`: rechts neben der Liste (AmPC.jsx), ohne eigenen Kopf mit Zurück. */
export default function Stapelseite({ setId, zielKarte = null, amPC = false }) {
  const { stapel, ordner, faecher, zustaende, kartenVon, karteAendern, karteLoeschen, wiederherstellen, fachVon, entwuerfe } = useDaten();
  const der = stapel.find((s) => s.id === setId && !s.deleted);
  const karten = kartenVon(setId);
  const [marke, vorbei] = useVorbei();
  const [folge, setFolge] = useState("eigen");
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const stelle = useStelle(zielKarte);             // die Karte, über der der Finger steht
  const [offen, setOffen] = useState(zielKarte);
  const [alle, setAlle] = useState(Boolean(zielKarte));
  const [geht, setGeht] = useState(null);
  const [auswahl, setAuswahl] = useState(null);
  const [uebt, setUebt] = useState(null);          // null | "stapel" | Abschnitt
  const [zeigtHeraus, setZeigtHeraus] = useState(false);
  const [druckt, setDruckt] = useState(false);
  const [frisch, setFrisch] = useState(null);      // am PC gerade angelegt, steht zuerst
  const [melden, meldung] = useKurzmeldung();

  useEffect(() => { if (der) stapelGeoeffnet(setId); }, [setId]);
  const f = useMemo(() => nachVorn(kartenFolge({ karten, abschnitte: der?.abschnitte || [], folge, nurMarkierte, zustaende, stapel: der }), frisch),
    [karten, der, folge, nurMarkierte, zustaende, frisch]);
  const abrufen = useAbrufen(der, karten);
  /* Die Linien stehen in der Folge der Liste; Aufgaben haben keine. */
  const neue = useMemo(() => neueKarten({ karten, entwuerfe, stapel, setId }), [karten, entwuerfe, stapel, setId]);
  const [bisWann, klausurBlatt, vergessen] = useKlausurwahl();
  const lote = useMemo(() => loteVon(f.karten.filter((k) => k.id !== geht), zustaende, der), [f, zustaende, der, geht]);
  const loteNach = useMemo(() => new Map(lote.map((l) => [l.id, l])), [lote]);
  const nummer = useMemo(() => new Map(kartenFolge({ karten, abschnitte: der?.abschnitte || [], stapel: der }).karten.map((k, i) => [k.id, i + 1])), [karten, der]);
  const zumZiel = (id) => document.getElementById("karte-" + id)?.scrollIntoView({ block: "center" });
  useEffect(() => { if (zielKarte) requestAnimationFrame(() => zumZiel(zielKarte)); }, [zielKarte]);
  /* Ohne eigene Wahl beginnt es bei der ersten Karte, die heute dran ist. */
  const erste = lote.find((l) => l.tage === 0) || lote[0] || null;
  const lotBei = (id) => loteNach.get(id) || erste;
  /* Am PC trägt die gewählte Karte auch in der Liste ein Kennzeichen. Direkt
     am Element: Die Liste neu zu zeichnen, während man über die Linien
     fährt, wäre bei vielen Karten zu langsam. */
  useEffect(() => {
    if (!amPC || !erste) return undefined;
    let da = null;
    const zeigen = () => {
      da?.removeAttribute("data-gezeigt");
      da = document.getElementById("karte-" + lotBei(stelle.wert()).id);
      da?.setAttribute("data-gezeigt", "");
    };
    zeigen();
    const weg = stelle.hoeren(zeigen);
    return () => { weg(); da?.removeAttribute("data-gezeigt"); };
  }, [amPC, loteNach, f]);
  const tunStets = useStets((was, k) => tun(was, k));
  const oeffnen = useStets((id) => { setOffen(id); if (id) stelle.setzen(id); });
  const fach = fachVon(der?.subjectId);
  const stufen = der ? stapelHerkunft(der, ordner, faecher) : [];
  const ueber = stufen.length ? stufen[stufen.length - 1].weg : "/";
  const hinauf = () => zugehen("/stapel/" + setId, () => zurueck(ueber));
  const seite = useRef(null);
  useSeiteZuziehen({ an: !amPC && Boolean(der), inhalt: seite, weg: "/stapel/" + setId, ersatz: ueber, zu: () => zurueck(ueber) });

  if (!der) {
    return (
      <div className="mitte">
        <Kopf titel="Stapel" zurueck={() => zurueck("/")} />
        <div className="leerer-zustand"><h2>Diesen Stapel gibt es nicht mehr.</h2><p className="neben">Vielleicht liegt er im Papierkorb.</p>
          <Knopf art="voll breit" onClick={() => gehe("/papierkorb")}>Papierkorb öffnen</Knopf></div>
      </div>);
  }

  const teileVon = (lot) => {
    const karte = karten.find((k) => k.id === lot.id);
    return karte && aufgabeTeile(karte, richtungenFuer(karte, der)[0] || "td");
  };
  const zeileVon = (lot) => "Karte " + (nummer.get(lot.id) || 1) + ", " + lotText(lot.tage);
  const frageVon = (lot) => {
    const teile = teileVon(lot);
    return teile && <FrageInhalt teile={{ ...teile, frageBild: null, frage: teile.frage || (teile.stuecke ? "" : "Ein Bild") }} />;
  };
  const markierte = karten.filter((k) => k.starred).length;
  const zurListe = () => {
    const { id } = lotBei(stelle.wert());
    flushSync(() => { setOffen(id); setAlle(true); });
    zumZiel(id);
  };

  async function tun(was, k) {
    if (was === "bearbeiten") gehe("/stapel/" + setId + "/bearbeiten/" + k.id);
    else if (was === "stern") karteAendern(k.id, { starred: !k.starred });
    else if (was === "abi" || was === "kurz") {
      const vorher = wofuerVorher(k);
      const tauschen = async (klausur) => {
        await karteAendern(k.id, wofuerAenderung(was, klausur?.id));
        melden(klausur ? "Nur bis „" + (klausur.name || "Klausur") + "“" : "Bleibt fürs Abi", { zurueck: () => { vergessen(setId); karteAendern(k.id, vorher); } });
      };
      if (was === "kurz") bisWann(setId, tauschen); else tauschen(null);
    } else if (was === "vorlesen") sprich(alsKlartext(k.term), der.termLang);
    else if (was === "waehlen") setAuswahl((alt) => { const neu = new Set(alt); if (!neu.delete(k.id)) neu.add(k.id); return neu; });
    else if (was === "loeschen" || was === "heraus") {
      if (was === "heraus" && !(await bestaetigen({ titel: "Kommt nicht dran?", ja: "Herausnehmen",
        text: "Für Stoff, der nicht geprüft wird. Die Karte wird dann nirgends mehr gefragt. Nicht für „kann ich schon“, das entscheidet das Abrufen." }))) return;
      setGeht(k.id); setOffen(null);
      setTimeout(async () => {
        if (was === "heraus") await karteAendern(k.id, { nichtRelevant: true }); else await karteLoeschen(k.id);
        setGeht(null);
        melden(was === "heraus" ? "Kommt nicht mehr dran" : "Karte gelöscht", { zurueck: () => (was === "heraus"
          ? karteAendern(k.id, { nichtRelevant: false }) : wiederherstellen("karte", k.id)) });
      }, ZUKLAPPEN_MS);
    }
  }
  const drucken = () => {
    flushSync(() => setDruckt(true));
    window.addEventListener("afterprint", () => setDruckt(false), { once: true });
    window.print();
  };

  const menue = <StapelMenue stapel={der} karten={karten} folge={folge} setFolge={setFolge} drucken={drucken} aufWeg={hinauf} amPC={amPC}
    markierte={markierte} nurMarkierte={nurMarkierte} setNurMarkierte={setNurMarkierte} auswaehlen={() => { setAuswahl(new Set()); setAlle(true); }} />;
  const satz = abrufen.satz && <p className="neben stapel-satz">{abrufen.satz}</p>;
  const auswahlLeiste = auswahl && <Auswahlleiste setId={setId} ausgewaehlt={auswahl} alleKennungen={f.karten.map((k) => k.id)} setAusgewaehlt={setAuswahl} aufBeenden={() => setAuswahl(null)} />;
  const titel = <h1 ref={marke} className={(der.title || "").length > 34 ? "lang" : undefined}>{der.title || "Ohne Titel"}</h1>;
  const linien = lote.length > 0 && (
    <Linienfeld key={setId} lote={lote} stelle={stelle} ersatz={erste.id} merken={setId + ":" + tagesSchluessel()} aufTipp={zurListe} beimZeigen={amPC}
      text={(id) => zeileVon(lotBei(id)) + ": " + (alsKlartext(frageText(teileVon(lotBei(id)))) || "Ein Bild")} />);
  /* Karten, die schon mitlernen; ein frisch eingelesener Stapel hat noch keine. */
  const gelernt = karten.some(istRelevant);
  const zuPruefen = neue.length > 0 && !auswahl && <NeuePruefen setId={setId} neue={neue} zuerst={!gelernt} melden={melden} bisWann={bisWann} />;

  return (
    <div ref={seite} className={"stapel-seite fach " + (amPC ? "zwei-rechts" : "mitte")} style={fachStil(fach?.farbe)}>
      {amPC ? (
        <div className="stapel-fest">
          <header className={"stapel-kopf" + (linien ? "" : " ohne")}>
            <div className="stapel-kopf-zeile">
              <div className="dehnen">{titel}<Unterzeile stufen={stufen} zahl={karten.length} /></div>
              <div className="stapel-kopf-knoepfe">
                {gelernt && <Knopf className="farbig" onClick={() => setUebt("stapel")}>Anders üben</Knopf>}
                {lote.length > 0 && <Knopf art="voll" onClick={abrufen.tun}>{abrufen.text}</Knopf>}
                {menue}
              </div>
            </div>
            {linien}
            {(satz || der.description) && <div className="stapel-saetze">{satz}{der.description && <p className="stapel-satz">{der.description}</p>}</div>}
            {lote.length > 0 && <AnStelle stelle={stelle}>{(id) => <><p className="stapel-karte-stand">{zeileVon(lotBei(id))}</p><p className="stapel-karte-zeile">{frageVon(lotBei(id))}</p></>}</AnStelle>}
          </header>
          {auswahlLeiste || <NeueZeile stapel={der} aufNeu={(id) => { setFrisch(id); stelle.setzen(id); }} />}
        </div>
      ) : (
        <>
          <Kopf titel={der.title || "Ohne Titel"} zurueck={hinauf} sichtbar={vorbei} className="farbig zieht" rechts={menue} />
          <header className="stapel-kopf randlos">
            {titel}
            <Unterzeile stufen={stufen} zahl={karten.length} />
            {linien}
            {linien && (
              <>
                <p className="stapel-karte-stand"><AnStelle stelle={stelle}>{(id) => zeileVon(lotBei(id))}</AnStelle></p>
                <button type="button" className="stapel-karte-frage" aria-label="Diese Karte in der Liste zeigen" onClick={zurListe}>
                  <AnStelle stelle={stelle}>{(id) => <Passend key={lotBei(id).id} gross={27} klein={18}>{frageVon(lotBei(id))}</Passend>}</AnStelle>
                </button>
              </>)}
          </header>
        </>)}

      {karten.length === 0 ? zuPruefen ? <div className="stapel-knoepfe">{zuPruefen}</div> : (
        <div className="stapel-knoepfe">
          <p className="neben stapel-satz">{amPC ? "Tipp oben die erste Frage ein, oder hol Karten aus einer Datei, einem Foto oder Quizlet." : "Schreib Karten selbst oder hol sie aus einer Datei, einem Foto oder Quizlet."}</p>
          <Knopf art="voll breit" onClick={erstellenOeffnen}>Karten hinzufügen</Knopf>
        </div>
      ) : (
        <>
          {!amPC && (
            <>
              <div className="stapel-knoepfe">
                {lote.length > 0 && <>
                  {!abrufen.darunter && satz}
                  <Knopf art="voll breit" onClick={abrufen.tun}>{abrufen.text}</Knopf>
                  {abrufen.darunter && satz}</>}
                {!gelernt && zuPruefen}
                {gelernt && <div className="knopf-paar">
                  {karten.some((k) => istRelevant(k) && kartenArt(k) !== "aufgabe") && <Knopf art="gross" onClick={() => gehe("/stapel/" + setId + "/karten")}>Karteikarten</Knopf>}
                  <Knopf art="gross" onClick={() => setUebt("stapel")}>Anders üben</Knopf>
                </div>}
                {der.description && <p className="neben stapel-satz">{der.description}</p>}
              </div>
              <div className="karten-kopf"><h2>Karten</h2><SymbolKnopf symbol="plus" titel="Karten hinzufügen" groesse={26} onClick={erstellenOeffnen} /></div>
              {!gelernt && zuPruefen && <p className="neben">Hier stehen sie, sobald du sie geprüft hast.</p>}
              {auswahlLeiste || ((f.karten.length > 1 || nurMarkierte) && (
                <Pillen label="Reihenfolge" className="karten-folge" wahl={KARTEN_FOLGEN.map((x) => ({ wert: x.id, name: x.name }))} wert={folge} setzen={setFolge} />))}
              {!auswahl && (markierte > 0 || nurMarkierte) && (
                <button type="button" className="marke-wahl karten-markierte" aria-pressed={nurMarkierte} onClick={() => setNurMarkierte((x) => !x)}>
                  {markierte === 1 ? "Eine markierte" : markierte + " markierte"}</button>)}
            </>)}
          {(gelernt || amPC) && zuPruefen}
          <Kartenliste stapel={der} folge={f} lote={loteNach} fach={fach} offen={offen} geht={geht} auswahl={auswahl} alle={alle} setAlle={setAlle} tun={tunStets} abschnittUeben={setUebt}
            setOffen={oeffnen} zeigen={amPC ? stelle.setzen : null} />
          {f.heraus.length > 0 && !auswahl && (
            <div className="karten-heraus">
              <button type="button" className="textknopf ruhig" aria-expanded={zeigtHeraus} onClick={() => setZeigtHeraus((x) => !x)}>
                {f.heraus.length === 1 ? "Eine Karte kommt nicht dran" : f.heraus.length + " Karten kommen nicht dran"}</button>
              {zeigtHeraus && f.heraus.map((k) => (
                <div key={k.id} className="listenzeile"><span className="dehnen"><Vorderseite karte={k} ersatz="Ein Bild" /></span>
                  <button type="button" className="textknopf" onClick={() => karteAendern(k.id, k.zweck === "klausur" ? wofuerAenderung("abi") : { nichtRelevant: false })}>Wieder lernen</button></div>))}
            </div>)}
        </>)}
      {uebt && <AndersUeben stapel={der} karten={f.eintraege.length ? karten.filter(istRelevant) : karten} abschnitt={uebt === "stapel" ? null : uebt} mitKarteikarten={amPC} aufSchliessen={() => setUebt(null)} />}
      {abrufen.blatt}
      {klausurBlatt}
      {druckt && <Druckbild stapel={der} karten={f.karten} />}
      {meldung}
    </div>
  );
}
