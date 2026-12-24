-- Kişiye özel giriş + iki aşamalı doğrulama (2FA).
-- mfa_required=true olan üye, 2FA kodunu girmeden (aal2) hiçbir veriye erişemez.
-- Mevcut sahip, eski ortak bağlantı kapatılana kadar false kalır.
alter table public.members add column if not exists name text not null default '';
alter table public.members add column if not exists mfa_required boolean not null default false;
alter table public.members alter column mfa_required set default true;

create or replace function public.my_role() returns text
language sql stable security definer set search_path to 'public' as $$
  select role from public.members
  where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and (not mfa_required or coalesce(auth.jwt() ->> 'aal', '') = 'aal2')
$$;

-- Tek kullanımlık davetler: yalnızca anahtarın özeti saklanır, tabloya sadece sunucu erişir.
create table if not exists public.member_invites (
  token_hash text primary key,
  email text not null references public.members(email) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.member_invites enable row level security;
revoke all on public.member_invites from anon, authenticated;
