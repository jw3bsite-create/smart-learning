/*
 * Thema abrufen (M6): ein Thema zusammenhängend aus dem Gedächtnis entfalten,
 * wie es Erörterung und mündliche Prüfung verlangen. Erst schreiben oder
 * sprechen, danach die Kernpunkte aller Karten abhaken (core/kernpunkte.js).
 *
 * Das Ergebnis steht mit Datum in `sessions` (modus "thema") und hat keine
 * Wirkung auf den Plan.
 */

import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { kernpunkte } from "../core/kernpunkte.js";
import { istRelevant, kartenArt } from "../core/model.js";
import Abhaken from "../ui/abrufen/Abhaken.jsx";
import { useBreit } from "../ui/bedienung.js";
import { Knopf, titelKlasse, useMerker } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import { useKurzmeldung } from "../ui/Kurzmeldung.jsx";
import { UebungsBereich } from "../ui/ueben/bereich.js";
import UebenEnde from "../ui/ueben/Ende.jsx";
import Fruehere from "../ui/ueben/Fruehere.jsx";
import Uebung, { NichtsZuUeben } from "../ui/ueben/Rahmen.jsx";
import WachsFeld from "../ui/WachsFeld.jsx";
import { useModus } from "./gemeinsam.js";

const NAME = "Thema abrufen";

/* Laut sprechen statt schreiben: nur zum Nachhören, wird nicht gespeichert. */
function Sprechen({ melden }) {
  const [lauf, setLauf] = useState(null);
  const [url, setUrl] = useState(null);
  const teile = useRef([]);
  const band = useRef(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const da = useRef(true);
  useEffect(() => { da.current = true; return () => { da.current = false; band.current?.getTracks().forEach((t) => t.stop()); }; }, []);
  if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return null;
  const start = async () => {
    try {
      const strom = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!da.current) { strom.getTracks().forEach((t) => t.stop()); return; }
      band.current = strom;
      const r = new MediaRecorder(strom);
      teile.current = [];
      r.ondataavailable = (e) => teile.current.push(e.data);
      r.onstop = () => {
        strom.getTracks().forEach((t) => t.stop());
        setUrl(URL.createObjectURL(new Blob(teile.current, { type: r.mimeType })));
      };
      r.start();
      setLauf(r);
    } catch { melden("Das Mikrofon ist nicht erlaubt"); }
  };
  return (
    <div className="aufnahme">
      {lauf ? <Knopf art="klein weiss" symbol="stopp" onClick={() => { lauf.stop(); setLauf(null); }}>Aufnahme beenden</Knopf>
        : <Knopf art="klein" symbol="mikro" onClick={start}>{url ? "Neu sprechen" : "Lieber sprechen"}</Knopf>}
      {url && !lauf && <audio controls src={url} />}
    </div>
  );
}

export default function Thema({ setId, aufSchliessen }) {
  const { derStapel, karten, sitzungMerken, sitzungen } = useModus(setId);
  const bereich = useContext(UebungsBereich);
  const breit = useBreit();
  const [melden, meldung] = useKurzmeldung();
  const [phase, setPhase] = useState("frei");          // frei | abgleich | fertig
  /* Bleibt im Gerät, bis es abgehakt ist: Wer hinausgerät, verliert nichts. */
  const [text, setText] = useMerker("thema:" + setId + (bereich ? ":" + bereich.id : ""), "");
  const [haken, setHaken] = useState(() => new Set());

  /* Alle Kernpunkte, je Karte eine Gruppe unter ihrer Vorderseite. */
  const gruppen = useMemo(() => karten.filter((k) => k.art !== "mehrschritt" && istRelevant(k))
    .map((karte) => ({ karte, punkte: kernpunkte(karte.definition, kartenArt(karte), karte.term).map((t, i) => ({ id: karte.id + ":" + i, text: t })) }))
    .filter((g) => g.punkte.length), [karten]);
  const alle = gruppen.flatMap((g) => g.punkte);
  const frueher = useMemo(() => (sitzungen || [])
    .filter((s) => s.modus === "thema" && s.setId === setId && (s.abschnitt || null) === (bereich?.id || null))
    .sort((a, b) => b.zeit - a.zeit), [sitzungen, setId, bereich]);

  if (!gruppen.length) {
    return <NichtsZuUeben uebung={NAME} setId={setId} titel="Noch keine Kernpunkte." knopf="Karten bearbeiten" aufSchliessen={aufSchliessen}
      text="Beginnt eine Zeile auf der Rückseite mit einem Punkt, wird sie hier zum Abhaken. Beim Bearbeiten setzt „Kernpunkt“ ihn für dich." />;
  }

  const titel = bereich?.titel || derStapel.title || "Ohne Titel";
  const zeigen = (p) => { setPhase(p); window.scrollTo({ top: 0 }); };
  const um = (id) => setHaken((alt) => { const n = new Set(alt); if (!n.delete(id)) n.add(id); return n; });
  const speichern = () => {
    sitzungMerken({ setId, modus: "thema", ...(bereich ? { abschnitt: bereich.id } : {}), gesamt: alle.length, richtig: haken.size, text: text.trim().slice(0, 5000) });
    setText("");
    zeigen("fertig");
  };

  if (phase === "fertig") {
    return (
      <UebenEnde uebung={NAME} titel={haken.size + " von " + alle.length + "."} satz="So viele Kernpunkte kamen aus dem Gedächtnis." aufSchliessen={aufSchliessen}
        karten={alle.map((p) => ({ id: p.id, stand: haken.has(p.id) ? "gut" : "falsch" }))}
        zweit={{ name: "Noch einmal", tun: () => { setHaken(new Set()); zeigen("frei"); } }}>
        {frueher.length > 1 && <Fruehere versuche={frueher.slice(1, 6).map((s) => ({ id: s.id, zeit: s.zeit, wert: s.richtig + " von " + s.gesamt }))} />}
      </UebenEnde>
    );
  }

  const frei = phase === "frei";
  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt">
      <main className="ueben-seite">
        <h1 className={titelKlasse(titel) ? "lang" : undefined}>{titel}</h1>
        {frei ? (
          <>
            <p className="neben">Was weißt du dazu? Schreib alles auf, zusammenhängend und in eigenen Worten.</p>
            <WachsFeld value={text} onChange={(e) => setText(e.target.value)} autoFocus={breit} aria-label="Was weißt du dazu?" placeholder="Einfach anfangen" />
            <Sprechen melden={melden} />
          </>
        ) : (
          <>
            <p className="neben unten-24">Hak ab, was du davon hattest.</p>
            {text.trim() && <details className="eigener-text"><summary>Das hast du geschrieben</summary><p>{text.trim()}</p></details>}
            {gruppen.map((g) => (
              <section key={g.karte.id} className="punkte-gruppe">
                <p className="neben"><Formel text={g.karte.term} /></p>
                <Abhaken punkte={g.punkte} an={(id) => haken.has(id)} um={um} />
              </section>
            ))}
          </>
        )}
      </main>
      <footer className="ueben-unten">
        <Knopf art="voll breit" onClick={frei ? () => zeigen("abgleich") : speichern}>{frei ? "Kernpunkte zeigen" : haken.size + " von " + alle.length + " gewusst"}</Knopf>
      </footer>
      {meldung}
    </Uebung>
  );
}
