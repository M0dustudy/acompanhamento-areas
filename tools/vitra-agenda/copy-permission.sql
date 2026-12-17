-- VITRA: autorização de cópia independente; sem conceder acesso a colaboradores.
insert into public.vitra_action_catalog(key,label,description,module_label,sort_order)
values ('agenda_copy','Copiar programação','Exibir o botão Copiar na agenda, sem conceder visualização ou conclusão.','Agenda de avaliações',41)
on conflict(key) do nothing;
update public.vitra_action_catalog set module_label='Agenda de avaliações' where key='agenda_complete' and module_label='Agenda pré-colheita';

create or replace function public.vitra_agenda_copy_permission(p_actor uuid,p_target uuid,p_allowed boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare actor public.vitra_access_users%rowtype; target public.vitra_access_users%rowtype; old_allowed boolean;
begin
 if p_allowed is null then raise exception using errcode='22023',message='Permissão inválida'; end if;
 select * into actor from public.vitra_access_users where id=p_actor for share;
 if not found or actor.enabled is not true or actor.role<>'master' then raise exception using errcode='42501',message='Somente o administrador pode alterar a permissão de cópia'; end if;
 select * into target from public.vitra_access_users where id=p_target and role='member' for update;
 if not found then raise exception using errcode='22023',message='Colaborador não encontrado'; end if;
 old_allowed:=coalesce(target.action_access->'agenda_copy'='true'::jsonb,false);
 if old_allowed is distinct from p_allowed then
   update public.vitra_access_users set action_access=jsonb_set(action_access,'{agenda_copy}',to_jsonb(p_allowed),true) where id=target.id;
   insert into public.vitra_access_events(user_id,username,event,actor_id,details)
   values(target.id,target.username,'action_permissions',actor.id,'agenda_copy='||p_allowed::text);
 end if;
 return jsonb_build_object('id',target.id,'can_copy',p_allowed);
end $$;
revoke all on function public.vitra_agenda_copy_permission(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.vitra_agenda_copy_permission(uuid,uuid,boolean) to service_role;
