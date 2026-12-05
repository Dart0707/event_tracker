-- Add UST college/faculty flairs and audience scope (all / college / department)
-- to events and event_submissions, and update approve_event_submission.

alter table public.events
  add column if not exists flairs text[] not null default '{}'::text[],
  add column if not exists audience_scope text not null default 'all',
  add column if not exists department text;

alter table public.event_submissions
  add column if not exists flairs text[] not null default '{}'::text[],
  add column if not exists audience_scope text not null default 'all',
  add column if not exists department text;

-- Backfill any existing rows that already have flairs before adding constraints
update public.events
  set audience_scope = 'college'
  where audience_scope = 'all'
    and coalesce(array_length(flairs, 1), 0) > 0;

update public.event_submissions
  set audience_scope = 'college'
  where audience_scope = 'all'
    and coalesce(array_length(flairs, 1), 0) > 0;

alter table public.events
  drop constraint if exists events_flairs_check,
  drop constraint if exists events_audience_scope_check,
  drop constraint if exists events_audience_consistency_check;

alter table public.events
  add constraint events_flairs_check check (
    flairs <@ ARRAY[
      'Sacred Theology'::text,
      'Philosophy'::text,
      'Canon Law'::text,
      'Civil Law'::text,
      'Medicine & Surgery'::text,
      'Pharmacy'::text,
      'Arts & Letters'::text,
      'Engineering'::text,
      'Education'::text,
      'Science'::text,
      'Architecture'::text,
      'Commerce'::text,
      'CFAD'::text,
      'Music'::text,
      'Nursing'::text,
      'CRS'::text,
      'CTHM'::text,
      'CICS'::text,
      'AMV-COA'::text,
      'IPEA'::text,
      'Institute of Religion'::text,
      'Graduate School'::text,
      'Graduate School of Law'::text,
      'UST-SHS'::text,
      'UST-JHS'::text,
      'EHS'::text
    ]
  ),
  add constraint events_audience_scope_check check (
    audience_scope in ('all', 'college', 'department')
  ),
  add constraint events_audience_consistency_check check (
    (
      audience_scope = 'all'
      and coalesce(array_length(flairs, 1), 0) = 0
      and department is null
    )
    or (
      audience_scope = 'college'
      and coalesce(array_length(flairs, 1), 0) >= 1
      and department is null
    )
    or (
      audience_scope = 'department'
      and coalesce(array_length(flairs, 1), 0) = 1
      and nullif(btrim(department), '') is not null
    )
  );

alter table public.event_submissions
  drop constraint if exists event_submissions_flairs_check,
  drop constraint if exists event_submissions_audience_scope_check,
  drop constraint if exists event_submissions_audience_consistency_check;

alter table public.event_submissions
  add constraint event_submissions_flairs_check check (
    flairs <@ ARRAY[
      'Sacred Theology'::text,
      'Philosophy'::text,
      'Canon Law'::text,
      'Civil Law'::text,
      'Medicine & Surgery'::text,
      'Pharmacy'::text,
      'Arts & Letters'::text,
      'Engineering'::text,
      'Education'::text,
      'Science'::text,
      'Architecture'::text,
      'Commerce'::text,
      'CFAD'::text,
      'Music'::text,
      'Nursing'::text,
      'CRS'::text,
      'CTHM'::text,
      'CICS'::text,
      'AMV-COA'::text,
      'IPEA'::text,
      'Institute of Religion'::text,
      'Graduate School'::text,
      'Graduate School of Law'::text,
      'UST-SHS'::text,
      'UST-JHS'::text,
      'EHS'::text
    ]
  ),
  add constraint event_submissions_audience_scope_check check (
    audience_scope in ('all', 'college', 'department')
  ),
  add constraint event_submissions_audience_consistency_check check (
    (
      audience_scope = 'all'
      and coalesce(array_length(flairs, 1), 0) = 0
      and department is null
    )
    or (
      audience_scope = 'college'
      and coalesce(array_length(flairs, 1), 0) >= 1
      and department is null
    )
    or (
      audience_scope = 'department'
      and coalesce(array_length(flairs, 1), 0) = 1
      and nullif(btrim(department), '') is not null
    )
  );

create or replace function public.approve_event_submission(submission_id_input bigint)
returns bigint
language plpgsql
as $$
declare
  submission public.event_submissions%rowtype;
  created_event_id bigint;
begin
  select *
    into submission
    from public.event_submissions
    where submission_id = submission_id_input
    for update;

  if not found then
    raise exception 'Event submission not found';
  end if;
  if submission.status <> 'pending' then
    raise exception 'Event submission is not pending';
  end if;

  insert into public.events (
    title,
    description,
    author,
    location,
    event_date,
    registration_form,
    flairs,
    audience_scope,
    department
  )
  values (
    submission.title,
    submission.description,
    submission.author,
    submission.location,
    submission.event_date,
    submission.registration_form,
    coalesce(submission.flairs, '{}'::text[]),
    coalesce(submission.audience_scope, 'all'),
    submission.department
  )
  returning event_id into created_event_id;

  update public.event_submissions
    set status = 'approved',
        reviewed_at = now(),
        event_id = created_event_id
    where submission_id = submission_id_input;

  return created_event_id;
end;
$$;

notify pgrst, 'reload schema';
