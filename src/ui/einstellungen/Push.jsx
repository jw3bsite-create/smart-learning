/*
 * Push: die Erinnerung bei geschlossener App über GitHub (core/push.js).
 * Einmal einrichten erzeugt ein Schlüsselpaar und ein Geheimnis; das kommt als
 * ANCHOR_PUSH zu GitHub, wo der Absender läuft. Danach schaltet man jedes
 * Gerät einzeln ein. Das sind zwei Schritte: Scheitert die Anmeldung des
 * Geräts, darf das Geheimnis nicht ungesehen verloren sein.
 */

import React, { useEffect, useState } from "react";
import * as wolke from "../../core/cloud.js";
import * as erinnerung from "../../core/erinnerung.js";
import * as push from "../../core/push.js";
import { nachricht } from "../../core/pushplan.js";
import { tagesSchluessel } from "../../core/util.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf } from "../basis.jsx";
import { Auskunft, SchalterZeile, kopieren } from "./teile.jsx";

const vor = (min) => (min < 60 ? min + " Minuten" : Math.round(min / 60) + " Stunden");

/* Was der Absender über dieses Gerät weiß: ob und warum eine Nachricht kommt. */
function Einblick() {
  const [e, setE] = useState(null);
  const [fehler, setFehler] = useState("");
  useEffect(() => { push.geraetEinblick().then(setE).catch((f) => setFehler(f.message)); }, []);
  if (fehler) return <Auskunft gut={false}>{fehler}</Auskunft>;
  if (!e) return null;
  const heute = e.plan?.[tagesSchluessel()];
  const alter = e.vorschauZeit ? ", Stand vor " + vor(Math.round((Date.now() - e.vorschauZeit) / 60000)) : "";
  const zeiten = e.zeitplan ? Object.values(e.zeitplan).flat().length : 0;
  return (
    <>
      <Auskunft gut={e.eingetragen && !e.zeitplanFehlt}>{!e.eingetragen ? "Der Absender kennt dieses Gerät nicht. Schalte es einmal aus und wieder ein."
        : e.zeitplanFehlt ? "Der Absender kennt nur eine Uhrzeit, ab " + e.stunde + " Uhr. Für mehrere braucht Supabase wolke.sql in Fassung 5."
          : "Der Absender kennt dieses Gerät" + (zeiten ? " mit " + zeiten + " Uhrzeiten in der Woche." : ", Nachricht ab " + e.stunde + " Uhr.")}</Auskunft>
      <Auskunft gut={heute !== undefined} className="oben-12">{heute === undefined ? "Für heute fehlt die Vorschau. Gleiche einmal unter Cloud und Geräte ab."
        : heute === 0 ? "Heute ist nichts fällig, darum kommt keine Nachricht." : nachricht(heute).text.slice(0, -1) + alter + "."}</Auskunft>
      <Auskunft gut={Boolean(e.letzte)} className="oben-12">{e.letzte ? "Letzte Nachricht am " + new Date(e.letzte.slice(0, 10) + "T12:00")
        .toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }) + (e.letzte.length > 10 ? " um " + e.letzte.slice(11) : "") + "."
        : "Bisher kam keine Nachricht."}</Auskunft>
    </>
  );
}

function Geheimnis({ wert, aufSchliessen }) {
  const [kopiert, setKopiert] = useState(false);
  return (
    <Dialog titel="Noch ein Schritt auf GitHub" aufSchliessen={aufSchliessen}
      fuss={<><Knopf onClick={async () => setKopiert(Boolean(await kopieren(wert)))}>{kopiert ? "Kopiert" : "Kopieren"}</Knopf>
        <Knopf art="voll" onClick={aufSchliessen}>Erledigt</Knopf></>}>
      <p className="neben unten-16">GitHub braucht dieses Geheimnis, um die Nachrichten zu verschicken. Es steht nur jetzt hier und wird nirgends gespeichert.</p>
      <textarea readOnly rows={4} value={wert} className="feld code" aria-label="Geheimnis" onFocus={(ev) => ev.target.select()} />
      <ol className="anleitung oben-16">
        <li>Auf GitHub dein Projekt <strong>smart-learning</strong> öffnen.</li>
        <li><strong>Settings</strong>, links <strong>Secrets and variables</strong>, <strong>Actions</strong>, <strong>New repository secret</strong>.</li>
        <li>Als Name <strong>ANCHOR_PUSH</strong>, darunter das Kopierte einsetzen, <strong>Add secret</strong>.</li>
        <li>Zum Ausprobieren <strong>Actions</strong>, <strong>Push-Erinnerung</strong>, <strong>Run workflow</strong>. Nach deiner Uhrzeit und mit fälligen Karten kommt die Nachricht sofort.</li>
      </ol>
    </Dialog>
  );
}

export default function Push({ e, setzeHier, aufSchliessen }) {
  const [lage, setLage] = useState({ stand: "laedt" });
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [geheimnis, setGeheimnis] = useState("");

  const pruefen = async () => {
    if (!push.unterstuetzt()) { setLage({ stand: "geht nicht" }); return; }
    try {
      if (!(await wolke.sitzung())) { setLage({ stand: "abgemeldet" }); return; }
      const [zugang, geraet, moeglich] = await Promise.all([push.zugangLesen(), push.geraetStand(), push.geraetMoeglich()]);
      setLage({ stand: "bereit", zugang, geraet, moeglich });
    } catch (f) { setLage({ stand: "fehler" }); setFehler(f.message); }
  };
  useEffect(() => { pruefen(); }, []);
  const tun = async (arbeit) => {
    setLaeuft(true); setFehler("");
    try { await arbeit(); await pruefen(); } catch (f) { setFehler(f.message); } finally { setLaeuft(false); }
  };
  const einrichten = async () => {
    if (lage.zugang && !(await bestaetigen({ titel: "Push neu einrichten?", ja: "Neu einrichten",
      text: "Es entsteht ein neues Geheimnis. Du musst es auf GitHub als ANCHOR_PUSH ersetzen und jedes Gerät noch einmal einschalten." }))) return;
    tun(async () => { const r = await push.einrichten(); setzeHier(false); setGeheimnis(r.geheimnis); });
  };
  const umschalten = (an) => tun(async () => {
    if (an) {
      /* Die Erlaubnis als Allererstes, solange der Tipp frisch ist. */
      await push.erlaubnisSichern();
      await push.geraetAnmelden({ oeffentlich: lage.zugang.oeffentlich, stunde: e.stunde, zeitplan: e.zeitplan });
    } else await push.geraetAbmelden();
    setzeHier(an);
  });
  const hier = lage.stand === "bereit" && Boolean(lage.geraet) && Boolean(e.push);

  return (
    <Dialog titel="Push-Nachricht" aufSchliessen={aufSchliessen}
      fuss={lage.stand === "bereit" && !lage.zugang && <Knopf art="voll" disabled={laeuft} onClick={einrichten}>Einrichten</Knopf>}>
      <p className="neben unten-16">Verschickt GitHub, zu deinen Uhrzeiten und nur, wenn Karten warten. Pünktlich ist das nicht, oft läuft der Absender nur alle paar Stunden. Am iPhone sind Kurzbefehle verlässlicher.</p>
      {lage.stand === "geht nicht" && <Auskunft gut={false}>{erinnerung.istApple() && !erinnerung.alsAppGeoeffnet()
        ? "Auf dem iPhone geht das nur, wenn du Anchor vom Home-Bildschirm öffnest." : "Dieser Browser kann keine Push-Nachrichten empfangen."}</Auskunft>}
      {lage.stand === "abgemeldet" && <Auskunft gut={false}>Dafür musst du unter Cloud und Geräte angemeldet sein.</Auskunft>}
      {lage.stand === "bereit" && lage.zugang && (
        <>
          {lage.moeglich ? <SchalterZeile name="Auf diesem Gerät" an={hier} disabled={laeuft} setzen={umschalten} />
            : <Auskunft>Eingerichtet. {push.laeuftLokal() ? "Hier am Rechner (localhost) gibt es keine Push-Nachrichten, schalte sie auf dem Handy ein." : "Dieses Gerät kann keine Push-Nachrichten empfangen."}</Auskunft>}
          {hier && <Einblick />}
          <div className="blatt-zeilen oben-8"><button type="button" disabled={laeuft} onClick={einrichten}>Neu einrichten</button></div>
        </>)}
      {fehler && <Auskunft gut={false}>{fehler}</Auskunft>}
      {geheimnis && <Geheimnis wert={geheimnis} aufSchliessen={() => setGeheimnis("")} />}
    </Dialog>
  );
}
