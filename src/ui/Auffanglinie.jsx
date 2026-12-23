/*
 * Die Auffanglinie.
 *
 * React reißt bei einem Fehler in einer Komponente den ganzen Baum ab — der
 * Nutzer sieht eine weiße Seite und weiß nicht, ob seine Daten noch da sind.
 * Bei einer App, in der zwei Jahre Lernstand stecken, ist das die falsche
 * Antwort auf einen Programmierfehler.
 *
 * Diese Hülle fängt den Absturz, sagt zuerst das Wichtigste — die Daten liegen
 * unversehrt in der Datenbank, nicht im Fenster — und bietet an, sofort eine
 * Sicherung zu ziehen. Erst danach kommt der technische Teil.
 *
 * Es gibt sie zweimal. Ganz außen fängt sie, was den Datenspeicher selbst
 * umwirft. Um jede einzelne Seite liegt eine zweite mit `bereich`: Stürzt nur
 * die Statistik ab, bleiben Menü und Kopfzeile stehen, und ein Klick auf eine
 * andere Seite genügt: Kommt man zurück, beginnt sie frisch (Buehne.jsx).
 * `meldung` steht mit auf der Absturzseite und sagt der Bühne Bescheid;
 * `componentDidCatch` läuft nicht, solange eine Seite verborgen ist.
 */

import React from "react";

export default class Auffanglinie extends React.Component {
  constructor(props) {
    super(props);
    this.state = { fehler: null, stelle: null };
  }

  static getDerivedStateFromError(fehler) {
    return { fehler };
  }

  componentDidCatch(fehler, angaben) {
    this.setState({ stelle: angaben?.componentStack || "" });
    console.error("Abgefangen:", fehler, angaben);
  }

  async sicherungZiehen() {
    // Bewusst unmittelbar über IndexedDB: Der Datenspeicher der App könnte
    // gerade der sein, der abgestürzt ist.
    const { notsicherungHerunterladen } = await import("../core/notsicherung.js");
    await notsicherungHerunterladen();
  }

  fehlertext() {
    return (
      <details className="notfall-genau">
        <summary>Was genau passiert ist</summary>
        <pre>{String(this.state.fehler?.stack || this.state.fehler)}{this.state.stelle}</pre>
        <p className="neben">Kommt das wieder, heb diesen Text mit der Sicherung auf. Damit lässt sich der Fehler finden.</p>
      </details>
    );
  }

  render() {
    if (!this.state.fehler) return this.props.children;
    const { bereich } = this.props;
    return (
      <main className="mitte notfall" role="alert">
        <h1 className="seite-titel">{bereich ? "Diese Seite ist hängen geblieben" : "Da ist etwas schiefgegangen"}</h1>
        <p>Deine Karten und dein Lernstand sind unversehrt.</p>
        <p className="neben">Sie liegen im Speicher des Geräts, ein Fehler in der Anzeige erreicht sie nicht.</p>
        <div className="notfall-knoepfe">
          {bereich
            ? <button type="button" className="knopf voll breit" onClick={() => this.setState({ fehler: null, stelle: null })}>Noch einmal versuchen</button>
            : <button type="button" className="knopf voll breit" onClick={() => window.location.reload()}>Neu laden</button>}
          <button type="button" className="knopf breit" onClick={() => {
            window.location.hash = "/start";
            if (!bereich) window.location.reload();
          }}>Zur Startseite</button>
          <button type="button" className="knopf leer breit" onClick={() => this.sicherungZiehen()}>Sicherung herunterladen</button>
        </div>
        {this.fehlertext()}
        {this.props.meldung}
      </main>
    );
  }
}
