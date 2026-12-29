-- VITRA: publication control, initially disabled. Never changes existing reports or official spreadsheets.
begin;
create table if not exists public.vitra_titulation_gate (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 epoch uuid not null default gen_random_uuid(),
 enabled_at timestamptz,
 check(not enabled or enabled_at is not null)
);
insert into public.vitra_titulation_gate(singleton) values(true) on conflict do nothing;
create table if not exists public.vitra_titulation_cycle_catalog (
 area text not null, cycle_id text primary key, pruning_date date not null, variety text not null
);
insert into public.vitra_titulation_cycle_catalog(area,cycle_id,pruning_date,variety) values
('101A','101A-LEGADO-2026','2026-07-13','Arra 15'),
('102A','102A-LEGADO-2026','2026-07-06','Arra 15'),
('101B','101B-LEGADO-2026','2026-07-06','Arra 15'),
('302A','302A-LEGADO-2026','2026-06-29','Arra Cherry'),
('303A','303A-LEGADO-2026','2026-07-06','Arra 15'),
('107A','107A-LEGADO-2026','2026-06-01','Sugar Crisp'),
('107B','107B-LEGADO-2026','2026-06-08','Sugar Crisp'),
('109B','109B-LEGADO-2026','2026-06-08','Sugar Crisp'),
('109A','109A-LEGADO-2026','2026-06-15','Sugar Crisp'),
('110A','110A-LEGADO-2026','2026-06-15','Sugar Crisp'),
('110B','110B-LEGADO-2026','2026-06-22','Sugar Crisp'),
('102B','102B-LEGADO-2026','2026-06-22','Arra 15'),
('106B','106B-LEGADO-2026','2026-06-15','BRS Vitória'),
('203B','203B-LEGADO-2026','2026-05-18','Autumn Crisp'),
('211A','211A-LEGADO-2026','2026-06-01','Itum 9'),
('106A','106A-LEGADO-2026','2026-07-20','Arra 15'),
('302B','302B-LEGADO-2026','2026-07-13','Arra Cherry'),
('208A','208A-LEGADO-2026','2026-07-20','Sugar Crisp'),
('207A','207A-LEGADO-2026','2026-07-27','Sugar Crisp'),
('304A','304A-LEGADO-2026','2026-08-03','Vitória'),
('208B','208B-LEGADO-2026','2026-07-27','Sugar Crisp'),
('307A','307A-LEGADO-2026','2026-08-03','Arra 15'),
('207B','207B-LEGADO-2026','2026-08-03','Sugar Crisp'),
('307B','307B-LEGADO-2026','2026-08-10','Arra 15'),
('306A','306A-LEGADO-2026','2026-08-10','Arra 15'),
('303B','303B-LEGADO-2026','2026-08-10','Arra 15'),
('301A','301A-LEGADO-2026','2026-08-17','Arra 15'),
('306B','306B-LEGADO-2026','2026-08-17','Arra 15'),
('206A','206A-LEGADO-2026','2026-08-17','BRS Vitória'),
('308A','308A-LEGADO-2026','2026-08-24','Arra 15'),
('104A','104A-LEGADO-2026','2026-08-24','Arra 15'),
('301B','301B-LEGADO-2026','2026-08-24','Arra 15'),
('308B','308B-LEGADO-2026','2026-08-31','Arra 15'),
('104B','104B-LEGADO-2026','2026-08-31','Arra 15'),
('304B','304B-LEGADO-2026','2026-08-31','BRS Vitória'),
('309A','309A-2026-09-07','2026-09-07','Arra 15'),
('111B','111B-2026-09-14','2026-09-14','BRS Vitória'),
('111A','111A-2026-09-14','2026-09-14','BRS Vitória'),
('209A','209A-2026-09-07','2026-09-07','Sugar Crisp'),
('309B','309B-2026-09-14','2026-09-14','Arra 15'),
('105A','105A-2026-09-21','2026-09-21','Arra 15'),
('209B','209B-2026-09-14','2026-09-14','Sugar Crisp')
on conflict(cycle_id) do nothing;
create table if not exists public.vitra_titulation_publications (
 id uuid primary key references public.vitra_reports(id) on delete restrict,
 revision integer not null,
 payload jsonb not null,
 admitted_at timestamptz not null default clock_timestamp(),
 created_at timestamptz not null,
 updated_at timestamptz not null,
 revoked boolean not null default false
);
alter table public.vitra_titulation_gate enable row level security;
alter table public.vitra_titulation_cycle_catalog enable row level security;
alter table public.vitra_titulation_publications enable row level security;
revoke all on public.vitra_titulation_gate,public.vitra_titulation_cycle_catalog,public.vitra_titulation_publications from public,anon,authenticated;
grant select,update on public.vitra_titulation_gate to service_role;
grant select on public.vitra_titulation_cycle_catalog to service_role;
grant select,insert,update on public.vitra_titulation_publications to service_role;

-- Validate exact parcel, cycle, pruning date, variety, producer and condition. Future canonical
-- cycles must correspond to the official pruning calendar, and not supersede a newer cycle by the analysis date.
create or replace function public.vitra_titulation_identity_valid(p jsonb)
returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(
   upper(trim(p->>'producer'))='EXPOFRUT'
   and (
      exists(select 1 from public.vitra_titulation_cycle_catalog c where c.cycle_id=p->>'cycleId'
        and c.area=p->>'area' and c.pruning_date::text=p->>'poda' and lower(c.variety)=lower(p->>'variety'))
      or exists(select 1 from public.vitra_agenda_cycles c where c.area=p->>'area'
        and c.area||'-'||c.pruning_date::text=p->>'cycleId'
        and c.pruning_date::text=p->>'poda'
        and (lower(c.variety)=lower(p->>'variety') or (lower(c.variety) in ('vitória','brs vitória') and lower(p->>'variety') in ('vitória','brs vitória'))))
   )
   and not exists(select 1 from public.vitra_agenda_cycles c
     where c.area=p->>'area' and c.pruning_date::text>p->>'poda' and c.pruning_date::text<=p->>'date')
   and jsonb_array_length(p->'groups')>=1
   and (select count(*)=count(distinct g->>'condition') from jsonb_array_elements(p->'groups') g)
   and not exists(select 1 from jsonb_array_elements(p->'groups') g
     where not (g->>'condition'=any(case lower(p->>'variety')
       when 'brs vitória' then array['Negra','Vermelha']
       when 'vitória' then array['Negra','Vermelha']
       when 'arra cherry' then array['Vermelha','Rosado']
       when 'itum 9' then array['Vermelha','Rosado']
       when 'brs ísis' then array['Vermelha','Rosado']
       when 'sweet globe' then array['Âmbar','Verde']
       when 'arra 15' then array['Madura','Verde']
       when 'sugar crisp' then array['Madura','Verde']
       when 'autumn crisp' then array['Madura','Verde']
       else array['Amostra geral'] end))),
 false);
$$;
revoke all on function public.vitra_titulation_identity_valid(jsonb) from public,anon,authenticated;
grant execute on function public.vitra_titulation_identity_valid(jsonb) to service_role;

-- The Edge has already validated every numeric field and recomputed acidity/ratio. This wrapper
-- performs publication admission atomically with the existing optimistic-lock report save.
create or replace function public.vitra_save_report_publication(p_actor uuid,p_id uuid,p_type text,p_payload jsonb,p_expected_revision integer,p_epoch uuid default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare g public.vitra_titulation_gate%rowtype; before_report public.vitra_reports%rowtype; previous public.vitra_titulation_publications%rowtype;
 result jsonb; accepted boolean:=false; reason text:='private'; saved jsonb;
begin
 if p_type<>'titulacao' then return public.vitra_save_report(p_actor,p_id,p_type,p_payload,p_expected_revision); end if;
 if not public.vitra_report_permitted(p_actor,'write') or not public.vitra_report_permitted(p_actor,'titulation_raw') then
   return jsonb_build_object('status','forbidden'); end if;
 -- Gate updates serialize against admission and accepted snapshot updates.
 select * into g from public.vitra_titulation_gate where singleton for share;
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 select * into before_report from public.vitra_reports where id=p_id;
 if before_report.type='retired_titulacao' or p_id in ('fb24eeb9-d74a-4dee-8ec0-fe18f6785cb9','7d3e4ae1-23c7-40c5-ad42-3049e9696ba4') then
   return jsonb_build_object('status','retired','retired_id',p_id); end if;
 select * into previous from public.vitra_titulation_publications where id=p_id;
 -- Published identity cannot be reassigned as an edit. A different sample needs a new ID.
 if previous.id is not null and (
    previous.payload->>'area' is distinct from p_payload->>'area' or previous.payload->>'cycleId' is distinct from p_payload->>'cycleId'
    or previous.payload->>'poda' is distinct from p_payload->>'poda' or previous.payload->>'date' is distinct from p_payload->>'date'
    or previous.payload->>'producer' is distinct from p_payload->>'producer' or previous.payload->>'variety' is distinct from p_payload->>'variety')
 then return jsonb_build_object('status','immutable_identity'); end if;
 result:=public.vitra_save_report(p_actor,p_id,p_type,p_payload,p_expected_revision);
 if result->>'status'<>'ok' then return result; end if;
 saved:=result->'report';
 if not coalesce(g.enabled,false) then reason:='paused';
 elsif previous.revoked then reason:='revoked';
 elsif p_epoch is distinct from g.epoch then reason:='epoch';
 elsif not public.vitra_titulation_identity_valid(p_payload) then reason:='identity';
 elsif previous.id is null and before_report.id is not null then reason:='preexisting';
 elsif previous.id is null and ((saved->>'created_at')::timestamptz<g.enabled_at or p_payload->>'date'<(g.enabled_at at time zone 'America/Bahia')::date::text) then reason:='cutoff';
 else
   insert into public.vitra_titulation_publications(id,revision,payload,created_at,updated_at)
   values(p_id,(saved->>'revision')::integer,saved->'payload',(saved->>'created_at')::timestamptz,(saved->>'updated_at')::timestamptz)
   on conflict(id) do update set revision=excluded.revision,payload=excluded.payload,updated_at=excluded.updated_at
   where not public.vitra_titulation_publications.revoked;
   accepted:=true;reason:='published';
 end if;
 return result||jsonb_build_object('publication_status',reason,'published',accepted);
end;
$$;
revoke all on function public.vitra_save_report_publication(uuid,uuid,text,jsonb,integer,uuid) from public,anon,authenticated;
grant execute on function public.vitra_save_report_publication(uuid,uuid,text,jsonb,integer,uuid) to service_role;

-- Gate metadata is available to authorized laboratory writers only.
create or replace function public.vitra_titulation_publication_status(p_actor uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select case when public.vitra_report_permitted(p_actor,'write') and public.vitra_report_permitted(p_actor,'titulation_raw')
 then (select jsonb_build_object('enabled',enabled,'epoch',case when enabled then epoch else null end) from public.vitra_titulation_gate where singleton)
 else null end;
$$;
revoke all on function public.vitra_titulation_publication_status(uuid) from public,anon,authenticated;
grant execute on function public.vitra_titulation_publication_status(uuid) to service_role;

-- Returns only approved snapshots, never the private report's later draft revision.
-- Edge strips fields and bureau readings before returning to clients.
create or replace function public.vitra_titulation_publication_results(p_actor uuid,p_offset integer,p_limit integer,p_area text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select case when public.vitra_report_permitted(p_actor,'titulation_results')
 then (select jsonb_build_object('enabled',g.enabled,'epoch',g.epoch,'reports',
   case when g.enabled then coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from (
     select p.id,p.revision,p.payload,p.created_at,p.updated_at
     from public.vitra_titulation_publications p join public.vitra_reports orig on orig.id=p.id
     where not p.revoked and orig.type='titulacao' and (p_area is null or p.payload->>'area'=p_area)
     order by p.id offset greatest(p_offset,0) limit least(greatest(p_limit,1),201)
   ) r),'[]'::jsonb) else '[]'::jsonb end)
   from public.vitra_titulation_gate g where singleton)
 else null end;
$$;
revoke all on function public.vitra_titulation_publication_results(uuid,integer,integer,text) from public,anon,authenticated;
grant execute on function public.vitra_titulation_publication_results(uuid,integer,integer,text) to service_role;
commit;
-- To enable only after frontend+Edge verified: update public.vitra_titulation_gate set enabled=true,epoch=gen_random_uuid(),enabled_at=clock_timestamp() where singleton and not enabled;
-- Emergency stop: update public.vitra_titulation_gate set enabled=false,epoch=gen_random_uuid() where singleton and enabled;
-- Revoke one incorrect snapshot without altering history: update public.vitra_titulation_publications set revoked=true where id='<confirmed ID>';

