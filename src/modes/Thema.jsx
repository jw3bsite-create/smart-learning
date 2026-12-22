/*
 * Thema abrufen (M6, Recherche 1.12.2026).
 *
 * Erörterung, Interpretation und das mündliche Ethik-Gespräch verlangen,
 * ein Thema zusammenhängend aus dem Gedächtnis zu entfalten. Karte für Karte
 * übt das nicht. Hier steht nur der Titel des Stapels (oder Abschnitts): Man
 * schreibt oder spricht alles, was man weiß, und hakt danach die Kernpunkte
 * aller Karten ab (Zeilen mit „•“, core/kernpunkte.js).
 *
 * Das Ergebnis wird mit Datum gespeichert (`sessions`, modus "thema") und
 * hat keine Wirkung auf den Plan.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useModus, ModusRahmen, UebungsBereich } from "./gemeinsam.jsx";
import { kernpunkte } from "../core/kernpunkte.js";
import { datumKurz } from "../core/util.js";
import { gehe } from "../ui/wege.js";
import { Knopf, Leer, Symbol } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import WachsFeld from "../ui/WachsFeld.jsx";

/* Laut sprechen statt schreiben: eine Aufnahme nur zum Nachhören, sie wird
   nicht gespeichert. */
function Sprechen() {
  const [lauf, setLauf] = useState(null);
  const [url, setUrl] = useState(null);
  const teile = useRef([]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return null;
  const start = async () => {
    try {
      const strom = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(strom);
      teile.current = [];
      r.ondataavailable = (e) => teile.current.push(e.data);
      r.onstop = () => {
        strom.getTracks().forEach((t) => t.stop());
        setUrl(URL.createObjectURL(new Blob(teile.current, { type: r.mimeType })));
      };
      r.start();
      setLauf(r);
    } catch { /* kein Mikrofon erlaubt: dann eben schreiben */ }
  };
  const stopp = () => { lauf?.stop(); setLauf(null); };
  return (
    <div className="reihe oben-8" style={{ gap: "var(--a-2)", flexWrap: "wrap" }}>
      {lauf
        ? <Knopf art="klein voll" symbol="stopp" onClick={stopp}>Aufnahme beenden</Knopf>
        : <Knopf art="klein" symbol="mikro" onClick={start}>{url ? "Neu sprechen" : "Laut sprechen"}</Knopf>}
      {url && !lauf && <audio controls src={url} style={{ height: 36 }} />}
      <span className="klein blass erklaerung">Nur zum Nachhören, wird nicht gespeichert.</span>
    </div>
  );
}

export default function Thema({ setId, aufSchliessen }) {
  const { derStapel, karten, sitzungMerken, sitzungen } = useModus(setId);
  const bereich = React.useContext(UebungsBereich);
  const titel = bereich?.titel || derStapel.title || "Ohne Titel";

  /* Alle Kernpunkte, je Karte gruppiert (die Vorderseite als Überschrift). */
  const gruppen = useMemo(() => karten
    .filter((k) => k.art !== "mehrschritt")
    .map((k) => ({ karte: k, punkte: kernpunkte(k.definition) }))
    .filter((g) => g.punkte.length), [karten]);
  const alle = gruppen.flatMap((g) => g.punkte.map((p, i) => g.karte.id + ":" + i));

  const [phase, setPhase] = useState("frei");          // frei | abgleich | fertig
  const [text, setText] = useState("");
  const [haken, setHaken] = useState(() => new Set());
  const [ergebnis, setErgebnis] = useState(null);

  const frueher = useMemo(() => (sitzungen || [])
    .filter((s) => s.modus === "thema" && s.setId === setId && (s.abschnitt || null) === (bereich?.id || null))
    .sort((a, b) => b.zeit - a.zeit).slice(0, 5), [sitzungen, setId, bereich]);

  if (!gruppen.length) {
    return (
      <ModusRahmen titel="Thema abrufen" symbol="buch" aufSchliessen={aufSchliessen}>
        <Leer titel="Keine Kernpunkte in diesem Stapel"
          text="Zeilen auf der Rückseite, die mit • beginnen, werden hier zur Checkliste. Im Editor fügt „• Kernpunkt“ eine solche Zeile ein.">
          <Knopf art="voll" symbol="stift" onClick={() => gehe("/stapel/" + setId + "/bearbeiten")}>Stapel bearbeiten</Knopf>
        </Leer>
      </ModusRahmen>
    );
  }

  const speichern = async () => {
    const r = { gesamt: alle.length, richtig: haken.size };
    await sitzungMerken({ setId, modus: "thema", ...(bereich ? { abschnitt: bereich.id } : {}),
      ...r, text: text.trim().slice(0, 5000) });
    setErgebnis(r);
    setPhase("fertig");
  };
  const umschalten = (k) => setHaken((alt) => { const n = new Set(alt); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  return (
    <ModusRahmen titel="Thema abrufen" symbol="buch" aufSchliessen={aufSchliessen}
      anteil={phase === "fertig" && ergebnis ? ergebnis.richtig / ergebnis.gesamt : null}>
      <div className="frage-block thema-titel">
        <div className="klein matt">Entfalte das Thema aus dem Gedächtnis</div>
        <div className="frage-text">{titel}</div>
      </div>

      {phase === "frei" && (
        <>
          <p className="klein matt oben-12 erklaerung">
            Schreib oder sprich alles, was dazugehört, zusammenhängend und in eigenen Worten.
            Erst danach siehst du die Kernpunkte.
          </p>
          <WachsFeld rows={6} value={text} placeholder="Was weißt du dazu?" style={{ minHeight: 160 }}
            onChange={(e) => setText(e.target.value)} />
          <Sprechen />
          <div className="reihe oben-16">
            <div className="dehnen" />
            <Knopf art="voll" onClick={() => setPhase("abgleich")}>Fertig, Kernpunkte zeigen</Knopf>
          </div>
        </>
      )}

      {phase === "abgleich" && (
        <>
          {text.trim() && (
            <div className="eigene-antwort" style={{ whiteSpace: "pre-wrap", fontSize: "var(--s-4)" }}>
              <span className="klein matt">Deine Fassung</span>{text}
            </div>
          )}
          <p className="klein matt oben-16 unten-8">Was davon hattest du? Abhaken.</p>
          <div className="kernpunkte">
            {gruppen.map((g) => (
              <div key={g.karte.id} className="unten-8">
                <div className="klein blass unten-4"><Formel text={g.karte.term} /></div>
                {g.punkte.map((p, i) => {
                  const k = g.karte.id + ":" + i;
                  return (
                    <label key={k} className={"kernpunkt" + (haken.has(k) ? " an" : "")}>
                      <input type="checkbox" checked={haken.has(k)} onChange={() => umschalten(k)} />
                      <span><Formel text={p} /></span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="reihe oben-16">
            <span className="klein matt dehnen">{haken.size} von {alle.length}</span>
            <Knopf art="voll" onClick={speichern}>Ergebnis speichern</Knopf>
          </div>
        </>
      )}

      {phase === "fertig" && ergebnis && (
        <div style={{ textAlign: "center" }} className="oben-16">
          <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-zahl)" }}>
            {ergebnis.richtig}<span className="matt" style={{ fontSize: "var(--s-6)" }}> / {ergebnis.gesamt}</span>
          </div>
          <p className="matt">Kernpunkte aus dem Gedächtnis. Gespeichert, ohne Wirkung auf den Plan.</p>
          {frueher.length > 1 && (
            <div className="liste oben-16" style={{ textAlign: "left" }}>
              {frueher.slice(1).map((s) => (
                <div key={s.id} className="listenzeile" style={{ cursor: "default" }}>
                  <Symbol name="uhr" groesse={14} />
                  <span className="dehnen">{datumKurz(s.zeit)}</span>
                  <span className="mono klein">{s.richtig} / {s.gesamt}</span>
                </div>
              ))}
            </div>
          )}
          <div className="reihe oben-24" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf art="voll" onClick={() => { setText(""); setHaken(new Set()); setErgebnis(null); setPhase("frei"); }}>
              Noch einmal</Knopf>
            <Knopf onClick={() => gehe("/stapel/" + setId)}>Zum Stapel</Knopf>
          </div>
        </div>
      )}
    </ModusRahmen>
  );
}
