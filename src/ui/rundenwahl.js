/*
 * Eine Menge für genau die nächste Runde: Das Blatt am Anker setzt sie, das
 * Abrufen nimmt sie einmal. Die Vorgabe aus den Einstellungen bleibt.
 */
let naechste = null;
export function groesseFuerRunde(id) { naechste = { id, zeit: Date.now() }; }
/** Die gewünschte Menge, höchstens eine halbe Minute alt; mehrfach lesbar (React zeichnet doppelt). */
export function gewuenschteGroesse() { return naechste && Date.now() - naechste.zeit < 30000 ? naechste.id : null; }
export function groesseVergessen() { naechste = null; }
