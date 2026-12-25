
create type public.app_role as enum ('admin', 'staff');
create type public.appointment_status as enum ('confirmed', 'cancelled', 'postponed');
create type public.patient_gender as enum ('male', 'female');
create type public.schedule_exception_kind as enum ('closed', 'blocked', 'extra');

-- ---------- roles ----------
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create function public.is_clinic_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid())
$$;
revoke execute on function public.is_clinic_staff() from public, anon;
grant execute on function public.is_clinic_staff() to authenticated, service_role;

create function public.admin_exists() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles)
$$;
revoke execute on function public.admin_exists() from public;
grant execute on function public.admin_exists() to anon, authenticated, service_role;

create function public.claim_admin_access() returns boolean
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return false; end if;
  if exists (select 1 from public.user_roles where user_id = v_uid) then return true; end if;
  lock table public.user_roles in share row exclusive mode;
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (v_uid, 'admin');
    return true;
  end if;
  return false;
end $$;
revoke execute on function public.claim_admin_access() from public, anon;
grant execute on function public.claim_admin_access() to authenticated, service_role;

-- ---------- public content ----------
create table public.site_settings (
  id boolean primary key default true check (id),
  doctor_name_en text not null default '',
  doctor_name_ar text not null default '',
  specialty_en text not null default '',
  specialty_ar text not null default '',
  intro_en text not null default '',
  intro_ar text not null default '',
  bio_en text not null default '',
  bio_ar text not null default '',
  qualifications_en text not null default '',
  qualifications_ar text not null default '',
  years_experience integer,
  profile_image_url text,
  phone text not null default '',
  whatsapp text not null default '',
  facebook_url text not null default '',
  instagram_url text not null default '',
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  icon text not null default 'stethoscope',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ar text not null,
  address_en text not null default '',
  address_ar text not null default '',
  maps_url text not null default '',
  image_url text,
  phone text not null default '',
  sort_order integer not null default 0
);

grant select on public.site_settings, public.services, public.branches to anon, authenticated;
grant insert, update, delete on public.site_settings, public.services, public.branches to authenticated;
grant all on public.site_settings, public.services, public.branches to service_role;
alter table public.site_settings enable row level security;
alter table public.services enable row level security;
alter table public.branches enable row level security;

create policy "Anyone can read settings" on public.site_settings for select to anon, authenticated using (true);
create policy "Staff insert settings" on public.site_settings for insert to authenticated with check ((select public.is_clinic_staff()));
create policy "Staff update settings" on public.site_settings for update to authenticated using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));

create policy "Anyone can read services" on public.services for select to anon, authenticated using (true);
create policy "Staff insert services" on public.services for insert to authenticated with check ((select public.is_clinic_staff()));
create policy "Staff update services" on public.services for update to authenticated using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));
create policy "Staff delete services" on public.services for delete to authenticated using ((select public.is_clinic_staff()));

create policy "Anyone can read branches" on public.branches for select to anon, authenticated using (true);
create policy "Staff update branches" on public.branches for update to authenticated using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));

-- ---------- schedule ----------
create table public.weekly_schedule (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_minutes integer not null default 15 check (slot_minutes between 5 and 120),
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index weekly_schedule_branch_idx on public.weekly_schedule (branch_id, weekday);

create table public.schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  kind public.schedule_exception_kind not null,
  exception_date date not null,
  branch_id uuid references public.branches(id) on delete cascade,
  start_time time,
  end_time time,
  slot_minutes integer not null default 15 check (slot_minutes between 5 and 120),
  note text not null default '',
  created_at timestamptz not null default now(),
  check (kind = 'closed' or (start_time is not null and end_time is not null and end_time > start_time)),
  check (kind <> 'extra' or branch_id is not null)
);
create index schedule_exceptions_date_idx on public.schedule_exceptions (exception_date);
create index schedule_exceptions_branch_idx on public.schedule_exceptions (branch_id);

grant select, insert, update, delete on public.weekly_schedule, public.schedule_exceptions to authenticated;
grant all on public.weekly_schedule, public.schedule_exceptions to service_role;
alter table public.weekly_schedule enable row level security;
alter table public.schedule_exceptions enable row level security;
create policy "Staff manage weekly schedule" on public.weekly_schedule for all to authenticated
  using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));
create policy "Staff manage schedule exceptions" on public.schedule_exceptions for all to authenticated
  using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));

create function public.check_weekly_schedule_overlap() returns trigger
language plpgsql set search_path = public as $$
begin
  if exists (
    select 1 from public.weekly_schedule w
    where w.id <> new.id and w.weekday = new.weekday
      and w.start_time < new.end_time and w.end_time > new.start_time
  ) then
    raise exception 'SCHEDULE_OVERLAP';
  end if;
  return new;
end $$;
create trigger weekly_schedule_overlap before insert or update on public.weekly_schedule
  for each row execute function public.check_weekly_schedule_overlap();

create function public.check_extra_day_overlap() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.kind = 'extra' and exists (
    select 1 from public.schedule_exceptions e
    where e.id <> new.id and e.kind = 'extra' and e.exception_date = new.exception_date
      and e.start_time < new.end_time and e.end_time > new.start_time
  ) then
    raise exception 'SCHEDULE_OVERLAP';
  end if;
  return new;
end $$;
create trigger schedule_exceptions_overlap before insert or update on public.schedule_exceptions
  for each row execute function public.check_extra_day_overlap();

-- ---------- patients, appointments, reports ----------
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  name text not null,
  age integer,
  gender public.patient_gender,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.booking_counter (
  id boolean primary key default true check (id),
  next_number bigint not null default 0
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_number bigint not null unique,
  patient_id uuid not null references public.patients(id) on delete restrict,
  branch_id uuid not null references public.branches(id) on delete restrict,
  appt_date date not null,
  appt_time time not null,
  duration_min integer not null default 15 check (duration_min between 5 and 120),
  patient_name text not null,
  patient_phone text not null,
  patient_age integer not null,
  patient_gender public.patient_gender not null,
  status public.appointment_status not null default 'confirmed',
  created_at timestamptz not null default now(),
  slot tsrange generated always as (
    tsrange(appt_date + appt_time, appt_date + appt_time + duration_min * interval '1 minute')
  ) stored,
  constraint appointments_no_overlap exclude using gist (slot with &&) where (status <> 'cancelled')
);
create index appointments_patient_idx on public.appointments (patient_id, appt_date desc);
create index appointments_branch_idx on public.appointments (branch_id);
create index appointments_date_idx on public.appointments (appt_date, appt_time);

create table public.medical_reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete restrict,
  appointment_id uuid not null references public.appointments(id) on delete restrict,
  content text not null,
  report_date date not null default ((now() at time zone 'Africa/Cairo')::date),
  created_by uuid default auth.uid(),
  created_by_name text not null default '',
  created_at timestamptz not null default now()
);
create index medical_reports_patient_idx on public.medical_reports (patient_id, created_at desc);
create index medical_reports_appointment_idx on public.medical_reports (appointment_id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id uuid not null,
  action text not null,
  old_data jsonb,
  new_data jsonb,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
create index audit_log_row_idx on public.audit_log (table_name, row_id, changed_at desc);

grant select, insert, update, delete on public.patients, public.appointments, public.medical_reports to authenticated;
grant select on public.audit_log to authenticated;
grant all on public.patients, public.appointments, public.medical_reports, public.audit_log, public.booking_counter to service_role;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.medical_reports enable row level security;
alter table public.audit_log enable row level security;
alter table public.booking_counter enable row level security;

create policy "Staff manage patients" on public.patients for all to authenticated
  using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));
create policy "Staff manage appointments" on public.appointments for all to authenticated
  using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));
create policy "Staff manage reports" on public.medical_reports for all to authenticated
  using ((select public.is_clinic_staff())) with check ((select public.is_clinic_staff()));
create policy "Staff read history" on public.audit_log for select to authenticated
  using ((select public.is_clinic_staff()));

create function public.log_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log (table_name, row_id, action, new_data, changed_by)
    values (tg_table_name, new.id, tg_op, to_jsonb(new), auth.uid());
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.audit_log (table_name, row_id, action, old_data, new_data, changed_by)
    values (tg_table_name, new.id, tg_op, to_jsonb(old), to_jsonb(new), auth.uid());
    return new;
  else
    insert into public.audit_log (table_name, row_id, action, old_data, changed_by)
    values (tg_table_name, old.id, tg_op, to_jsonb(old), auth.uid());
    return old;
  end if;
end $$;
revoke execute on function public.log_change() from public, anon, authenticated;

create trigger appointments_audit after insert or update or delete on public.appointments
  for each row execute function public.log_change();
create trigger weekly_schedule_audit after insert or update or delete on public.weekly_schedule
  for each row execute function public.log_change();
create trigger schedule_exceptions_audit after insert or update or delete on public.schedule_exceptions
  for each row execute function public.log_change();

-- ---------- availability ----------
create function public.get_available_slots(p_branch uuid, p_date date)
returns table (slot_time time, duration_min integer)
language sql stable security definer set search_path = public as $$
  with windows as (
    select ws.start_time, ws.end_time, ws.slot_minutes
    from public.weekly_schedule ws
    where ws.branch_id = p_branch
      and ws.weekday = extract(dow from p_date)::int
      and not exists (
        select 1 from public.schedule_exceptions e
        where e.kind = 'closed' and e.exception_date = p_date
          and (e.branch_id is null or e.branch_id = p_branch)
      )
    union all
    select e.start_time, e.end_time, e.slot_minutes
    from public.schedule_exceptions e
    where e.kind = 'extra' and e.exception_date = p_date and e.branch_id = p_branch
  ),
  slots as (
    select distinct on (starts)
      (p_date + w.start_time + (n * w.slot_minutes) * interval '1 minute') as starts,
      w.slot_minutes
    from windows w
    cross join lateral generate_series(
      0, ((extract(epoch from (w.end_time - w.start_time)) / 60)::int / w.slot_minutes) - 1
    ) as n
    order by starts
  )
  select s.starts::time, s.slot_minutes
  from slots s
  where s.starts > (now() at time zone 'Africa/Cairo')
    and not exists (
      select 1 from public.schedule_exceptions e
      where e.kind = 'blocked' and e.exception_date = p_date
        and (e.branch_id is null or e.branch_id = p_branch)
        and tsrange(p_date + e.start_time, p_date + e.end_time)
            && tsrange(s.starts, s.starts + s.slot_minutes * interval '1 minute')
    )
    and not exists (
      select 1 from public.appointments a
      where a.status <> 'cancelled'
        and a.slot && tsrange(s.starts, s.starts + s.slot_minutes * interval '1 minute')
    )
  order by s.starts
$$;
revoke execute on function public.get_available_slots(uuid, date) from public;
grant execute on function public.get_available_slots(uuid, date) to anon, authenticated, service_role;

create function public.get_available_dates(p_branch uuid, p_days integer default 45)
returns table (available_date date)
language sql stable security definer set search_path = public as $$
  select d::date
  from generate_series(
    (now() at time zone 'Africa/Cairo')::date,
    (now() at time zone 'Africa/Cairo')::date + (least(greatest(p_days, 1), 90) - 1),
    interval '1 day'
  ) d
  where exists (select 1 from public.get_available_slots(p_branch, d::date))
  order by 1
$$;
revoke execute on function public.get_available_dates(uuid, integer) from public;
grant execute on function public.get_available_dates(uuid, integer) to anon, authenticated, service_role;

create function public.normalize_phone(p text) returns text
language sql immutable set search_path = public as $$
  select case
    when d like '0020%' and length(d) = 14 then '0' || substr(d, 5)
    when d like '20%' and length(d) = 12 then '0' || substr(d, 3)
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x
$$;

create function public.book_appointment(
  p_branch uuid, p_date date, p_time time,
  p_name text, p_phone text, p_age integer, p_gender public.patient_gender
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := public.normalize_phone(p_phone);
  v_number bigint;
  v_duration integer;
  v_patient uuid;
  v_appt uuid;
begin
  if length(v_name) < 2 or length(v_name) > 100 then raise exception 'INVALID_NAME'; end if;
  if length(v_phone) < 8 or length(v_phone) > 15 then raise exception 'INVALID_PHONE'; end if;
  if p_age is null or p_age < 0 or p_age > 120 then raise exception 'INVALID_AGE'; end if;
  if p_gender is null then raise exception 'INVALID_GENDER'; end if;

  -- One booking at a time: the counter row lock serialises simultaneous requests,
  -- and a failed booking rolls the number back so none is skipped or reused.
  update public.booking_counter set next_number = next_number + 1
    returning next_number - 1 into v_number;

  select s.duration_min into v_duration
  from public.get_available_slots(p_branch, p_date) s
  where s.slot_time = p_time;
  if not found then raise exception 'SLOT_UNAVAILABLE'; end if;

  insert into public.patients (phone, name, age, gender)
  values (v_phone, v_name, p_age, p_gender)
  on conflict (phone) do update
    set name = excluded.name, age = excluded.age, gender = excluded.gender, updated_at = now()
  returning id into v_patient;

  insert into public.appointments
    (booking_number, patient_id, branch_id, appt_date, appt_time, duration_min,
     patient_name, patient_phone, patient_age, patient_gender)
  values (v_number, v_patient, p_branch, p_date, p_time, v_duration,
          v_name, v_phone, p_age, p_gender)
  returning id into v_appt;

  return jsonb_build_object(
    'booking_number', v_number, 'patient_name', v_name, 'branch_id', p_branch,
    'appt_date', p_date, 'appt_time', p_time
  );
exception when exclusion_violation then
  raise exception 'SLOT_UNAVAILABLE';
end $$;
revoke execute on function public.book_appointment(uuid, date, time, text, text, integer, public.patient_gender) from public;
grant execute on function public.book_appointment(uuid, date, time, text, text, integer, public.patient_gender) to anon, authenticated, service_role;

create function public.reschedule_appointment(p_id uuid, p_branch uuid, p_date date, p_time time)
returns void
language plpgsql security definer set search_path = public as $$
declare v_duration integer;
begin
  if not public.is_clinic_staff() then raise exception 'NOT_ALLOWED'; end if;
  perform 1 from public.booking_counter for update;
  select s.duration_min into v_duration
  from public.get_available_slots(p_branch, p_date) s
  where s.slot_time = p_time;
  if not found then raise exception 'SLOT_UNAVAILABLE'; end if;
  update public.appointments
    set branch_id = p_branch, appt_date = p_date, appt_time = p_time,
        duration_min = v_duration, status = 'postponed'
    where id = p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
exception when exclusion_violation then
  raise exception 'SLOT_UNAVAILABLE';
end $$;
revoke execute on function public.reschedule_appointment(uuid, uuid, date, time) from public, anon;
grant execute on function public.reschedule_appointment(uuid, uuid, date, time) to authenticated, service_role;

create function public.admin_dashboard_stats() returns jsonb
language sql stable set search_path = public as $$
  with t as (
    select (now() at time zone 'Africa/Cairo')::date as today,
           (now() at time zone 'Africa/Cairo') as now_local
  )
  select jsonb_build_object(
    'today_total', (select count(*) from public.appointments a, t where a.appt_date = t.today),
    'confirmed', (select count(*) from public.appointments where status = 'confirmed'),
    'cancelled', (select count(*) from public.appointments where status = 'cancelled'),
    'postponed', (select count(*) from public.appointments where status = 'postponed'),
    'total_patients', (select count(*) from public.patients),
    'upcoming', (select count(*) from public.appointments a, t
                 where a.status <> 'cancelled' and a.appt_date + a.appt_time >= t.now_local),
    'by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('date', d::date, 'count', c) order by d), '[]'::jsonb)
      from t, generate_series(t.today, t.today + 6, interval '1 day') d
      cross join lateral (
        select count(*) as c from public.appointments a
        where a.appt_date = d::date and a.status <> 'cancelled'
      ) x
    ),
    'by_branch', (
      select coalesce(jsonb_agg(jsonb_build_object('name', b.name_en, 'count', c) order by b.sort_order), '[]'::jsonb)
      from public.branches b
      cross join lateral (
        select count(*) as c from public.appointments a
        where a.branch_id = b.id and a.status <> 'cancelled'
      ) x
    )
  )
$$;
revoke execute on function public.admin_dashboard_stats() from public, anon;
grant execute on function public.admin_dashboard_stats() to authenticated, service_role;

-- ---------- starting content ----------
insert into public.booking_counter (id, next_number) values (true, 0);

insert into public.site_settings
  (id, doctor_name_en, doctor_name_ar, specialty_en, specialty_ar, intro_en, intro_ar,
   bio_en, bio_ar, qualifications_en, qualifications_ar, years_experience, phone, whatsapp)
values (true,
  'Dr. Full Name', 'د. الاسم الكامل',
  'Medical Specialty', 'التخصص الطبي',
  'Attentive, unhurried care across three clinics in Cairo. Book your visit online in under a minute.',
  'رعاية طبية متأنية في ثلاثة فروع بالقاهرة. احجز موعدك أونلاين في أقل من دقيقة.',
  'This is placeholder text for the doctor''s professional biography. Replace it from the dashboard with the doctor''s background, areas of focus and approach to patient care.',
  'هذا نص مؤقت للسيرة المهنية للطبيب. يمكن استبداله من لوحة التحكم بخلفية الطبيب ومجالات تخصصه وأسلوبه في رعاية المرضى.',
  E'Academic qualification 1\nAcademic qualification 2\nProfessional membership',
  E'المؤهل العلمي الأول\nالمؤهل العلمي الثاني\nعضوية مهنية',
  null, '', '');

insert into public.branches (slug, name_en, name_ar, address_en, address_ar, maps_url, sort_order) values
  ('gesr-el-suez', 'Gesr El Suez', 'جسر السويس', 'Full address to be added — Gesr El Suez, Cairo', 'العنوان التفصيلي يضاف لاحقاً — جسر السويس، القاهرة', 'https://www.google.com/maps/search/?api=1&query=Gesr+El+Suez+Cairo', 1),
  ('nasr-city', 'Nasr City', 'مدينة نصر', 'Full address to be added — Nasr City, Cairo', 'العنوان التفصيلي يضاف لاحقاً — مدينة نصر، القاهرة', 'https://www.google.com/maps/search/?api=1&query=Nasr+City+Cairo', 2),
  ('maadi', 'Maadi', 'المعادي', 'Full address to be added — Maadi, Cairo', 'العنوان التفصيلي يضاف لاحقاً — المعادي، القاهرة', 'https://www.google.com/maps/search/?api=1&query=Maadi+Cairo', 3);

insert into public.weekly_schedule (branch_id, weekday, start_time, end_time, slot_minutes)
select id, 6, time '14:00', time '20:00', 15 from public.branches where slug = 'gesr-el-suez'
union all select id, 0, time '15:00', time '21:00', 15 from public.branches where slug = 'nasr-city'
union all select id, 1, time '16:00', time '22:00', 15 from public.branches where slug = 'maadi';

insert into public.services (name_en, name_ar, description_en, description_ar, icon, sort_order) values
  ('Consultation', 'الكشف والاستشارة', 'A full first visit: history, examination and a clear plan.', 'زيارة أولى شاملة: التاريخ المرضي والفحص وخطة واضحة.', 'stethoscope', 1),
  ('Follow-up Visits', 'زيارات المتابعة', 'Review progress and adjust your treatment as you improve.', 'متابعة التقدم وتعديل العلاج حسب تحسن الحالة.', 'clipboard-check', 2),
  ('Diagnostic Assessment', 'التقييم التشخيصي', 'Careful assessment and guidance on the tests you need.', 'تقييم دقيق وتوجيه للفحوصات اللازمة.', 'activity', 3),
  ('Treatment Plans', 'الخطط العلاجية', 'A personal treatment plan explained step by step.', 'خطة علاجية شخصية مشروحة خطوة بخطوة.', 'pill', 4),
  ('Preventive Check-ups', 'الفحوصات الوقائية', 'Regular check-ups that catch problems early.', 'فحوصات دورية لاكتشاف المشكلات مبكراً.', 'heart-pulse', 5),
  ('Medical Reports', 'التقارير الطبية', 'Written reports documenting your visit and diagnosis.', 'تقارير مكتوبة توثق الزيارة والتشخيص.', 'file-text', 6);
