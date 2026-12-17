create table public.vitra_agenda_calendars (
 id text primary key,
 source_file text not null,
 source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
 published_on date not null,
 first_week date not null check (extract(isodow from first_week)=1),
 last_harvest date not null check (extract(isodow from last_harvest)=1 and last_harvest>first_week),
 row_count integer not null check (row_count>0),
 area_count integer not null check (area_count>0),
 active boolean not null default false,
 imported_at timestamptz not null default now()
);
create unique index vitra_agenda_one_active on public.vitra_agenda_calendars(active) where active;
create table public.vitra_agenda_cycles (
 id text primary key,
 calendar_id text not null references public.vitra_agenda_calendars(id),
 area text not null check (area ~ '^[0-9]{3}[AB]$'),
 variety text not null check (length(btrim(variety))>0),
 source_label text not null,
 pruning_date date not null,
 harvest_date date not null,
 cycle_days smallint not null check (cycle_days in (112,119,126,133,140)),
 source_page smallint not null check (source_page>0),
 source_row integer not null check (source_row>0),
 unique(calendar_id,area,pruning_date),
 check (harvest_date-pruning_date=cycle_days),
 check (extract(isodow from pruning_date)=1 and extract(isodow from harvest_date)=1)
);
create index vitra_agenda_cycles_harvest on public.vitra_agenda_cycles(calendar_id,harvest_date);
create table public.vitra_agenda_checks (
 cycle_id text not null references public.vitra_agenda_cycles(id),
 stage smallint not null check(stage in (21,14,7)),
 completed boolean not null,
 actor_id uuid not null,
 actor_name text not null,
 changed_at timestamptz not null,
 primary key(cycle_id,stage)
);
create table public.vitra_agenda_check_events (
 id uuid primary key default gen_random_uuid(),
 cycle_id text not null references public.vitra_agenda_cycles(id),
 stage smallint not null check(stage in (21,14,7)),
 completed boolean not null,
 actor_id uuid not null,
 actor_name text not null,
 changed_at timestamptz not null
);
alter table public.vitra_agenda_calendars enable row level security;
alter table public.vitra_agenda_cycles enable row level security;
alter table public.vitra_agenda_checks enable row level security;
alter table public.vitra_agenda_check_events enable row level security;
revoke all on public.vitra_agenda_calendars,public.vitra_agenda_cycles,public.vitra_agenda_checks,public.vitra_agenda_check_events from public,anon,authenticated;
grant select on public.vitra_agenda_calendars,public.vitra_agenda_cycles,public.vitra_agenda_checks to service_role;
grant insert,update on public.vitra_agenda_checks to service_role;
grant insert on public.vitra_agenda_check_events to service_role;
comment on table public.vitra_agenda_cycles is 'Previsões extraídas do calendário original, separadas de avaliações, ciclos efetivos e situações administrativas.';
comment on table public.vitra_agenda_check_events is 'Histórico de marcações e desmarcações da agenda, sem expor informações aos clientes anônimos.';
insert into public.vitra_action_catalog(key,label,description,module_label,sort_order)
values('agenda_complete','Concluir avaliações da agenda','Marcar ou desmarcar atividades de pré-colheita. Não altera situação de colheita.','Agenda pré-colheita',40);

create function public.vitra_agenda_set(p_actor uuid,p_cycle_id text,p_stage smallint,p_completed boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $fn$
declare
 profile public.vitra_access_users%rowtype;
 cycle public.vitra_agenda_cycles%rowtype;
 previous public.vitra_agenda_checks%rowtype;
 first_monday date;
 current_day date := (now() at time zone 'America/Recife')::date;
 ts timestamptz := clock_timestamp();
begin
 if p_completed is null or p_stage is null or p_stage not in (21,14,7) then raise exception using errcode='22023',message='Etapa inválida'; end if;
 select * into profile from public.vitra_access_users where id=p_actor for share;
 if not found or profile.enabled is not true or not (profile.role='master' or (coalesce((profile.module_access->'agenda')='true'::jsonb,false) and coalesce((profile.action_access->'agenda_complete')='true'::jsonb,false))) then raise exception using errcode='42501',message='Sem permissão para concluir avaliações'; end if;
 select c.* into cycle from public.vitra_agenda_cycles c join public.vitra_agenda_calendars cal on cal.id=c.calendar_id where c.id=p_cycle_id and cal.active;
 if not found then raise exception using errcode='22023',message='Programação não encontrada no calendário vigente'; end if;
 select first_week into first_monday from public.vitra_agenda_calendars where id=cycle.calendar_id;
 if cycle.harvest_date-p_stage<first_monday or cycle.harvest_date-p_stage>current_day then raise exception using errcode='22023',message='Etapa fora da programação disponível'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_cycle_id||':'||p_stage::text,0));
 select * into previous from public.vitra_agenda_checks where cycle_id=p_cycle_id and stage=p_stage;
 if found and previous.completed=p_completed then return to_jsonb(previous); end if;
 if not found and p_completed=false then return jsonb_build_object('cycle_id',p_cycle_id,'stage',p_stage,'completed',false); end if;
 insert into public.vitra_agenda_checks(cycle_id,stage,completed,actor_id,actor_name,changed_at)
 values (p_cycle_id,p_stage,p_completed,profile.id,profile.display_name,ts)
 on conflict (cycle_id,stage) do update set completed=excluded.completed,actor_id=excluded.actor_id,actor_name=excluded.actor_name,changed_at=excluded.changed_at
 returning * into previous;
 insert into public.vitra_agenda_check_events(cycle_id,stage,completed,actor_id,actor_name,changed_at)
 values(p_cycle_id,p_stage,p_completed,profile.id,profile.display_name,ts);
 return to_jsonb(previous);
end
$fn$;
revoke all on function public.vitra_agenda_set(uuid,text,smallint,boolean) from public,anon,authenticated;
grant execute on function public.vitra_agenda_set(uuid,text,smallint,boolean) to service_role;
