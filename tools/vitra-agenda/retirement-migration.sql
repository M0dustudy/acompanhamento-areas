-- Owner-only logical retirement of Vitra form reports. No records changed by this migration.
begin;
create table if not exists public.vitra_report_retirements (
  id uuid primary key,
  original_type text not null check(original_type ~ '^[a-z][a-z0-9_-]{0,63}$' and left(original_type,8)<>'retired_'),
  base_revision integer not null check(base_revision>=0),
  retired_at timestamptz not null default clock_timestamp(),
  retired_by uuid not null
);
create index if not exists vitra_report_retirements_type_idx on public.vitra_report_retirements(original_type,id);
alter table public.vitra_report_retirements enable row level security;
revoke all on public.vitra_report_retirements from public,anon,authenticated,service_role;
grant select,insert on public.vitra_report_retirements to service_role;
-- No delete/update grants to service_role; old report/revisions remain immutable for audit.
CREATE OR REPLACE FUNCTION public.vitra_retire_report(p_actor uuid,p_id uuid,p_type text,p_expected_revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
declare old public.vitra_reports%rowtype; tomb public.vitra_report_retirements%rowtype;
begin
 if not public.vitra_report_permitted(p_actor,'owner') then return jsonb_build_object('status','forbidden'); end if;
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
   if p_expected_revision<>0 then return jsonb_build_object('status','missing'); end if;
 end if;
 insert into public.vitra_report_retirements(id,original_type,base_revision,retired_by)
 values(p_id,p_type,p_expected_revision,p_actor) returning * into tomb;
 -- Logical retirement only: payload, ID, revision history and snapshots are retained.
 -- Published titulations disappear from projection JOIN where orig.type='titulacao';
 -- the previous approved immutable snapshot remains eligible.
 update public.vitra_reports set type='retired_report' where id=p_id and type=p_type;
 return jsonb_build_object('status','ok','retired_id',p_id,'retired_at',tomb.retired_at);
end;
$$;
revoke all on function public.vitra_retire_report(uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.vitra_retire_report(uuid,uuid,text,integer) to service_role;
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
   -- Each fresh report ID is a separate lab visit; edits require the same ID and revision.
   if nullif(p_payload->>'area','') is null or nullif(p_payload->>'cycleId','') is null or nullif(p_payload->>'date','') is null then
     return jsonb_build_object('status','invalid');
   end if;

 end if;
 select * into tomb from public.vitra_report_retirements where id=p_id;
 if found then
   if tomb.original_type<>p_type then return jsonb_build_object('status','forbidden'); end if;
   return jsonb_build_object('status','retired','retired_id',p_id);
 end if;
 select * into r from public.vitra_reports where id=p_id for update;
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
commit;
