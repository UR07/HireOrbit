-- LinkedIn sign in for recruiters.
-- LinkedIn shares a name, photo and email, but not the employer. So the work email is typed in and stays unconfirmed,
-- and the reviewer compares the LinkedIn profile with the company before approving.

alter table public.recruiters
  add column sign_in text not null default 'email' check (sign_in in ('email', 'linkedin')),
  add column linkedin text check (linkedin ~ '^https://www\.linkedin\.com/in/[A-Za-z0-9_%-]+$'),
  add check (sign_in = 'email' or linkedin is not null);
drop trigger check_recruiter_request on public.recruiters;
drop function private.check_recruiter_request();

-- True when this session proves the account's own email address.
create function private.holds_account_email() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) used
    where used ->> 'method' in ('otp', 'magiclink', 'email/signup')
  ) or exists (
    -- Google sends "hd" only for accounts that belong to an organisation. People cannot edit identity_data.
    select 1 from auth.identities i
    where i.user_id = auth.uid() and i.provider = 'google'
      and lower(i.identity_data ->> 'email') = private.verified_email()
      and i.identity_data -> 'custom_claims' ->> 'hd' is not null
  );
$$;

create function private.uses_linkedin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.identities i where i.user_id = auth.uid() and i.provider = 'linkedin_oidc');
$$;

drop function private.require_work_sign_in();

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
  if me.sign_in = 'linkedin' then
    if not private.uses_linkedin() then raise exception 'Sign in with LinkedIn, as you did when you applied.'; end if;
    return me;
  end if;
  -- The work address must still be the one that was reviewed.
  if me.work_email is distinct from private.verified_email() then
    raise exception 'Sign in with the work email that was reviewed.';
  end if;
  if not private.holds_account_email() then
    raise exception 'Sign out, then sign in with a code sent to your work email.';
  end if;
  return me;
end $$;

create or replace function public.my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', private.verified_email(),
    'admin', private.is_admin(),
    'linkedinName', (select i.identity_data ->> 'name' from auth.identities i where i.user_id = auth.uid() and i.provider = 'linkedin_oidc' limit 1),
    'linkedin', private.uses_linkedin(),
    'recruiter', (
      select jsonb_build_object('name', name, 'jobTitle', job_title, 'company', company, 'website', website, 'workEmail', work_email,
        'hiringFor', hiring_for, 'proofKind', proof_kind, 'proof', proof, 'status', status, 'note', review_note,
        'linkedin', coalesce(linkedin, ''), 'emailConfirmed', sign_in = 'email')
      from public.recruiters where user_id = auth.uid()),
    'candidate', (
      select jsonb_build_object('name', name, 'email', email, 'phone', phone, 'linkedin', linkedin, 'shares', shares, 'profile', profile, 'paused', paused)
      from public.candidates where user_id = auth.uid()),
    'jobs', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'text', body) order by created_at desc)
      from public.jobs where recruiter_id = auth.uid() and closed_at is null), '[]'::jsonb)
  );
$$;

create or replace function public.submit_recruiter(details jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  with_linkedin boolean := private.uses_linkedin();
  mail text := private.verified_email();
  host text;
  site text := lower(details ->> 'website');
  current_status text;
begin
  if mail is null then raise exception 'Sign in first.'; end if;
  if exists (select 1 from public.candidates where user_id = auth.uid()) then
    raise exception 'This email already has a candidate profile. Use your work email for recruiting.';
  end if;
  select status into current_status from public.recruiters where user_id = auth.uid() for update;
  if current_status = 'suspended' then raise exception 'Your recruiter account is suspended.'; end if;
  if current_status = 'approved' then raise exception 'Your company is already approved.'; end if;
  if with_linkedin then
    mail := lower(trim(details ->> 'workEmail'));
    if mail is null or mail !~ '^[^\s@]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' then raise exception 'Enter your full work email address.'; end if;
    if coalesce(details ->> 'linkedin', '') = '' then raise exception 'Add the link to your LinkedIn profile.'; end if;
  elsif not private.holds_account_email() then
    raise exception 'Sign out, then sign in with LinkedIn or with a code sent to your work email.';
  end if;
  host := split_part(mail, '@', 2);
  if private.is_public_mail(host) then raise exception 'Use your official company email.'; end if;
  if site is null or site !~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' then raise exception 'Enter the company website.'; end if;
  if not (host = site or right(host, length(site) + 1) = '.' || site or right(site, length(host) + 1) = '.' || host) then
    raise exception 'Your email does not belong to this website.';
  end if;

  insert into public.recruiters as r (user_id, name, job_title, company, website, work_email, hiring_for, proof_kind, proof, sign_in, linkedin)
  values (auth.uid(), trim(details ->> 'name'), trim(details ->> 'jobTitle'), trim(details ->> 'company'), site, mail,
    details ->> 'hiringFor', details ->> 'proofKind', trim(details ->> 'proof'),
    case when with_linkedin then 'linkedin' else 'email' end, nullif(details ->> 'linkedin', ''))
  on conflict (user_id) do update set
    name = excluded.name, job_title = excluded.job_title, company = excluded.company, website = excluded.website, work_email = excluded.work_email,
    hiring_for = excluded.hiring_for, proof_kind = excluded.proof_kind, proof = excluded.proof, sign_in = excluded.sign_in, linkedin = excluded.linkedin,
    status = 'review', review_note = null, submitted_at = now();
end $$;

create or replace function public.review_queue() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only reviewers can see this.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', r.user_id, 'name', r.name, 'jobTitle', r.job_title, 'company', r.company, 'website', r.website, 'workEmail', r.work_email,
        'hiringFor', r.hiring_for, 'proofKind', r.proof_kind, 'proof', r.proof, 'status', r.status, 'note', r.review_note, 'submittedAt', r.submitted_at,
        'linkedin', coalesce(r.linkedin, ''), 'emailConfirmed', r.sign_in = 'email',
        'linkedinAccount', (select jsonb_build_object('name', i.identity_data ->> 'name', 'picture', i.identity_data ->> 'picture')
          from auth.identities i where i.user_id = r.user_id and i.provider = 'linkedin_oidc' limit 1),
        'reports', coalesce((select jsonb_agg(jsonb_build_object('reason', p.reason, 'note', p.note) order by p.created_at desc) from public.reports p where p.recruiter_id = r.user_id), '[]'::jsonb))
      order by (r.status = 'suspended') desc, (r.status = 'review') desc, r.submitted_at)
    from public.recruiters r), '[]'::jsonb);
end $$;

revoke all on function private.holds_account_email(), private.uses_linkedin() from public, anon, authenticated;
