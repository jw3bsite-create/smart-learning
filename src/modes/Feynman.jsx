/*
 * Erklären, bis nichts mehr fehlt.
 *
 * Man schreibt eine Erklärung in eigenen Worten. Das Sprachmodell antwortet
 * nur mit Lücken und Fragen dazu; es füllt nichts, ergänzt nichts, lobt
 * nichts. Wo der eigene Satz stockt, sitzt die Lücke. Ohne Sprachmodell wirkt
 * das Schreiben allein, dann wird die Fassung nur behalten.
 */

import React, { useEffect, useRef, useState } from "react";
import { fassungText, genugRunden, lageVon, woerter, WOERTER_MINDESTENS } from "../core/erklaeren.js";
import * as ki from "../core/ki.js";
import { useDaten } from "../core/store.jsx";
import { datumKurz } from "../core/util.js";
import { useBreit } from "../ui/bedienung.js";
import { Dialog, Knopf, MenuePunkt, titelKlasse, useMerker } from "../ui/basis.jsx";
import { useKurzmeldung } from "../ui/Kurzmeldung.jsx";
import { bestaetigen } from "../ui/Rueckfragen.jsx";
import { useModellDa } from "../ui/sprachmodell.js";
import Uebung, { NichtsZuUeben } from "../ui/ueben/Rahmen.jsx";
import WachsFeld from "../ui/WachsFeld.jsx";
import { gehe } from "../ui/wege.js";

const NAME = "Erklären";
/** Eine Lücke ist der Normalfall; nur das andere wird benannt. */
const ZAHLWORT = ["Keine", "Eine", "Zwei", "Drei", "Vier", "Fünf"];
const ART = { ungenau: "Ungenau", falsch: "Stimmt so nicht" };

export default function Feynman({ erklaerungId, aufSchliessen }) {
  const { erklaerungen } = useDaten();
  const erklaerung = erklaerungen.find((x) => x.id === erklaerungId);
  if (!erklaerung) {
    return <NichtsZuUeben uebung={NAME} titel="Diese Erklärung gibt es nicht mehr." text="Vielleicht hast du sie auf einem anderen Gerät gelöscht." knopf="Zurück" tun={aufSchliessen} aufSchliessen={aufSchliessen} />;
  }
  return <Schreiben key={erklaerung.id} erklaerung={erklaerung} aufSchliessen={aufSchliessen} />;
}

function Schreiben({ erklaerung, aufSchliessen }) {
  const { erklaerungFortschreiben, erklaerungLoeschen } = useDaten();
  const breit = useBreit();
  const modell = useModellDa();
  const mitKi = modell.lage === null ? null : modell.lage === "da";
  const [melden, meldung] = useKurzmeldung();
  const letzte = erklaerung.fassungen[erklaerung.fassungen.length - 1]?.text || "";
  /* Was noch in keiner Fassung steht, bleibt im Gerät, auch wenn man geht. */
  const [entwurf, setEntwurf] = useMerker("erklaerung:" + erklaerung.id, null);
  const text = entwurf ?? letzte;
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  const [fassungen, setFassungen] = useState(false);
  const da = useRef(true);
  useEffect(() => () => { da.current = false; }, []);

  const n = woerter(text);
  const zuKurz = n < WOERTER_MINDESTENS;
  const lage = lageVon(erklaerung);
  const luecken = erklaerung.offeneLuecken || [];
  const unveraendert = text === letzte;

  const behalten = async () => {
    await erklaerungFortschreiben(erklaerung.id, text, null);
    /* Was währenddessen dazukam, steht noch in keiner Fassung. */
    setEntwurf((alt) => (alt === text ? null : alt));
  };
  const nurBehalten = async () => { await behalten(); melden("Fassung behalten"); };
  const pruefen = async () => {
    setLaeuft(true); setFehler("");
    /* Erst behalten, dann fragen: Das Ergebnis gehört zu genau dieser Fassung, auch wenn inzwischen weitergeschrieben wird. Und
       scheitert es, liegt der Text nicht nur im Entwurf auf diesem Gerät, geprüft wird vielleicht am anderen. */
    await behalten();
    try {
      const gefunden = await ki.frageJson({ prompt: "feynman", nutzerText: "Thema: " + erklaerung.thema + "\n\nMeine Erklärung:\n" + text,
        zweck: "Lücken in einer Erklärung", temperatur: 0.2, hoechstensZeichen: 1500 });
      await erklaerungFortschreiben(erklaerung.id, text, Array.isArray(gefunden) ? gefunden.slice(0, 5) : []);
      if (da.current) window.scrollTo({ top: 0 });
    } catch (e) {
      if (da.current) { setFehler((e instanceof TypeError ? "Das Sprachmodell hat nicht geantwortet." : String(e?.message || e)) + " Deine Fassung ist behalten."); modell.nachsehen(); }
    }
    if (da.current) setLaeuft(false);
  };
  const loeschen = async () => {
    if (!(await bestaetigen({ titel: "Erklärung löschen?", text: "Alle Fassungen verschwinden mit ihr.", ja: "Löschen", gefahr: true }))) return;
    setEntwurf(null);
    await erklaerungLoeschen(erklaerung.id);
    aufSchliessen();
  };
  const genug = async () => {
    if (await bestaetigen({ titel: "Für heute genug?", ja: "Beenden", nein: "Weiter versuchen",
      text: "Nach so vielen Runden hakt es meist nicht am Schreiben, sondern am Stoff. Leg die offenen Stellen als Karten an und versuch es in ein paar Tagen noch einmal." })) aufSchliessen();
  };

  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt" rechts={<span className="ueben-stand">{n === 1 ? "1 Wort" : n + " Wörter"}</span>}
      menue={<>
        {erklaerung.fassungen.length > 0 && <MenuePunkt symbol="uhr" onClick={() => setFassungen(true)}>Frühere Fassungen</MenuePunkt>}
        {["aus", "nie"].includes(modell.lage) && <MenuePunkt symbol="sprechblase" onClick={() => gehe("/einstellungen/erweitert")}>Sprachmodell einrichten</MenuePunkt>}
        <MenuePunkt symbol="muell" gefahr onClick={loeschen}>Löschen</MenuePunkt>
      </>}>
      <main className="ueben-seite">
        <h1 className={titelKlasse(erklaerung.thema) ? "lang" : undefined}>{erklaerung.thema}</h1>
        {lage === "fertig" && unveraendert ? (
          <p className="neben">Nichts mehr offen. Erklär es in ein paar Tagen noch einmal, ohne vorher nachzusehen.</p>
        ) : luecken.length > 0 ? (
          <section className="luecken" aria-label="Was noch fehlt">
            <p className="neben">{luecken.length === 1 ? "Eine Stelle hakt noch." : (ZAHLWORT[luecken.length] ?? luecken.length) + " Stellen haken noch."} Schreib den Text so um, dass sich die Fragen nicht mehr stellen.</p>
            <ol>
              {luecken.map((l, i) => (
                <li key={i}>
                  {ART[l.art] && <span className={l.art === "falsch" ? "fehlt" : "neben"}>{ART[l.art]}</span>}
                  {l.stelle && <q className="neben">{l.stelle}</q>}
                  <span>{l.frage}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : <p className="neben">Erklär es jemandem, der noch nie davon gehört hat. In ganzen Sätzen, ohne nachzusehen.</p>}
        <WachsFeld value={text} onChange={(e) => setEntwurf(e.target.value)} autoFocus={breit} aria-label="Deine Erklärung" placeholder="Einfach anfangen" />
        {fehler && <p className="fehlt" role="alert">{fehler}</p>}
      </main>
      <footer className="ueben-unten">
        {modell.satz && <p className="neben modell-weg" role="status">{modell.satz}</p>}
        {lage === "fertig" && unveraendert ? <Knopf art="voll breit" onClick={aufSchliessen}>Fertig</Knopf>
          : mitKi === false ? <Knopf art="voll breit" disabled={!n || unveraendert} onClick={nurBehalten}>Fassung behalten</Knopf>
            : <Knopf art="voll breit" disabled={laeuft || zuKurz || mitKi === null} onClick={pruefen}>{laeuft ? "Wird gelesen …" : zuKurz ? "Noch etwas kurz" : erklaerung.runden ? "Noch einmal prüfen" : "Lücken finden"}</Knopf>}
        {mitKi && n > 0 && !unveraendert && <button type="button" className="abruf-leise" onClick={nurBehalten}>Ohne Prüfung behalten</button>}
        {genugRunden(erklaerung) && unveraendert && <button type="button" className="abruf-leise" onClick={genug}>Für heute genug</button>}
      </footer>
      {meldung}
      {fassungen && (
        <Dialog weit titel="Frühere Fassungen" aufSchliessen={() => setFassungen(false)}>
          {[...erklaerung.fassungen].reverse().map((f, i) => (
            <details key={i} className="fassung" open={i === 0}>
              <summary><span>{datumKurz(f.zeit)}</span><span className="neben">{fassungText(f)}</span></summary>
              <p className="absaetze">{f.text}</p>
            </details>
          ))}
        </Dialog>
      )}
    </Uebung>
  );
}
