/*
 * Mehr: wo du stehst, anders lernen, verwalten. Ganz oben steht, was etwas
 * von dir will (früher die Glocke) — nur, wenn es etwas gibt.
 */

import React, { useEffect, useMemo, useState } from "react";
import { sucheOeffnen } from "./stapel/Suche.jsx";
import { useDaten, useWolkeStand } from "../core/store.jsx";
import { gehe } from "./wege.js";
import { fehlerListe, gesternZumUeben, nurVorhandene } from "../core/fehler.js";
import { einschaetzung } from "../core/rueckblick.js";
import { verlauf, wochenBeginn, summe, dauerText, UNGEMESSEN } from "../core/lernzeit.js";
import { zaehltFuerTag } from "../core/straehne.js";
import { ABI_MAX, abiStand } from "../core/noten.js";
import { mitteilungenBilden, verworfenAufraeumen, RUHE } from "../core/mitteilungen.js";
import { seitenFuer } from "../core/kartenseiten.js";
import { updateAnwenden } from "../core/aktualisierung.js";
import { useNeueFassung } from "./Meldungen.jsx";
import { useLernzeiten } from "./lernzeiten.js";
import { Knopf, SymbolKnopf, Zeile } from "./basis.jsx";
import Formel from "./Formel.jsx";
import Seite from "./Seite.jsx";

/** Was etwas zu tun gibt: Klausur, ruhender Stapel, lange nicht gelernt, Cloud. */
function Mitteilungen() {
  const { stapel, ordner, faecher, karten, zustaende, reviews, stapelVon, einstellungen, setzeEinstellung, stapelAendern } = useDaten();
  const wolkeStand = useWolkeStand();
  const verworfen = einstellungen.mitteilungenVerworfen || {};
  const [takt, setTakt] = useState(0);
  useEffect(() => { const t = setInterval(() => setTakt((x) => x + 1), 15 * 60000); return () => clearInterval(t); }, []);
  const liste = useMemo(() => mitteilungenBilden({ stapel, ordner, faecher, karten, zustaende, reviews, stapelVon, verworfen }),
    [stapel, ordner, faecher, karten, zustaende, reviews, stapelVon, verworfen, takt]);
  const cloud = wolkeStand.zustand === "fehler";
  const neueFassung = useNeueFassung();
  if (!liste.length && !cloud && !neueFassung) return null;
  const weg = (m) => setzeEinstellung("mitteilungenVerworfen",
    verworfenAufraeumen({ ...verworfen, [m.id]: Date.now() + RUHE[m.art] }));
  return (
    <div className="mitteilungen knopfbreit" role="region" aria-label="Mitteilungen">
      {neueFassung && (
        <div className="mitteilung">
          <p>Eine neue Fassung von Anchor ist da.</p>
          <div><Knopf art="klein" onClick={updateAnwenden}>Neu laden</Knopf></div>
        </div>
      )}
      {cloud && (
        <div className="mitteilung">
          <p>Der Abgleich hat zuletzt nicht geklappt. Deine Karten sind auf diesem Gerät sicher.</p>
          <div><Knopf art="klein" onClick={() => gehe("/einstellungen/cloud")}>Nachsehen</Knopf></div>
        </div>
      )}
      {liste.map((m) => (
        <div key={m.id} className="mitteilung">
          <p>{m.text}</p>
          <div>
            {m.art === "ruht" && <Knopf art="klein" onClick={() => stapelAendern(m.stapelId, { ruht: null })}>Zurückholen</Knopf>}
            <Knopf art={"klein" + (m.art === "ruht" ? " leer" : "")} onClick={() => gehe(m.weg)}>Ansehen</Knopf>
            <Knopf art="klein leer" onClick={() => weg(m)}>{m.art === "ruht" ? "Später" : "Ausblenden"}</Knopf>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Mehr() {
  const { reviews, karten, zustaende, stapelVon, einstellungen, notenfaecher } = useDaten();
  const bloecke = useLernzeiten(), { heftWeg } = einstellungen;
  const letzter = useMemo(() => {
    const e = nurVorhandene(fehlerListe(reviews, { weg: heftWeg }), karten).sort((a, b) => b.zuletzt - a.zuletzt)[0];
    const karte = e && karten.find((k) => k.id === e.cardId);
    return karte ? seitenFuer(karte, e.richtung).frage : null;
  }, [reviews, karten, heftWeg]);
  const gestern = useMemo(() => gesternZumUeben({ reviews, karten, zustaende, stapelVon, weg: heftWeg }).length, [reviews, karten, zustaende, stapelVon, heftWeg]);
  const stufen = useMemo(() => einschaetzung(reviews).stufen, [reviews]);
  const woche = useMemo(() => {
    const tage = verlauf(bloecke || [], "tag", 7).map((s) => s.lernen);
    const ab = wochenBeginn(Date.now()), s = summe(bloecke || [], ab);
    const text = dauerText(s.lernen, reviews.filter((r) => !r.deleted && r.zeit >= ab && zaehltFuerTag(r)).length);
    return { tage, hoechst: Math.max(...tage, 1), text: text === UNGEMESSEN ? "Diese Woche " + text : text + " diese Woche" };
  }, [bloecke, reviews]);
  const abi = useMemo(() => abiStand(notenfaecher, einstellungen.ziele?.abi ?? null), [notenfaecher, einstellungen.ziele]);
  const sicher = stufen[1];
  return (
    <Seite titel="Mehr" className="spalten" rechts={<>
      <SymbolKnopf symbol="lupe" titel="Suchen" groesse={26} onClick={sucheOeffnen} />
      <SymbolKnopf symbol="regler" titel="Einstellungen" groesse={26} onClick={() => gehe("/einstellungen")} />
    </>}>
      <Mitteilungen />
      <div className="spalte-links">
      <h2 className="unten-16">Wo du stehst</h2>
      <div className="stand-karten">
        <button type="button" className="stand-karte breit" onClick={() => gehe("/fehler")}>
          <strong>Fehlerheft</strong>
          <span className="frage stand-frage">{letzter ? <Formel text={letzter} /> : "Noch leer"}</span>
          <span className="neben">{!letzter ? "Was du nicht wusstest, sammelt sich hier"
            : "Dein letzter Fehler" + (gestern ? ", " + (gestern === 1 ? "einer ist" : gestern + " sind") + " von gestern" : "")}</span>
        </button>
        <button type="button" className="stand-karte" onClick={() => gehe("/kalibrierung")}>
          <strong>Einschätzung</strong>
          <span className="stand-balken" aria-hidden="true">
            {[1, 2, 3].map((k) => <span key={k}><i style={{ width: Math.round((stufen[k].quote ?? 0) * 100) + "%" }} /></span>)}
          </span>
          <span className="neben">{sicher.anzahl ? "Sagst du „sicher“, stimmt es zu " + Math.round(sicher.quote * 100) + " %"
            : "Wie gut du dich kennst"}</span>
        </button>
        <button type="button" className="stand-karte" onClick={() => gehe("/statistik")}>
          <strong>Fortschritt</strong>
          <span className="stand-lote" aria-hidden="true">
            {woche.tage.map((t, i) => <i key={i} style={{ height: Math.round(6 + 64 * (t / woche.hoechst)) + "px" }} />)}
          </span>
          <span className="neben">{bloecke ? woche.text : " "}</span>
        </button>
      </div>
      <Zeile name="Punkte" onClick={() => gehe("/punkte")}
        wert={abi.hochgerechnet === null ? "" : Math.round(abi.hochgerechnet) + (abi.ziel === null ? " von " + ABI_MAX : ", Ziel " + abi.ziel)} />
      </div>
      <div className="spalte-rechts">
      <h2 className="mehr-erste unten-12">Anders lernen</h2>
      <Zeile className="mehr-weg" name="Erklären" wert="du erklärst, KI findet Lücken" onClick={() => gehe("/erklaeren")} />
      <Zeile className="mehr-weg" name="Schnellrunde" wert="quer durch, ohne Termine" onClick={() => gehe("/fragen")} />
      <Zeile className="mehr-weg" name="Prüfungen" wert="auf Zeit, ohne Hilfe" onClick={() => gehe("/pruefung")} />
      <h2 className="oben-32 unten-12">Verwalten</h2>
      <Zeile name="Ordner" onClick={() => gehe("/ordner")} />
      <Zeile name="Papierkorb" onClick={() => gehe("/papierkorb")} />
      <Zeile name="Einstellungen" onClick={() => gehe("/einstellungen")} />
      </div>
    </Seite>
  );
}
