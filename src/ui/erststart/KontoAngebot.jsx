/*
 * „Auch am PC weiterlernen?“: das Konto, einmal nach drei abgeschlossenen
 * Runden, auf der Startseite und nie, solange eine Runde begonnen ist. Jede
 * Antwort gilt, danach fragt Anchor nicht wieder.
 */

import React, { useEffect, useState } from "react";
import * as wolke from "../../core/cloud.js";
import { kontoAnbieten } from "../../core/erststart.js";
import { useDaten } from "../../core/store.jsx";
import { Dialog, Knopf, useMerker } from "../basis.jsx";
import { useBreit } from "../bedienung.js";
import { anzahlOffen } from "../dialogstapel.js";
import { useRunden } from "../runde.js";
import { gehe } from "../wege.js";

export default function KontoAngebot() {
  const { sitzungen } = useDaten();
  const [antwort, setAntwort] = useMerker("kontoAngebot", null);
  const [angemeldet, setAngemeldet] = useState(null);
  const [da, setDa] = useState(false);
  const rundeOffen = useRunden().length > 0, breit = useBreit();
  const vielleicht = kontoAnbieten({ sitzungen, gefragt: Boolean(antwort), angemeldet: false, rundeOffen });
  useEffect(() => { if (vielleicht) wolke.sitzung().catch(() => null).then((s) => setAngemeldet(Boolean(s))); }, [vielleicht]);
  const jetzt = kontoAnbieten({ sitzungen, gefragt: Boolean(antwort), angemeldet, rundeOffen });
  /* Erst ankommen lassen; liegt schon ein Blatt da, beim nächsten Mal. */
  useEffect(() => {
    if (!jetzt) { setDa(false); return undefined; }
    const uhr = setTimeout(() => { if (!anzahlOffen()) setDa(true); }, 900);
    return () => clearTimeout(uhr);
  }, [jetzt]);
  if (!da) return null;
  const zu = () => setAntwort("nein");
  const hin = (weg, wert) => () => { if (wert) setAntwort(wert); else setDa(false); gehe(weg); };
  return (
    <Dialog titel={breit ? "Auch am Handy weiterlernen?" : "Auch am PC weiterlernen?"} aufSchliessen={zu}
      fuss={<><Knopf onClick={zu}>Jetzt nicht</Knopf><Knopf art="voll" onClick={hin("/einstellungen/cloud", "ja")}>Konto anlegen</Knopf></>}>
      <p className="oben-0">Deine Karten liegen bisher nur auf diesem Gerät. Mit einem Konto sind sie gesichert und überall dabei.</p>
      <button type="button" className="textknopf" onClick={hin("/hilfe/datenschutz")}>Was passiert mit meinen Karten?</button>
    </Dialog>
  );
}
