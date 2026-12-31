begin;
-- Only Carlos (master) or a member explicitly authorized for this form may retire it.
create or replace function public.vitra_report_can_retire(p_actor uuid,p_type text)
returns boolean language sql stable set search_path to '' as $$
select coalesce((select case when not u.enabled then false
 when u.role='master' and u.username='carlos.chagas' then true
 when u.role='member' and p_type in ('caixas','contentores','titulacao') then
  public.vitra_report_type_rule(p_actor,p_type)->'view'='true'::jsonb
  and u.action_access->('reports_delete_'||p_type)='true'::jsonb
 else false end from public.vitra_access_users u where u.id=p_actor),false);
$$;
revoke all on function public.vitra_report_can_retire(uuid,text) from public,anon,authenticated;
grant execute on function public.vitra_report_can_retire(uuid,text) to service_role;

CREATE OR REPLACE FUNCTION public.vitra_retire_report(p_actor uuid, p_id uuid, p_type text, p_expected_revision integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare old public.vitra_reports%rowtype; tomb public.vitra_report_retirements%rowtype;
begin
 -- Serialize against administrative permission changes, including blocking and revocation.
 perform 1 from public.vitra_access_users where id=p_actor for share;
 if not public.vitra_report_can_retire(p_actor,p_type) then return jsonb_build_object('status','forbidden'); end if;
 if p_id is null or p_type is null or p_type !~ '^[a-z][a-z0-9_-]{0,63}$' or left(p_type,8)='retired_' or p_expected_revision is null or p_expected_revision<0 then return jsonb_build_object('status','invalid'); end if;
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 select * into tomb from public.vitra_report_retirements where id=p_id;
 if found then
   if tomb.original_type<>p_type then return jsonb_build_object('status','forbidden'); end if;
   return jsonb_build_object('status','ok','retired_id',p_id,'retired_at',tomb.retired_at);
 end if;
 select * into old from public.vitra_reports where id=p_id for update;
 if found then
   if old.type='retired_titulacao' and p_type='titulacao' then return jsonb_build_object('status','ok','retired_id',p_id); end if;
   if old.type<>p_type then return jsonb_build_object('status','forbidden'); end if;
   if old.revision<>p_expected_revision then
      return jsonb_build_object('status','conflict','current_revision',old.revision);
   end if;
 else
   if p_expected_revision<>0 or not public.vitra_report_permitted(p_actor,'owner') then return jsonb_build_object('status','missing'); end if;
 end if;
 insert into public.vitra_report_retirements(id,original_type,base_revision,retired_by)
 values(p_id,p_type,p_expected_revision,p_actor) returning * into tomb;
 -- Logical retirement only: payload, ID, revision history and snapshots are retained.
 -- Published titulations disappear from projection JOIN where orig.type='titulacao';
 -- the previous approved immutable snapshot remains eligible.
 update public.vitra_reports set type='retired_report' where id=p_id and type=p_type;
 return jsonb_build_object('status','ok','retired_id',p_id,'retired_at',tomb.retired_at);
end;
$function$
;
revoke all on function public.vitra_retire_report(uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.vitra_retire_report(uuid,uuid,text,integer) to service_role;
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
 if exists(select 1 from jsonb_each(p_actions) x where x.key not in ('area_status_field','area_status_harvest','area_status_paused','label_save','label_archive','agenda_complete','agenda_copy','reports_delete_caixas','reports_delete_contentores','reports_delete_titulacao') or jsonb_typeof(x.value)<>'boolean') then return jsonb_build_object('status','invalid');end if;
 if exists(select 1 from jsonb_each(p_reports) x where x.key not in ('caixas','contentores','titulacao') or jsonb_typeof(x.value)<>'object' or not(x.value ?& array['view','create','edit','download','share']) or jsonb_typeof(x.value->'view')<>'boolean' or jsonb_typeof(x.value->'create')<>'boolean' or jsonb_typeof(x.value->'download')<>'boolean' or jsonb_typeof(x.value->'share')<>'boolean' or coalesce(x.value->>'edit','') not in ('none','own','all') or exists(select 1 from jsonb_object_keys(case when jsonb_typeof(x.value)='object' then x.value else '{}'::jsonb end) k where k not in ('view','create','edit','download','share'))) then return jsonb_build_object('status','invalid');end if;
 update public.vitra_access_users set module_access=r.module_access||p_modules,action_access=r.action_access||p_actions,report_access=r.report_access||p_reports where id=p_target;
 return jsonb_build_object('status','ok');
end;
$$;

revoke all on function public.vitra_set_access_matrix(uuid,uuid,jsonb,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.vitra_set_access_matrix(uuid,uuid,jsonb,jsonb,jsonb,jsonb) to service_role;
commit;
