-- Runs once per new Supabase Auth user. Creates the user's profile and their
-- personal channel in the same transaction, so an account can never exist
-- without both (the profile ↔ personal channel one-to-one).
--
-- It also enforces the UNC-only rule at the database level, which covers
-- sign-ups that skip our API and call Supabase Auth directly with the public key.
--
-- `username` and `display_name` come from the metadata that
-- POST /api/auth/signup passes to supabase.auth.signUp().

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_username text := new.raw_user_meta_data ->> 'username';
  new_display_name text := coalesce(new.raw_user_meta_data ->> 'display_name', new_username);
begin
  if lower(new.email) not like '%@unc.edu' then
    raise exception 'HeelTube accounts require an @unc.edu email address';
  end if;

  if new_username is null then
    raise exception 'A username is required to sign up';
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, new_username, new_display_name);

  insert into public.channels (owner_id, type, handle, name)
  values (new.id, 'personal', new_username, new_display_name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
