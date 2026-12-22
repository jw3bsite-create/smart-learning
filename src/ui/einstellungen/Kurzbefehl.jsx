/*
 * Die Erinnerung über die App „Kurzbefehle“ (core/kurzbefehl.js). Anchor kann
 * auf dem iPhone keinen Kurzbefehl anlegen, das geht nur in der App selbst.
 * Darum eine Adresse zum Kopieren und eine Anleitung, die jeden Handgriff mit
 * dem Namen nennt, unter dem er auf dem iPhone steht.
 */

import React, { useState } from "react";
import * as kurzbefehl from "../../core/kurzbefehl.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf } from "../basis.jsx";
import { Auskunft, kopieren } from "./teile.jsx";

export default function Kurzbefehl({ adresse, setAdresse, aufSchliessen }) {
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  const [probe, setProbe] = useState(null);
  const [kopiert, setKopiert] = useState("");
  const mitKopf = probe?.weg === "kopf";

  const pruefen = async (a) => {
    setFehler(""); setProbe(null);
    try { setProbe(await kurzbefehl.pruefen(a)); } catch (f) { setFehler(f.message); }
  };
  const erzeugen = async () => {
    if (adresse && !(await bestaetigen({ titel: "Neue Adresse?", ja: "Neu erzeugen",
      text: "Die bisherige gilt danach nicht mehr. Im Kurzbefehl musst du sie durch die neue ersetzen." }))) return;
    setLaeuft(true); setFehler("");
    try { const neu = await kurzbefehl.einrichten(); setAdresse(neu); await pruefen(neu); }
    catch (f) { setFehler(f.message); } finally { setLaeuft(false); }
  };
  const nehmen = async (text, was) => ((await kopieren(text)) ? setKopiert(was) : setFehler("Kopieren ging nicht. Halte den Text gedrückt und wähle Kopieren."));

  return (
    <Dialog titel="Kurzbefehle" aufSchliessen={aufSchliessen} weit
      fuss={adresse ? <Knopf art="voll" onClick={() => nehmen(mitKopf ? kurzbefehl.ohneApikey(adresse) : adresse, "adresse")}>{kopiert === "adresse" ? "Adresse kopiert" : "Adresse kopieren"}</Knopf>
        : <Knopf art="voll" disabled={laeuft} onClick={erzeugen}>{laeuft ? "Erzeuge …" : "Adresse erzeugen"}</Knopf>}>
      <p className="neben unten-16">Die App Kurzbefehle ist auf jedem iPhone. Sie fragt Anchor zu deinen Uhrzeiten und meldet sich nur, wenn Karten fällig sind. Einmal einrichten dauert etwa fünf Minuten.</p>
      {probe && <Auskunft className="unten-16">Die Adresse antwortet: {probe.ergebnis.text || "Heute ist nichts fällig, also käme keine Mitteilung."}</Auskunft>}
      {fehler && <Auskunft gut={false} className="unten-16">{fehler}</Auskunft>}
      {adresse && (
        <>
          <div className="blatt-zeilen">
            <button type="button" onClick={() => pruefen(adresse)}>Adresse prüfen</button>
            <button type="button" disabled={laeuft} onClick={erzeugen}>Neue Adresse erzeugen</button>
          </div>
          <h3 className="oben-24 unten-8">Den Kurzbefehl anlegen</h3>
          <ol className="anleitung">
            <li>In <strong>Kurzbefehle</strong> oben rechts auf <strong>+</strong> tippen und als Namen <strong>Anchor</strong> eintragen.</li>
            <li>Die Aktion <strong>Inhalte von URL abrufen</strong> suchen, auf das blaue Wort <strong>URL</strong> tippen und die kopierte Adresse einsetzen.</li>
            {mitKopf && <li>In derselben Aktion auf den Pfeil tippen und unter <strong>Header</strong> einen Eintrag anlegen: Schlüssel <strong>apikey</strong>, als Wert den öffentlichen Schlüssel.{" "}
              <button type="button" className="textknopf" onClick={() => nehmen(kurzbefehl.apikeyAus(adresse), "apikey")}>{kopiert === "apikey" ? "Kopiert" : "Schlüssel kopieren"}</button></li>}
            <li>Die Aktion <strong>Wörterbuchwert abrufen</strong> hinzufügen, auf <strong>Schlüssel</strong> tippen und <strong>text</strong> eintragen.</li>
            <li>Die Aktion <strong>Wenn</strong> hinzufügen und als Bedingung <strong>hat einen beliebigen Wert</strong> wählen.</li>
            <li>Die Aktion <strong>Mitteilung anzeigen</strong> hinzufügen und zwischen <strong>Wenn</strong> und <strong>Sonst</strong> ziehen. Den Text darin löschen und dafür die Variable <strong>Wörterbuchwert</strong> einsetzen, sie steht über der Tastatur.</li>
            <li>Oben rechts <strong>Fertig</strong>. Zum Probieren einmal antippen: Sind Karten fällig, kommt die Mitteilung sofort.</li>
          </ol>
          <h3 className="oben-24 unten-8">Die Uhrzeiten festlegen</h3>
          <ol className="anleitung">
            <li>Unten auf <strong>Automation</strong>, dann auf <strong>+</strong> oder <strong>Neue Automation</strong>.</li>
            <li><strong>Tageszeit</strong> wählen, die Uhrzeit einstellen, darunter <strong>Wöchentlich</strong> und die Tage antippen.</li>
            <li><strong>Sofort ausführen</strong> wählen, <strong>Bei Ausführung mitteilen</strong> ausschalten, dann <strong>Weiter</strong>.</li>
            <li>In der Liste <strong>Anchor</strong> antippen. Steht dort keine Liste, die Aktion <strong>Kurzbefehl ausführen</strong> hinzufügen und darin <strong>Anchor</strong> wählen.</li>
          </ol>
          <p className="neben oben-16">Jede Uhrzeit ist eine eigene Automation. Die Zahl kommt aus der Cloud und stimmt, sobald Anchor nach dem Lernen kurz abgeglichen hat. Ein Tipp auf die Mitteilung öffnet Kurzbefehle, nicht Anchor.</p>
        </>
      )}
    </Dialog>
  );
}
