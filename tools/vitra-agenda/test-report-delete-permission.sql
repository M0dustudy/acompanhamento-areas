-- Synthetic only. Caller runs in a transaction and rolls back.
do $test$
declare
 admin uuid; member uuid:=gen_random_uuid(); other uuid:=gen_random_uuid();
 report_a uuid:=gen_random_uuid(); report_b uuid:=gen_random_uuid(); nonexistent uuid:=gen_random_uuid();
 expected jsonb; outcome jsonb; current_type text; before_count bigint;
begin
 select id into strict admin from public.vitra_access_users where username='carlos.chagas' and role='master' and enabled;
 insert into auth.users(id,email) values(member,member||'@test.invalid'),(other,other||'@test.invalid');
 insert into public.vitra_access_users(id,username,display_name,auth_email,module_access,action_access)
 values(member,'qa.delete.'||left(member::text,8),'QA deletion',member||'@test.invalid','{"reports":true}','{"reports_write":true,"reports_titulation":true}'),
       (other,'qa.other.'||left(other::text,8),'QA other',other||'@test.invalid','{"reports":true}','{"reports_write":true,"reports_titulation":true}');
 insert into public.vitra_reports(id,type,payload,created_by,updated_by) values
 (report_a,'caixas','{"qa":true}',other,other),(report_b,'contentores','{"qa":true}',other,other);
 assert public.vitra_report_can_retire(admin,'titulacao');
 assert not public.vitra_report_can_retire(member,'caixas');
 assert public.vitra_retire_report(member,report_a,'caixas',1)->>'status'='forbidden';
 select jsonb_build_object('modules',module_access,'actions',action_access,'reports',report_access) into expected from public.vitra_access_users where id=member;
 assert public.vitra_set_access_matrix(member,other,expected,'{}','{"reports_delete_caixas":true}','{}')->>'status'='forbidden';
 outcome:=public.vitra_set_access_matrix(admin,member,expected,'{}','{"reports_delete_caixas":true}','{}');
 assert outcome->>'status'='ok';
 assert public.vitra_report_can_retire(member,'caixas');
 assert not public.vitra_report_can_retire(member,'contentores');
 assert not public.vitra_report_can_retire(member,'future');
 assert not public.vitra_report_can_retire(other,'caixas');
 assert public.vitra_retire_report(member,report_b,'contentores',1)->>'status'='forbidden';
 assert public.vitra_retire_report(member,report_b,'caixas',1)->>'status'='forbidden';
 assert public.vitra_retire_report(member,nonexistent,'caixas',0)->>'status'='missing';
 assert public.vitra_retire_report(member,report_a,'caixas',0)->>'status'='conflict';
 assert public.vitra_retire_report(member,report_a,'caixas',1)->>'status'='ok';
 assert exists(select 1 from public.vitra_report_retirements where id=report_a and retired_by=member);
 assert exists(select 1 from public.vitra_reports where id=report_a and type='retired_report' and payload='{"qa":true}');
 assert public.vitra_retire_report(member,report_a,'caixas',1)->>'status'='ok';
 select jsonb_build_object('modules',module_access,'actions',action_access,'reports',report_access) into expected from public.vitra_access_users where id=member;
 assert public.vitra_set_access_matrix(admin,member,expected,'{}','{"reports_delete_caixas":false}','{}')->>'status'='ok';
 assert public.vitra_retire_report(member,report_a,'caixas',1)->>'status'='forbidden';
 assert public.vitra_report_can_retire(admin,'contentores');
 assert public.vitra_retire_report(admin,report_b,'contentores',1)->>'status'='ok';
 assert not has_function_privilege('anon','public.vitra_report_can_retire(uuid,text)','EXECUTE');
 assert not has_function_privilege('authenticated','public.vitra_retire_report(uuid,uuid,text,integer)','EXECUTE');
 assert not has_function_privilege('authenticated','public.vitra_set_access_matrix(uuid,uuid,jsonb,jsonb,jsonb,jsonb)','EXECUTE');
end
$test$;
select 'PASS: admin, member default denial, explicit grant, per-type boundary, no self-grant, revision guard, tombstone, revoke, ACL' as result;
