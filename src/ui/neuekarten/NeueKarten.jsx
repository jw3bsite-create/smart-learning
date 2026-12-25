/*
 * Neue Karten prüfen: eine nach der anderen, mit einer Frage. Willst du das in
 * einem Jahr noch wissen? Karten warten hier, weil sie eingelesen wurden,
 * Entwürfe, weil ihnen noch die eigene Antwort fehlt. Das Schreiben der
 * Antwort ist die halbe Arbeit: Der Vorschlag eines Sprachmodells erscheint
 * erst danach und nur zum Vergleich (M8).
 *
 * Was eine Entscheidung ändert, steht in core/neuekarten.js.
 */

import React, { useMemo, useState } from "react";
import { aktiv } from "../../core/massnahmen.js";
import { kartenArt, schritteVon } from "../../core/model.js";
import { entwurfHerkunft, neueKarten, pruefBilanz, woherText, wofuerAenderung, wofuerVorher } from "../../core/neuekarten.js";
import { useDaten } from "../../core/store.jsx";
import { useBreit, useTippSchutz } from "../bedienung.js";
import { Bild, Dialog, Knopf, SymbolKnopf, useTastatur } from "../basis.jsx";
import Antworten from "../Antworten.jsx";
import Formel, { Vorderseite } from "../Formel.jsx";
import { AntwortText } from "../Frage.jsx";
import FrageFehlt from "../FrageFehlt.jsx";
import KarteBearbeiten from "../KarteBearbeiten.jsx";
import { useStehtKurz } from "../Kurzmeldung.jsx";
import WachsFeld from "../WachsFeld.jsx";
import { zurueckZu } from "../wege.js";
import { useKlausurwahl } from "./Klausurwahl.jsx";

const WAHL = [["abi", "Ja", "fürs Abi"], ["kurz", "Nur kurz", "bis zur Arbeit"], ["weg", "Nein", "weg damit"]];
const lang = (text) => (String(text || "").length > 90 ? " lang" : "");

function Karte({ karte }) {
  const schritte = schritteVon(karte);
  const woher = woherText(karte);
  return (
    <>
      <h1 className={"frage" + lang(karte.term)}><Vorderseite karte={karte} ersatz={karte.termImage ? "" : "Ohne Frage"} /></h1>
      <FrageFehlt karte={karte} />
      {karte.termImage && <Bild kennung={karte.termImage} aufgedeckt vergroessern />}
      <hr />
      {schritte.length > 0 && <ol className="frage">{schritte.map((s, i) => <li key={i}>{s.frage && <span className="neben"><Formel text={s.frage} /></span>}<Formel text={s.antwort} /></li>)}</ol>}
      <AntwortText text={karte.definition} art={kartenArt(karte)} frage={karte.term} />
      {karte.defImage && <Bild kennung={karte.defImage} aufgedeckt vergroessern />}
      {!schritte.length && !karte.definition && !karte.defImage && kartenArt(karte) !== "cloze" && <p className="neben">Noch ohne Antwort.</p>}
      {karte.hint && <p className="neben">Hinweis: <Formel text={karte.hint} /></p>}
      {woher && <p className="neben">{woher}</p>}
    </>
  );
}

function Entwurf({ entwurf, antwort, setAntwort }) {
  const { entwurfAendern, einstellungen } = useDaten();
  const [gesehen, setGesehen] = useState(Boolean(entwurf.gesehen));
  const erstSelbst = aktiv(einstellungen, "m8"), geschrieben = antwort.trim() !== "";
  const zeigen = () => { setGesehen(true); entwurfAendern(entwurf.id, { gesehen: true, eigene: antwort }); };
  return (
    <>
      <h1 className={"frage" + lang(entwurf.term)}><Formel text={entwurf.term} /></h1>
      <FrageFehlt karte={{ ...entwurf, definition: "" }} />
      {entwurf.termImage && <Bild kennung={entwurf.termImage} vergroessern />}
      <hr />
      <WachsFeld className="neue-antwort" rows={2} value={antwort} placeholder="Deine Antwort" aria-label="Deine Antwort"
        onChange={(e) => setAntwort(e.target.value)} onBlur={(e) => e.target.value !== (entwurf.eigene || "") && entwurfAendern(entwurf.id, { eigene: e.target.value })} />
      {entwurf.vorschlag && (geschrieben || !erstSelbst) && (gesehen ? (
        <div className="neue-vorschlag">
          <p className="neben">Vorschlag des Sprachmodells</p>
          <p><Formel text={entwurf.vorschlag} /></p>
          {!erstSelbst && <button type="button" className="textknopf" onClick={() => setAntwort(entwurf.vorschlag)}>Übernehmen</button>}
        </div>
      ) : <button type="button" className="textknopf" onClick={zeigen}>{geschrieben ? "Mit dem Vorschlag vergleichen" : "Vorschlag zeigen"}</button>)}
      {entwurf.quelle && <p className="neben neue-quelle">Aus der Vorlage: {entwurf.quelle}</p>}
    </>
  );
}

/** Die Frage eines Entwurfs umschreiben; Karten nehmen „Karte bearbeiten“. */
function FrageAendern({ entwurf, aufSchliessen }) {
  const { entwurfAendern } = useDaten();
  const [term, setTerm] = useState(entwurf.term);
  const fertig = async () => { if (term.trim() && term !== entwurf.term) await entwurfAendern(entwurf.id, { term: term.trim() }); aufSchliessen(); };
  return (
    <Dialog titel="Frage umschreiben" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={fertig}>Speichern</Knopf>}>
      <WachsFeld rows={2} autoFocus value={term} aria-label="Frage" onChange={(e) => setTerm(e.target.value)} />
      <FrageFehlt karte={{ ...entwurf, term, definition: "" }} />
    </Dialog>
  );
}

export default function NeueKarten({ setId = null }) {
  const daten = useDaten();
  const { karten, entwuerfe, stapel, karteAendern, entwurfUebernehmen, entwurfVerwerfen, entwurfZurueck } = daten;
  /* Die Reihe steht beim Öffnen fest; „3 von 12“ zählt darin. */
  const [reihe] = useState(() => neueKarten({ karten, entwuerfe, stapel, setId }));
  const [getan, setGetan] = useState(() => new Map());         // Kennung → "abi" | "kurz" | "weg" | "spaeter"
  const [antworten, setAntworten] = useState({});
  const [umschreiben, setUmschreiben] = useState(false);
  const [meldung, melden] = useStehtKurz();
  const [bisWann, klausurBlatt, vergessen] = useKlausurwahl();
  const breit = useBreit();
  const kartenNach = useMemo(() => new Map(karten.map((k) => [k.id, k])), [karten]);
  const entwurfNach = useMemo(() => new Map(entwuerfe.map((e) => [e.id, e])), [entwuerfe]);
  const stelle = reihe.findIndex((e) => !getan.has(e.id) && (e.art === "karte" ? kartenNach : entwurfNach).has(e.id));
  const dran = reihe[stelle] || null;
  const karte = dran?.art === "karte" ? kartenNach.get(dran.id) : null;
  const entwurf = dran?.art === "entwurf" ? entwurfNach.get(dran.id) : null;
  const antwort = entwurf ? antworten[entwurf.id] ?? entwurf.eigene ?? "" : "";
  const bereit = Boolean(karte) || antwort.trim() !== "";
  const schutz = useTippSchutz("neu:" + (dran?.id || ""));
  const schliessen = () => zurueckZu(setId ? "/stapel/" + setId : "/");

  const setze = (id, was) => setGetan((alt) => { const n = new Map(alt); if (was) n.set(id, was); else n.delete(id); return n; });
  const entscheiden = (was) => {
    if (!dran || (was !== "weg" && !bereit)) return;
    if (was === "kurz") bisWann(dran.setId, (klausur) => buchen(was, klausur));
    else buchen(was);
  };
  const buchen = async (was, klausur = null) => {
    const { id, setId: sid } = dran;
    const text = was === "abi" ? "Fürs Abi" : was === "weg" ? (karte ? "Kommt nicht dran" : "Verworfen") : "Bis " + (klausur.name || "zur Klausur");
    setze(id, was);
    let zurueck;
    if (karte) {
      const vorher = wofuerVorher(karte);
      zurueck = () => karteAendern(id, vorher);
      await karteAendern(id, wofuerAenderung(was, klausur?.id));
    } else if (was === "weg") {
      zurueck = () => entwurfZurueck(entwurf);
      await entwurfVerwerfen(id);
    } else {
      const neu = await entwurfUebernehmen(entwurf, antwort.trim(), entwurfHerkunft(entwurf, antwort), wofuerAenderung(was, klausur?.id));
      zurueck = () => entwurfZurueck({ ...entwurf, eigene: antwort }, neu.id);
    }
    melden({ text, zurueck: async () => { melden(null); await zurueck(); vergessen(sid); setze(id, null); } });
  };
  const nurKarte = (fn) => ({ fn, wenn: () => Boolean(dran) && !umschreiben });
  useTastatur({
    1: nurKarte(() => entscheiden("abi")), 2: nurKarte(() => entscheiden("kurz")), 3: nurKarte(() => entscheiden("weg")),
    u: nurKarte(() => setUmschreiben(true)), z: () => meldung?.zurueck(), Escape: schliessen,
  });

  const kopf = (
    <header className="abruf-kopf">
      <SymbolKnopf symbol="kreuz" groesse={26} titel="Schließen" onClick={schliessen} />
      <span className="dehnen" />
      {dran && <span className="neben neue-stand">Neue Karte, {stelle + 1} von {reihe.length}</span>}
    </header>);
  const zurueckZeile = (
    <div className="neue-meldung">
      {meldung && <div className="abruf-meldung" role="status"><span>{meldung.text}</span><button type="button" className="textknopf" onClick={meldung.zurueck}>Rückgängig</button></div>}
    </div>);

  if (!dran) {
    const zahl = (was) => [...getan.values()].filter((x) => x === was).length;
    return (
      <div className="abrufen neue">
        {kopf}
        <main className="neue-mitte neue-ende">
          <h1>{!reihe.length ? "Nichts zu prüfen." : zahl("spaeter") ? "Fürs Erste durch." : "Alles geprüft."}</h1>
          <p>{reihe.length ? pruefBilanz({ abi: zahl("abi"), kurz: zahl("kurz"), weg: zahl("weg"), offen: zahl("spaeter") })
            : "Karten aus Dateien, Fotos oder Quizlet warten hier, bis du sie durchgesehen hast."}</p>
        </main>
        {zurueckZeile}
        <footer className="abruf-unten"><Knopf art="voll breit" onClick={schliessen}>Fertig</Knopf></footer>
      </div>);
  }
  return (
    <div className="abrufen neue">
      {kopf}
      <main className="neue-mitte" key={dran.id}>
        {karte ? <Karte karte={karte} /> : <Entwurf entwurf={entwurf} antwort={antwort} setAntwort={(t) => setAntworten((alt) => ({ ...alt, [entwurf.id]: t }))} />}
      </main>
      {zurueckZeile}
      <footer className="abruf-unten">
        <p className="neue-frage">{bereit ? "Willst du das in einem Jahr noch wissen?" : "Schreib erst deine eigene Antwort."}</p>
        <Antworten label="Wofür brauchst du die Karte?" klasse="wofuer" schutz={schutz} waehlen={entscheiden}
          wahl={WAHL.map(([was, name, unter], i) => ({ wert: was, gesperrt: was !== "weg" && !bereit,
            inhalt: <><span>{name}{breit && <kbd aria-hidden="true">{i + 1}</kbd>}</span><small>{unter}</small></> }))} />
        <div className="neue-unten">
          <button type="button" className="abruf-leise" onClick={() => setUmschreiben(true)}>Umschreiben</button>
          {entwurf && <button type="button" className="abruf-leise" onClick={() => setze(entwurf.id, "spaeter")}>Später</button>}
        </div>
      </footer>
      {umschreiben && (karte ? <KarteBearbeiten karte={karte} aufSchliessen={() => setUmschreiben(false)} /> : <FrageAendern entwurf={entwurf} aufSchliessen={() => setUmschreiben(false)} />)}
      {klausurBlatt}
    </div>
  );
}
