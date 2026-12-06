-- Fou du Roi : comptes. À coller dans Supabase > SQL Editor > New query > Run.
-- Une ligne par personne : son pseudo et sa progression (leçons, carnet, j'aime, niveau battu).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text check (char_length(pseudo) <= 30),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  -- abonnement Club : écrit UNIQUEMENT par le serveur (webhook du paiement), jamais par le navigateur
  club jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Chacun ne voit et ne modifie que SA ligne.
drop policy if exists "lire son profil" on public.profiles;
create policy "lire son profil" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "créer son profil" on public.profiles;
create policy "créer son profil" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "modifier son profil" on public.profiles;
create policy "modifier son profil" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Le navigateur peut écrire pseudo et data, mais pas « club » (sinon n'importe qui s'offrirait le Club).
revoke insert, update on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, pseudo, data, updated_at), update (id, pseudo, data, updated_at) on public.profiles to authenticated;
