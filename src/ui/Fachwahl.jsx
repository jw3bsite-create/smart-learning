/* Zu welchem Fach gehört es? Als Zeile mit einem Blatt; null heißt ohne Fach. */

import React from "react";
import { useDaten } from "../core/store.jsx";
import { WahlZeile } from "./ueben/Rahmen.jsx";

export default function Fachwahl({ wert, setzen, name = "Fach" }) {
  const { faecher } = useDaten();
  return <WahlZeile name={name} wert={wert || null} setzen={setzen} wahl={[...faecher.map((f) => ({ wert: f.id, name: f.name })), { wert: null, name: "Ohne Fach" }]} />;
}
