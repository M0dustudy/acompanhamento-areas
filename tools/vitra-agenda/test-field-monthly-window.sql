begin;
-- Rollback-only regression tests on the actual archive, without inventing or persisting reports.
do $test$
declare before_count integer; before_revs integer; before_digest text; after_digest text; window_data jsonb; truncated jsonb; cutoff date:=(date_trunc('month',now() at time zone 'America/Bahia')-interval '1 month')::date; result jsonb; rejected boolean:=false;
begin
 select count(*),md5(string_agg(md5(payload::text)||':'||revision::text,',' order by source_id)) into before_count,before_digest from public.vitra_field_pilot_records;
 select count(*) into before_revs from public.vitra_field_pilot_revisions;
 select jsonb_agg(payload order by source_id) into window_data from public.vitra_field_pilot_records where to_date(payload->>'date','DD/MM/YYYY')>=cutoff;
 if jsonb_array_length(window_data)<2 then raise exception 'archive fixture needs at least two reports in active window'; end if;
 result:=public.vitra_field_pilot_ingest(window_data,78,repeat('a',64));
 if (result->>'rows')::integer<>before_count or (result->>'sourceWindowRows')::integer<>jsonb_array_length(window_data) or (result->>'changed')::integer<>0 then raise exception 'archive preservation failed'; end if;
 result:=public.vitra_field_pilot_ingest(window_data,78,repeat('a',64));
 if not (result->>'unchanged')::boolean then raise exception 'heartbeat failed'; end if;
 truncated:=window_data-0;
 begin
  perform public.vitra_field_pilot_ingest(truncated,78,repeat('b',64));
 exception when others then
  if sqlerrm='missing historical records within active window' then rejected:=true; else raise; end if;
 end;
 if not rejected then raise exception 'incomplete active window accepted'; end if;
 select md5(string_agg(md5(payload::text)||':'||revision::text,',' order by source_id)) into after_digest from public.vitra_field_pilot_records;
 if before_digest<>after_digest or before_revs<>(select count(*) from public.vitra_field_pilot_revisions) then raise exception 'archive/revision altered'; end if;
end $test$;

rollback;
