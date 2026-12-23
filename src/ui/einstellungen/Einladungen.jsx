/*
 * Einladungen (konto.sql ab Fassung 7): Ein Konto anlegen kann nur, wessen
 * Adresse hier steht. Zu sehen nur für den, der das Projekt verwaltet; die
 * Datenbank prüft es ohnehin selbst.
 */

import React, { useEffect, useState } from "react";
import * as konto from "../../core/cloudkonto.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf, SymbolKnopf, Zeile } from "../basis.jsx";
import { Auskunft } from "./teile.jsx";

export function useVerwalter() {
  const [ja, setJa] = useState(false);
  useEffect(() => {
    let da = true;
    konto.binVerwalter().then((v) => { if (da) setJa(v); }).catch(() => {});
    return () => { da = false; };
  }, []);
  return ja;
}

export default function Einladungen({ aufSchliessen }) {
  const [liste, setListe] = useState([]);
  const [adresse, setAdresse] = useState("");
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const tun = async (arbeit) => {
    setFehler(""); setLaeuft(true);
    try { await arbeit?.(); setListe(await konto.einladungen()); } catch (f) { setFehler(f.message); } finally { setLaeuft(false); }
  };
  useEffect(() => { tun(); }, []);
  const einladen = (e) => { e.preventDefault(); if (adresse.trim()) tun(async () => { await konto.einladen(adresse); setAdresse(""); }); };
  const entfernen = async (email) => {
    if (await bestaetigen({ titel: "Einladung zurücknehmen?", ja: "Zurücknehmen",
      text: email + " kann dann kein Konto mehr anlegen. Ein schon angelegtes Konto bleibt." })) tun(() => konto.einladungEntfernen(email));
  };
  return (
    <Dialog titel="Einladungen" aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" type="submit" form="einladen" disabled={laeuft || !adresse.trim()}>Einladen</Knopf>}>
      <p className="neben unten-16">Nur wer hier steht, kann in deinem Projekt ein Konto anlegen. Schick der Person danach den Link aus „Weiteres Gerät verbinden“.</p>
      <form id="einladen" onSubmit={einladen}>
        <input className="feld" type="email" inputMode="email" autoComplete="off" placeholder="E-Mail-Adresse" aria-label="E-Mail-Adresse" value={adresse} onChange={(e) => setAdresse(e.target.value)} />
      </form>
      {fehler && <Auskunft gut={false}>{fehler}</Auskunft>}
      <div className="oben-16">
        {liste.map((e) => <Zeile key={e.email} name={e.email} unter={e.eingeloest ? "hat ein Konto" : "eingeladen"}
          hinten={<SymbolKnopf symbol="kreuz" titel={"Einladung für " + e.email + " zurücknehmen"} onClick={() => entfernen(e.email)} />} />)}
      </div>
    </Dialog>
  );
}
