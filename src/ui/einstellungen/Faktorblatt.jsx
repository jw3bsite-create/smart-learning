/* Zweiter Faktor: einrichten (Code scannen, einmal bestätigen) oder ausschalten. */

import React, { useEffect, useState } from "react";
import * as konto from "../../core/cloudkonto.js";
import { Dialog, HilfeLink, Knopf } from "../basis.jsx";
import { Auskunft, CodeFeld, kopieren } from "./teile.jsx";

export default function Faktorblatt({ an, fertig, aufSchliessen }) {
  const [neu, setNeu] = useState(null);                 // { id, bild, schluessel, adresse }
  const [code, setCode] = useState("");
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [kopiert, setKopiert] = useState(false);

  useEffect(() => {
    if (an) return undefined;
    let da = true;
    konto.faktorBeginnen().then((n) => { if (da) setNeu(n); }).catch((f) => { if (da) setFehler(f.message); });
    return () => { da = false; };
  }, [an]);

  const los = async (e) => {
    e.preventDefault(); setFehler(""); setLaeuft(true);
    try {
      if (an) { await konto.faktorEntfernen(code); fertig("Der zweite Faktor ist aus. Es genügt wieder das Passwort."); }
      else { await konto.codeBestaetigen(code, neu.id); fertig("Der zweite Faktor ist an. Auf deinen anderen Geräten fragt Anchor einmal nach dem Code."); }
    } catch (f) { setFehler(f.message); setCode(""); } finally { setLaeuft(false); }
  };

  return (
    <Dialog titel="Zweiter Faktor" aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" type="submit" form="faktorblatt" disabled={laeuft || code.length !== 6 || (!an && !neu)}>{laeuft ? "Prüfe …" : an ? "Ausschalten" : "Einschalten"}</Knopf>}>
      <form id="faktorblatt" onSubmit={los}>
        {an ? <p className="neben unten-24">Beim Anmelden auf einem neuen Gerät fragt Anchor nach dem Code. Zum Ausschalten brauchst du ihn auch.</p> : (
          <>
            <p className="neben unten-16">Scanne das Bild mit einer Code-App, zum Beispiel „Passwörter“ auf dem iPhone. Sie zeigt dir dann alle dreißig Sekunden einen neuen Code.<HilfeLink frage="zweiter-faktor" titel="Zweiter Faktor" /></p>
            {neu && <img className="qr" src={neu.bild} alt="Code zum Scannen. Darunter steht derselbe Schlüssel als Text." />}
            {/* Den eigenen Bildschirm scannt kein Telefon: Dort öffnet der Link die Code-App. */}
            {neu && String(neu.adresse).startsWith("otpauth://") && window.matchMedia("(pointer: coarse)").matches
              && <a className="knopf breit unten-16" href={neu.adresse}>Auf diesem Gerät öffnen</a>}
            {neu && (
              <div className="listenzeile unten-16">
                <span className="dehnen"><span className="zeile-unter">Oder von Hand eintragen</span><span className="code umbricht">{neu.schluessel}</span></span>
                <Knopf type="button" onClick={async () => setKopiert(Boolean(await kopieren(neu.schluessel)))}>{kopiert ? "Kopiert" : "Kopieren"}</Knopf>
              </div>)}
          </>)}
        {(an || neu) && <CodeFeld wert={code} setzen={setCode} />}
        {fehler && <Auskunft gut={false}>{fehler}</Auskunft>}
      </form>
    </Dialog>
  );
}
