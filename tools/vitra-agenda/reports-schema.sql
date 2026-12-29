-- VITRA: generic cloud report history, append-only revisions; no direct client access.
begin;
create table if not exists public.vitra_reports (
  id uuid primary key,
  type text not null check (type ~ '^[a-z][a-z0-9_-]{0,63}$'),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=500000),
  revision integer not null default 1 check (revision>0),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  created_by uuid not null,
  updated_by uuid not null
);
create index if not exists vitra_reports_type_updated_idx on public.vitra_reports(type,updated_at desc,id desc);
create unique index if not exists vitra_reports_titulacao_key_idx on public.vitra_reports((payload->>'area'),(payload->>'cycleId'),(payload->>'date')) where type='titulacao';
create index if not exists vitra_reports_updated_idx on public.vitra_reports(updated_at desc,id desc);
create table if not exists public.vitra_report_revisions (
  report_id uuid not null references public.vitra_reports(id) on delete restrict,
  revision integer not null check(revision>0),
  payload jsonb not null check(jsonb_typeof(payload)='object'),
  actor_id uuid not null,
  recorded_at timestamptz not null default clock_timestamp(),
  primary key(report_id,revision)
);
alter table public.vitra_reports enable row level security;
alter table public.vitra_report_revisions enable row level security;
revoke all on public.vitra_reports,public.vitra_report_revisions from public,anon,authenticated;
grant select,insert,update on public.vitra_reports to service_role;
grant select,insert on public.vitra_report_revisions to service_role;
-- The edge calls getUser(token). These checks re-read current profile inside each transaction.
create or replace function public.vitra_report_permitted(p_actor uuid,p_operation text) returns boolean
language sql stable security invoker set search_path='' as $$
select exists (
 select 1 from public.vitra_access_users u where u.id=p_actor and u.enabled
 and (
  (u.role='master' and u.username='carlos.chagas')
  or (u.role='member' and (
    (p_operation='titulation_results' and coalesce(u.module_access->'titulation'<>'false'::jsonb,true))
    or (p_operation in ('view','write','titulation_raw') and u.module_access->'reports'='true'::jsonb
       and (p_operation='view' or (p_operation='write' and u.action_access->'reports_write'='true'::jsonb) or (p_operation='titulation_raw' and u.action_access->'reports_titulation'='true'::jsonb)))
  ))
 )
);
$$;
revoke all on function public.vitra_report_permitted(uuid,text) from public,anon,authenticated;
grant execute on function public.vitra_report_permitted(uuid,text) to service_role;

create or replace function public.vitra_save_report(p_actor uuid,p_id uuid,p_type text,p_payload jsonb,p_expected_revision integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.vitra_reports%rowtype;
begin
 if not public.vitra_report_permitted(p_actor,'write') then return jsonb_build_object('status','forbidden'); end if;
 if p_id is null or p_type is null or p_type !~ '^[a-z][a-z0-9_-]{0,63}$' or p_payload is null
   or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text)>500000
   or p_expected_revision is null or p_expected_revision<0 then
   return jsonb_build_object('status','invalid');
 end if;
 -- Serialize independent devices for the same record, including initial imports.
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 if p_type not in ('caixas','contentores','titulacao') and not public.vitra_report_permitted(p_actor,'owner') then return jsonb_build_object('status','forbidden'); end if;
 if p_type='titulacao' then
   if not public.vitra_report_permitted(p_actor,'titulation_raw') then return jsonb_build_object('status','forbidden'); end if;
   -- Protect logical report key across devices and IDs. Different cycles stay independent.
   if nullif(p_payload->>'area','') is null or nullif(p_payload->>'cycleId','') is null or nullif(p_payload->>'date','') is null then
     return jsonb_build_object('status','invalid');
   end if;
   perform pg_advisory_xact_lock(hashtextextended(concat_ws('|','titulacao',p_payload->>'area',p_payload->>'cycleId',p_payload->>'date'),0));
   select * into r from public.vitra_reports where type='titulacao' and id<>p_id
     and payload->>'area'=p_payload->>'area' and payload->>'cycleId'=p_payload->>'cycleId' and payload->>'date'=p_payload->>'date';
   if found then return jsonb_build_object('status','conflict','current',to_jsonb(r)); end if;
 end if;
 select * into r from public.vitra_reports where id=p_id for update;
 if not found then
   if p_expected_revision<>0 then return jsonb_build_object('status','missing'); end if;
   insert into public.vitra_reports(id,type,payload,created_by,updated_by)
   values(p_id,p_type,p_payload,p_actor,p_actor) returning * into r;
 elsif r.type<>p_type then return jsonb_build_object('status','forbidden');
 elsif r.payload=p_payload then return jsonb_build_object('status','ok','report',to_jsonb(r));
 elsif r.revision<>p_expected_revision then return jsonb_build_object('status','conflict','current',to_jsonb(r));
 else
   update public.vitra_reports set payload=p_payload,revision=r.revision+1,updated_at=clock_timestamp(),updated_by=p_actor
   where id=p_id returning * into r;
 end if;
 insert into public.vitra_report_revisions(report_id,revision,payload,actor_id)
 values(r.id,r.revision,r.payload,p_actor);
 return jsonb_build_object('status','ok','report',to_jsonb(r));
end;
$$;
revoke all on function public.vitra_save_report(uuid,uuid,text,jsonb,integer) from public,anon,authenticated;
grant execute on function public.vitra_save_report(uuid,uuid,text,jsonb,integer) to service_role;
insert into public.vitra_action_catalog(key,label,description,module_label,sort_order)
values ('reports_titulation','Acessar titulação de laboratório','Abrir e consultar avaliações de Brix e Acidez. Para registrar e editar, também habilite Registrar avaliações.','Relatórios',305)
on conflict(key) do nothing;
update public.vitra_action_catalog set description='Criar e atualizar avaliações autorizadas no histórico sincronizado.' where key='reports_write';
commit;

