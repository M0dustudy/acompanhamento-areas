-- VITRA: matriz de acesso por relatório e por módulo.
-- ADD somente, nenhuma concessão de usuários existentes alterada.
begin;
alter table public.vitra_access_users add column if not exists report_access jsonb not null default '{}'::jsonb check (jsonb_typeof(report_access)='object');
alter table public.vitra_access_users alter column module_access set default '{"field":false,"harvest":false,"paused":false,"finished":false,"reception":false,"titulation":false,"stock":false,"labels":false,"agenda":false,"performance":false,"reports":false}'::jsonb;
-- Chave ausente preserva exatamente o comportamento legado; tipo futuro é privado.
create or replace function public.vitra_report_type_rule(p_actor uuid,p_type text)
returns jsonb language sql stable set search_path to '' as $$
select coalesce((select case
 when not u.enabled then '{"view":false,"create":false,"edit":"none","download":false,"share":false}'::jsonb
 when u.role='master' and u.username='carlos.chagas' then '{"view":true,"create":true,"edit":"all","download":true,"share":true}'::jsonb
 when u.role<>'member' or u.module_access->'reports' is distinct from 'true'::jsonb or p_type not in ('caixas','contentores','titulacao') then '{"view":false,"create":false,"edit":"none","download":false,"share":false}'::jsonb
 when u.report_access ? p_type then jsonb_build_object(
 'view', u.report_access->p_type->'view'='true'::jsonb,
 'create', u.report_access->p_type->'view'='true'::jsonb and u.report_access->p_type->'create'='true'::jsonb,
 'edit', case when u.report_access->p_type->'view'='true'::jsonb and u.report_access->p_type->>'edit' in ('own','all') then u.report_access->p_type->>'edit' else 'none' end,
 'download',u.report_access->p_type->'view'='true'::jsonb and u.report_access->p_type->'download'='true'::jsonb,
 'share',u.report_access->p_type->'view'='true'::jsonb and u.report_access->p_type->'share'='true'::jsonb)
 else jsonb_build_object(
 'view',p_type<>'titulacao' or coalesce(u.action_access->'reports_titulation'='true'::jsonb,false),
 'create',(p_type<>'titulacao' or coalesce(u.action_access->'reports_titulation'='true'::jsonb,false)) and coalesce(u.action_access->'reports_write'='true'::jsonb,false),
 'edit',case when (p_type<>'titulacao' or coalesce(u.action_access->'reports_titulation'='true'::jsonb,false)) and coalesce(u.action_access->'reports_write'='true'::jsonb,false) then 'all' else 'none' end,
 'download',p_type<>'titulacao' or coalesce(u.action_access->'reports_titulation'='true'::jsonb,false),
 'share',(p_type<>'titulacao' or coalesce(u.action_access->'reports_titulation'='true'::jsonb,false)) and coalesce(u.action_access->'reports_export'='true'::jsonb,false))
 end from public.vitra_access_users u where u.id=p_actor),
 '{"view":false,"create":false,"edit":"none","download":false,"share":false}'::jsonb);
$$;
create or replace function public.vitra_report_can_save(p_actor uuid,p_type text,p_existing_id uuid,p_creator uuid,p_old jsonb,p_next jsonb,p_expected integer)
returns boolean language sql stable set search_path to '' as $$
select coalesce((select 
 (r->'view'='true'::jsonb) and (
   (p_existing_id is null and r->'create'='true'::jsonb)
   or (p_existing_id is not null and (r->>'edit'='all' or (r->>'edit'='own' and p_creator=p_actor)))
   -- Idempotent retry of a creation whose reply was lost: absolutely no payload mutation.
   or (p_existing_id is not null and p_expected=0 and p_creator=p_actor and p_old=p_next and r->'create'='true'::jsonb)
 ) from (select public.vitra_report_type_rule(p_actor,p_type) r) s),false);
$$;
create or replace function public.vitra_report_permitted(p_actor uuid,p_operation text)
returns boolean language sql stable set search_path to '' as $$
select coalesce((select case
 when not u.enabled then false
 when u.role='master' and u.username='carlos.chagas' then true
 when u.role<>'member' then false
 when p_operation='titulation_results' then coalesce(u.module_access->'titulation'<>'false'::jsonb,true)
 when p_operation='view' then u.module_access->'reports'='true'::jsonb
 when p_operation='titulation_raw' then public.vitra_report_type_rule(p_actor,'titulacao')->'view'='true'::jsonb
 when p_operation='write' then exists(select 1 from unnest(array['caixas','contentores','titulacao']) t where public.vitra_report_type_rule(p_actor,t)->'create'='true'::jsonb or public.vitra_report_type_rule(p_actor,t)->>'edit' in ('own','all'))
 else false end
 from public.vitra_access_users u where u.id=p_actor),false);
$$;
CREATE OR REPLACE FUNCTION public.vitra_save_report(p_actor uuid, p_id uuid, p_type text, p_payload jsonb, p_expected_revision integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.vitra_reports%rowtype; tomb public.vitra_report_retirements%rowtype;
begin
 -- The definitive type/ownership check runs after locking the record below.
 if left(p_type,8)='retired_' then return jsonb_build_object('status','forbidden'); end if;
 if p_id is null or p_type is null or p_type !~ '^[a-z][a-z0-9_-]{0,63}$' or p_payload is null
   or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text)>500000
   or p_expected_revision is null or p_expected_revision<0 then
   return jsonb_build_object('status','invalid');
 end if;
 -- Serialize independent devices for the same record, including initial imports.
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 if not coalesce((public.vitra_report_type_rule(p_actor,p_type)->>'view')::boolean,false) then return jsonb_build_object('status','forbidden'); end if;
 if p_type='titulacao' then
   if not public.vitra_report_permitted(p_actor,'titulation_raw') then return jsonb_build_object('status','forbidden'); end if;
   -- Prevent a farm report from being mislabelled external or saved with an invalid cycle.
   if p_payload->>'origin'='external' and upper(regexp_replace(coalesce(p_payload->>'producer',''),'[^A-Za-z0-9]','','g'))='EXPOFRUT' then
     return jsonb_build_object('status','invalid');
   end if;
   if coalesce(p_payload->>'origin','internal')<>'external' and not public.vitra_titulation_identity_valid(p_payload) then
     return jsonb_build_object('status','invalid');
   end if;
   -- Each fresh report ID is a separate lab visit; edits require the same ID and revision.
   if nullif(p_payload->>'area','') is null or nullif(p_payload->>'date','') is null
     or (coalesce(p_payload->>'origin','internal')<>'external' and nullif(p_payload->>'cycleId','') is null)
     or (p_payload->>'origin'='external' and (nullif(p_payload->>'cycleId','') is not null or nullif(p_payload->>'poda','') is not null or p_payload->>'age' is not null)) then
     return jsonb_build_object('status','invalid');
   end if;

 end if;
 select * into tomb from public.vitra_report_retirements where id=p_id;
 if found then
   if tomb.original_type<>p_type then return jsonb_build_object('status','forbidden'); end if;
   return jsonb_build_object('status','retired','retired_id',p_id);
 end if;
 select * into r from public.vitra_reports where id=p_id for update;
 if not public.vitra_report_can_save(p_actor,p_type,r.id,r.created_by,r.payload,p_payload,p_expected_revision) then return jsonb_build_object('status','forbidden'); end if;
 -- New degrana reports require a real valve/variety (internal) or named external producer.
 -- Existing/legacy history is preserved; a current identity-marked edit is validated too.
 if p_type in ('caixas','contentores') and (p_payload->'d'->>'identityVersion'='1' or (r.id is null and nullif(p_payload->>'legacyId','') is null)) then
   if nullif(trim(p_payload->'d'->>'area'),'') is null or nullif(trim(p_payload->'d'->>'variety'),'') is null then return jsonb_build_object('status','invalid'); end if;
   if p_payload->'d'->>'origin'='external' then
     if nullif(trim(p_payload->'d'->>'producer'),'') is null or upper(regexp_replace(coalesce(p_payload->'d'->>'producer',''),'[^A-Za-z0-9]','','g'))='EXPOFRUT' then return jsonb_build_object('status','invalid'); end if;
   else
     if p_payload->'d'->>'identityVersion'='1' and upper(regexp_replace(coalesce(p_payload->'d'->>'producer',''),'[^A-Za-z0-9]','','g'))<>'EXPOFRUT' then return jsonb_build_object('status','invalid'); end if;
     if not (exists(select 1 from public.vitra_titulation_cycle_catalog c where c.area=upper(trim(p_payload->'d'->>'area')) and lower(c.variety)=lower(trim(p_payload->'d'->>'variety'))) or exists(select 1 from public.vitra_agenda_cycles c where c.area=upper(trim(p_payload->'d'->>'area')) and lower(c.variety)=lower(trim(p_payload->'d'->>'variety')))) then return jsonb_build_object('status','invalid'); end if;
   end if;
 end if;
 if r.id is null then
   if p_expected_revision<>0 then return jsonb_build_object('status','missing'); end if;
   insert into public.vitra_reports(id,type,payload,created_by,updated_by)
   values(p_id,p_type,p_payload,p_actor,p_actor) returning * into r;
 elsif r.type='retired_titulacao' and p_type='titulacao' then return jsonb_build_object('status','retired','retired_id',p_id);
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
$function$;

CREATE OR REPLACE FUNCTION public.vitra_save_report_publication(p_actor uuid, p_id uuid, p_type text, p_payload jsonb, p_expected_revision integer, p_epoch uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
 if not public.vitra_report_can_save(p_actor,p_type,before_report.id,before_report.created_by,before_report.payload,p_payload,p_expected_revision) then return jsonb_build_object('status','forbidden'); end if;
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
$function$;

-- Um único commit de permissões por pessoa, com verificação de concorrência.
create or replace function public.vitra_set_access_matrix(p_actor uuid,p_target uuid,p_expected jsonb,p_modules jsonb,p_actions jsonb,p_reports jsonb)
returns jsonb language plpgsql set search_path to '' as $$
declare r public.vitra_access_users%rowtype;
begin
 if not exists(select 1 from public.vitra_access_users where id=p_actor and enabled and role='master' and username='carlos.chagas') then return jsonb_build_object('status','forbidden');end if;
 select * into r from public.vitra_access_users where id=p_target and role='member' for update;
 if not found then return jsonb_build_object('status','forbidden');end if;
 if p_expected is distinct from jsonb_build_object('modules',r.module_access,'actions',r.action_access,'reports',r.report_access) then return jsonb_build_object('status','conflict');end if;
 if jsonb_typeof(p_modules) is distinct from 'object' or jsonb_typeof(p_actions) is distinct from 'object' or jsonb_typeof(p_reports) is distinct from 'object' then return jsonb_build_object('status','invalid');end if;
 if exists(select 1 from jsonb_each(p_modules) x where x.key not in ('field','harvest','paused','finished','reception','titulation','stock','labels','agenda','performance','reports') or jsonb_typeof(x.value)<>'boolean') then return jsonb_build_object('status','invalid');end if;
 if exists(select 1 from jsonb_each(p_actions) x where x.key not in ('area_status_field','area_status_harvest','area_status_paused','label_save','label_archive','agenda_complete','agenda_copy') or jsonb_typeof(x.value)<>'boolean') then return jsonb_build_object('status','invalid');end if;
 if exists(select 1 from jsonb_each(p_reports) x where x.key not in ('caixas','contentores','titulacao') or jsonb_typeof(x.value)<>'object' or not(x.value ?& array['view','create','edit','download','share']) or jsonb_typeof(x.value->'view')<>'boolean' or jsonb_typeof(x.value->'create')<>'boolean' or jsonb_typeof(x.value->'download')<>'boolean' or jsonb_typeof(x.value->'share')<>'boolean' or coalesce(x.value->>'edit','') not in ('none','own','all') or exists(select 1 from jsonb_object_keys(case when jsonb_typeof(x.value)='object' then x.value else '{}'::jsonb end) k where k not in ('view','create','edit','download','share'))) then return jsonb_build_object('status','invalid');end if;
 update public.vitra_access_users set module_access=r.module_access||p_modules,action_access=r.action_access||p_actions,report_access=r.report_access||p_reports where id=p_target;
 return jsonb_build_object('status','ok');
end;
$$;
revoke all on function public.vitra_report_type_rule(uuid,text),public.vitra_report_can_save(uuid,text,uuid,uuid,jsonb,jsonb,integer),public.vitra_set_access_matrix(uuid,uuid,jsonb,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.vitra_report_type_rule(uuid,text),public.vitra_report_can_save(uuid,text,uuid,uuid,jsonb,jsonb,integer),public.vitra_set_access_matrix(uuid,uuid,jsonb,jsonb,jsonb,jsonb) to service_role;
create or replace function public.vitra_area_change_permitted(p_actor uuid,p_from_status text)
returns boolean language sql stable set search_path to '' as $$
select coalesce((select u.enabled and (u.role='master' or (u.role='member' and m.k is not null 
 and coalesce(u.module_access->m.k<>'false'::jsonb,true)
 and case when u.action_access ? ('area_status_'||m.k) then u.action_access->('area_status_'||m.k)='true'::jsonb else u.action_access->'area_status'='true'::jsonb end))
 from public.vitra_access_users u cross join (select case p_from_status when 'acomp' then 'field' when 'colh' then 'harvest' when 'pausa' then 'paused' end k) m where u.id=p_actor),false);
$$;
CREATE OR REPLACE FUNCTION public.vitra_write_area_cycle_event(p_request_id uuid, p_area text, p_action text, p_from_status text, p_to_status text, p_effective_date date, p_actor_id uuid, p_cycle_floor bigint)
 RETURNS vitra_area_events
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare existing public.vitra_area_events%rowtype; previous public.vitra_area_events%rowtype; inserted public.vitra_area_events%rowtype;
begin
 if not public.vitra_area_change_permitted(p_actor_id,p_from_status) then raise exception 'Permissão de movimentação não concedida' using errcode='42501'; end if;
 if p_cycle_floor is null or p_cycle_floor<0 or p_cycle_floor>coalesce((select max(id) from public.vitra_area_events),0) then raise exception 'Marco do ciclo inválido' using errcode='23514'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('vitra-area:'||p_area,0));
 select * into existing from public.vitra_area_events where request_id=p_request_id;
 if found then
  if existing.id>p_cycle_floor and existing.area=p_area and existing.action=p_action and existing.from_status=p_from_status and existing.to_status=p_to_status and existing.effective_date=p_effective_date and existing.actor_id=p_actor_id then return existing; end if;
  raise exception 'Solicitação já utilizada' using errcode='23505';
 end if;
 select * into previous from public.vitra_area_events where area=p_area and id>p_cycle_floor order by id desc limit 1;
 if found then
  if previous.to_status<>p_from_status or p_effective_date<previous.effective_date then raise exception 'Conflito no ciclo atual' using errcode='23514'; end if;
 end if;
 if not ((p_action='start' and p_from_status='acomp' and p_to_status='colh') or (p_action='pause' and p_from_status in ('acomp','colh') and p_to_status='pausa') or (p_action='resume' and p_from_status='pausa' and p_to_status='colh') or (p_action='finish' and p_from_status='colh' and p_to_status='fim')) then raise exception 'Transição inválida' using errcode='23514'; end if;
 insert into public.vitra_area_events(request_id,area,action,from_status,to_status,effective_date,actor_id) values(p_request_id,p_area,p_action,p_from_status,p_to_status,p_effective_date,p_actor_id) returning * into inserted;
 return inserted;
end $function$;

CREATE OR REPLACE FUNCTION public.vitra_write_area_event(p_request_id uuid, p_area text, p_action text, p_from_status text, p_to_status text, p_effective_date date, p_actor_id uuid)
 RETURNS vitra_area_events
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 existing public.vitra_area_events%rowtype;
 previous public.vitra_area_events%rowtype;
 inserted public.vitra_area_events%rowtype;
begin
 if not public.vitra_area_change_permitted(p_actor_id,p_from_status) then raise exception 'Permissão de movimentação não concedida' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('vitra-area:'||p_area,0));
  select * into existing from public.vitra_area_events where request_id=p_request_id;
  if found then
    if existing.area=p_area and existing.action=p_action and existing.from_status=p_from_status
       and existing.to_status=p_to_status and existing.effective_date=p_effective_date
       and existing.actor_id=p_actor_id then return existing;
    end if;
    raise exception 'A identificação já foi utilizada em outra operação' using errcode='23505';
  end if;
  select * into previous from public.vitra_area_events where area=p_area order by id desc limit 1;
  if found then
    if previous.to_status<>p_from_status then
      raise exception 'A situação da área foi alterada. Atualize a tela.' using errcode='23514';
    end if;
    if p_effective_date<previous.effective_date then
      raise exception 'Data anterior à última movimentação desta área.' using errcode='23514';
    end if;
  end if;
  insert into public.vitra_area_events(request_id,area,action,from_status,to_status,effective_date,actor_id)
  values(p_request_id,p_area,p_action,p_from_status,p_to_status,p_effective_date,p_actor_id)
  returning * into inserted;
  return inserted;
end;
$function$;

revoke all on function public.vitra_area_change_permitted(uuid,text) from public,anon,authenticated;
grant execute on function public.vitra_area_change_permitted(uuid,text) to service_role;

commit;
