-- Email alerts, sent through Resend.
-- A candidate hears when a company opens their contact details. A recruiter hears when a reviewer decides.
-- The Resend key is read from Supabase Vault under the name resend_api_key. Until it is there, no email is sent and everything else works.

create extension if not exists pg_net;

alter table public.candidates add column email_alerts boolean not null default true;

-- One row for each email handed to Resend. It holds no address, and it keeps the daily count.
create table private.emails (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('details opened', 'approved', 'rejected')),
  -- The matching row in net._http_response says what Resend answered. Supabase keeps those for a few hours.
  request_id bigint,
  sent_at timestamptz not null default now()
);
create index emails_sent on private.emails (sent_at);
create index emails_user on private.emails (user_id);
alter table private.emails enable row level security;
revoke all on private.emails from public, anon, authenticated;

create function private.escape_html(value text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(value, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');
$$;

-- An email must never stop the thing it reports, so a failure here only leaves a warning in the log.
create function private.send_email(person uuid, kind text, subject text, lines text[], button text, page text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  key text;
  address text;
  link text := 'https://hireorbit.space' || page;
  request bigint;
begin
  select decrypted_secret into key from vault.decrypted_secrets where name = 'resend_api_key';
  select email into address from auth.users where id = person and email_confirmed_at is not null;
  if key is null or address is null then return; end if;
  -- Resend's free plan stops at 100 emails a day, and sign in codes need some of them.
  if (select count(*) from private.emails where sent_at > now() - interval '1 day') >= 70 then
    raise warning 'Email alert skipped, because 70 were sent in the last day.';
    return;
  end if;

  request := net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key),
    body := jsonb_build_object(
      'from', 'HireOrbit <alerts@hireorbit.space>',
      'to', jsonb_build_array(address),
      'reply_to', 'hireorbit.support@gmail.com',
      'subject', subject,
      'text', array_to_string(lines, E'\n\n') || E'\n\n' || button || ': ' || link || E'\n\nHireOrbit',
      'html', '<div style="max-width:32rem;margin:0 auto;padding:24px;font:16px/1.6 Arial,sans-serif;color:#1a1430">'
        || (select string_agg('<p>' || private.escape_html(line) || '</p>', '' order by place) from unnest(lines) with ordinality as l (line, place))
        || '<p style="margin:28px 0"><a href="' || link || '" style="display:inline-block;padding:12px 24px;border-radius:99px;background:#1a1430;color:#ffffff;font-weight:bold;text-decoration:none">' || private.escape_html(button) || '</a></p>'
        || '<p>HireOrbit</p></div>'),
    timeout_milliseconds := 10000);
  insert into private.emails (user_id, kind, request_id) values (person, send_email.kind, request);
exception when others then
  raise warning 'Email alert not sent: %', sqlerrm;
end $$;

-- The company name was checked by a reviewer. The job title was not, so it stays out of the email.
create function private.tell_candidate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  person public.candidates;
  company text;
begin
  select * into person from public.candidates where id = new.candidate_id;
  if not person.email_alerts then return new; end if;
  select r.company into company from public.recruiters r where r.user_id = new.recruiter_id;
  perform private.send_email(person.user_id, 'details opened', company || ' opened your contact details', array[
    'Hi ' || split_part(person.name, ' ', 1) || ',',
    company || ' opened your contact details on HireOrbit for one of its jobs. They may write to you or call you soon.',
    'Never pay for a job. A real recruiter will not ask you for a fee, a deposit, an OTP or bank details. If someone does, report them on your Candidate page.',
    'You can also turn these emails off on that page.'
  ], 'See the job', '/candidate');
  return new;
end $$;

create trigger tell_candidate after insert on public.contact_opens
for each row execute function private.tell_candidate();

create function private.tell_recruiter() returns trigger
language plpgsql security definer set search_path = '' as $$
declare hello text := 'Hi ' || split_part(new.name, ' ', 1) || ',';
begin
  if new.status = 'approved' then
    perform private.send_email(new.user_id, 'approved', new.company || ' is approved on HireOrbit', array[
      hello, 'A reviewer approved ' || new.company || '. Post a job to see the real candidates who fit it.'
    ], 'Open HireOrbit', '/recruiter');
  else
    perform private.send_email(new.user_id, 'rejected', 'Your HireOrbit request needs another look', array[
      hello, 'A reviewer could not approve ' || new.company || ' yet. Open HireOrbit to read why, correct the details and apply again.'
    ], 'Open HireOrbit', '/recruiter');
  end if;
  return new;
end $$;

create trigger tell_recruiter after update of status on public.recruiters
for each row when (new.status is distinct from old.status and new.status in ('approved', 'rejected'))
execute function private.tell_recruiter();

create function public.set_email_alerts(wanted boolean) returns void
language sql security definer set search_path = '' as $$
  update public.candidates set email_alerts = wanted where user_id = auth.uid();
$$;

-- The same as before, with emailAlerts added for candidates.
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
      select jsonb_build_object('name', name, 'email', email, 'phone', phone, 'linkedin', linkedin, 'shares', shares, 'profile', profile, 'paused', paused,
        'emailAlerts', email_alerts)
      from public.candidates where user_id = auth.uid()),
    'jobs', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'text', body) order by created_at desc)
      from public.jobs where recruiter_id = auth.uid() and closed_at is null), '[]'::jsonb)
  );
$$;

revoke all on function private.escape_html(text), private.send_email(uuid, text, text, text[], text, text), private.tell_candidate(), private.tell_recruiter()
from public, anon, authenticated;
revoke all on function public.set_email_alerts(boolean) from public, anon;
grant execute on function public.set_email_alerts(boolean) to authenticated;
