-- VITRA: allow private external valve reports with no cycle association. No data changes.
begin;
CREATE OR REPLACE FUNCTION public.vitra_save_report(p_actor uuid, p_id uuid, p_type text, p_payload jsonb, p_expected_revision integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.vitra_reports%rowtype; tomb public.vitra_report_retirements%rowtype;
begin
 if not public.vitra_report_permitted(p_actor,'write') then return jsonb_build_object('status','forbidden'); end if;
 if left(p_type,8)='retired_' then return jsonb_build_object('status','forbidden'); end if;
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
 if not found then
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
$function$
;
revoke all on function public.vitra_save_report(uuid,uuid,text,jsonb,integer) from public,anon,authenticated;
grant execute on function public.vitra_save_report(uuid,uuid,text,jsonb,integer) to service_role;

create or replace function public.vitra_titulation_identity_valid(p jsonb)
returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(
   coalesce(p->>'origin','internal')<>'external' and upper(trim(p->>'producer'))='EXPOFRUT'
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


commit;
