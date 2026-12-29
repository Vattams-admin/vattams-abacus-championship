-- Paid Practice Only: isolated student profiles and session engine.
create table if not exists abacus.practice_only_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  age_group_id uuid not null references abacus.age_groups(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table abacus.practice_only_profiles enable row level security;
revoke all on abacus.practice_only_profiles from anon, authenticated, public;
grant all on abacus.practice_only_profiles to service_role;

create table if not exists abacus.practice_only_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  competition_id uuid not null references abacus.competitions(id) on delete cascade,
  age_group_id uuid not null references abacus.age_groups(id) on delete restrict,
  practice_date date not null,
  session_no smallint not null check (session_no between 1 and 5),
  status text not null default 'in_progress' check (status in ('in_progress','submitted')),
  started_at timestamptz not null default now(),
  deadline_at timestamptz not null default (now() + interval '30 minutes'),
  submitted_at timestamptz,
  score integer,
  total_marks integer not null default 160 check (total_marks=160),
  created_at timestamptz not null default now(),
  unique(user_id,practice_date,session_no)
);
create index if not exists practice_only_sessions_user_day_idx on abacus.practice_only_sessions(user_id,practice_date);
alter table abacus.practice_only_sessions enable row level security;
revoke all on abacus.practice_only_sessions from anon, authenticated, public;
grant all on abacus.practice_only_sessions to service_role;

create table if not exists abacus.practice_only_session_questions (
  session_id uuid not null references abacus.practice_only_sessions(id) on delete cascade,
  question_id uuid not null references abacus.practice_question_bank(id) on delete restrict,
  sequence_no smallint not null check (sequence_no between 1 and 160),
  question_payload jsonb not null,
  correct_answer jsonb not null,
  marks integer not null default 1,
  primary key(session_id,question_id),
  unique(session_id,sequence_no)
);
alter table abacus.practice_only_session_questions enable row level security;
revoke all on abacus.practice_only_session_questions from anon, authenticated, public;
grant all on abacus.practice_only_session_questions to service_role;

create table if not exists abacus.practice_only_session_responses (
  session_id uuid not null,
  question_id uuid not null,
  response_payload jsonb not null,
  saved_at timestamptz not null default now(),
  primary key(session_id,question_id),
  foreign key(session_id,question_id) references abacus.practice_only_session_questions(session_id,question_id) on delete cascade
);
alter table abacus.practice_only_session_responses enable row level security;
revoke all on abacus.practice_only_session_responses from anon, authenticated, public;
grant all on abacus.practice_only_session_responses to service_role;

create or replace function abacus.practice_only_start_session(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, abacus
as $$
declare
  v_profile abacus.practice_only_profiles%rowtype;
  v_membership abacus.practice_only_memberships%rowtype;
  v_session abacus.practice_only_sessions%rowtype;
  v_day date := (clock_timestamp() at time zone 'Asia/Kolkata')::date;
  v_count integer;
  v_questions jsonb;
  v_answers jsonb;
begin
  if p_user_id is null then raise exception 'Authentication required' using errcode='22023'; end if;
  select * into v_profile from abacus.practice_only_profiles where user_id=p_user_id;
  if not found then raise exception 'Paid Practice student profile is not configured' using errcode='42501'; end if;
  select * into v_membership from abacus.practice_only_memberships
   where user_id=p_user_id and status='active' and expires_at>now()
   order by expires_at desc limit 1;
  if not found then raise exception 'Active Paid Practice membership required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtext(p_user_id::text||':'||v_day::text));
  select * into v_session from abacus.practice_only_sessions
   where user_id=p_user_id and practice_date=v_day and status='in_progress'
   order by session_no desc limit 1 for update;
  if not found then
    select count(*) into v_count from abacus.practice_only_sessions where user_id=p_user_id and practice_date=v_day;
    if v_count>=5 then raise exception 'Daily limit reached: maximum 5 sessions' using errcode='55000'; end if;
    insert into abacus.practice_only_sessions(user_id,competition_id,age_group_id,practice_date,session_no,total_marks)
    select p_user_id,ag.competition_id,v_profile.age_group_id,v_day,(v_count+1)::smallint,160
    from abacus.age_groups ag where ag.id=v_profile.age_group_id returning * into v_session;
    with chosen as (
      select q.id,q.question_payload,k.correct_answer
      from abacus.practice_question_bank q
      join abacus.practice_question_keys k on k.question_id=q.id
      where q.competition_id=v_session.competition_id and q.age_group_id=v_profile.age_group_id
        and q.content_version='PRACTICE-GEN-1'
      order by md5(q.id::text||p_user_id::text||v_day::text||v_session.session_no::text)
      limit 160
    )
    insert into abacus.practice_only_session_questions(session_id,question_id,sequence_no,question_payload,correct_answer,marks)
    select v_session.id,id,row_number() over(order by id),question_payload,correct_answer,
      greatest(1,coalesce((question_payload->>'marks')::integer,1)) from chosen;
    if (select count(*) from abacus.practice_only_session_questions where session_id=v_session.id)<>160 then
      raise exception 'Practice question bank does not contain 160 complete questions for this level' using errcode='55000';
    end if;
  end if;
  select jsonb_agg(jsonb_build_object('question_id',q.question_id,'sequence_no',q.sequence_no,
    'question',abacus.public_question_payload(q.question_payload)) order by q.sequence_no)
    into v_questions from abacus.practice_only_session_questions q where q.session_id=v_session.id;
  select coalesce(jsonb_object_agg(r.question_id::text,r.response_payload #>> '{}'),'{}'::jsonb)
    into v_answers from abacus.practice_only_session_responses r where r.session_id=v_session.id;
  return jsonb_build_object('attempt_id',v_session.id,'session_id',v_session.id,'session_no',v_session.session_no,
    'practice_date',v_day,'status',v_session.status,'score',v_session.score,'total_marks',160,
    'question_seconds',11,'remaining_seconds',greatest(0,extract(epoch from (v_session.deadline_at-clock_timestamp()))::integer),
    'daily_sessions_used',(select count(*) from abacus.practice_only_sessions s where s.user_id=p_user_id and s.practice_date=v_day),
    'daily_session_limit',5,'questions',coalesce(v_questions,'[]'::jsonb),'saved_answers',v_answers);
end
$$;

create or replace function abacus.practice_only_save_response(p_user_id uuid,p_session_id uuid,p_question_id uuid,p_response text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, abacus
as $$
begin
  if p_user_id is null or p_response is null or length(p_response)>1000 then raise exception 'Invalid response' using errcode='22023'; end if;
  if not exists(select 1 from abacus.practice_only_sessions s where s.id=p_session_id and s.user_id=p_user_id and s.status='in_progress' and s.deadline_at>now()) then
    raise exception 'Paid Practice session unavailable or expired' using errcode='42501';
  end if;
  if not exists(select 1 from abacus.practice_only_session_questions where session_id=p_session_id and question_id=p_question_id) then
    raise exception 'Question is not in this session' using errcode='42501';
  end if;
  insert into abacus.practice_only_session_responses(session_id,question_id,response_payload)
  values(p_session_id,p_question_id,to_jsonb(p_response))
  on conflict(session_id,question_id) do update set response_payload=excluded.response_payload,saved_at=now();
  return jsonb_build_object('saved',true);
end
$$;

create or replace function abacus.practice_only_submit_session(p_user_id uuid,p_session_id uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, abacus
as $$
declare v_score integer; v_total integer;
begin
  if p_user_id is null then raise exception 'Authentication required' using errcode='22023'; end if;
  update abacus.practice_only_sessions s
  set status='submitted',submitted_at=coalesce(submitted_at,now()),
      score=coalesce(score,(
        select coalesce(sum(q.marks) filter (where lower(trim(r.response_payload #>> '{}'))=lower(trim(q.correct_answer #>> '{}'))),0)::integer
        from abacus.practice_only_session_questions q
        left join abacus.practice_only_session_responses r on r.session_id=q.session_id and r.question_id=q.question_id
        where q.session_id=s.id
      ))
  where s.id=p_session_id and s.user_id=p_user_id and (s.status='in_progress' or s.status='submitted')
  returning s.score,s.total_marks into v_score,v_total;
  if not found then raise exception 'Paid Practice session not found' using errcode='42501'; end if;
  return jsonb_build_object('session_id',p_session_id,'score',v_score,'total_marks',v_total,'status','submitted');
end
$$;

create or replace function abacus.practice_only_my_status(p_user_id uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog, abacus
as $$
  select jsonb_build_object(
    'active', exists(select 1 from abacus.practice_only_memberships m where m.user_id=p_user_id and m.status='active' and m.expires_at>now()),
    'expires_at', (select max(m.expires_at) from abacus.practice_only_memberships m where m.user_id=p_user_id and m.status='active' and m.expires_at>now()),
    'pending', exists(select 1 from abacus.practice_only_payment_requests r where r.user_id=p_user_id and r.status='pending'),
    'age_group_label', (select ag.label from abacus.practice_only_profiles p join abacus.age_groups ag on ag.id=p.age_group_id where p.user_id=p_user_id),
    'latest_request', (select jsonb_build_object('status',r.status,'submitted_at',r.submitted_at,'admin_note',r.admin_note) from abacus.practice_only_payment_requests r where r.user_id=p_user_id order by r.submitted_at desc limit 1)
  )
$$;

revoke all on function abacus.practice_only_start_session(uuid) from public,anon,authenticated;
revoke all on function abacus.practice_only_save_response(uuid,uuid,uuid,text) from public,anon,authenticated;
revoke all on function abacus.practice_only_submit_session(uuid,uuid) from public,anon,authenticated;
grant execute on function abacus.practice_only_start_session(uuid) to service_role;
grant execute on function abacus.practice_only_save_response(uuid,uuid,uuid,text) to service_role;
grant execute on function abacus.practice_only_submit_session(uuid,uuid) to service_role;


-- Both Daily Practice and Single Practice share one five-session daily cap.
alter table abacus.practice_only_sessions
  add column if not exists practice_mode text not null default 'daily'
  check (practice_mode in ('daily','single'));

create or replace function abacus.practice_only_start_session(p_user_id uuid,p_mode text default 'daily')
returns jsonb language plpgsql security definer set search_path = pg_catalog, abacus
as $$
declare
  v_profile abacus.practice_only_profiles%rowtype;
  v_membership abacus.practice_only_memberships%rowtype;
  v_session abacus.practice_only_sessions%rowtype;
  v_day date := (clock_timestamp() at time zone 'Asia/Kolkata')::date;
  v_count integer;
  v_questions jsonb;
  v_answers jsonb;
begin
  if p_user_id is null then raise exception 'Authentication required' using errcode='22023'; end if;
  if p_mode not in ('daily','single') then raise exception 'Invalid practice mode' using errcode='22023'; end if;
  select * into v_profile from abacus.practice_only_profiles where user_id=p_user_id;
  if not found then raise exception 'Paid Practice student profile is not configured' using errcode='42501'; end if;
  select * into v_membership from abacus.practice_only_memberships where user_id=p_user_id and status='active' and expires_at>now() order by expires_at desc limit 1;
  if not found then raise exception 'Active Paid Practice membership required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtext(p_user_id::text||':'||v_day::text));
  select * into v_session from abacus.practice_only_sessions where user_id=p_user_id and practice_date=v_day and status='in_progress' order by session_no desc limit 1 for update;
  if not found then
    select count(*) into v_count from abacus.practice_only_sessions where user_id=p_user_id and practice_date=v_day;
    if v_count>=5 then raise exception 'Daily limit reached: maximum 5 sessions' using errcode='55000'; end if;
    insert into abacus.practice_only_sessions(user_id,competition_id,age_group_id,practice_date,session_no,total_marks,practice_mode)
    select p_user_id,ag.competition_id,v_profile.age_group_id,v_day,(v_count+1)::smallint,160,p_mode from abacus.age_groups ag where ag.id=v_profile.age_group_id returning * into v_session;
    with chosen as (
      select q.id,q.question_payload,k.correct_answer from abacus.practice_question_bank q
      join abacus.practice_question_keys k on k.question_id=q.id
      where q.competition_id=v_session.competition_id and q.age_group_id=v_profile.age_group_id and q.content_version='PRACTICE-GEN-1'
      order by md5(q.id::text||p_user_id::text||v_day::text||v_session.session_no::text) limit 160
    )
    insert into abacus.practice_only_session_questions(session_id,question_id,sequence_no,question_payload,correct_answer,marks)
    select v_session.id,id,row_number() over(order by id),question_payload,correct_answer,greatest(1,coalesce((question_payload->>'marks')::integer,1)) from chosen;
    if (select count(*) from abacus.practice_only_session_questions where session_id=v_session.id)<>160 then
      raise exception 'Practice question bank does not contain 160 complete questions for this level' using errcode='55000';
    end if;
  end if;
  select jsonb_agg(jsonb_build_object('question_id',q.question_id,'sequence_no',q.sequence_no,'question',abacus.public_question_payload(q.question_payload)) order by q.sequence_no)
    into v_questions from abacus.practice_only_session_questions q where q.session_id=v_session.id;
  select coalesce(jsonb_object_agg(r.question_id::text,r.response_payload #>> '{}'),'{}'::jsonb)
    into v_answers from abacus.practice_only_session_responses r where r.session_id=v_session.id;
  return jsonb_build_object('attempt_id',v_session.id,'session_id',v_session.id,'session_no',v_session.session_no,'practice_mode',v_session.practice_mode,
    'practice_date',v_day,'status',v_session.status,'score',v_session.score,'total_marks',160,'question_seconds',11,
    'remaining_seconds',greatest(0,extract(epoch from (v_session.deadline_at-clock_timestamp()))::integer),
    'daily_sessions_used',(select count(*) from abacus.practice_only_sessions s where s.user_id=p_user_id and s.practice_date=v_day),
    'daily_session_limit',5,'questions',coalesce(v_questions,'[]'::jsonb),'saved_answers',v_answers);
end
$$;
revoke all on function abacus.practice_only_start_session(uuid) from public,anon,authenticated,service_role;
grant execute on function abacus.practice_only_start_session(uuid,text) to service_role;

revoke all on function abacus.practice_only_start_session(uuid,text) from public,anon,authenticated;
grant execute on function abacus.practice_only_start_session(uuid,text) to service_role;
