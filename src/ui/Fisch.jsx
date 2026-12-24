/* Der Anglerfisch in einer Größe: Die Zeichnung steht in core/fischbild.js, hier hängt sie nur im Dokument. */

import React, { useMemo } from "react";
import { FISCH_FELD, fisch } from "../core/fischbild.js";

/** `licht` 0 bis 1, `miene` aus MIENEN, `lid` 0 offen bis 1 zu, `koeder` Größe des Ankers. */
export const Fisch = React.memo(function Fisch({ licht, miene, lid, koeder, breite = 200, className = "" }) {
  const bild = useMemo(() => ({ __html: fisch({ l: licht, miene, lid, koeder }) }), [licht, miene, lid, koeder]);
  return <svg className={"fisch " + className} viewBox={FISCH_FELD} width={breite} aria-hidden="true" dangerouslySetInnerHTML={bild} />;
});
