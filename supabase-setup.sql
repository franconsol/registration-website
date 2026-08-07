-- SIMPLE REGISTRATION WEBSITE DATABASE SETUP
-- Run this entire file once in Supabase Dashboard → SQL Editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text not null check (char_length(phone) between 9 and 20),
  email text not null,
  role text not null default 'member' check (role in ('member', 'admin')),
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_email_lower_idx
  on public.profiles (lower(email));

alter table public.profiles enable row level security;

-- Add a profile automatically whenever a new Auth user registers.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New Member'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), 'Not provided'),
    coalesce(new.email, '')
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

-- Recreate the trigger safely when the script is run again.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Security-definer helper avoids recursive RLS checks when testing admin status.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Remove old policies if the setup script is run again.
drop policy if exists "Members can read their own profile" on public.profiles;
drop policy if exists "Admins can read every profile" on public.profiles;

create policy "Members can read their own profile"
on public.profiles
for select
to authenticated
using (id = auth.uid());

create policy "Admins can read every profile"
on public.profiles
for select
to authenticated
using (public.is_admin());

-- Do not allow browser users to directly insert, delete or change profile roles.
revoke insert, update, delete on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

-- AFTER YOU REGISTER YOUR OWN ACCOUNT, make it the administrator by running:
-- update public.profiles
-- set role = 'admin'
-- where lower(email) = lower('YOUR-EMAIL@example.com');
