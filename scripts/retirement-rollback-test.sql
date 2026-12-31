-- Rollback-only synthetic post-deploy test. This file has NOT been run against production.
do $$
declare master_id uuid; member_id uuid; saved_id uuid:=gen_random_uuid(); pending_id uuid:=gen_random_uuid();
 p jsonb:='{"test":"retirement_rollback_only","d":{"identityVersion":1,"origin":"external","producer":"PRODUTOR SINTETICO","area":"VTESTE","variety":"Arra 15"}}'; r jsonb; rev integer; n integer;
begin
 select id into master_id from public.vitra_access_users where role='master' and enabled and username='carlos.chagas';
 select id into member_id from public.vitra_access_users where role='member' and enabled limit 1;
 if master_id is null or member_id is null then raise exception 'Test profiles not found';end if;
 begin
  r:=public.vitra_save_report(master_id,saved_id,'caixas',p,0);
  if r->>'status'<>'ok' then raise exception 'Create failed';end if;
  r:=public.vitra_retire_report(member_id,saved_id,'caixas',1);
  if r->>'status'<>'forbidden' then raise exception 'Unauthorized retirement';end if;
  r:=public.vitra_retire_report(master_id,saved_id,'caixas',0);
  if r->>'status'<>'conflict' then raise exception 'Stale revision allowed';end if;
  r:=public.vitra_retire_report(master_id,saved_id,'contentores',1);
  if r->>'status'<>'forbidden' then raise exception 'Wrong type allowed';end if;
  r:=public.vitra_retire_report(master_id,saved_id,'caixas',1);
  if r->>'status'<>'ok' then raise exception 'Owner retirement failed';end if;
  select count(*) into n from public.vitra_reports where id=saved_id and type='retired_report' and payload=p;
  if n<>1 then raise exception 'Report payload changed';end if;
  select count(*) into n from public.vitra_report_revisions where report_id=saved_id and revision=1 and payload=p;
  if n<>1 then raise exception 'Original revision not preserved';end if;
  r:=public.vitra_save_report(master_id,saved_id,'caixas',p,1);
  if r->>'status'<>'retired' then raise exception 'Retired report replay allowed';end if;
  r:=public.vitra_save_report(master_id,saved_id,'contentores',p,1);
  if r->>'status'<>'forbidden' then raise exception 'Cross-type tombstone disclosure';end if;
  r:=public.vitra_retire_report(master_id,pending_id,'contentores',0);
  if r->>'status'<>'ok' then raise exception 'Pending tombstone failed';end if;
  select count(*) into n from public.vitra_reports where id=pending_id;
  if n<>0 then raise exception 'Pending deletion uploaded data';end if;
  r:=public.vitra_save_report(master_id,pending_id,'contentores',p,0);
  if r->>'status'<>'retired' then raise exception 'Pending re-import allowed';end if;
  r:=public.vitra_retire_report(master_id,pending_id,'contentores',0);
  if r->>'status'<>'ok' then raise exception 'Retirement retry failed';end if;
  select count(*) into n from public.vitra_report_retirements where id in(saved_id,pending_id) and retired_by=master_id;
  if n<>2 then raise exception 'Tombstone audit mismatch';end if;
  raise sqlstate 'P0002' using message='ROLLBACK_SYNTHETIC_TEST_PASS';
 exception when sqlstate 'P0002' then
   if sqlerrm<>'ROLLBACK_SYNTHETIC_TEST_PASS' then raise;end if;
 end;
 select count(*) into n from public.vitra_reports where id in(saved_id,pending_id);
 if n<>0 then raise exception 'Report rollback failed';end if;
 select count(*) into n from public.vitra_report_retirements where id in(saved_id,pending_id);
 if n<>0 then raise exception 'Tombstone rollback failed';end if;
end $$;
select 'PASS: owner-only, stale guard, audit, pending retirement and no synthetic rows left' as result;
