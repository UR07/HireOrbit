-- Google sign in.
-- Anyone can make a personal Google account with a work address and keep it after leaving the company.
-- So a recruiter counts as holding the work email only after an email code, or with a Google account the company manages.

create function private.require_work_sign_in() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) used
    where used ->> 'method' in ('otp', 'magiclink', 'email/signup')
  ) then return; end if;
  -- Google sends "hd" only for accounts that belong to an organisation. People cannot edit identity_data.
  if exists (
    select 1 from auth.identities i
    where i.user_id = auth.uid() and i.provider = 'google'
      and lower(i.identity_data ->> 'email') = private.verified_email()
      and i.identity_data -> 'custom_claims' ->> 'hd' is not null
  ) then return; end if;
  raise exception 'Your company does not manage this Google account. Sign out, then sign in with a code sent to your work email.';
end $$;

create or replace function private.require_recruiter(approved_only boolean) returns public.recruiters
language plpgsql security definer set search_path = '' as $$
declare me public.recruiters;
begin
  select * into me from public.recruiters where user_id = auth.uid() for update;
  if me.user_id is null or me.status in ('rejected', 'suspended') then
    raise exception 'Your recruiter account is not active.';
  end if;
  if approved_only and me.status <> 'approved' then
    raise exception 'Your company is still under review.';
  end if;
  -- The work address must still be the one that was reviewed.
  if me.work_email is distinct from private.verified_email() then
    raise exception 'Sign in with the work email that was reviewed.';
  end if;
  perform private.require_work_sign_in();
  return me;
end $$;

-- The first request happens before there is a recruiter row, so it needs its own check.
create function private.check_recruiter_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id = auth.uid() and new.status = 'review' then
    perform private.require_work_sign_in();
  end if;
  return new;
end $$;

create trigger check_recruiter_request before insert or update on public.recruiters
for each row execute function private.check_recruiter_request();

revoke all on function private.require_work_sign_in(), private.check_recruiter_request() from public, anon, authenticated;
