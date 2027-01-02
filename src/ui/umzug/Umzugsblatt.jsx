/*
 * „Anchor ist umgezogen“: die drei Wege (Regel 314).
 *   A  ohne Konto im Browser: Ein Tipp, und alles geht ins neue Fenster hinüber
 *   B  mit Konto: abgleichen, drüben anmelden
 *   C  als App auf dem iPhone, und wenn A nicht geht: mit einer Datei
 */
import React, { useEffect, useRef, useState } from "react";
import * as wolke from "../../core/cloud.js";
import { herunterladen } from "../../core/datei.js";
import { alsAppGeoeffnet, istApple } from "../../core/erinnerung.js";
import { dateiname } from "../../core/sicherung.js";
import { useDaten, useWolkeStand } from "../../core/store.jsx";
import { umzugLink, zaehlen } from "../../core/umzug.js";
import { hinueberschicken, mitnahmeLink, zufallswert } from "../../core/umzugspost.js";
import { anzahl } from "../../core/util.js";
import { Dialog, Knopf } from "../basis.jsx";
import { kopieren } from "../einstellungen/teile.jsx";

const GRUENDE = {
  blockiert: "Der Browser hat das neue Fenster nicht geöffnet. Erlaube es und versuch es noch einmal, oder nimm eine Datei.",
  zu: "Das neue Fenster ist zugegangen, bevor alles drüben war. Hier fehlt nichts.",
  still: "Die neue Adresse antwortet nicht. Hier fehlt nichts.",
  aelter: "An der neuen Adresse läuft noch eine ältere Fassung. Lade sie dort neu und versuch es noch einmal.",
  ablage: "Der Link ließ sich nicht kopieren. Du findest ihn auch unter Cloud und Geräte, „Weiteres Gerät verbinden“.",
  unvollstaendig: "Es ist nicht alles angekommen. Hier fehlt nichts. Versuch es noch einmal, doppelt wird dabei nichts.",
};

/** Das iPhone kann als Symbol auf dem Home-Bildschirm kein zweites Anchor mit eigenem Speicher erreichen. */
const nurMitDatei = () => alsAppGeoeffnet() && istApple();

export default function Umzugsblatt({ ziel, abgleichen, aufUmgezogen = null, aufSchliessen }) {
  const { stapel, karten, umzugspaket, alsSicherung } = useDaten();
  const wolkeStand = useWolkeStand();
  const [konto, setKonto] = useState(undefined);
  const [weg, setWeg] = useState(nurMitDatei() ? "datei" : "fenster");
  const [stand, setStand] = useState({ art: "bereit" });
  const [gesichert, setGesichert] = useState(false), [kopiert, setKopiert] = useState(false), [begonnen, setBegonnen] = useState(false);
  /* Ein Abgleich von vorhin genügt nicht: Seither kann etwas dazugekommen sein. */
  const vorhin = useRef(wolkeStand);
  const zugang = useRef(null);
  useEffect(() => {
    wolke.zugangLesen().then((z) => { zugang.current = z; }).catch(() => {});
    wolke.sitzung().catch(() => null).then((s) => { setKonto(Boolean(s)); if (s) setWeg("konto"); });
  }, []);
  const zahlen = zaehlen({ stapel, karten }), laeuft = stand.art === "laeuft";
  const menge = anzahl(zahlen.stapel, "Stapel", "Stapel") + " mit " + anzahl(zahlen.karten, "Karte", "Karten");

  /* Das Fenster muss unmittelbar im Tipp aufgehen, sonst hält der Browser es für Werbung. */
  const schicken = async () => {
    const zufall = zufallswert(), fenster = window.open(mitnahmeLink(ziel, zufall, window.location.href), "_blank");
    if (!fenster) { setStand({ art: "fehler", grund: "blockiert" }); return; }
    setStand({ art: "laeuft", teil: 0 });
    try {
      const e = await hinueberschicken({ fenster, adresse: ziel, zufall, paket: umzugspaket, fortschritt: (teil) => setStand({ art: "laeuft", teil }) });
      setStand(e.stimmt ? { art: "fertig" } : { art: "fehler", grund: "unvollstaendig" });
    } catch (f) { setStand({ art: "fehler", grund: GRUENDE[f.message] ? f.message : "unvollstaendig" }); }
  };
  const sichern = async () => { herunterladen(dateiname("voll"), JSON.stringify(await alsSicherung({ mitMedien: true })), "application/json"); setGesichert(true); };
  const oeffnen = (mitZugang) => { setBegonnen(true); window.open(umzugLink(mitZugang ? zugang.current : null, { ...zahlen, zeit: Date.now() }, ziel), "_blank"); };
  /* Das neue Symbol auf dem iPhone öffnet keinen Link. Zugang und Zahlen gehen darum über die Zwischenablage hinüber. */
  const inApp = nurMitDatei(), linkText = () => umzugLink(zugang.current, { ...zahlen, zeit: Date.now() }, ziel);
  const linkKopieren = async () => { if (await kopieren(linkText())) setKopiert(true); else setStand({ art: "fehler", grund: "ablage" }); };
  const umgezogen = () => { aufUmgezogen?.(); aufSchliessen(); };

  if (stand.art === "fertig") return (
    <Dialog titel="Alles ist angekommen" aufSchliessen={umgezogen} fuss={<Knopf art="voll" onClick={umgezogen}>Fertig</Knopf>}>
      <p className="oben-0">Lern ab jetzt im neuen Fenster weiter. Hier bleibt alles stehen, gelöscht wird nichts.</p>
    </Dialog>);

  const seither = wolkeStand !== vorhin.current, abgeglichen = seither && wolkeStand.zustand === "gut", gleichtAb = wolkeStand.zustand === "arbeitet";
  const wege = {
    fenster: {
      fuss: <Knopf art="voll" disabled={laeuft || konto === undefined} onClick={schicken}>{laeuft ? "Zieht um …" : stand.art === "fehler" ? "Noch einmal versuchen" : "Mit allen Stapeln umziehen"}</Knopf>,
      inhalt: laeuft ? <div role="status"><p className="oben-0">Lass beide Fenster offen.</p><div className="abruf-balken" aria-hidden="true"><span><i style={{ transform: `scaleX(${stand.teil})` }} /></span></div></div>
        : <><p className="oben-0">Anchor hat eine neue Adresse. Deine {menge} kommen mit, samt Lernstand, Bildern und Punkten.</p>
          <p className="neben">Hier wird nichts gelöscht.</p></>,
    },
    konto: {
      fuss: <Knopf art="voll" disabled={gleichtAb} onClick={() => (!abgeglichen ? abgleichen(true) : inApp && !kopiert ? linkKopieren() : oeffnen(!inApp))}>{gleichtAb ? "Gleicht ab …" : !abgeglichen ? "Abgleichen" : inApp && !kopiert ? "Link kopieren" : "Neue Adresse öffnen"}</Knopf>,
      inhalt: <>{seither && wolkeStand.zustand === "fehler" && <p className="auskunft schlecht" role="alert">Der Abgleich hat nicht geklappt: {wolkeStand.text} Du kannst auch ohne Konto umziehen.</p>}
        <p className="oben-0">Anchor hat eine neue Adresse. Deine {menge} kommen über dein Konto mit. Passwort und Anmeldung kommen nicht mit.</p>
        {inApp ? <ol className="anleitung"><li>Hier alles abgleichen und dann den Link kopieren.</li><li>Die neue Adresse öffnen, dort auf Teilen und „Zum Home-Bildschirm“ tippen und Anchor über das neue Symbol starten.</li>
          <li>Dort „Ich habe ein Konto oder eine Einladung“, „Aus meinem Konto“ und „Projekt eintragen“ wählen, den Link ins erste Feld einfügen und dich anmelden.</li><li>In den Einstellungen steht dann, ob alle Karten da sind.</li></ol>
          : <ol className="anleitung"><li>Hier alles abgleichen.</li><li>Die neue Adresse öffnen und dich dort einmal anmelden.</li><li>Dort steht dann, ob alle Karten da sind.</li></ol>}
        <p className="neben">Hast du ein eigenes Supabase-Projekt, trag dort zuerst {ziel} bei den erlaubten Adressen ein.</p></>,
    },
    datei: {
      fuss: <Knopf art="voll" onClick={gesichert ? () => oeffnen(false) : sichern}>{gesichert ? "Neue Adresse öffnen" : "Alles sichern"}</Knopf>,
      inhalt: <><p className="oben-0">Anchor hat eine neue Adresse. Deine {menge} ziehen mit einer Datei um.</p>
        <ol className="anleitung"><li>Alles sichern{istApple() ? " und die Datei in „Dateien“ ablegen" : ""}.</li>
          <li>Die neue Adresse öffnen{istApple() ? ", dort auf Teilen und „Zum Home-Bildschirm“ tippen und Anchor über das neue Symbol starten" : ""}.</li>
          <li>Dort „Ich habe ein Konto oder eine Einladung“ wählen und die Datei antippen.</li></ol></>,
    },
  };
  const w = wege[weg];
  return (
    <Dialog titel="Anchor ist umgezogen" aufSchliessen={laeuft ? () => {} : aufSchliessen}
      fuss={<>{begonnen ? <Knopf onClick={umgezogen}>Alles ist drüben</Knopf> : !laeuft && <Knopf onClick={aufSchliessen}>Später</Knopf>}{w.fuss}</>}>
      {stand.art === "fehler" && (weg === "fenster" || stand.grund === "ablage") && <p className="auskunft schlecht" role="alert">{GRUENDE[stand.grund]}</p>}
      {w.inhalt}
      {!laeuft && weg !== "datei" && <button type="button" className="textknopf" onClick={() => setWeg(weg === "konto" && !nurMitDatei() ? "fenster" : "datei")}>{weg === "konto" ? "Ohne Konto umziehen" : "Lieber mit einer Datei"}</button>}
    </Dialog>
  );
}
