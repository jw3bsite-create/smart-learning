/* Der Hinweis einer Karte vor dem Aufdecken, auf Wunsch und erst nach zehn Sekunden (Regel 172). Danach hilft er nicht mehr. */

import React from "react";
import Formel from "../Formel.jsx";

export default function Hinweis({ r }) {
  if (!r.hinweisDa) return null;
  return r.lauf.mitHinweis ? <p className="abruf-hinweis"><Formel text={r.hinweis} /></p>
    : <button type="button" className="textknopf" onClick={r.hinweisZeigen}>Hinweis zeigen</button>;
}
