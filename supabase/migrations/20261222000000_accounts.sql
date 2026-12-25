-- Accounts for HireOrbit. Browsers get no direct table access. Everything goes
-- through the functions below, which decide who may see and do what.

create schema if not exists private;
revoke all on schema private from public;

create table private.admins (
  email text primary key check (email = lower(email))
);

create table public.recruiters (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  job_title text not null check (length(job_title) between 1 and 120),
  company text not null check (length(company) between 1 and 160),
  website text not null check (length(website) <= 253),
  work_email text not null,
  hiring_for text not null check (hiring_for in ('own', 'clients')),
  proof_kind text not null check (proof_kind in ('gstin', 'cin', 'linkedin')),
  proof text not null check (length(proof) between 1 and 200),
  status text not null default 'review' check (status in ('review', 'approved', 'rejected', 'suspended')),
  review_note text check (length(review_note) <= 500),
  reviewed_by text,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now()
);

create table public.candidates (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Recruiters only ever see this id, never the account id.
  id uuid not null unique default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  email text not null,
  phone text check (length(phone) <= 25 and length(regexp_replace(phone, '\D', '', 'g')) between 10 and 15),
  linkedin text check (linkedin ~ '^https://www\.linkedin\.com/in/[A-Za-z0-9_%-]+$'),
  shares text[] not null check (shares <@ array['linkedin', 'email', 'phone', 'whatsapp'] and cardinality(shares) > 0),
  profile jsonb not null check (jsonb_typeof(profile) = 'object' and length(profile::text) <= 100000),
  paused boolean not null default false,
  agreed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not 'linkedin' = any (shares) or linkedin is not null),
  check (not ('phone' = any (shares) or 'whatsapp' = any (shares)) or phone is not null)
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid not null references public.recruiters (user_id) on delete cascade,
  title text not null check (length(title) between 1 and 200),
  body text not null check (length(body) between 1 and 20000),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index jobs_recruiter on public.jobs (recruiter_id, created_at desc);

-- One row for each time a recruiter first opens a candidate's contact details.
create table public.contact_opens (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid not null references public.recruiters (user_id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  opened_at timestamptz not null default now(),
  unique (recruiter_id, candidate_id)
);
create index contact_opens_candidate on public.contact_opens (candidate_id);
create index contact_opens_job on public.contact_opens (job_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid not null references public.recruiters (user_id) on delete cascade,
  -- Kept after the candidate leaves, because the warning is still useful.
  candidate_id uuid references public.candidates (id) on delete set null,
  reason text not null check (reason in ('money', 'fake', 'other')),
  note text check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  unique (recruiter_id, candidate_id)
);
create index reports_candidate on public.reports (candidate_id);

alter table private.admins enable row level security;
alter table public.recruiters enable row level security;
alter table public.candidates enable row level security;
alter table public.jobs enable row level security;
alter table public.contact_opens enable row level security;
alter table public.reports enable row level security;
revoke all on public.recruiters, public.candidates, public.jobs, public.contact_opens, public.reports from anon, authenticated;

-- Helpers

create function private.verified_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = auth.uid() and email_confirmed_at is not null;
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where email = private.verified_email());
$$;

create function private.is_public_mail(domain text) returns boolean
language sql immutable set search_path = '' as $$
  select domain = any (array[
    'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.in', 'ymail.com', 'outlook.com', 'outlook.in', 'hotmail.com', 'live.com', 'msn.com',
    'rediffmail.com', 'rediff.com', 'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'zohomail.com', 'zohomail.in', 'gmx.com', 'mail.com', 'yandex.com',
    'mailinator.com', 'guerrillamail.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'yopmail.com', 'sharklasers.com', 'trashmail.com', 'getnada.com', 'maildrop.cc'
  ]);
$$;

create function private.require_recruiter(approved_only boolean) returns public.recruiters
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
  return me;
end $$;

-- Both sides

create function public.my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', private.verified_email(),
    'admin', private.is_admin(),
    'recruiter', (
      select jsonb_build_object('name', name, 'jobTitle', job_title, 'company', company, 'website', website, 'workEmail', work_email,
        'hiringFor', hiring_for, 'proofKind', proof_kind, 'proof', proof, 'status', status, 'note', review_note)
      from public.recruiters where user_id = auth.uid()),
    'candidate', (
      select jsonb_build_object('name', name, 'email', email, 'phone', phone, 'linkedin', linkedin, 'shares', shares, 'profile', profile, 'paused', paused)
      from public.candidates where user_id = auth.uid()),
    'jobs', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'text', body) order by created_at desc)
      from public.jobs where recruiter_id = auth.uid() and closed_at is null), '[]'::jsonb)
  );
$$;

-- Recruiters

create function public.submit_recruiter(details jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mail text := private.verified_email();
  host text := split_part(mail, '@', 2);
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
  if private.is_public_mail(host) then raise exception 'Use your official company email.'; end if;
  if site is null or site !~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' then raise exception 'Enter the company website.'; end if;
  if not (host = site or right(host, length(site) + 1) = '.' || site or right(site, length(host) + 1) = '.' || host) then
    raise exception 'Your email does not belong to this website.';
  end if;

  insert into public.recruiters as r (user_id, name, job_title, company, website, work_email, hiring_for, proof_kind, proof)
  values (auth.uid(), trim(details ->> 'name'), trim(details ->> 'jobTitle'), trim(details ->> 'company'), site, mail,
    details ->> 'hiringFor', details ->> 'proofKind', trim(details ->> 'proof'))
  on conflict (user_id) do update set
    name = excluded.name, job_title = excluded.job_title, company = excluded.company, website = excluded.website, work_email = excluded.work_email,
    hiring_for = excluded.hiring_for, proof_kind = excluded.proof_kind, proof = excluded.proof,
    status = 'review', review_note = null, submitted_at = now();
end $$;

create function public.post_job(title text, body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me public.recruiters := private.require_recruiter(false);
  new_id uuid;
begin
  if (select count(*) from public.jobs j where j.recruiter_id = me.user_id and j.closed_at is null) >= 50 then
    raise exception 'Close an old job before posting another.';
  end if;
  insert into public.jobs (recruiter_id, title, body) values (me.user_id, trim(post_job.title), post_job.body) returning id into new_id;
  return new_id;
end $$;

create function public.close_job(job uuid) returns void
language sql security definer set search_path = '' as $$
  update public.jobs set closed_at = now() where id = job and recruiter_id = auth.uid() and closed_at is null;
$$;

-- Only approved recruiters see real people, and never their contact details here.
create function public.list_candidates(job uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.recruiters := private.require_recruiter(true);
begin
  if not exists (select 1 from public.jobs where id = job and recruiter_id = me.user_id and closed_at is null) then
    raise exception 'Post this job first.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'shares', c.shares, 'profile', c.profile))
    from (select * from public.candidates where not paused order by updated_at desc limit 300) c), '[]'::jsonb);
end $$;

create function public.open_contact(candidate uuid, job uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me public.recruiters := private.require_recruiter(true);
  person public.candidates;
begin
  if not exists (select 1 from public.jobs j where j.id = job and j.recruiter_id = me.user_id and j.closed_at is null) then
    raise exception 'Post this job first.';
  end if;
  select * into person from public.candidates where id = candidate and not paused;
  if person.id is null then raise exception 'This person is no longer available.'; end if;

  if not exists (select 1 from public.contact_opens o where o.recruiter_id = me.user_id and o.candidate_id = person.id) then
    -- require_recruiter locked this recruiter, so two requests cannot both pass the count.
    if (select count(*) from public.contact_opens o where o.recruiter_id = me.user_id and o.opened_at > now() - interval '1 day') >= 30 then
      raise exception 'You have opened 30 contacts in a day. Try again tomorrow.';
    end if;
    insert into public.contact_opens (recruiter_id, candidate_id, job_id) values (me.user_id, person.id, job);
  end if;

  return jsonb_strip_nulls(jsonb_build_object(
    'linkedin', case when 'linkedin' = any (person.shares) then person.linkedin end,
    'email', case when 'email' = any (person.shares) then person.email end,
    'phone', case when 'phone' = any (person.shares) then person.phone end,
    'whatsapp', case when 'whatsapp' = any (person.shares) then person.phone end));
end $$;

-- Candidates

create function public.save_candidate(details jsonb, profile jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare mail text := private.verified_email();
begin
  if mail is null then raise exception 'Sign in first.'; end if;
  if exists (select 1 from public.recruiters where user_id = auth.uid()) then
    raise exception 'This email belongs to a recruiter account. Use a personal email for your profile.';
  end if;
  if (details ->> 'agreed') is distinct from 'true' then raise exception 'Agree before your profile can be shown.'; end if;
  insert into public.candidates (user_id, name, email, phone, linkedin, shares, profile)
  values (auth.uid(), trim(details ->> 'name'), mail, nullif(trim(details ->> 'phone'), ''), nullif(details ->> 'linkedin', ''),
    array(select jsonb_array_elements_text(details -> 'shares')), save_candidate.profile)
  on conflict (user_id) do update set
    name = excluded.name, email = excluded.email, phone = excluded.phone, linkedin = excluded.linkedin, shares = excluded.shares,
    profile = excluded.profile, agreed_at = now(), updated_at = now();
end $$;

create function public.set_paused(paused boolean) returns void
language sql security definer set search_path = '' as $$
  update public.candidates c set paused = set_paused.paused where c.user_id = auth.uid();
$$;

-- Removes the login as well. Recruiters cannot erase their own history this way.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.recruiters where user_id = auth.uid()) then
    raise exception 'Ask us to close a recruiter account.';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

create function public.my_contact_opens() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'recruiter', r.name, 'company', r.company, 'website', r.website, 'job', j.title, 'openedAt', o.opened_at,
      'reported', exists (select 1 from public.reports p where p.recruiter_id = o.recruiter_id and p.candidate_id = o.candidate_id)) order by o.opened_at desc), '[]'::jsonb)
  from public.contact_opens o
  join public.candidates c on c.id = o.candidate_id and c.user_id = auth.uid()
  join public.recruiters r on r.user_id = o.recruiter_id
  join public.jobs j on j.id = o.job_id;
$$;

-- A request for money suspends the recruiter at once. An admin can lift it after checking.
create function public.report_recruiter(open_id uuid, reason text, note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare opened public.contact_opens;
begin
  select o.* into opened from public.contact_opens o
  join public.candidates c on c.id = o.candidate_id and c.user_id = auth.uid()
  where o.id = open_id;
  if opened.id is null then raise exception 'You can only report a recruiter who opened your contact details.'; end if;
  insert into public.reports (recruiter_id, candidate_id, reason, note)
  values (opened.recruiter_id, opened.candidate_id, report_recruiter.reason, nullif(trim(report_recruiter.note), ''))
  on conflict (recruiter_id, candidate_id) do nothing;
  if found and report_recruiter.reason = 'money' then
    update public.recruiters set status = 'suspended', review_note = 'Paused after a candidate reported a request for money.' where user_id = opened.recruiter_id;
  end if;
end $$;

-- Reviewers

create function public.review_queue() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only reviewers can see this.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', r.user_id, 'name', r.name, 'jobTitle', r.job_title, 'company', r.company, 'website', r.website, 'workEmail', r.work_email,
        'hiringFor', r.hiring_for, 'proofKind', r.proof_kind, 'proof', r.proof, 'status', r.status, 'note', r.review_note, 'submittedAt', r.submitted_at,
        'reports', coalesce((select jsonb_agg(jsonb_build_object('reason', p.reason, 'note', p.note) order by p.created_at desc) from public.reports p where p.recruiter_id = r.user_id), '[]'::jsonb))
      order by (r.status = 'suspended') desc, (r.status = 'review') desc, r.submitted_at)
    from public.recruiters r), '[]'::jsonb);
end $$;

create function public.review_recruiter(recruiter uuid, decision text, note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only reviewers can do this.'; end if;
  if decision is null or decision not in ('approved', 'rejected', 'suspended') then raise exception 'Unknown decision.'; end if;
  update public.recruiters set status = decision, review_note = nullif(trim(review_recruiter.note), ''), reviewed_by = private.verified_email(), reviewed_at = now()
  where user_id = recruiter;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.my_account(), public.submit_recruiter(jsonb), public.post_job(text, text), public.close_job(uuid), public.list_candidates(uuid),
  public.open_contact(uuid, uuid), public.save_candidate(jsonb, jsonb), public.set_paused(boolean), public.delete_my_account(),
  public.my_contact_opens(), public.report_recruiter(uuid, text, text), public.review_queue(), public.review_recruiter(uuid, text, text)
to authenticated;
