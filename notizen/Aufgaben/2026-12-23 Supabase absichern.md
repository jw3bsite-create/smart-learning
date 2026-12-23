# Supabase absichern: was du selbst umstellst

Stand 23.12.2026. Dauert etwa fünf Minuten. Die Reihenfolge zählt nur bei
Schritt 1 und 2. Heißt ein Menü bei dir anders, such in Supabase nach dem
englischen Wort.

## 1. Neue Fassung der Datenbank

- [ ] In Anchor auf jedem Gerät einmal **Alles sichern** (Einstellungen, Daten).
- [ ] Supabase öffnen, dein Projekt, links **SQL Editor**, **New query**.
- [ ] Den ganzen Inhalt von `wolke.sql` (Fassung 8) einfügen, **Run**. Unten
      steht „Success. No rows returned“. Zweimal ausführen schadet nicht.
- [ ] In Anchor unter Einstellungen, Cloud einmal **Jetzt abgleichen**.

Was sich ändert: Jedes Konto darf in der Datenbank nur noch genau das, was die
App tut. Andere Konten haben eine Obergrenze (150.000 Einträge, 100 MB, 5.000
Dateien, 300 MB), deines nicht. Karten und Lernstand bleiben, wie sie sind.

## 2. Anmeldung

Unter **Authentication**, **Sign In / Providers**, **Email**:

- [ ] **Minimum password length**: 12
- [ ] **Confirm email**: an
- [ ] **Secure email change**: an
- [ ] **Secure password change**: an

Unter **Authentication**, **Rate Limits**:

- [ ] **Sign-ups and sign-ins**: 10 (ab Werk 30 in fünf Minuten je Adresse).
      Das bremst, wer Passwörter durchprobiert.

Unter **Authentication**, **Multi-Factor**:

- [ ] **TOTP (App Authenticator)**: an (ist es ab Werk)

## 3. Dein eigenes Konto

- [ ] In Anchor ein neues, langes Passwort setzen und dabei **Andere Geräte
      abmelden** einschalten.
- [ ] Wenn du magst: Einstellungen, Cloud, **Zweiter Faktor**. Geht erst nach
      Schritt 1.
- [ ] Auch das Konto bei Supabase selbst mit einem zweiten Faktor schützen
      (oben rechts **Account Preferences**, **Security**). Wer dort hineinkommt,
      sieht alles.

## Fazit

Die Datenbank war schon dicht, was fremde Daten angeht: Konto B kam an nichts
von Konto A. Neu ist, dass ein Konto sie auch nicht mehr vollschreiben kann,
dass der zweite Faktor wirklich die Daten schützt und dass beides vor jedem
Veröffentlichen an einem echten Postgres geprüft wird (`test-cloud/`).
