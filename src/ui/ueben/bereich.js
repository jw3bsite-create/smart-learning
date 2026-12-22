/*
 * Üben nach Überschriften: Ist ein Abschnitt gewählt (Weg
 * `/stapel/<id>/<modus>/<abschnitt>`), sehen alle Übungen nur dessen Karten.
 * Über einen Rahmen statt über jede Übung einzeln. Das Abrufen bleibt davon
 * unberührt: Was dort drankommt, entscheidet der Plan.
 */
import { createContext } from "react";

export const UebungsBereich = createContext(null);   // { id, titel } oder null
