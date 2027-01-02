/*
 * Einstellungen › Cloud und Geräte. Angemeldet: der Stand, ein Knopf zum
 * Abgleichen und alles zum Konto. Sonst: anmelden, davor einmal Adresse und
 * Schlüssel des eigenen Projekts.
 */

import React, { useEffect, useState } from "react";
import * as wolke from "../../core/cloud.js";
import { umzugAusText, umzugMerken } from "../../core/umzug.js";
import { datumKurz, tagesSchluessel } from "../../core/util.js";
import { Dialog, HilfeLink, Knopf, Zeile, useMerker } from "../basis.jsx";
import { zurueck } from "../wege.js";
import CloudErklaerung from "./CloudErklaerung.jsx";
import Einladungen, { useVerwalter } from "./Einladungen.jsx";
import Passwortblatt from "./Passwortblatt.jsx";
import { useCloud } from "./cloudlauf.js";
import Faktorblatt from "./Faktorblatt.jsx";
import { Auskunft, CodeFeld, kopieren } from "./teile.jsx";

const wann = (zeit) => (tagesSchluessel(zeit) === tagesSchluessel() ? "heute" : "am " + datumKurz(zeit))
  + " um " + new Date(zeit).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

function Anleitung({ aufSchliessen }) {
  return (
    <Dialog titel="So richtest du es ein" aufSchliessen={aufSchliessen} weit fuss={<Knopf art="voll" onClick={aufSchliessen}>Verstanden</Knopf>}>
      <ol className="anleitung">
        <li>Bei <a href="https://supabase.com" target="_blank" rel="noreferrer">supabase.com</a> ein kostenloses Projekt anlegen.</li>
        <li>Dort unter <strong>SQL Editor</strong> den Inhalt der Datei <strong>wolke.sql</strong> einfügen und ausführen. Kommt eine neue Fassung, führst du sie einfach noch einmal aus, deine Daten bleiben.</li>
        <li>Unter <strong>Project Settings, API</strong> die <strong>Project URL</strong> und den Schlüssel <strong>anon public</strong> kopieren und hier eintragen.</li>
        <li>Unter <strong>Authentication, URL Configuration</strong> die Adresse von Anchor als <strong>Site URL</strong> und unter <strong>Redirect URLs</strong> eintragen, sonst führen die Links aus den Mails ins Leere.</li>
        <li>Unter <strong>Authentication, Providers, Email</strong> sollte <strong>Confirm email</strong> an sein.</li>
        <li>Ein Konto anlegen und dich auf jedem Gerät damit anmelden. Adresse und Schlüssel kommen über „Weiteres Gerät verbinden“ dorthin.</li>
      </ol>
      <p className="neben oben-16">Das erste Konto verwaltet das Projekt. Alle anderen brauchen eine Einladung, die findest du nach dem Anmelden hier. Der Schlüssel darf öffentlich sein: Jedes Konto sieht nur seine eigenen Daten.</p>
    </Dialog>
  );
}

function Zugangsblatt({ cloud, fertig, aufSchliessen }) {
  const [z, setZ] = useState(cloud.zugang);
  const [umzug, setUmzug] = useState(null), [ausLink, setAusLink] = useState(false);
  const merken = async (e) => { e.preventDefault(); if (!(await cloud.zugangMerken(z))) return; if (umzug) umzugMerken(umzug); fertig(); };
  /* Ein eingefügter Link füllt beide Felder. Gemerkt wird erst mit dem Knopf. */
  const adresse = (text) => { const neu = wolke.zugangAusText(text); setAusLink(Boolean(neu)); setUmzug(neu && umzugAusText(text)); setZ(neu || { ...z, url: text }); };
  return (
    <Dialog titel="Dein Projekt" aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" type="submit" form="zugang" disabled={cloud.laeuft || !z.url || !z.key}>{cloud.laeuft ? "Prüfe …" : "Merken"}</Knopf>}>
      <form id="zugang" onSubmit={merken}>
        <p className="neben unten-16" role="status">{ausLink ? "Adresse und Schlüssel kommen aus dem Link. Tipp auf „Merken“." : "Hast du einen Link aus „Weiteres Gerät verbinden“, füg ihn ins erste Feld ein. Er füllt beide."}</p>
        <label className="beschriftung" htmlFor="zugang-url">Adresse (Project URL)</label>
        <input id="zugang-url" className="feld unten-16" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="https://xxxx.supabase.co" value={z.url} onChange={(e) => adresse(e.target.value)} />
        <label className="beschriftung" htmlFor="zugang-key">Öffentlicher Schlüssel</label>
        <input id="zugang-key" className="feld" autoCapitalize="none" autoCorrect="off" placeholder="sb_publishable_… oder eyJ…" value={z.key} onChange={(e) => setZ({ ...z, key: e.target.value })} />
        <p className="neben oben-12">Der Schlüssel heißt „publishable“ oder „anon“. Nimm niemals den „service_role“, er umgeht jeden Schutz.</p>
      </form>
      {cloud.meldung && !cloud.meldung.gut && <Auskunft gut={false}>{cloud.meldung.text}</Auskunft>}
    </Dialog>
  );
}

function Geraeteblatt({ zugang, aufSchliessen }) {
  const link = wolke.zugangAlsLink(zugang);
  const [kopiert, setKopiert] = useState(false);
  return (
    <Dialog titel="Weiteres Gerät" aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" onClick={async () => setKopiert(Boolean(await kopieren(link)))}>{kopiert ? "Kopiert" : "Link kopieren"}</Knopf>}>
      <p className="neben unten-16">Schick dir diesen Link und öffne ihn auf dem anderen Gerät. Dort fragt Anchor einmal, ob die Cloud {wolke.adressName(zugang.url)} gemeint ist, danach meldest du dich an. Die App auf dem iPhone öffnet keine Links: Füg ihn dort unter „Projekt eintragen“ ein. Dein Passwort steht nicht darin.</p>
      <input className="feld code" readOnly value={link} aria-label="Link" onFocus={(e) => e.target.select()} />
    </Dialog>
  );
}

/** `nurAnmelden`: beim ersten Start, wer ein Konto hat oder eingeladen ist. `anlegen`: gleich mit dem neuen Konto beginnen. */
function Anmeldung({ cloud, blatt, nurAnmelden = false, anlegen = false }) {
  const [kennung, setKennung] = useState("");
  const [wort, setWort] = useState("");
  const [neu, setNeu] = useState(anlegen);
  const da = wolke.eingerichtet(cloud.zugang);
  if (!da) {
    return (
      <>
        {nurAnmelden ? <p className="neben unten-24">Kopiere auf deinem anderen Gerät unter „Cloud und Geräte“, „Weiteres Gerät verbinden“ den Link und füg ihn hier unter „Projekt eintragen“ ein. Bist du eingeladen, nimm den Link aus der Einladung.</p>
          : <p className="neben unten-24">Mit einem eigenen, kostenlosen Projekt bei Supabase haben iPhone, iPad und PC denselben Stand. Ohne bleibt alles nur auf diesem Gerät.<HilfeLink frage="cloud" titel="Was macht die Cloud?" /></p>}
        <div className="knopfbreit unten-24"><Knopf art="voll breit" onClick={() => blatt("zugang")}>Projekt eintragen</Knopf></div>
        <Zeile name="So richtest du es ein" onClick={() => blatt("anleitung")} />
      </>);
  }
  const los = async (e) => { e.preventDefault(); if (await cloud.anmelden(kennung, wort, neu)) setWort(""); };
  return (
    <>
      {!nurAnmelden && <p className="neben unten-24">Mit Konto gleichen sich deine Geräte von selbst ab.<HilfeLink frage="cloud" titel="Was macht die Cloud?" /></p>}
      <form onSubmit={los} className="unten-24">
        <label className="beschriftung" htmlFor="kennung">E-Mail</label>
        <input id="kennung" className="feld unten-16" type="email" autoComplete="username" value={kennung} onChange={(e) => setKennung(e.target.value)} />
        <label className="beschriftung" htmlFor="passwort">Passwort</label>
        <input id="passwort" className="feld unten-24" type="password" autoComplete={neu ? "new-password" : "current-password"} value={wort} onChange={(e) => setWort(e.target.value)} />
        {neu && <p className="neben unten-24">Wem diese Cloud gehört, der kann technisch alles lesen, was darin liegt, auch deine Punkte.</p>}
        <div className="knopfbreit"><Knopf art="voll breit" type="submit" disabled={cloud.laeuft || !kennung || !wort}>{neu ? "Konto anlegen" : "Anmelden"}</Knopf></div>
      </form>
      <Zeile name={neu ? "Ich habe schon ein Konto" : "Neues Konto anlegen"} unter={neu ? "" : "geht nur mit einer Einladung"} onClick={() => setNeu(!neu)} />
      {!neu && <Zeile name="Passwort vergessen" unter={kennung.trim() ? "" : "trag oben erst deine E-Mail ein"} disabled={cloud.laeuft || !kennung.trim()} onClick={() => cloud.vergessen(kennung)} />}
      <Zeile name="Dein Projekt" unter="Adresse und Schlüssel" onClick={() => blatt("zugang")} />
      {!nurAnmelden && <Zeile name="Weiteres Gerät verbinden" onClick={() => blatt("geraet")} />}
      {!nurAnmelden && <Zeile name="So richtest du es ein" onClick={() => blatt("anleitung")} />}
    </>
  );
}

/* Mit dem Passwort angemeldet, aber der Code fehlt noch. */
function Codefrage({ cloud }) {
  const [code, setCode] = useState("");
  const los = async (e) => { e.preventDefault(); if (!(await cloud.bestaetigen(code))) setCode(""); };
  return (
    <>
      <p className="konto-name">{cloud.sitz.user?.email}</p>
      <p className="neben unten-24">Dein Konto hat einen zweiten Faktor. Ohne den Code gibt die Cloud nichts heraus.<HilfeLink frage="zweiter-faktor" titel="Zweiter Faktor" /></p>
      <form onSubmit={los} className="unten-24">
        <CodeFeld wert={code} setzen={setCode} className="unten-24" />
        <div className="knopfbreit"><Knopf art="voll breit" type="submit" disabled={cloud.laeuft || code.length !== 6}>{cloud.laeuft ? "Prüfe …" : "Bestätigen"}</Knopf></div>
      </form>
      <Zeile name="Hier abmelden" onClick={() => cloud.abmelden(false)} />
    </>
  );
}

function Konto({ cloud, blatt, aufAbgleich }) {
  const { wolkeStand: stand } = cloud;
  const verwalter = useVerwalter();
  const arbeitet = stand.zustand === "arbeitet";
  return (
    <>
      <p className="konto-name">{cloud.sitz.user?.email}</p>
      <p className="neben unten-24" role="status">{arbeitet ? stand.text : cloud.zuletzt ? "Zuletzt abgeglichen " + wann(cloud.zuletzt) : "Noch nicht abgeglichen"}<HilfeLink frage="cloud" titel="Was macht die Cloud?" /></p>
      {stand.zustand === "fehler" && <Auskunft gut={false} className="unten-24">{stand.text}</Auskunft>}
      <div className="knopfbreit unten-32"><Knopf art="voll breit" disabled={arbeitet} onClick={aufAbgleich}>{arbeitet ? "Gleicht ab …" : "Jetzt abgleichen"}</Knopf></div>
      <Zeile name="Weiteres Gerät verbinden" onClick={() => blatt("geraet")} />
      {verwalter && <Zeile name="Einladungen" unter="wer hier ein Konto anlegen darf" onClick={() => blatt("einladungen")} />}
      <Zeile name="Passwort ändern" onClick={() => cloud.setPasswort("aendern")} />
      {cloud.faktor && cloud.faktor.moeglich !== null && (cloud.faktor.moeglich || cloud.faktor.an
        ? <Zeile name="Zweiter Faktor" unter="ein Code zusätzlich zum Passwort" wert={cloud.faktor.an ? "an" : "aus"} onClick={() => blatt("faktor")} />
        : <Zeile name="Zweiter Faktor" unter="braucht die neue Fassung von wolke.sql" onClick={() => blatt("anleitung")} />)}
      <Zeile name="Abgleich neu beginnen" unter="wenn einem Gerät etwas fehlt" disabled={cloud.laeuft} onClick={cloud.vonVorn} />
      <Zeile name="Hier abmelden" onClick={() => cloud.abmelden(false)} />
      <Zeile name="Auf allen Geräten abmelden" onClick={() => cloud.abmelden(true)} />
      <Zeile name="Konto löschen" className="warnt" disabled={cloud.laeuft} onClick={cloud.kontoLoeschen} />
    </>
  );
}

/** `aufAngemeldet`: Beim ersten Start geht es hier nur ums Anmelden; danach wird es gerufen. */
export default function Cloud({ aufAbgleich, aufAngemeldet = null }) {
  const cloud = useCloud(aufAbgleich, { imErststart: Boolean(aufAngemeldet) });
  const angemeldet = Boolean(cloud.sitz) && !cloud.faktor?.offen;
  useEffect(() => { if (angemeldet && !wolke.rueckkehrOffen()) aufAngemeldet?.(); }, [angemeldet]);
  /* Wer über einen Link oder eine Mail kommt, weiß schon, worum es geht. */
  const [erklaert, setErklaert] = useMerker("hinweis:cloud", false);
  const [anlegen, setAnlegen] = useState(false);
  useEffect(() => { if (cloud.meldung || cloud.sitz) setErklaert(true); }, [cloud.meldung, cloud.sitz]);
  const [blatt, setBlatt] = useState(null);
  const zu = () => { setBlatt(null); if (cloud.meldung && !cloud.meldung.gut) cloud.setMeldung(null); };
  if (!cloud.zugang || cloud.sitz === undefined || (aufAngemeldet && angemeldet)) return null;
  if (!erklaert && !aufAngemeldet && !cloud.sitz && !cloud.meldung && !cloud.passwort)
    return <CloudErklaerung anlegen={() => { setAnlegen(true); setErklaert(true); }} ohne={() => { setErklaert(true); zurueck("/einstellungen"); }} />;
  return (
    <>
      {cloud.meldung && blatt !== "zugang" && <Auskunft gut={cloud.meldung.gut} className="unten-24">{cloud.meldung.text}</Auskunft>}
      {cloud.sitz && cloud.faktor?.offen ? <Codefrage cloud={cloud} /> : cloud.sitz ? <Konto cloud={cloud} blatt={setBlatt} aufAbgleich={aufAbgleich} /> : <Anmeldung cloud={cloud} blatt={setBlatt} nurAnmelden={Boolean(aufAngemeldet)} anlegen={anlegen} />}
      {blatt === "zugang" && <Zugangsblatt cloud={cloud} fertig={() => setBlatt(null)} aufSchliessen={zu} />}
      {blatt === "anleitung" && <Anleitung aufSchliessen={zu} />}
      {blatt === "geraet" && <Geraeteblatt zugang={cloud.zugang} aufSchliessen={zu} />}
      {blatt === "einladungen" && <Einladungen aufSchliessen={zu} />}
      {blatt === "faktor" && <Faktorblatt an={cloud.faktor?.an} aufSchliessen={zu}
        fertig={(text) => { setBlatt(null); cloud.sitzLesen(); cloud.setMeldung({ gut: true, text }); }} />}
      {cloud.passwort && <Passwortblatt art={cloud.passwort} mitCode={Boolean(cloud.faktor?.an) && (cloud.passwort === "aendern" || cloud.faktor.offen)} kennung={cloud.sitz?.user?.email} aufSchliessen={() => cloud.setPasswort(null)}
        fertig={(text) => { cloud.setPasswort(null); cloud.sitzLesen(); cloud.setMeldung({ gut: true, text }); }} />}
    </>
  );
}
