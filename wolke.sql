-- Tabelle und Rechte für den Abgleich mit der Wolke.
--
-- Einmal im SQL-Editor des eigenen Supabase-Projekts ausführen.
-- Danach in den Einstellungen der App Adresse und öffentlichen Schlüssel
-- (Project URL und anon key) eintragen und anmelden.
--
-- Fassung 8 (23. Dezember 2026). Wer eine frühere Fassung schon ausgeführt
-- hat, führt diese einfach noch einmal aus; jeder Schritt verträgt das.
-- Daten gehen dabei nicht verloren.
--
-- Neu in Fassung 8: kleinste nötige Rechte für jede Tabelle und Funktion,
-- Obergrenzen je Konto und je Eintrag, der zweite Faktor wird hier geprüft und
-- nicht nur in der App, und die Zeilenregeln rechnen schneller. Was davon
-- stimmt, prüft test-cloud/ an einem echten Postgres.
--
-- Seit Fassung 7 kommt nur hinein, wer eingeladen ist (ganz unten). Das
-- älteste Konto im Projekt verwaltet die Einladungen, in der App unter
-- Einstellungen → Cloud. "Allow new users to sign up" bleibt dafür an;
-- "Confirm email" ebenso, damit niemand eine fremde Adresse benutzt.

create table if not exists public.karteikasten (
  user_id    uuid    not null references auth.users (id) on delete cascade,
  id         text    not null,
  art        text    not null,
  daten      jsonb   not null default '{}'::jsonb,
  updated_at bigint  not null,
  deleted    boolean not null default false,
  primary key (user_id, art, id)
);

-- ---------------------------------------------------------------------
-- Die Art gehört in den Schlüssel (Fassung 3 dieser Datei).
--
-- Eine Karteikarte und ihr Übungsstand tragen dieselbe Kennung — die eine
-- liegt in `cards`, der andere in `progress`. Mit dem alten Schlüssel
-- (user_id, id) trafen beide auf dieselbe Zeile: Im selben Schwung geschickt,
-- brach der Abgleich mit „ON CONFLICT DO UPDATE command cannot affect row a
-- second time" ab, einzeln geschickt hätte der eine den anderen überschrieben.
--
-- Vorhandene Zeilen bleiben, wo sie sind: Der neue Schlüssel ist weiter
-- gefasst als der alte, Doppelungen kann es darum nicht geben.
-- ---------------------------------------------------------------------

do $$
begin
  if exists (
    select 1 from pg_index i
      join pg_class c on c.oid = i.indexrelid
     where i.indrelid = 'public.karteikasten'::regclass
       and i.indisprimary
       and i.indnatts = 2
  ) then
    alter table public.karteikasten drop constraint karteikasten_pkey;
    alter table public.karteikasten add primary key (user_id, art, id);
  end if;
end $$;

create index if not exists karteikasten_geaendert
  on public.karteikasten (user_id, updated_at);

alter table public.karteikasten enable row level security;

-- Jede Kennung sieht und ändert ausschließlich die eigenen Zeilen. Löschen darf
-- die App nicht: Gelöschtes bleibt als Grabstein, sonst käme es vom nächsten
-- Gerät zurück. `(select auth.uid())` statt `auth.uid()`: So rechnet Postgres
-- die Kennung einmal je Anfrage aus und nicht einmal je Zeile.
drop policy if exists "eigene zeilen lesen" on public.karteikasten;
create policy "eigene zeilen lesen" on public.karteikasten
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "eigene zeilen schreiben" on public.karteikasten;
create policy "eigene zeilen schreiben" on public.karteikasten
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "eigene zeilen aendern" on public.karteikasten;
create policy "eigene zeilen aendern" on public.karteikasten
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "eigene zeilen loeschen" on public.karteikasten;

-- ---------------------------------------------------------------------
-- Zeitstempel des Servers (Fassung 2 dieser Datei).
--
-- `updated_at` ist die Uhrzeit der Änderung auf dem Gerät. Danach zu fragen,
-- was seit dem letzten Abgleich neu ist, verliert Änderungen: Wer offline
-- lernt und erst abends hochlädt, schickt Zeilen mit einer Uhrzeit, die das
-- andere Gerät längst hinter sich hat. `geaendert` ist darum die Uhrzeit, zu
-- der die Zeile hier ankam — und die setzt der Server selbst.
-- ---------------------------------------------------------------------

alter table public.karteikasten add column if not exists geaendert bigint;
update public.karteikasten set geaendert = updated_at where geaendert is null;
alter table public.karteikasten
  alter column geaendert set default ((extract(epoch from clock_timestamp()) * 1000)::bigint);
alter table public.karteikasten alter column geaendert set not null;

-- Die Uhrzeit des Geräts gilt höchstens einen Tag im Voraus. Ein Gerät mit
-- falsch gestellter Uhr gewänne sonst für immer gegen jede spätere Änderung.
create or replace function public.karteikasten_stempeln() returns trigger
  language plpgsql set search_path = '' as $$
declare
  jetzt bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  new.geaendert := jetzt;
  new.updated_at := greatest(0, least(new.updated_at, jetzt + 86400000));
  return new;
end $$;

drop trigger if exists karteikasten_stempeln on public.karteikasten;
create trigger karteikasten_stempeln
  before insert or update on public.karteikasten
  for each row execute function public.karteikasten_stempeln();

create index if not exists karteikasten_angekommen
  on public.karteikasten (user_id, geaendert);

-- Schreiben nur, wenn die Zeile neuer ist als die vorhandene. Ohne diese
-- Bedingung überschriebe ein Gerät mit altem Stand die Änderung eines
-- anderen, das inzwischen weiter war. Läuft mit den Rechten des Aufrufers:
-- Die Zeilenregeln oben gelten also auch hier.
create or replace function public.karteikasten_schreiben(zeilen jsonb) returns integer
  language plpgsql security invoker set search_path = '' as $$
declare
  anzahl integer;
begin
  if jsonb_typeof(zeilen) <> 'array' or jsonb_array_length(zeilen) > 5000 then
    raise exception 'ANCHOR_ZU_VIEL_AUF_EINMAL';
  end if;
  insert into public.karteikasten (user_id, id, art, daten, updated_at, deleted)
  -- distinct on: Kommt dieselbe Zeile zweimal im selben Schwung, zählt die
  -- jüngere. Postgres bräche sonst den ganzen Aufruf ab.
  select distinct on (z->>'art', z->>'id')
         auth.uid(), z->>'id', z->>'art', coalesce(z->'daten', '{}'::jsonb),
         (z->>'updated_at')::bigint, coalesce((z->>'deleted')::boolean, false)
    from jsonb_array_elements(zeilen) as z
   order by z->>'art', z->>'id', (z->>'updated_at')::bigint desc
  on conflict (user_id, art, id) do update
    set art = excluded.art, daten = excluded.daten,
        updated_at = excluded.updated_at, deleted = excluded.deleted
    where excluded.updated_at >= public.karteikasten.updated_at;
  get diagnostics anzahl = row_count;
  return anzahl;
end $$;

revoke all on function public.karteikasten_schreiben(jsonb) from public, anon;
grant execute on function public.karteikasten_schreiben(jsonb) to authenticated;

-- Ablage für Bilder auf Karteikarten.
insert into storage.buckets (id, name, public)
  values ('bilder', 'bilder', false)
  on conflict (id) do nothing;

-- Die Regeln dazu stehen unter „Fassung 8“: Sie brauchen Funktionen von dort.

-- ---------------------------------------------------------------------
-- Push-Nachrichten (Fassung 4 dieser Datei).
--
-- Damit die Tageserinnerung auch bei geschlossener App kommt, schickt ein
-- Auftrag auf GitHub sie stündlich (werkzeug/push-senden.mjs). Er braucht
-- dafür drei Dinge, und nur diese:
--
--   anchor_push_zugang  je Kennung: der öffentliche Push-Schlüssel und der
--                       Fingerabdruck (SHA-256) des Geheimnisses, das nur
--                       noch als GitHub-Secret existiert
--   anchor_push_abo     je Gerät: wohin die Nachricht geht und ab wann
--   anchor_lage         je Kennung: wie viele Karten an den nächsten Tagen
--                       fällig sind — nur Zahlen, keine Inhalte
--
-- Die App liest und schreibt das wie alles andere nur mit den eigenen
-- Rechten (Zeilenregeln). Der Auftrag dagegen ist nicht angemeldet. Er ruft
-- zwei Funktionen auf, die nur antworten, wenn er das richtige Geheimnis
-- mitbringt, und dann nur Abonnements und Zahlen herausgeben. Den
-- service_role key braucht es dafür nicht.
-- ---------------------------------------------------------------------

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.anchor_push_zugang (
  user_id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  oeffentlich     text not null,
  geheimnis_hash  text not null,
  geaendert       timestamptz not null default now()
);

create table if not exists public.anchor_push_abo (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint   text not null,
  abo        jsonb not null,
  stunde     integer not null default 17,
  zeitzone   text not null default 'Europe/Berlin',
  letzte     text,
  geaendert  timestamptz not null default now(),
  primary key (user_id, endpoint)
);

-- Mehrere Uhrzeiten je Wochentag (Fassung 5): { "1": ["07:00", "17:00"], … }.
-- Ohne Zeitplan gilt weiter die eine Stunde für jeden Tag; `letzte` hält
-- seitdem Tag und Uhrzeit der zuletzt gesendeten Nachricht.
alter table public.anchor_push_abo add column if not exists zeitplan jsonb;

create table if not exists public.anchor_lage (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  plan       jsonb not null default '{}'::jsonb,
  geaendert  timestamptz not null default now()
);

alter table public.anchor_push_zugang enable row level security;
alter table public.anchor_push_abo    enable row level security;
alter table public.anchor_lage        enable row level security;

drop policy if exists "eigener zugang" on public.anchor_push_zugang;
create policy "eigener zugang" on public.anchor_push_zugang
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "eigene abos" on public.anchor_push_abo;
create policy "eigene abos" on public.anchor_push_abo
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "eigene lage" on public.anchor_lage;
create policy "eigene lage" on public.anchor_lage
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Was der Auftrag sehen darf: Abonnements und Zahlen der Kennung, zu der
-- das Geheimnis gehört. Ohne passendes Geheimnis: nichts.
-- Die Spalten der Antwort haben sich mit Fassung 5 geändert; das lässt
-- Postgres nur zu, wenn die alte Funktion vorher weicht.
drop function if exists public.anchor_push_auftraege(text);
create function public.anchor_push_auftraege(geheimnis text)
  returns table (endpoint text, abo jsonb, stunde integer, zeitzone text, letzte text, plan jsonb,
                 zeitplan jsonb)
  language sql security definer set search_path = '' as $$
  select a.endpoint, a.abo, a.stunde, a.zeitzone, a.letzte, coalesce(l.plan, '{}'::jsonb), a.zeitplan
    from public.anchor_push_zugang z
    join public.anchor_push_abo a on a.user_id = z.user_id
    left join public.anchor_lage l on l.user_id = z.user_id
   where length(coalesce(geheimnis, '')) >= 32
     and z.geheimnis_hash = encode(extensions.digest(geheimnis, 'sha256'), 'hex');
$$;

-- Was der Auftrag ändern darf: vermerken, dass heute gesendet wurde, oder
-- ein Abonnement entfernen, das der Push-Dienst nicht mehr kennt.
create or replace function public.anchor_push_vermerken(geheimnis text, endpunkt text,
  datum text, entfernen boolean default false)
  returns void language plpgsql security definer set search_path = '' as $$
declare
  kennung uuid;
begin
  if length(coalesce(geheimnis, '')) < 32 then return; end if;
  select user_id into kennung from public.anchor_push_zugang
   where geheimnis_hash = encode(extensions.digest(geheimnis, 'sha256'), 'hex');
  if kennung is null then return; end if;
  if entfernen then
    delete from public.anchor_push_abo where user_id = kennung and endpoint = endpunkt;
  else
    update public.anchor_push_abo set letzte = datum where user_id = kennung and endpoint = endpunkt;
  end if;
end $$;

revoke all on function public.anchor_push_auftraege(text) from public, authenticated;
revoke all on function public.anchor_push_vermerken(text, text, text, boolean) from public, authenticated;
grant execute on function public.anchor_push_auftraege(text) to anon;
grant execute on function public.anchor_push_vermerken(text, text, text, boolean) to anon;

-- ---------------------------------------------------------------------
-- Erinnerung über die App „Kurzbefehle“ auf dem iPhone (Fassung 6).
--
-- Push über GitHub kommt nicht pünktlich: GitHub lässt den Absender nur
-- alle paar Stunden laufen. Das iPhone kann es selbst — eine Automation in
-- „Kurzbefehle“ läuft auf die Minute genau, auch bei geschlossener App, und
-- fragt hier nach, wie viele Karten heute fällig sind.
--
--   anchor_kurzbefehl  je Kennung: der Fingerabdruck (SHA-256) eines
--                      Schlüssels, den nur der Kurzbefehl kennt, und die
--                      Zeitzone des Geräts
--
-- anchor_heute antwortet nur mit dem richtigen Schlüssel, und dann nur mit
-- einer Zahl und einem Satz. Ohne passenden Schlüssel: nichts.
-- ---------------------------------------------------------------------

create table if not exists public.anchor_kurzbefehl (
  user_id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  schluessel_hash text not null,
  zeitzone        text not null default 'Europe/Berlin',
  geaendert       timestamptz not null default now()
);

alter table public.anchor_kurzbefehl enable row level security;

drop policy if exists "eigener kurzbefehl" on public.anchor_kurzbefehl;
create policy "eigener kurzbefehl" on public.anchor_kurzbefehl
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- `apikey` steht nur in der Liste, damit der Kurzbefehl mit einer einzigen
-- Adresse auskommt: Supabase nimmt den öffentlichen Schlüssel auch in der
-- Adresse an, reicht ihn aber als Angabe an die Funktion weiter. Benutzt
-- wird er hier nicht. Der Lerntag beginnt um 4 Uhr, wie in der App.
-- Ist nichts fällig, bleibt `text` leer (null) — dann zeigt der Kurzbefehl
-- keine Mitteilung.
create or replace function public.anchor_heute(schluessel text, apikey text default null)
  returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
           'anzahl', z.anzahl,
           'text', case when z.anzahl = 0 then null
                        when z.anzahl = 1 then 'Heute ist eine Karte fällig.'
                        else 'Heute sind ' || z.anzahl || ' Karten fällig.' end,
           'tag', z.tag)
    from public.anchor_kurzbefehl k
    left join public.anchor_lage l on l.user_id = k.user_id
    cross join lateral (
      select to_char((now() at time zone k.zeitzone) - interval '4 hours', 'YYYY-MM-DD') as tag
    ) d
    cross join lateral (
      select d.tag, coalesce((l.plan ->> d.tag)::integer, 0) as anzahl
    ) z
   where length(coalesce(schluessel, '')) >= 32
     and k.schluessel_hash = encode(extensions.digest(schluessel, 'sha256'), 'hex');
$$;

revoke all on function public.anchor_heute(text, text) from public;
grant execute on function public.anchor_heute(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Einladungen, Konto löschen, Grenzen (Fassung 7, Dezember 2026).
--
-- Die App soll an die Klasse gehen. Bisher konnte sich jeder, der Adresse
-- und öffentlichen Schlüssel kannte, ein Konto anlegen und das kostenlose
-- Kontingent füllen. Jetzt prüft die Datenbank bei jeder Anmeldung, ob die
-- Adresse eingeladen ist. Einladen darf nur, wer in anchor_verwalter steht;
-- das ist das älteste Konto des Projekts, also wer es angelegt hat.
--
-- Hat das Projekt noch kein einziges Konto, darf das erste ohne Einladung
-- entstehen und wird Verwalter. Fehlt später ein Verwalter (Konto gelöscht),
-- macht ein erneutes Ausführen dieser Datei wieder das älteste dazu.
--
-- Beide Tabellen haben keine Zeilenregeln für die App: Niemand liest sie
-- direkt, alles geht über die Funktionen darunter, und die prüfen selbst.
-- ---------------------------------------------------------------------

create table if not exists public.anchor_verwalter (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seit    timestamptz not null default now()
);

create table if not exists public.anchor_einladung (
  email          text primary key check (email = lower(email)),
  eingeladen_von uuid references auth.users (id) on delete set null,
  angelegt       timestamptz not null default now(),
  eingeloest     timestamptz
);

alter table public.anchor_verwalter enable row level security;
alter table public.anchor_einladung enable row level security;
revoke all on public.anchor_verwalter, public.anchor_einladung from anon, authenticated;

insert into public.anchor_verwalter (user_id)
  select id from auth.users
   where not exists (select 1 from public.anchor_verwalter)
   order by created_at limit 1
  on conflict do nothing;

-- Vor jedem neuen Konto: eingeladen? Sonst bricht die Anmeldung ab; die App
-- übersetzt Supabases Meldung "Database error saving new user".
create or replace function public.anchor_anmeldung_pruefen() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users) then
    return new;
  end if;
  if exists (select 1 from public.anchor_einladung where email = lower(new.email)) then
    update public.anchor_einladung set eingeloest = now() where email = lower(new.email);
    return new;
  end if;
  raise exception 'ANCHOR_NICHT_EINGELADEN';
end $$;

drop trigger if exists anchor_anmeldung_pruefen on auth.users;
create trigger anchor_anmeldung_pruefen before insert on auth.users
  for each row execute function public.anchor_anmeldung_pruefen();

-- Das erste Konto eines leeren Projekts wird Verwalter.
create or replace function public.anchor_erster_verwalter() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.anchor_verwalter (user_id)
    select new.id where not exists (select 1 from public.anchor_verwalter)
    on conflict do nothing;
  return new;
end $$;

drop trigger if exists anchor_erster_verwalter on auth.users;
create trigger anchor_erster_verwalter after insert on auth.users
  for each row execute function public.anchor_erster_verwalter();

-- Ist im Konto ein zweiter Faktor eingerichtet, gilt eine Anmeldung nur mit dem
-- Passwort hier als unfertig (Supabase nennt das „aal1“). Diese eine Frage
-- stellen alle Zeilenregeln und alle Funktionen, die etwas herausgeben.
create or replace function public.anchor_faktor_ok() returns boolean
  language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' then return true; end if;
  if to_regclass('auth.mfa_factors') is null then return true; end if;
  return not exists (select 1 from auth.mfa_factors f
                      where f.user_id = auth.uid() and f.status::text = 'verified');
end $$;

create or replace function public.anchor_bin_verwalter() returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.anchor_faktor_ok()
     and exists (select 1 from public.anchor_verwalter where user_id = auth.uid());
$$;

create or replace function public.anchor_einladen(adresse text) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  a text := lower(trim(coalesce(adresse, '')));
begin
  if not public.anchor_bin_verwalter() then
    raise exception 'ANCHOR_KEIN_VERWALTER';
  end if;
  if a !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(a) > 254 then
    raise exception 'ANCHOR_ADRESSE_UNGUELTIG';
  end if;
  if (select count(*) from public.anchor_einladung) >= 500 then
    raise exception 'ANCHOR_ZU_VIELE_EINLADUNGEN';
  end if;
  insert into public.anchor_einladung (email, eingeladen_von) values (a, auth.uid())
    on conflict (email) do nothing;
end $$;

create or replace function public.anchor_einladung_entfernen(adresse text) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not public.anchor_bin_verwalter() then
    raise exception 'ANCHOR_KEIN_VERWALTER';
  end if;
  delete from public.anchor_einladung where email = lower(trim(adresse));
end $$;

create or replace function public.anchor_einladungen()
  returns table (email text, angelegt timestamptz, eingeloest timestamptz)
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.anchor_bin_verwalter() then
    raise exception 'ANCHOR_KEIN_VERWALTER';
  end if;
  return query select e.email, e.angelegt, e.eingeloest
    from public.anchor_einladung e order by e.angelegt desc;
end $$;

-- Das eigene Konto mit allen Daten in der Cloud löschen. Die Dateien im
-- Speicher löscht die App vorher selbst (Supabase erlaubt das nur über die
-- Schnittstelle des Speichers); die Tabellen folgen über "on delete cascade".
-- Der letzte Verwalter eines Projekts mit weiteren Konten darf das nicht:
-- Sonst könnte niemand mehr einladen. Mit nur_pruefen fragt die App das
-- vorher ab, ehe sie die Dateien löscht.
create or replace function public.anchor_konto_loeschen(nur_pruefen boolean default false) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  ich uuid := auth.uid();
begin
  if ich is null then raise exception 'ANCHOR_NICHT_ANGEMELDET'; end if;
  if not public.anchor_faktor_ok() then raise exception 'ANCHOR_ZWEITER_FAKTOR'; end if;
  if exists (select 1 from public.anchor_verwalter where user_id = ich)
     and not exists (select 1 from public.anchor_verwalter where user_id <> ich)
     and exists (select 1 from auth.users where id <> ich) then
    raise exception 'ANCHOR_LETZTER_VERWALTER';
  end if;
  if nur_pruefen then return; end if;
  delete from public.anchor_einladung where email = (select lower(email) from auth.users where id = ich);
  delete from auth.users where id = ich;
end $$;

-- ---------------------------------------------------------------------
-- Fassung 8: Grenzen, zweiter Faktor, kleinste nötige Rechte.
--
-- Grenzen je Konto. Wer das Projekt verwaltet, hat keine: Es ist sein eigenes,
-- und eine Grenze soll nie den eigenen Abgleich anhalten. Alle anderen haben
-- 150.000 Einträge, 100 MB in der Tabelle, 5.000 Dateien und 300 MB im
-- Speicher. Das reicht für Jahre; es verhindert nur, dass ein Konto das ganze
-- Kontingent verbraucht. Zu ändern an genau einer Stelle, hier:
-- ---------------------------------------------------------------------

create or replace function public.anchor_grenze(was text) returns bigint
  language sql immutable set search_path = '' as $$
  select case was
    when 'zeilen'  then 150000
    when 'bytes'   then 100000000
    when 'dateien' then 5000
    when 'speicher' then 300000000
  end::bigint;
$$;

-- Ein einzelner Eintrag: vernünftige Kennung, bekannte Form, höchstens 4 MB.
-- `not valid` heißt: Was schon da ist, bleibt unangetastet, es gilt ab jetzt.
alter table public.karteikasten drop constraint if exists karteikasten_form;
alter table public.karteikasten add constraint karteikasten_form check (
  length(id) between 1 and 300 and art ~ '^[a-z]{2,20}$' and jsonb_typeof(daten) = 'object'
) not valid;
alter table public.karteikasten drop constraint if exists karteikasten_groesse;
alter table public.karteikasten add constraint karteikasten_groesse check (
  octet_length(daten::text) <= 4000000
) not valid;

-- Wie viel jedes Konto belegt. Mitgezählt wird je Anfrage, nicht je Zeile; die
-- App kommt an diese Tabelle nicht heran.
create table if not exists public.anchor_verbrauch (
  user_id uuid primary key references auth.users (id) on delete cascade,
  zeilen  bigint not null default 0,
  bytes   bigint not null default 0
);
alter table public.anchor_verbrauch enable row level security;

insert into public.anchor_verbrauch (user_id, zeilen, bytes)
  select user_id, count(*), sum(octet_length(daten::text)) from public.karteikasten group by user_id
  on conflict (user_id) do update set zeilen = excluded.zeilen, bytes = excluded.bytes;

create or replace function public.anchor_verbrauch_buchen(konto uuid, mehr_zeilen bigint, mehr_bytes bigint)
  returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.anchor_verbrauch;
begin
  insert into public.anchor_verbrauch as x (user_id, zeilen, bytes)
    values (konto, greatest(0, mehr_zeilen), greatest(0, mehr_bytes))
    on conflict (user_id) do update
      set zeilen = greatest(0, x.zeilen + mehr_zeilen), bytes = greatest(0, x.bytes + mehr_bytes)
    returning * into v;
  -- Nur wer noch zulegt, wird abgewiesen: Kleiner machen geht immer.
  if (mehr_zeilen > 0 and v.zeilen > public.anchor_grenze('zeilen'))
     or (mehr_bytes > 0 and v.bytes > public.anchor_grenze('bytes')) then
    if not exists (select 1 from public.anchor_verwalter where user_id = konto) then
      raise exception 'ANCHOR_VOLL';
    end if;
  end if;
end $$;

create or replace function public.anchor_verbrauch_neu() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.anchor_verbrauch_buchen(n.user_id, n.zeilen, n.bytes)
    from (select user_id, count(*) as zeilen, sum(octet_length(daten::text)) as bytes from neu group by user_id) n;
  return null;
end $$;

create or replace function public.anchor_verbrauch_anders() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.anchor_verbrauch_buchen(n.user_id, 0, n.bytes - a.bytes)
    from (select user_id, sum(octet_length(daten::text)) as bytes from neu group by user_id) n
    join (select user_id, sum(octet_length(daten::text)) as bytes from alt group by user_id) a using (user_id);
  return null;
end $$;

-- Beim Löschen nur abziehen, nichts anlegen: Verschwindet das ganze Konto,
-- ist seine Zeile hier schon fort.
create or replace function public.anchor_verbrauch_weg() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.anchor_verbrauch v
     set zeilen = greatest(0, v.zeilen - a.zeilen), bytes = greatest(0, v.bytes - a.bytes)
    from (select user_id, count(*) as zeilen, sum(octet_length(daten::text)) as bytes from alt group by user_id) a
   where v.user_id = a.user_id;
  return null;
end $$;

drop trigger if exists anchor_verbrauch_neu on public.karteikasten;
create trigger anchor_verbrauch_neu after insert on public.karteikasten
  referencing new table as neu for each statement execute function public.anchor_verbrauch_neu();
drop trigger if exists anchor_verbrauch_anders on public.karteikasten;
create trigger anchor_verbrauch_anders after update on public.karteikasten
  referencing old table as alt new table as neu for each statement execute function public.anchor_verbrauch_anders();
drop trigger if exists anchor_verbrauch_weg on public.karteikasten;
create trigger anchor_verbrauch_weg after delete on public.karteikasten
  referencing old table as alt for each statement execute function public.anchor_verbrauch_weg();

-- Push: Der Absender auf GitHub ruft auf, was hier als Adresse steht. Also nur
-- echte https-Adressen mit Namen, keine Zahlen und keine Rechner im eigenen
-- Netz. Welche Push-Dienste er kennt, prüft er zusätzlich selbst.
alter table public.anchor_push_abo drop constraint if exists anchor_push_abo_form;
alter table public.anchor_push_abo add constraint anchor_push_abo_form check (
  length(endpoint) <= 2000 and endpoint ~ '^https://([a-z0-9-]+\.)+[a-z]{2,}(:443)?/'
  and jsonb_typeof(abo) = 'object' and abo ->> 'endpoint' = endpoint and octet_length(abo::text) <= 5000
  and stunde between 0 and 23 and length(zeitzone) <= 64 and length(coalesce(letzte, '')) <= 40
  and octet_length(coalesce(zeitplan, '{}'::jsonb)::text) <= 5000
) not valid;
alter table public.anchor_push_zugang drop constraint if exists anchor_push_zugang_form;
alter table public.anchor_push_zugang add constraint anchor_push_zugang_form check (
  length(oeffentlich) <= 300 and geheimnis_hash ~ '^[0-9a-f]{64}$') not valid;
alter table public.anchor_kurzbefehl drop constraint if exists anchor_kurzbefehl_form;
alter table public.anchor_kurzbefehl add constraint anchor_kurzbefehl_form check (
  schluessel_hash ~ '^[0-9a-f]{64}$' and length(zeitzone) <= 64) not valid;
alter table public.anchor_lage drop constraint if exists anchor_lage_form;
alter table public.anchor_lage add constraint anchor_lage_form check (
  jsonb_typeof(plan) = 'object' and octet_length(plan::text) <= 20000) not valid;

-- Ein Geheimnis gehört zu genau einem Konto. Sollte es schon doppelt vorkommen,
-- bleibt alles, wie es ist.
do $$
begin
  create unique index if not exists anchor_push_zugang_einmal on public.anchor_push_zugang (geheimnis_hash);
  create unique index if not exists anchor_kurzbefehl_einmal on public.anchor_kurzbefehl (schluessel_hash);
exception when unique_violation then
  raise notice 'Ein Geheimnis kommt doppelt vor; richte Push oder Kurzbefehl in Anchor neu ein.';
end $$;

-- Höchstens zwanzig Geräte je Konto: Meldet sich ein weiteres an, weicht das älteste.
create or replace function public.anchor_push_abo_aufraeumen() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  delete from public.anchor_push_abo a
   where a.user_id = new.user_id and a.endpoint in (
     select b.endpoint from public.anchor_push_abo b
      where b.user_id = new.user_id order by b.geaendert desc, b.endpoint offset 20);
  return null;
end $$;
drop trigger if exists anchor_push_abo_aufraeumen on public.anchor_push_abo;
create trigger anchor_push_abo_aufraeumen after insert on public.anchor_push_abo
  for each row execute function public.anchor_push_abo_aufraeumen();

-- Dateien: nur im eigenen Ordner, höchstens einen Ordner tiefer (dort liegen
-- die Tagessicherungen), und nur bis zur Grenze.
create or replace function public.anchor_speicher_frei() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.anchor_verwalter where user_id = auth.uid())
      or (select count(*) < public.anchor_grenze('dateien')
             and coalesce(sum((o.metadata ->> 'size')::bigint), 0) < public.anchor_grenze('speicher')
            from storage.objects o
           where o.bucket_id = 'bilder' and o.name like auth.uid()::text || '/%');
$$;

drop policy if exists "eigene bilder" on storage.objects;
drop policy if exists "eigene bilder lesen" on storage.objects;
create policy "eigene bilder lesen" on storage.objects for select to authenticated
  using (bucket_id = 'bilder' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "eigene bilder ablegen" on storage.objects;
create policy "eigene bilder ablegen" on storage.objects for insert to authenticated
  with check (bucket_id = 'bilder' and (storage.foldername(name))[1] = (select auth.uid())::text
    and array_length(storage.foldername(name), 1) <= 2 and length(name) <= 400
    and (select public.anchor_speicher_frei()));
drop policy if exists "eigene bilder ersetzen" on storage.objects;
create policy "eigene bilder ersetzen" on storage.objects for update to authenticated
  using (bucket_id = 'bilder' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'bilder' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "eigene bilder loeschen" on storage.objects;
create policy "eigene bilder loeschen" on storage.objects for delete to authenticated
  using (bucket_id = 'bilder' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Der zweite Faktor, für jede Tabelle und den Speicher. `restrictive` heißt:
-- Diese Regel muss zusätzlich zu den anderen erfüllt sein.
do $$
declare
  tabelle text;
begin
  foreach tabelle in array array['karteikasten', 'anchor_push_zugang', 'anchor_push_abo', 'anchor_lage', 'anchor_kurzbefehl'] loop
    execute format('drop policy if exists "zweiter faktor" on public.%I', tabelle);
    execute format('create policy "zweiter faktor" on public.%I as restrictive for all to authenticated '
      || 'using ((select public.anchor_faktor_ok())) with check ((select public.anchor_faktor_ok()))', tabelle);
  end loop;
end $$;
drop policy if exists "zweiter faktor bilder" on storage.objects;
create policy "zweiter faktor bilder" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'bilder' or (select public.anchor_faktor_ok()))
  with check (bucket_id <> 'bilder' or (select public.anchor_faktor_ok()));

-- Welche Fassung hier läuft. Die App fragt danach, ehe sie den zweiten Faktor
-- anbietet: Ohne die Regeln oben schützte er nur die Oberfläche.
create or replace function public.anchor_fassung() returns integer
  language sql immutable set search_path = '' as $$ select 8 $$;

-- Rechte. Supabase gibt neuen Tabellen und Funktionen ab Werk alles frei, auch
-- Unangemeldeten, und verlässt sich auf die Zeilenregeln. Hier bekommt jeder nur,
-- was die App wirklich tut.
revoke all on public.karteikasten, public.anchor_push_zugang, public.anchor_push_abo, public.anchor_lage,
  public.anchor_kurzbefehl, public.anchor_verwalter, public.anchor_einladung, public.anchor_verbrauch
  from public, anon, authenticated;
grant select, insert, update on public.karteikasten, public.anchor_push_zugang, public.anchor_lage,
  public.anchor_kurzbefehl to authenticated;
grant select, insert, update, delete on public.anchor_push_abo to authenticated;

revoke all on function public.karteikasten_stempeln(), public.anchor_anmeldung_pruefen(),
  public.anchor_erster_verwalter(), public.anchor_verbrauch_buchen(uuid, bigint, bigint),
  public.anchor_verbrauch_neu(), public.anchor_verbrauch_anders(), public.anchor_verbrauch_weg(),
  public.anchor_push_abo_aufraeumen(), public.anchor_grenze(text), public.anchor_speicher_frei(),
  public.anchor_faktor_ok(), public.anchor_fassung(), public.anchor_bin_verwalter(),
  public.anchor_einladen(text), public.anchor_einladung_entfernen(text), public.anchor_einladungen(),
  public.anchor_konto_loeschen(boolean) from public, anon, authenticated;
grant execute on function public.anchor_faktor_ok(), public.anchor_speicher_frei(), public.anchor_fassung(),
  public.anchor_bin_verwalter(), public.anchor_einladen(text), public.anchor_einladung_entfernen(text),
  public.anchor_einladungen(), public.anchor_konto_loeschen(boolean) to authenticated;

-- Grenze für eine einzelne Datei im Speicher: Bilder und Sprachaufnahmen
-- bleiben weit darunter, ein voller Speicher durch eine Riesendatei nicht.
update storage.buckets set file_size_limit = 26214400 where id = 'bilder';

-- Den Zwischenspeicher der Schnittstelle neu einlesen. Ohne diese Zeile kann
-- es einen Moment dauern, bis die neue Tabelle gefunden wird; die Meldung
-- lautet dann "Could not find the table ... in the schema cache".
notify pgrst, 'reload schema';
