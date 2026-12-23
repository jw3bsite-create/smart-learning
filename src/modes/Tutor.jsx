/*
 * Ein Gespräch mit einem Fachtutor. Er fragt, man denkt selbst; einen Knopf
 * „Lösung anzeigen“ gibt es nicht. Weil Modelle ihre Regeln im Verlauf
 * vergessen, prüft core/drift.js jede Antwort: Wird sie zu lang, rechnet oder
 * sagt sie vor, steht das darunter, und ein Tipp spielt die Regeln neu ein.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { driftText, pruefeAntwort, ZURUECK_TEXT } from "../core/drift.js";
import * as ki from "../core/ki.js";
import { useDaten } from "../core/store.jsx";
import { anweisungZumMitnehmen, fachZumTutor, hilfsgradFuer, stoffFuer, TUTOREN } from "../core/tutor.js";
import { useBreit } from "../ui/bedienung.js";
import { Knopf, MenuePunkt } from "../ui/basis.jsx";
import { kopieren } from "../ui/einstellungen/teile.jsx";
import { useKurzmeldung } from "../ui/Kurzmeldung.jsx";
import { useSprachmodell } from "../ui/sprachmodell.js";
import Uebung, { NichtsZuUeben } from "../ui/ueben/Rahmen.jsx";
import WachsFeld from "../ui/WachsFeld.jsx";
import { gehe } from "../ui/wege.js";

const NAME = "Tutor";

export default function Tutor({ tutorSchluessel, aufSchliessen }) {
  const { faecher, karten, stapelVon, zustaende } = useDaten();
  const breit = useBreit();
  const mitKi = useSprachmodell();
  const [melden, meldung] = useKurzmeldung();
  const [verlauf, setVerlauf] = useState([]);
  const [eingabe, setEingabe] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  const ende = useRef(null);
  /* Zählt die Gespräche: Eine Antwort, die erst nach „Von vorn beginnen“ kommt, gehört in keines mehr. */
  const gespraech = useRef(0);
  useEffect(() => () => { gespraech.current += 1; }, []);
  useEffect(() => { if (verlauf.length) ende.current?.scrollIntoView({ block: "end" }); }, [verlauf.length, laeuft]);

  const tutor = TUTOREN.find((t) => t.schluessel === tutorSchluessel);
  const fach = useMemo(() => fachZumTutor(faecher, tutorSchluessel), [faecher, tutorSchluessel]);
  const stoff = useMemo(() => stoffFuer(fach, karten, stapelVon), [fach, karten, stapelVon]);
  const hilfsgrad = useMemo(() => hilfsgradFuer(fach, zustaende), [fach, zustaende]);

  if (!tutor) return <NichtsZuUeben uebung={NAME} titel="Diesen Tutor gibt es nicht." text="Such dir einen aus der Liste aus." knopf="Alle Tutoren" tun={() => gehe("/tutor")} aufSchliessen={aufSchliessen} />;

  const mitnehmen = async () => melden((await kopieren(anweisungZumMitnehmen(tutorSchluessel, { stoff, hilfsgrad }))) ? "Kopiert, füg es in der Claude-App ein" : "Kopieren hat nicht geklappt");
  if (mitKi === false) {
    return (
      <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt">
        <main className="ueben-start ueben-leer">
          <h1>Hier fehlt ein Sprachmodell.</h1>
          <p className="neben">Richte eines ein, oder nimm die Regeln dieses Tutors mit und füg sie in der Claude-App ein. Dort fragt er dich genauso.</p>
        </main>
        <footer className="ueben-unten">
          <Knopf art="voll breit" onClick={mitnehmen}>Regeln kopieren</Knopf>
          <button type="button" className="abruf-leise" onClick={() => gehe("/einstellungen/erweitert")}>Sprachmodell einrichten</button>
        </footer>
        {meldung}
      </Uebung>
    );
  }

  const senden = async (text) => {
    const inhalt = String(text || "").trim();
    if (!inhalt || laeuft) return;
    const neu = [...verlauf, { wer: "ich", text: inhalt }], dieses = gespraech.current, da = () => gespraech.current === dieses;
    setVerlauf(neu); setEingabe(""); setFehler(""); setLaeuft(true);
    try {
      const antwort = await ki.tutorZug({ fach: tutorSchluessel, verlauf: neu, stoff, hilfsgrad });
      const geprueft = pruefeAntwort(antwort, tutorSchluessel);
      if (da()) setVerlauf([...neu, { wer: "tutor", text: antwort, drift: geprueft.sauber ? null : geprueft.gruende }]);
    } catch (e) {
      /* Die eigene Nachricht kommt ins Feld zurück, damit nichts verloren geht. */
      if (da()) { setFehler(String(e?.message || e)); setVerlauf(verlauf); setEingabe(inhalt); }
    }
    if (da()) setLaeuft(false);
  };

  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt" menue={<>
      <MenuePunkt symbol="papier" onClick={mitnehmen}>Für die Claude-App kopieren</MenuePunkt>
      {verlauf.length > 0 && <MenuePunkt symbol="zurueckSetzen" onClick={() => { gespraech.current += 1; setVerlauf([]); setFehler(""); setLaeuft(false); }}>Von vorn beginnen</MenuePunkt>}
    </>}>
      <main className="ueben-seite">
        <h1>{tutor.name}</h1>
        <p className="neben">Beschreib deine Aufgabe und was du schon versucht hast. Je genauer dein Versuch, desto besser die Rückfrage.</p>
        <div className="gespraech" aria-live="polite">
          {verlauf.map((z, i) => (
            <div key={i} className={z.wer === "ich" ? "ich" : ""}>
              <p>{z.text}</p>
              {z.drift && <p className="neben">Er weicht ab: {driftText(z.drift)}. <button type="button" className="textknopf" disabled={laeuft} onClick={() => senden(ZURUECK_TEXT)}>Zurück zu den Regeln</button></p>}
            </div>
          ))}
          {laeuft && <p className="neben">Denkt nach …</p>}
          <span ref={ende} />
        </div>
        {fehler && <p className="fehlt" role="alert">{fehler}</p>}
      </main>
      <footer className="ueben-unten gespraech-unten">
        <WachsFeld value={eingabe} onChange={(e) => setEingabe(e.target.value)} autoFocus={breit} aria-label="Deine Nachricht" placeholder="Aufgabe und Versuch"
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); senden(eingabe); } }} />
        <Knopf art="voll" disabled={laeuft || !eingabe.trim()} onClick={() => senden(eingabe)}>Senden</Knopf>
      </footer>
      {meldung}
    </Uebung>
  );
}
