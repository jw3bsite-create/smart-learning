/* Beim ersten Öffnen von „Cloud und Geräte“: was ohne Konto, mit Konto und am neuen Gerät geschieht. Danach steht es hinter dem „?“. */

import React from "react";
import { CLOUD_LAGEN } from "../../core/hilfe.js";
import { Knopf } from "../basis.jsx";

export default function CloudErklaerung({ anlegen, ohne }) {
  return (
    <div className="cloud-erklaerung">
      <svg viewBox="0 0 280 96" width="280" height="96" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="14" y="30" width="32" height="58" rx="7" /><path d="M26 81h8" />
        <path className="wolke" d="M122 52a14 14 0 0 1 0-28 20 20 0 0 1 38-1 14.500 14.500 0 0 1-2 29z" />
        <rect x="204" y="38" width="64" height="42" rx="5" /><path d="M196 88h80" />
        <path className="weg" d="M56 58C76 58 84 40 100 39M180 39c10 1 10 15 16 18" strokeDasharray="1 6" />
      </svg>
      <h2>Am Handy anfangen, am PC weitermachen.</h2>
      <dl>{CLOUD_LAGEN.map(([wann, was]) => <div key={wann}><dt>{wann}</dt><dd>{was}</dd></div>)}</dl>
      <div className="knopfbreit"><Knopf art="voll breit" onClick={anlegen}>Konto anlegen</Knopf></div>
      <button type="button" className="abruf-leise" onClick={ohne}>Erst mal ohne</button>
    </div>
  );
}
