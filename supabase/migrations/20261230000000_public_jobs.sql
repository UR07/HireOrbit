-- Public job pages and "I am interested".
-- Anyone may read a job while it is open, its company is approved and it is less than 60 days old.
-- A candidate can say they are interested. The company sees that beside their profile, and nothing else about access changes:
-- contact details still open one person at a time, and the candidate still sees who opened them.

create view private.live_jobs as
select j.id, j.recruiter_id, j.title, j.body, j.created_at, j.created_at + interval '60 days' as open_until, r.company, r.website, r.hiring_for
from public.jobs j join public.recruiters r on r.user_id = j.recruiter_id
where j.closed_at is null and r.status = 'approved' and j.created_at > now() - interval '60 days';
revoke all on private.live_jobs from public, anon, authenticated;

create table public.interests (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (job_id, candidate_id)
);
create index interests_candidate on public.interests (candidate_id, created_at desc);
alter table public.interests enable row level security;
revoke all on public.interests from anon, authenticated;

-- Visitors. These two are the only functions that work without signing in. They name the company, never the recruiter.

create function public.open_jobs() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'text', body, 'company', company, 'website', website,
      'forClient', hiring_for = 'clients', 'postedAt', created_at, 'openUntil', open_until) order by created_at desc), '[]'::jsonb)
  from (select * from private.live_jobs order by created_at desc limit 300) newest;
$$;

create function public.open_job(job uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'title', title, 'text', body, 'company', company, 'website', website,
    'forClient', hiring_for = 'clients', 'postedAt', created_at, 'openUntil', open_until)
  from private.live_jobs where id = job;
$$;

-- Candidates

create function public.show_interest(job uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me public.candidates;
begin
  -- The lock keeps two requests from both passing the count.
  select * into me from public.candidates where user_id = auth.uid() for update;
  if me.id is null then raise exception 'Make your profile first.'; end if;
  if me.paused then raise exception 'Your profile is paused. Turn it on first, so the company can see you.'; end if;
  if not exists (select 1 from private.live_jobs l where l.id = job) then raise exception 'This job is no longer open.'; end if;
  if exists (select 1 from public.interests i where i.job_id = job and i.candidate_id = me.id) then return; end if;
  if (select count(*) from public.interests i where i.candidate_id = me.id and i.created_at > now() - interval '1 day') >= 30 then
    raise exception 'You have answered 30 jobs in a day. Try again tomorrow.';
  end if;
  insert into public.interests (job_id, candidate_id) values (job, me.id);
end $$;

create function public.take_back_interest(job uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.interests i using public.candidates c
  where i.job_id = job and i.candidate_id = c.id and c.user_id = auth.uid();
$$;

create function public.my_interests() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('job', j.id, 'title', j.title, 'company', r.company, 'at', i.created_at,
      'open', exists (select 1 from private.live_jobs l where l.id = j.id)) order by i.created_at desc), '[]'::jsonb)
  from public.interests i
  join public.candidates c on c.id = i.candidate_id and c.user_id = auth.uid()
  join public.jobs j on j.id = i.job_id
  join public.recruiters r on r.user_id = j.recruiter_id;
$$;

-- Recruiters

-- The same as before, with the recruiter's own jobs each person is interested in. Those people come first, so the limit never hides them.
create or replace function public.list_candidates(job uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.recruiters := private.require_recruiter(true);
begin
  if not exists (select 1 from public.jobs where id = job and recruiter_id = me.user_id and closed_at is null) then
    raise exception 'Post this job first.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'shares', c.shares, 'profile', c.profile, 'interestedIn', c.interested_in))
    from (
      select p.*, mine.interested_in
      from public.candidates p
      cross join lateral (
        select coalesce(jsonb_agg(i.job_id), '[]'::jsonb) as interested_in
        from public.interests i join public.jobs j on j.id = i.job_id
        where i.candidate_id = p.id and j.recruiter_id = me.user_id and j.closed_at is null
      ) mine
      where not p.paused
      order by (mine.interested_in <> '[]'::jsonb) desc, p.updated_at desc limit 300
    ) c), '[]'::jsonb);
end $$;

-- At most one of these a day for each recruiter, because the first one already brings them back to the list.
alter table private.emails drop constraint emails_kind_check;
alter table private.emails add constraint emails_kind_check check (kind in ('details opened', 'approved', 'rejected', 'interested'));

create function private.tell_recruiter_of_interest() returns trigger
language plpgsql security definer set search_path = '' as $$
declare job private.live_jobs;
begin
  select * into job from private.live_jobs where id = new.job_id;
  if exists (select 1 from private.emails e where e.user_id = job.recruiter_id and e.kind = 'interested' and e.sent_at > now() - interval '1 day') then
    return new;
  end if;
  perform private.send_email(job.recruiter_id, 'interested', 'Someone is interested in your job', array[
    'Hi ' || (select split_part(r.name, ' ', 1) from public.recruiters r where r.user_id = job.recruiter_id) || ',',
    'A candidate answered your job on HireOrbit: ' || job.title || '. Open the job and choose "Only interested people" to see them.',
    'We send this at most once a day, so more people may have answered since.'
  ], 'See who is interested', '/recruiter');
  return new;
end $$;

create trigger tell_recruiter_of_interest after insert on public.interests
for each row execute function private.tell_recruiter_of_interest();

revoke all on function private.tell_recruiter_of_interest() from public, anon, authenticated;
revoke all on function public.open_jobs(), public.open_job(uuid), public.show_interest(uuid), public.take_back_interest(uuid), public.my_interests() from public, anon;
grant execute on function public.open_jobs(), public.open_job(uuid) to anon, authenticated;
grant execute on function public.show_interest(uuid), public.take_back_interest(uuid), public.my_interests() to authenticated;
