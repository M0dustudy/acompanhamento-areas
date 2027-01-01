-- PariPassu exports the current and previous calendar months, while Vitra retains all historical reports.
-- source_rows is the number of archived reports returned by list; source_window_rows is the latest feed size.
alter table public.vitra_field_pilot_sync add column if not exists source_window_rows integer;
update public.vitra_field_pilot_sync set source_window_rows=source_rows where source_window_rows is null;

create or replace function public.vitra_field_pilot_ingest(p_rows jsonb,p_columns integer,p_fingerprint text)
returns jsonb language plpgsql set search_path to '' as $function$
declare n integer; archive_count integer; c integer:=0; a integer:=0; v jsonb;
 old public.vitra_field_pilot_records%rowtype;
 cutoff date := (date_trunc('month',now() at time zone 'America/Bahia') - interval '1 month')::date;
begin
 perform pg_advisory_xact_lock(304006121);
 if p_rows is null or jsonb_typeof(p_rows)<>'array' then raise exception 'invalid snapshot'; end if;
 n:=jsonb_array_length(p_rows);
 if n<1 or p_columns is distinct from 78 or p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$' then raise exception 'invalid snapshot'; end if;
 if (select count(distinct r->>'id') from jsonb_array_elements(p_rows) r)<>n
    or exists(select 1 from jsonb_array_elements(p_rows) r where btrim(coalesce(r->>'id',''))='') then raise exception 'duplicates or missing IDs'; end if;
 if exists(select 1 from jsonb_array_elements(p_rows) r where coalesce(r->>'date','') !~ '^[0-9]{2}/[0-9]{2}/[0-9]{4}$') then raise exception 'invalid date'; end if;
 if exists(select 1 from jsonb_array_elements(p_rows) r where to_char(to_date(r->>'date','DD/MM/YYYY'),'DD/MM/YYYY')<>r->>'date') then raise exception 'invalid date'; end if;
 -- An incomplete current/previous-month feed is still rejected. Earlier records may age out of the feed, never the archive.
 if exists(select 1 from public.vitra_field_pilot_records t
    where not exists(select 1 from jsonb_array_elements(p_rows) r where r->>'id'=t.source_id)
    and (coalesce(t.payload->>'date','') !~ '^[0-9]{2}/[0-9]{2}/[0-9]{4}$'
         or to_date(t.payload->>'date','DD/MM/YYYY')>=cutoff)) then raise exception 'missing historical records within active window'; end if;
 select count(*) into archive_count from public.vitra_field_pilot_records;
 if (select fingerprint from public.vitra_field_pilot_sync where id)=p_fingerprint then
  update public.vitra_field_pilot_sync set last_success=now(),last_attempt=now(),last_error=null,source_rows=archive_count,source_window_rows=n where id;
  return jsonb_build_object('rows',archive_count,'sourceWindowRows',n,'added',0,'changed',0,'unchanged',true);
 end if;
 for v in select value from jsonb_array_elements(p_rows) loop
  select * into old from public.vitra_field_pilot_records where source_id=v->>'id';
  if not found then
   insert into public.vitra_field_pilot_records(source_id,payload) values(v->>'id',v);
   insert into public.vitra_field_pilot_revisions(source_id,revision,payload) values(v->>'id',1,v);
   a:=a+1;
  elsif old.payload is distinct from v then
   update public.vitra_field_pilot_records set payload=v,revision=old.revision+1,updated_at=now() where source_id=v->>'id';
   insert into public.vitra_field_pilot_revisions(source_id,revision,payload) values(v->>'id',old.revision+1,v);
   c:=c+1;
  end if;
 end loop;
 select count(*) into archive_count from public.vitra_field_pilot_records;
 update public.vitra_field_pilot_sync set last_success=now(),last_attempt=now(),source_rows=archive_count,source_window_rows=n,source_columns=p_columns,fingerprint=p_fingerprint,last_error=null where id;
 return jsonb_build_object('rows',archive_count,'sourceWindowRows',n,'added',a,'changed',c);
end $function$;
revoke all on function public.vitra_field_pilot_ingest(jsonb,integer,text) from public,anon,authenticated;
grant execute on function public.vitra_field_pilot_ingest(jsonb,integer,text) to service_role;
