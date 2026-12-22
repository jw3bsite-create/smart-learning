/* Heute ist hier nichts dran: was stattdessen geht. */

import React from "react";
import { gehe, erstellenOeffnen, zurueckZu } from "../wege.js";
import { useDaten } from "../../core/store.jsx";
import { Knopf, SymbolKnopf } from "../basis.jsx";
import WeiterMit from "./WeiterMit.jsx";

export default function NichtsFaellig({ r, aufSchliessen }) {
  const { karten } = useDaten();
  const { ausblick, endspurt, fach } = r;
  const leer = !karten.some((k) => !k.deleted);
  const weiter = ausblick.neu > 0 || ausblick.vorziehen > 0;
  return (
    <div className="abruf-ende leer">
      <SymbolKnopf symbol="kreuz" groesse={26} titel="Schließen" onClick={aufSchliessen} />
      <main className="abruf-ende-text">
        <h1>{leer ? "Noch keine Karten." : "Nichts fällig."}</h1>
        <p>{leer ? "Leg deinen ersten Stapel an, dann beginnt hier das Abrufen."
          : ausblick.neu > 0 ? "Für heute hattest du genug Neues. Wenn du magst, geht es trotzdem weiter."
            : ausblick.morgen > 0 ? "Alles sitzt. Morgen " + (ausblick.morgen === 1 ? "wartet eine Karte." : "warten " + ausblick.morgen + " Karten.")
              : weiter ? "Alles sitzt. Vorab üben ändert keine Termine." : fach ? "In " + fach.name + " ist noch keine Karte, die sich abrufen lässt." : "Alles sitzt."}</p>
      </main>
      <footer className="abruf-unten">
        {leer ? <Knopf art="voll breit" onClick={() => { zurueckZu("/"); setTimeout(erstellenOeffnen, 60); }}>Stapel anlegen</Knopf> : (
          <>
            {endspurt && (
              <>
                <p className="abruf-innehalten">{endspurt.tage === 0 ? "Heute" : endspurt.tage === 1 ? "Morgen" : "In " + endspurt.tage + " Tagen"} ist deine Klausur. Der Endspurt geht den ganzen Stoff durch und ändert keine Termine.</p>
                <Knopf art="voll breit" className="unten-8" onClick={endspurt.los}>{endspurt.name ? "Endspurt für " + endspurt.name : "Endspurt beginnen"}</Knopf>
              </>
            )}
            {weiter ? <WeiterMit r={r} /> : !endspurt && <Knopf art="voll breit" onClick={() => gehe("/")}>Zu den Stapeln</Knopf>}
          </>
        )}
      </footer>
    </div>
  );
}
