/*
 * Der erste Start bis zu den ersten Karten (core/erststart.js). Jahr und Fächer
 * werden erst am Ende geschrieben: Bis dahin lässt sich alles umentscheiden,
 * ohne dass etwas Angelegtes übrig bleibt.
 */

import React, { useEffect, useRef, useState } from "react";
import { fachStil } from "../../core/aussehen.js";
import { alsAppGeoeffnet } from "../../core/erinnerung.js";
import { FACHVORSCHLAEGE, fachDazu, fehlendeFaecher, gleichesFach, nachEinrichtung, schrittDavor } from "../../core/erststart.js";
import { SICHERUNG_MAX, dateiPruefen, fehlerSatz } from "../../core/grenzen.js";
import { pruefeSicherung } from "../../core/sicherung.js";
import { useDaten } from "../../core/store.jsx";
import { abiturSetzen, useAbitur } from "../abitur.js";
import { Wahl } from "../Abitur.jsx";
import { HakenZeile, Knopf, Symbol, SymbolKnopf } from "../basis.jsx";
import Cloud from "../einstellungen/Cloud.jsx";
import ErstellenBlatt from "../Erstellen.jsx";
import { freieFarbe } from "../Farbwahl.jsx";
import HomeAnleitung, { HOME_TITEL } from "../HomeBildschirm.jsx";
import { amHandy } from "../installieren.js";
import { gehe, jetzigerWeg, START } from "../wege.js";
import Ankerfeld from "./Ankerfeld.jsx";
import { useBlaetter, useSchmal } from "./blaetter.js";
import Probe from "./Probe.jsx";
import Rahmen, { Dran } from "./Rahmen.jsx";
import Tauchfeld from "./Tauchfeld.jsx";

function Willkommen({ setzen, nurAnsehen, aufSchliessen }) {
  const los = () => setzen({ schritt: "abi" });
  return (
    <Rahmen schritt="willkommen" weiter={los} aufSchliessen={aufSchliessen} fuss={<>
      <Knopf art="voll breit" onClick={los}>Loslegen</Knopf>
      {!nurAnsehen && <button type="button" className="abruf-leise" onClick={() => setzen({ schritt: "schon" })}>Ich habe ein Konto oder eine Einladung</button>}
    </>}>
      <h1>Lernen, was bleibt.</h1>
      <p className="neben">Anchor fragt dich ab, bis es sitzt. In einer Minute bist du startklar.</p>
    </Rahmen>
  );
}

/** Wer schon Karten hat: mit dem Konto oder der Datei vom alten Gerät. Nachgezählt wird beim Einlesen (Regel 314). */
function Schon({ setzen, ...rest }) {
  const { umzugAusDatei } = useDaten();
  const datei = useRef(null);
  const [lage, setLage] = useState({});
  const lesen = async (f) => {
    if (!f) return;
    setLage({ laeuft: true });
    try {
      const daten = JSON.parse(await dateiPruefen(f, SICHERUNG_MAX).text()), pruefung = pruefeSicherung(daten);
      if (!pruefung.gut) { setLage({ fehler: pruefung.probleme.join(" ") }); return; }
      const e = await umzugAusDatei(daten);
      if (e.stimmt) setzen({ schritt: "fertig" });
      else setLage({ fehler: e.fehlt + " Einträge der Datei waren unbrauchbar, alles andere ist da.", weiter: true });
    } catch (e) { setLage({ fehler: fehlerSatz(e, "Diese Datei lässt sich nicht lesen. Ist es eine Sicherung von Anchor?") }); }
    finally { if (datei.current) datei.current.value = ""; }
  };
  return (
    <Rahmen schritt="schon" {...rest} zurueck={lage.laeuft ? null : rest.zurueck} fuss={lage.weiter ? <Knopf art="voll breit" onClick={() => setzen({ schritt: "fertig" })}>Zur Startseite</Knopf> : null}>
      <h1>Willkommen zurück.</h1>
      <p className="neben" role="status">{lage.laeuft ? "Deine Karten ziehen ein …" : "Woher kommen deine Karten?"}</p>
      {lage.fehler && <p className="auskunft schlecht" role="alert">{lage.fehler}</p>}
      <input ref={datei} type="file" accept="application/json,.json" hidden onChange={(e) => lesen(e.target.files[0])} />
      <div className="erst-wege">
        <button type="button" className="erst-weg" disabled={lage.laeuft} onClick={() => datei.current?.click()}><Symbol name="hinauf" groesse={26} /><span><strong>Aus einer Datei</strong><span className="neben">Im alten Anchor unter „Alles sichern“ erstellt</span></span></button>
        <button type="button" className="erst-weg" disabled={lage.laeuft} onClick={() => setzen({ schritt: "konto" })}><Symbol name="wolke" groesse={26} /><span><strong>Aus meinem Konto</strong><span className="neben">Anmelden, oder mit einer Einladung eins anlegen</span></span></button>
      </div>
    </Rahmen>
  );
}

function Abi({ stand, setzen, ...rest }) {
  const abi = stand.abi || null, weiter = () => setzen({ schritt: "faecher" });
  const wahl = ({ jahr = null, tag = null }) => setzen({ abi: { jahr: tag ? Number(tag.slice(0, 4)) : jahr, tag } });
  return (
    <Rahmen schritt="abi" weiter={abi && weiter} {...rest} fuss={<Knopf art="voll breit" disabled={!abi} onClick={weiter}>Weiter</Knopf>}>
      <h1>Wann machst du Abitur?</h1>
      <Wahl abi={abi} setzen={wahl} />
      <div className="blatt-zeilen"><HakenZeile name="Ich lerne für etwas anderes" an={Boolean(abi && !abi.jahr)} tun={() => wahl({})} /></div>
    </Rahmen>
  );
}

function Faecher({ stand, setzen, ...rest }) {
  const { faecher = [], eigene = [], entwurf = "" } = stand;
  const [offen, setOffen] = useState(Boolean(entwurf));
  const kacheln = [...FACHVORSCHLAEGE, ...eigene.map((name) => ({ name, farbe: eigeneFarbe(eigene, name) }))];
  const dazu = () => setzen({ ...fachDazu(stand, entwurf), entwurf: "" });
  /* Steht noch ein Name im Feld, gilt er mit. */
  const weiter = () => setzen({ ...fachDazu(stand, entwurf), entwurf: "", schritt: "karten" });
  const anzahl = fachDazu(stand, entwurf).faecher.length;
  return (
    <Rahmen schritt="faecher" weiter={weiter} {...rest}
      fuss={<Knopf art="voll breit" onClick={weiter}>{!anzahl ? "Weiter ohne Fach" : anzahl === 1 ? "Weiter mit 1 Fach" : "Weiter mit " + anzahl + " Fächern"}</Knopf>}>
      <h1>Welche Fächer hast du?</h1>
      <p className="neben">Tipp sie an. Ändern kannst du das jederzeit.</p>
      <div className="erst-faecher">
        {kacheln.map(({ name, farbe }) => {
          const an = faecher.includes(name);
          return (
            <button key={name} type="button" aria-pressed={an} className={"erst-fach" + (an ? " fach" : "")} style={an ? fachStil(farbe) : undefined}
              onClick={() => setzen({ faecher: an ? faecher.filter((f) => f !== name) : [...faecher, name] })}>
              <span lang="de">{name}</span><Symbol name={an ? "haken" : "plus"} groesse={20} strokeWidth={2} /></button>);
        })}
      </div>
      {offen ? (
        <form className="erst-eigenes" onSubmit={(e) => { e.preventDefault(); dazu(); }}>
          <input className="feld" autoFocus value={entwurf} maxLength={60} placeholder="Name, etwa Kunst" aria-label="Anderes Fach" enterKeyHint="done"
            onChange={(e) => setzen({ entwurf: e.target.value })} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setzen({ entwurf: "" }); setOffen(false); } }} />
          <SymbolKnopf type="submit" symbol="plus" titel="Fach dazu" disabled={!entwurf.trim()} />
        </form>
      ) : <Knopf art="breit" onClick={() => setOffen(true)}>Anderes Fach eintragen</Knopf>}
    </Rahmen>
  );
}

/** Jedes eigene Fach bekommt die nächste freie Farbe, vor und nach dem Anlegen dieselbe. */
function eigeneFarbe(eigene, name) {
  const vergeben = FACHVORSCHLAEGE.map((f) => ({ farbe: f.farbe }));
  for (const e of eigene) {
    const farbe = freieFarbe(vergeben);
    if (e === name) return farbe;
    vergeben.push({ farbe });
  }
  return freieFarbe(vergeben);
}

function Karten({ setzen, fertig, vorher, nurAnsehen, ...rest }) {
  const { stapelAnlegen, stapelAendern } = useDaten();
  const [blatt, setBlatt] = useState(false), laeuft = useRef(false);
  /* Führt ein Weg wirklich in einen Stapel, ist die Einrichtung zu Ende; die Hinweise warten auf der
     Startseite. Einmal angemeldet, nicht bei jedem Zeichnen: Das Gerüst horcht zuerst und zeichnet
     dazwischen neu, der Horcher wäre dann gerade abgemeldet. */
  const ende = useRef(null);
  ende.current = () => { if (/^\/(stapel|fach|ordner)\b/.test(jetzigerWeg())) fertig(false); };
  useEffect(() => {
    const auf = () => ende.current();
    window.addEventListener("hashchange", auf);
    return () => window.removeEventListener("hashchange", auf);
  }, []);
  const schreiben = async () => {
    if (nurAnsehen) { fertig(); return; }
    if (laeuft.current) return;
    laeuft.current = true;
    const fachId = await vorher();
    const s = await stapelAnlegen("Neuer Stapel", null);
    if (fachId) await stapelAendern(s.id, { subjectId: fachId });
    gehe("/stapel/" + s.id + "/bearbeiten");
  };
  const Weg = ({ symbol, name, zusatz, tun }) => (
    <button type="button" className="erst-weg" onClick={tun}><Symbol name={symbol} groesse={26} /><span><strong>{name}</strong><span className="neben">{zusatz}</span></span></button>);
  return (
    <>
      <Rahmen schritt="karten" {...rest} zurueck={blatt ? null : rest.zurueck} fuss={<button type="button" className="abruf-leise" onClick={() => fertig()}>Überspringen</button>}>
        <h1>Woher kommen deine ersten Karten?</h1>
        <p className="neben">Karten zu einem Thema bilden einen Stapel.</p>
        <div className="erst-wege">
          <Weg symbol="abspielen" name="Erst ausprobieren" zusatz="An einer Englisch-Vokabel, ganz kurz" tun={() => setzen({ schritt: "probe", probe: null })} />
          <Weg symbol="stift" name="Selbst schreiben" zusatz="Frage und Antwort eintippen" tun={schreiben} />
          <Weg symbol="hinauf" name="Mitbringen" zusatz="Aus Foto, Text, Datei oder Quizlet" tun={() => (nurAnsehen ? fertig() : setBlatt(true))} />
        </div>
      </Rahmen>
      {blatt && <ErstellenBlatt anfang="mitbringen" vorher={vorher} aufSchliessen={() => setBlatt(false)} />}
    </>
  );
}

/** Nach der Einrichtung, vor den Hinweisen und den Beispielen: Auf dem iPhone legte man die sonst zweimal an. */
function Home({ setzen, aufSchliessen }) {
  const spaeter = () => setzen({ schritt: "hinweise", hinweis: 0 });
  return (
    <Rahmen schritt="home" zurueck={null} aufSchliessen={aufSchliessen} fuss={<button type="button" className="abruf-leise" onClick={spaeter}>Später, im Browser weiter</button>}>
      <h1>{HOME_TITEL}</h1>
      <HomeAnleitung />
    </Rahmen>
  );
}

/** Was gerade zu sehen ist. Die Karte zur Probe liegt über dem Wasser, danach kommt es wieder. */
const bildVon = ({ schritt, probe }) => (schritt !== "probe" ? schritt : probe?.note ? "gesunken" : "probe");

/** Das Wasser steht außen und bleibt über alle Schritte dasselbe Element: Nur so geht seine Bewegung weiter, statt neu zu beginnen. */
export default function Erststart({ stand, ...p }) {
  const bild = bildVon(stand), schmal = useSchmal();
  const { huelle, liste } = useBlaetter(bild, stand, schmal);
  return (
    <div ref={huelle} className={"erststart" + (schmal ? "" : " " + bild)}>
      {schmal ? <Tauchfeld /> : <Ankerfeld schritt={bild} />}
      {liste.map((b) => (
        <div key={b.bild} data-bild={b.bild} className={"erst-blatt " + b.bild + (b.bild === bild ? "" : " alt")} inert={b.bild !== bild}>
          <Dran value={b.bild === bild}><Schritt {...p} stand={b.stand} /></Dran>
        </div>))}
    </div>
  );
}

function Schritt({ stand, setzen, nurAnsehen, abgleichen }) {
  const { faecher, fachAnlegen } = useDaten();
  const abi = useAbitur();
  const vorhanden = useRef(faecher);
  vorhanden.current = faecher;

  /* Beim Ansehen steht da, was gilt; geändert wird davon nichts. */
  useEffect(() => {
    if (!nurAnsehen || stand.faecher) return;
    const namen = faecher.filter((f) => !f.deleted).map((f) => f.name);
    const wahl = namen.reduce((w, n) => fachDazu(w, n), {});
    setzen({ abi: abi && { jahr: abi.jahr, tag: abi.tag }, faecher: wahl.faecher || [], eigene: wahl.eigene || [] });
  }, [nurAnsehen]);

  /** Jahr und Fächer schreiben, auch mehrmals ohne Doppelte. Zurück kommt das Fach, wenn es nur eines ist. */
  const arbeit = useRef(null);
  const einrichten = () => {
    if (nurAnsehen) return Promise.resolve(null);
    arbeit.current ??= (async () => {
      abiturSetzen(stand.abi || {});
      const gewaehlt = stand.faecher || [], eigene = stand.eigene || [];
      const neu = [];
      for (const name of fehlendeFaecher(gewaehlt, vorhanden.current)) {
        const farbe = FACHVORSCHLAEGE.find((f) => f.name === name)?.farbe || eigeneFarbe(eigene, name);
        neu.push(await fachAnlegen(name, farbe));
      }
      if (gewaehlt.length !== 1) return null;
      return [...neu, ...vorhanden.current].find((f) => f && !f.deleted && gleichesFach(f.name, gewaehlt[0]))?.id || null;
    })().finally(() => { arbeit.current = null; });
    return arbeit.current;
  };
  const fertig = async (hin = true) => {
    await einrichten();
    if (hin && jetzigerWeg() !== START) gehe(START);
    setzen({ schritt: nachEinrichtung({ amHandy: amHandy(), alsApp: alsAppGeoeffnet() }), hinweis: 0 });
  };

  const davor = schrittDavor(stand.schritt);
  const rest = { setzen, stand, zurueck: davor && (() => setzen({ schritt: davor })), aufSchliessen: nurAnsehen ? () => setzen({ schritt: "fertig" }) : null };

  if (stand.schritt === "schon") return <Schon setzen={setzen} {...rest} />;
  if (stand.schritt === "konto") {
    /* Angemeldet ist man nicht neu: Der Rest entfällt, die Karten kommen mit dem Abgleich. */
    const da = () => { if (jetzigerWeg() !== START) gehe(START); setzen({ schritt: "fertig" }); };
    return <Rahmen schritt="konto" zurueck={rest.zurueck}><h1>Dein Konto</h1><Cloud aufAbgleich={abgleichen} aufAngemeldet={da} /></Rahmen>;
  }
  if (stand.schritt === "home") return <Home {...rest} />;
  if (stand.schritt === "abi") return <Abi {...rest} />;
  if (stand.schritt === "faecher") return <Faecher {...rest} />;
  if (stand.schritt === "karten") return <Karten {...rest} nurAnsehen={nurAnsehen} fertig={fertig} vorher={einrichten} />;
  if (stand.schritt === "probe") return <Probe {...rest} fertig={fertig} />;
  return <Willkommen {...rest} nurAnsehen={nurAnsehen} />;
}
