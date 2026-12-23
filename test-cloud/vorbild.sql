-- Was wolke.sql von Supabase voraussetzt, so weit nachgebaut, dass die Datei an
-- einem gewöhnlichen Postgres läuft. Neue Tabellen und Funktionen sind wie dort
-- ab Werk für jeden offen: Was wolke.sql nicht selbst schließt, fällt hier auf.
create role anon nologin;
create role authenticated nologin;
create schema auth; create schema storage; create schema extensions;
grant usage on schema auth, storage, extensions, public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, created_at timestamptz default now());
create type auth.factor_status as enum ('unverified', 'verified');
create table auth.mfa_factors (id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade, status auth.factor_status not null);
create function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
grant execute on function auth.jwt(), auth.uid() to anon, authenticated;

create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb, unique (bucket_id, name));
alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant all on storage.objects, storage.buckets to anon, authenticated;
grant execute on function storage.foldername(text) to anon, authenticated;
