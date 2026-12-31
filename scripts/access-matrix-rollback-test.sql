-- Executar APENAS após instalar access-matrix-migration.sql; tudo é revertido.
do $$
declare owner_id uuid; actor_id uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); rid uuid:=gen_random_uuid(); fid uuid:=gen_random_uuid(); out jsonb; 
 source jsonb:='{"test":"matrix_rollback","d":{"identityVersion":1,"origin":"external","producer":"PRODUTOR SINTETICO","area":"MATRIXTEST","variety":"Arra 15"}}';
 rules jsonb:='{"caixas":{"view":true,"create":true,"edit":"own","download":true,"share":false},"contentores":{"view":false,"create":false,"edit":"none","download":false,"share":false},"titulacao":{"view":false,"create":false,"edit":"none","download":false,"share":false}}';
 expected jsonb;
begin
 select id into owner_id from public.vitra_access_users where enabled and role='master' and username='carlos.chagas';
 if owner_id is null then raise exception 'Titular ausente';end if;
 begin
  insert into auth.users(id,email,aud,role) values(actor_id,'matrix-'||actor_id::text||'@example.invalid','authenticated','authenticated'),(other,'matrix-'||other::text||'@example.invalid','authenticated','authenticated');
  insert into public.vitra_access_users(id,username,display_name,auth_email,role,enabled,module_access,action_access,report_access) values
    (actor_id,'matrix.'||left(actor_id::text,8),'Teste sintético A','matrix-'||actor_id::text||'@example.invalid','member',true,'{"reports":true,"field":true,"harvest":true,"paused":true}','{"reports_write":true,"reports_export":true,"area_status":true}','{}'),
    (other,'matrix.'||left(other::text,8),'Teste sintético B','matrix-'||other::text||'@example.invalid','member',true,'{"reports":true}','{"reports_write":true}','{}');
  if public.vitra_report_type_rule(actor_id,'caixas')->>'edit'<>'all' then raise exception 'Fallback legado alterado';end if;
  if public.vitra_report_type_rule(actor_id,'titulacao')->'view'<>'false'::jsonb then raise exception 'Acesso de titulação ampliado';end if;
  select jsonb_build_object('modules',module_access,'actions',action_access,'reports',report_access) into expected from public.vitra_access_users where id=actor_id;
  out:=public.vitra_set_access_matrix(other,actor_id,expected,'{}','{}',rules);
  if out->>'status'<>'forbidden' then raise exception 'Membro alterou permissões';end if;
  out:=public.vitra_set_access_matrix(owner_id,actor_id,expected,'{}','{"area_status_field":true,"area_status_harvest":false,"area_status_paused":false}',rules);
  if out->>'status'<>'ok' then raise exception 'Matriz não salva';end if;
  out:=public.vitra_set_access_matrix(owner_id,actor_id,expected,'{}','{}','{}');
  if out->>'status'<>'conflict' then raise exception 'Conflito de permissão ignorado';end if;
  if not public.vitra_area_change_permitted(actor_id,'acomp') or public.vitra_area_change_permitted(actor_id,'colh') or public.vitra_area_change_permitted(actor_id,'pausa') then raise exception 'Escopo por bloco incorreto';end if;
  if public.vitra_report_type_rule(actor_id,'caixas')->>'edit'<>'own' or public.vitra_report_type_rule(actor_id,'caixas')->'download'<>'true'::jsonb or public.vitra_report_type_rule(actor_id,'caixas')->'share'<>'false'::jsonb then raise exception 'Matriz divergente';end if;
  out:=public.vitra_save_report(actor_id,rid,'caixas',source,0);
  if out->>'status'<>'ok' then raise exception 'Criação própria falhou: %',out->>'status';end if;
  out:=public.vitra_save_report(actor_id,rid,'caixas',source||'{"revision_test":2}',1);
  if out->>'status'<>'ok' or (out->'report'->>'created_by')::uuid<>actor_id then raise exception 'Edição própria falhou';end if;
  out:=public.vitra_save_report(other,fid,'caixas',source,0);
  if out->>'status'<>'ok' then raise exception 'Criação de terceiro falhou';end if;
  out:=public.vitra_save_report(actor_id,fid,'caixas',source||'{"foreign":true}',1);
  if out->>'status'<>'forbidden' then raise exception 'Edição alheia permitida';end if;
  out:=public.vitra_save_report(actor_id,fid,'caixas',source,0);
  if out->>'status'<>'forbidden' then raise exception 'Repetição alheia permitida';end if;
  out:=public.vitra_save_report(actor_id,gen_random_uuid(),'contentores',source,0);
  if out->>'status'<>'forbidden' then raise exception 'Tipo restrito criado';end if;
  out:=public.vitra_retire_report(actor_id,rid,'caixas',2);
  if out->>'status'<>'forbidden' then raise exception 'Exclusão pelo colaborador';end if;
  select jsonb_build_object('modules',module_access,'actions',action_access,'reports',report_access) into expected from public.vitra_access_users where id=actor_id;
  out:=public.vitra_set_access_matrix(owner_id,actor_id,expected,'{}','{}',jsonb_build_object('caixas',rules->'caixas'||'{"edit":"all"}'));
  if out->>'status'<>'ok' then raise exception 'Concessão editar todos falhou';end if;
  out:=public.vitra_save_report(actor_id,fid,'caixas',source||'{"foreign":true}',1);
  if out->>'status'<>'ok' or (out->'report'->>'created_by')::uuid<>other then raise exception 'Editar todos falhou ou trocou titular';end if;
  select jsonb_build_object('modules',module_access,'actions',action_access,'reports',report_access) into expected from public.vitra_access_users where id=actor_id;
  out:=public.vitra_set_access_matrix(owner_id,actor_id,expected,'{}','{}',jsonb_build_object('caixas',rules->'caixas'||'{"create":true,"edit":"none"}'));
  if out->>'status'<>'ok' then raise exception 'Revogação falhou';end if;
  out:=public.vitra_save_report(actor_id,rid,'caixas',source||'{"revision_test":3}',2);
  if out->>'status'<>'forbidden' then raise exception 'Edição antiga após revogação';end if;
  raise sqlstate 'P0002' using message='MATRIX_ROLLBACK_PASS';
 exception when sqlstate 'P0002' then
   if sqlerrm<>'MATRIX_ROLLBACK_PASS' then raise;end if;
 end;
 if exists(select 1 from auth.users where id in(actor_id,other)) or exists(select 1 from public.vitra_reports where id in(rid,fid)) then raise exception 'Rollback incompleto';end if;
end $$;
select 'PASS matriz: fallback, criação e edição própria, negação de terceiros, editar todos, revogação, módulos, conflito, titular imutável e rollback integral' as result;
