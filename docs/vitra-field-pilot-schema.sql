create table public.vitra_field_pilot_records (
 source_id text primary key check (source_id ~ '^[0-9]+$'),
 payload jsonb not null, revision integer not null default 1, updated_at timestamptz not null default now()
);
create table public.vitra_field_pilot_revisions(
 source_id text not null references public.vitra_field_pilot_records(source_id),
 revision integer not null,payload jsonb not null, recorded_at timestamptz not null default now(),primary key(source_id,revision)
);
create table public.vitra_field_pilot_sync(id boolean primary key default true check(id),last_success timestamptz,source_rows integer not null default 0,source_columns integer not null default 0,fingerprint text,last_error text,last_attempt timestamptz);
insert into public.vitra_field_pilot_sync(id) values(true);
alter table public.vitra_field_pilot_records enable row level security;
alter table public.vitra_field_pilot_revisions enable row level security;
alter table public.vitra_field_pilot_sync enable row level security;
revoke all on public.vitra_field_pilot_records,public.vitra_field_pilot_revisions,public.vitra_field_pilot_sync from public,anon,authenticated;
grant select,insert,update on public.vitra_field_pilot_records,public.vitra_field_pilot_revisions,public.vitra_field_pilot_sync to service_role;
create function public.vitra_field_pilot_ingest(p_rows jsonb,p_columns integer,p_fingerprint text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare n integer; old_count integer; c integer:=0; a integer:=0; v jsonb; old public.vitra_field_pilot_records%rowtype;
begin
 perform pg_advisory_xact_lock(304006121);
 n:=jsonb_array_length(p_rows);
 if n<1 or p_columns<>78 or p_fingerprint !~ '^[0-9a-f]{64}$' then raise exception 'invalid snapshot'; end if;
 if (select count(distinct r->>'id') from jsonb_array_elements(p_rows) r)<>n then raise exception 'duplicates'; end if;
 select count(*) into old_count from public.vitra_field_pilot_records;
 if exists(select 1 from public.vitra_field_pilot_records t where not exists(select 1 from jsonb_array_elements(p_rows) r where r->>'id'=t.source_id)) then raise exception 'missing historical records'; end if;
 if (select fingerprint from public.vitra_field_pilot_sync where id) = p_fingerprint then
  update public.vitra_field_pilot_sync set last_success=now(),last_attempt=now(),last_error=null where id;
  return jsonb_build_object('rows',n,'added',0,'changed',0,'unchanged',true);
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
 update public.vitra_field_pilot_sync set last_success=now(),last_attempt=now(),source_rows=n,source_columns=p_columns,fingerprint=p_fingerprint,last_error=null where id;
 return jsonb_build_object('rows',n,'added',a,'changed',c);
end $$;
revoke all on function public.vitra_field_pilot_ingest(jsonb,integer,text) from public,anon,authenticated;
grant execute on function public.vitra_field_pilot_ingest(jsonb,integer,text) to service_role;