create or replace function public.audit_business_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_data jsonb;
  old_data jsonb;
  audit_action text;
  audit_metadata jsonb := '{}'::jsonb;
begin
  row_data := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  old_data := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  audit_action := tg_table_name || '.' || lower(tg_op);

  if tg_table_name = 'profiles' and tg_op = 'UPDATE' then
    if old_data ->> 'role' is distinct from row_data ->> 'role' then
      audit_action := 'member.role_changed';
      audit_metadata := jsonb_build_object('from', old_data ->> 'role', 'to', row_data ->> 'role');
    elsif old_data ->> 'is_active' is distinct from row_data ->> 'is_active' then
      audit_action := 'member.status_changed';
      audit_metadata := jsonb_build_object('active', (row_data ->> 'is_active')::boolean);
    end if;
  elsif tg_table_name = 'customers' and tg_op = 'UPDATE' then
    if old_data ->> 'owner_id' is distinct from row_data ->> 'owner_id' then
      audit_action := 'customer.owner_changed';
      audit_metadata := jsonb_build_object('from', old_data ->> 'owner_id', 'to', row_data ->> 'owner_id');
    elsif old_data ->> 'deleted_at' is distinct from row_data ->> 'deleted_at' then
      audit_action := 'customer.deleted';
    end if;
  elsif tg_table_name = 'opportunities' and tg_op = 'UPDATE'
    and old_data ->> 'stage' is distinct from row_data ->> 'stage' then
    audit_action := 'opportunity.stage_changed';
    audit_metadata := jsonb_build_object(
      'from', old_data ->> 'stage',
      'to', row_data ->> 'stage',
      'probability', (row_data ->> 'probability')::integer
    );
  elsif tg_table_name = 'ai_generations' then
    audit_metadata := jsonb_build_object('generation_type', row_data ->> 'generation_type');
  end if;

  insert into public.activity_logs (
    organization_id,
    actor_id,
    entity_type,
    entity_id,
    action,
    metadata
  ) values (
    (row_data ->> 'organization_id')::uuid,
    auth.uid(),
    tg_table_name,
    (row_data ->> 'id')::uuid,
    audit_action,
    audit_metadata
  );

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger profiles_audit after insert or update on public.profiles
for each row execute function public.audit_business_change();
create trigger customers_audit after insert or update on public.customers
for each row execute function public.audit_business_change();
create trigger contacts_audit after insert or update or delete on public.contacts
for each row execute function public.audit_business_change();
create trigger follow_ups_audit after insert or update or delete on public.follow_ups
for each row execute function public.audit_business_change();
create trigger opportunities_audit after insert or update or delete on public.opportunities
for each row execute function public.audit_business_change();
create trigger tasks_audit after insert or update or delete on public.tasks
for each row execute function public.audit_business_change();
create trigger ai_generations_audit after insert on public.ai_generations
for each row execute function public.audit_business_change();

create or replace function public.change_opportunity_stage(
  opportunity_id uuid,
  new_stage public.opportunity_stage
)
returns public.opportunities
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed public.opportunities;
begin
  if not public.can_access_opportunity(opportunity_id) then
    raise exception using errcode = 'P0002', message = 'RESOURCE_NOT_FOUND';
  end if;

  update public.opportunities
  set
    stage = new_stage,
    probability = case
      when new_stage = 'won' then 100
      when new_stage = 'lost' then 0
      else probability
    end
  where id = opportunity_id
  returning * into changed;

  return changed;
end;
$$;

create or replace function public.create_follow_up(
  customer_id uuid,
  follow_up_type text,
  occurred_at timestamptz,
  content text,
  result text default null,
  next_action text default null,
  next_follow_up_at timestamptz default null,
  sync_customer_next_follow_up boolean default true
)
returns public.follow_ups
language plpgsql
security definer
set search_path = ''
as $$
declare
  created public.follow_ups;
  customer_org uuid;
begin
  if not public.can_access_customer(customer_id) then
    raise exception using errcode = 'P0002', message = 'RESOURCE_NOT_FOUND';
  end if;

  select c.organization_id into customer_org
  from public.customers c
  where c.id = customer_id;

  insert into public.follow_ups (
    organization_id,
    customer_id,
    created_by,
    follow_up_type,
    occurred_at,
    content,
    result,
    next_action,
    next_follow_up_at
  ) values (
    customer_org,
    customer_id,
    auth.uid(),
    follow_up_type,
    occurred_at,
    content,
    result,
    next_action,
    next_follow_up_at
  ) returning * into created;

  if sync_customer_next_follow_up and next_follow_up_at is not null then
    update public.customers
    set next_follow_up_at = create_follow_up.next_follow_up_at
    where id = customer_id;
  end if;

  return created;
end;
$$;

create or replace function public.admin_update_profile(
  profile_id uuid,
  new_full_name text default null,
  new_role public.app_role default null,
  new_is_active boolean default null
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.profiles;
begin
  if public.current_app_role() <> 'admin' then
    raise exception using errcode = '42501', message = 'FORBIDDEN';
  end if;

  select * into target
  from public.profiles p
  where p.id = profile_id
    and p.organization_id = public.current_organization_id();

  if target.id is null then
    raise exception using errcode = 'P0002', message = 'RESOURCE_NOT_FOUND';
  end if;

  if profile_id = auth.uid()
    and (coalesce(new_is_active, true) = false or coalesce(new_role, target.role) <> 'admin') then
    raise exception using errcode = '22023', message = 'ADMIN_CANNOT_REMOVE_OWN_ACCESS';
  end if;

  update public.profiles
  set
    full_name = coalesce(new_full_name, full_name),
    role = coalesce(new_role, role),
    is_active = coalesce(new_is_active, is_active)
  where id = profile_id
  returning * into target;

  return target;
end;
$$;

create or replace function public.update_my_profile(
  new_full_name text,
  password_changed boolean default false
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated public.profiles;
begin
  if not public.current_profile_active() then
    raise exception using errcode = '42501', message = 'FORBIDDEN';
  end if;

  if char_length(trim(new_full_name)) not between 1 and 100 then
    raise exception using errcode = '22023', message = 'INVALID_FULL_NAME';
  end if;

  update public.profiles
  set
    full_name = trim(new_full_name),
    must_change_password = case when password_changed then false else must_change_password end
  where id = auth.uid()
  returning * into updated;

  return updated;
end;
$$;

create or replace function public.reserve_ai_request(
  customer_id uuid,
  generation_type text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_id uuid;
begin
  if generation_type not in ('customer_summary', 'follow_up_suggestion') then
    raise exception using errcode = '22023', message = 'INVALID_GENERATION_TYPE';
  end if;

  if not public.can_access_customer(customer_id) then
    raise exception using errcode = 'P0002', message = 'RESOURCE_NOT_FOUND';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));

  if (
    select count(*)
    from public.ai_request_logs r
    where r.requested_by = auth.uid()
      and r.created_at >= now() - interval '1 hour'
  ) >= 10 then
    raise exception using errcode = 'P0001', message = 'AI_HOURLY_LIMIT';
  end if;

  if exists (
    select 1
    from public.ai_request_logs r
    where r.requested_by = auth.uid()
      and r.customer_id = reserve_ai_request.customer_id
      and r.generation_type = reserve_ai_request.generation_type
      and r.created_at >= now() - interval '30 seconds'
  ) then
    raise exception using errcode = 'P0001', message = 'AI_CUSTOMER_COOLDOWN';
  end if;

  insert into public.ai_request_logs (
    organization_id,
    customer_id,
    requested_by,
    generation_type
  ) values (
    public.current_organization_id(),
    customer_id,
    auth.uid(),
    generation_type
  ) returning id into request_id;

  return request_id;
end;
$$;

create or replace function public.complete_ai_request(
  request_id uuid,
  request_status text,
  request_error_code text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if request_status not in ('succeeded', 'failed') then
    raise exception using errcode = '22023', message = 'INVALID_REQUEST_STATUS';
  end if;

  update public.ai_request_logs
  set status = request_status, error_code = request_error_code
  where id = request_id
    and requested_by = auth.uid();

  if not found then
    raise exception using errcode = 'P0002', message = 'RESOURCE_NOT_FOUND';
  end if;
end;
$$;

create or replace function public.soft_delete_customer(customer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_access_customer(customer_id) then
    raise exception using errcode = 'P0002', message = 'RESOURCE_NOT_FOUND';
  end if;

  update public.customers
  set deleted_at = now()
  where id = customer_id;
end;
$$;

revoke all on function public.audit_business_change() from public;
revoke all on function public.change_opportunity_stage(uuid, public.opportunity_stage) from public;
revoke all on function public.create_follow_up(uuid, text, timestamptz, text, text, text, timestamptz, boolean) from public;
revoke all on function public.admin_update_profile(uuid, text, public.app_role, boolean) from public;
revoke all on function public.update_my_profile(text, boolean) from public;
revoke all on function public.reserve_ai_request(uuid, text) from public;
revoke all on function public.complete_ai_request(uuid, text, text) from public;
revoke all on function public.soft_delete_customer(uuid) from public;

grant execute on function public.change_opportunity_stage(uuid, public.opportunity_stage) to authenticated, service_role;
grant execute on function public.create_follow_up(uuid, text, timestamptz, text, text, text, timestamptz, boolean) to authenticated, service_role;
grant execute on function public.admin_update_profile(uuid, text, public.app_role, boolean) to authenticated, service_role;
grant execute on function public.update_my_profile(text, boolean) to authenticated, service_role;
grant execute on function public.reserve_ai_request(uuid, text) to authenticated, service_role;
grant execute on function public.complete_ai_request(uuid, text, text) to authenticated, service_role;
grant execute on function public.soft_delete_customer(uuid) to authenticated, service_role;
