/*
 * „Selbst sprechen": die Lösung mit der eigenen Stimme aufnehmen.
 *
 * Steht immer erst dort, wo die Lösung schon offenliegt — siehe core/ton.js.
 * Ein Druck nimmt auf, der nächste beendet; danach lässt sich anhören, neu
 * aufnehmen oder löschen. Die Aufnahme gehört zur Kartenseite, nicht zur
 * Abfragerichtung: Einmal gesprochen, ist sie in beiden Richtungen da.
 *
 * Während der Aufnahme (6.12.2026, Wunsch des Nutzers) bleibt der Knopf,
 * wo er ist, und behält das Mikrofon; statt „Selbst sprechen“ steht darin
 * eine kleine Tonwelle (ui/Tonwelle.jsx) und die Zeit. Vorher kamen drei
 * Teile dazu, und die Zeile brach am Telefon um.
 */

import React, { useContext, useEffect, useRef, useState } from "react";
import { NurAnsehen } from "./korbprobe.js";
import {
  Tonband, HOECHSTDAUER, tonMoeglich, tonAblegen, tonLesen, tonAdresse,
  tonEntfernen, dauerAnzeige,
} from "../core/ton.js";
import { Knopf, SymbolKnopf } from "./basis.jsx";
import Tonwelle, { audioKontext } from "./Tonwelle.jsx";

export default function Tonaufnahme(props) {
  /* Im Probelauf aus dem Papierkorb wird nicht aufgenommen: Eine Aufnahme
     ginge an der stummen Datenbank vorbei in die echte. */
  return useContext(NurAnsehen) ? null : <Aufnahme {...props} />;
}

function Aufnahme({ cardId, seite, autoAbspielen = false, knapp = false, nurSymbol = false, nurWennDa = false }) {
  const [zustand, setZustand] = useState("lade");   // lade | leer | laeuft | vorhanden
  const [dauer, setDauer] = useState(0);
  const [sekunden, setSekunden] = useState(0);
  const [spielt, setSpielt] = useState(false);
  const [fehler, setFehler] = useState("");
  const band = useRef(null);
  const klang = useRef(null);
  const takt = useRef(null);
  const kontext = useRef(null);     // für die Tonwelle, im Tipp angelegt
  const [spur, setSpur] = useState(null);
  const beginn = useRef(0);
  const zeile = useRef(null);
  /* Breite von „Selbst sprechen“: Der laufende Knopf behält sie, damit
     nichts daneben verrutscht. */
  const [breite, setBreite] = useState(0);

  const kontextZu = () => {
    kontext.current?.close?.().catch(() => {});
    kontext.current = null;
    setSpur(null);
  };

  /* Beim Kartenwechsel neu nachsehen — und eine laufende Aufnahme abbrechen,
     damit das Mikrofon nicht offen bleibt. */
  useEffect(() => {
    let aus = false;
    setZustand("lade"); setFehler(""); setSpielt(false);
    tonLesen(cardId, seite).then((rec) => {
      if (aus) return;
      setDauer(rec?.sekunden || 0);
      setZustand(rec ? "vorhanden" : "leer");
    }).catch(() => { if (!aus) setZustand("leer"); });
    return () => {
      aus = true;
      clearInterval(takt.current);
      band.current?.abbrechen();
      band.current = null;
      kontext.current?.close?.().catch(() => {});
      kontext.current = null;
      if (klang.current) { klang.current.pause(); klang.current = null; }
    };
  }, [cardId, seite]);

  /*
   * Abspielen (19.12.2026, Nutzer: „ich kann es nicht noch einmal
   * abspielen“). Vorher holte der Tipp die Aufnahme erst aus der Datenbank
   * und rief `play()` nach diesem Warten — Safari am iPhone rechnet das nicht
   * mehr dem Tipp zu und spielt nicht. Jetzt liegt das Klangelement fertig
   * geladen bereit, sobald es eine Aufnahme gibt; der Tipp spielt sofort von
   * vorn oder hält an. Kann der Browser das Format nicht (etwa eine am PC
   * aufgenommene WebM-Datei auf einem älteren iPhone), steht das da.
   */
  const [fassung, setFassung] = useState(0);   // zählt neue Aufnahmen, lädt neu
  useEffect(() => {
    if (zustand !== "vorhanden") return undefined;
    let aus = false;
    tonAdresse(cardId, seite).then((url) => {
      if (aus || !url) return;
      if (!klang.current) klang.current = new Audio();
      const a = klang.current;
      a.preload = "auto";
      a.onended = () => setSpielt(false);
      a.onpause = () => setSpielt(false);
      a.onplay = () => setSpielt(true);
      a.onerror = () => {
        setSpielt(false);
        setFehler("Diese Aufnahme lässt sich auf diesem Gerät nicht abspielen. Nimm sie hier neu auf.");
      };
      if (a.src !== url) { a.src = url; a.load(); }
      if (autoAbspielen) a.play().catch(() => setSpielt(false));
    });
    return () => { aus = true; };
  }, [zustand, cardId, seite, fassung, autoAbspielen]);

  const abspielen = () => {
    const a = klang.current;
    if (!a || !a.src) return;
    if (!a.paused) { a.pause(); a.currentTime = 0; return; }
    setFehler("");
    try { a.currentTime = 0; } catch (e) { /* noch nicht geladen */ }
    a.play().catch((e) => {
      setSpielt(false);
      if (e?.name === "NotSupportedError")
        setFehler("Diese Aufnahme lässt sich auf diesem Gerät nicht abspielen. Nimm sie hier neu auf.");
    });
  };

  const beenden = async () => {
    clearInterval(takt.current);
    kontextZu();
    if (!band.current) return;
    const ergebnis = await band.current?.stop().catch(() => null);
    band.current = null;
    if (!ergebnis) { setZustand(dauer ? "vorhanden" : "leer"); return; }
    await tonAblegen(cardId, seite, ergebnis.blob, ergebnis.sekunden);
    setDauer(ergebnis.sekunden);
    setFehler("");
    setFassung((n) => n + 1);
    setZustand("vorhanden");
  };

  const aufnehmen = async () => {
    setFehler("");
    if (band.current) return;            // ein zweiter Tipp während des Anlaufens
    setBreite(zeile.current?.querySelector(".knopf")?.offsetWidth || 0);
    kontext.current = audioKontext();    // noch im Tipp, sonst bleibt er am iPhone stumm
    band.current = new Tonband();
    try {
      await band.current.start();
    } catch (e) {
      band.current = null;
      kontextZu();
      /* Der häufigste Fall ist die verweigerte Freigabe — und die kommt auf
         dem iPad auch dann, wenn die Seite nicht über https läuft. */
      setFehler(e?.name === "NotAllowedError"
        ? "Kein Zugriff aufs Mikrofon. Erlaube ihn in den Browsereinstellungen für diese Seite."
        : "Aufnahme nicht möglich: " + (e?.message || "unbekannter Grund"));
      setZustand(dauer ? "vorhanden" : "leer");
      return;
    }
    setSekunden(0);
    setSpur(band.current.spur);
    setZustand("laeuft");
    /* Die Zeit aus der Uhr, nicht hochgezählt; und das Beenden außerhalb des
       Zustandsaktualisierers — React ruft ihn im Prüflauf doppelt auf. */
    beginn.current = Date.now();
    takt.current = setInterval(() => {
      const s = Math.floor((Date.now() - beginn.current) / 1000);
      setSekunden(Math.min(s, HOECHSTDAUER));
      if (s >= HOECHSTDAUER) beenden();
    }, 250);
  };

  const loeschen = async () => {
    if (klang.current) { klang.current.pause(); klang.current.removeAttribute("src"); }
    await tonEntfernen(cardId, seite);
    setDauer(0); setZustand("leer");
  };

  if (!tonMoeglich()) return null;
  if (zustand === "lade" || (nurWennDa && zustand === "leer")) return null;

  const halt = (fn) => (e) => { e.stopPropagation(); fn(); };

  return (
    <div ref={zeile} className="ton-zeile reihe umbruch" onClick={(e) => e.stopPropagation()}>
      {zustand === "laeuft" ? (
        <>
          <Knopf art="klein" className="ton-laeuft" symbol="mikro" onClick={halt(beenden)}
            aria-label={"Aufnahme beenden, " + dauerAnzeige(sekunden) + " von höchstens " + dauerAnzeige(HOECHSTDAUER)}
            title="Tippen beendet die Aufnahme" style={breite ? { minWidth: breite } : undefined}>
            <Tonwelle kontext={kontext.current} spur={spur} />
            <span className="mono ton-zeit">{dauerAnzeige(sekunden)}</span>
          </Knopf>
        </>
      ) : zustand === "vorhanden" ? (
        <>
          <Knopf art="klein" symbol={spielt ? "stopp" : "abspielen"} onClick={halt(abspielen)}
            aria-label={spielt ? "Eigene Stimme anhalten" : "Eigene Stimme abspielen"}>
            Eigene Stimme
          </Knopf>
          <span className="klein blass mono">{dauerAnzeige(dauer)}</span>
          <SymbolKnopf symbol="mikro" titel="Neu aufnehmen" art="leer klein"
            onClick={halt(aufnehmen)} />
          <SymbolKnopf symbol="muell" titel="Aufnahme löschen" art="leer klein"
            onClick={halt(loeschen)} />
        </>
      ) : (
        <>
          {nurSymbol ? (
            <SymbolKnopf symbol="mikro" titel="Selbst sprechen: die Lösung laut aufnehmen" art="klein"
              onClick={halt(aufnehmen)} />
          ) : (
            <Knopf art="klein" symbol="mikro" onClick={halt(aufnehmen)}>
              Selbst sprechen
            </Knopf>
          )}
          {!knapp && !nurSymbol && (
            <span className="klein blass">
              Lies die Lösung laut vor, die eigene Stimme bleibt besser haften.
            </span>
          )}
        </>
      )}
      {fehler && <div className="klein" style={{ color: "var(--rot)", width: "100%" }}>{fehler}</div>}
    </div>
  );
}
