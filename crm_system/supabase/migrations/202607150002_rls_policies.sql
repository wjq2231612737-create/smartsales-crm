create or replace function public.current_organization_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.organization_id
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active = true
$$;

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active = true
$$;

create or replace function public.current_profile_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
  )
$$;

create or replace function public.profile_in_current_organization(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = profile_id
      and p.organization_id = public.current_organization_id()
      and p.is_active = true
  )
$$;

create or replace function public.can_access_customer(customer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.customers c
    where c.id = customer_id
      and c.organization_id = public.current_organization_id()
      and c.deleted_at is null
      and (
        public.current_app_role() in ('admin', 'manager')
        or c.owner_id = auth.uid()
      )
  )
$$;

create or replace function public.can_access_opportunity(opportunity_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.opportunities o
    where o.id = opportunity_id
      and o.organization_id = public.current_organization_id()
      and (
        public.current_app_role() in ('admin', 'manager')
        or o.owner_id = auth.uid()
        or o.created_by = auth.uid()
      )
  )
$$;

create or replace function public.can_access_task(task_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tasks t
    where t.id = task_id
      and t.organization_id = public.current_organization_id()
      and (
        public.current_app_role() in ('admin', 'manager')
        or t.assignee_id = auth.uid()
        or t.created_by = auth.uid()
      )
  )
$$;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.contacts enable row level security;
alter table public.follow_ups enable row level security;
alter table public.opportunities enable row level security;
alter table public.tasks enable row level security;
alter table public.activity_logs enable row level security;
alter table public.ai_generations enable row level security;
alter table public.ai_request_logs enable row level security;

create policy organizations_select_current
on public.organizations for select to authenticated
using (id = public.current_organization_id());

create policy profiles_select_current_org
on public.profiles for select to authenticated
using (
  public.current_profile_active()
  and organization_id = public.current_organization_id()
);

create policy customers_select_authorized
on public.customers for select to authenticated
using (
  organization_id = public.current_organization_id()
  and deleted_at is null
  and (
    public.current_app_role() in ('admin', 'manager')
    or owner_id = auth.uid()
  )
);

create policy customers_insert_authorized
on public.customers for insert to authenticated
with check (
  organization_id = public.current_organization_id()
  and created_by = auth.uid()
  and public.profile_in_current_organization(owner_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or owner_id = auth.uid()
  )
);

create policy customers_update_authorized
on public.customers for update to authenticated
using (public.can_access_customer(id))
with check (
  organization_id = public.current_organization_id()
  and public.profile_in_current_organization(owner_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or owner_id = auth.uid()
  )
);

create policy contacts_select_authorized
on public.contacts for select to authenticated
using (
  organization_id = public.current_organization_id()
  and public.can_access_customer(customer_id)
);

create policy contacts_insert_authorized
on public.contacts for insert to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.can_access_customer(customer_id)
);

create policy contacts_update_authorized
on public.contacts for update to authenticated
using (public.can_access_customer(customer_id))
with check (
  organization_id = public.current_organization_id()
  and public.can_access_customer(customer_id)
);

create policy contacts_delete_authorized
on public.contacts for delete to authenticated
using (public.can_access_customer(customer_id));

create policy follow_ups_select_authorized
on public.follow_ups for select to authenticated
using (
  organization_id = public.current_organization_id()
  and public.can_access_customer(customer_id)
);

create policy follow_ups_insert_authorized
on public.follow_ups for insert to authenticated
with check (
  organization_id = public.current_organization_id()
  and created_by = auth.uid()
  and public.can_access_customer(customer_id)
);

create policy follow_ups_update_authorized
on public.follow_ups for update to authenticated
using (
  public.can_access_customer(customer_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or created_by = auth.uid()
  )
)
with check (
  organization_id = public.current_organization_id()
  and public.can_access_customer(customer_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or created_by = auth.uid()
  )
);

create policy follow_ups_delete_authorized
on public.follow_ups for delete to authenticated
using (
  public.can_access_customer(customer_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or created_by = auth.uid()
  )
);

create policy opportunities_select_authorized
on public.opportunities for select to authenticated
using (
  organization_id = public.current_organization_id()
  and (
    public.current_app_role() in ('admin', 'manager')
    or owner_id = auth.uid()
    or created_by = auth.uid()
  )
);

create policy opportunities_insert_authorized
on public.opportunities for insert to authenticated
with check (
  organization_id = public.current_organization_id()
  and created_by = auth.uid()
  and public.can_access_customer(customer_id)
  and public.profile_in_current_organization(owner_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or owner_id = auth.uid()
  )
);

create policy opportunities_update_authorized
on public.opportunities for update to authenticated
using (public.can_access_opportunity(id))
with check (
  organization_id = public.current_organization_id()
  and public.profile_in_current_organization(owner_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or owner_id = auth.uid()
    or created_by = auth.uid()
  )
);

create policy opportunities_delete_authorized
on public.opportunities for delete to authenticated
using (public.can_access_opportunity(id));

create policy tasks_select_authorized
on public.tasks for select to authenticated
using (
  organization_id = public.current_organization_id()
  and (
    public.current_app_role() in ('admin', 'manager')
    or assignee_id = auth.uid()
    or created_by = auth.uid()
  )
);

create policy tasks_insert_authorized
on public.tasks for insert to authenticated
with check (
  organization_id = public.current_organization_id()
  and created_by = auth.uid()
  and public.profile_in_current_organization(assignee_id)
  and (customer_id is null or public.can_access_customer(customer_id))
  and (
    public.current_app_role() in ('admin', 'manager')
    or assignee_id = auth.uid()
  )
);

create policy tasks_update_authorized
on public.tasks for update to authenticated
using (public.can_access_task(id))
with check (
  organization_id = public.current_organization_id()
  and public.profile_in_current_organization(assignee_id)
  and (customer_id is null or public.can_access_customer(customer_id))
  and (
    public.current_app_role() in ('admin', 'manager')
    or assignee_id = auth.uid()
    or created_by = auth.uid()
  )
);

create policy tasks_delete_authorized
on public.tasks for delete to authenticated
using (public.can_access_task(id));

create policy activity_logs_select_admin
on public.activity_logs for select to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_app_role() = 'admin'
);

create policy ai_generations_select_authorized
on public.ai_generations for select to authenticated
using (
  organization_id = public.current_organization_id()
  and public.can_access_customer(customer_id)
  and (
    public.current_app_role() in ('admin', 'manager')
    or generated_by = auth.uid()
  )
);

create policy ai_generations_insert_authorized
on public.ai_generations for insert to authenticated
with check (
  organization_id = public.current_organization_id()
  and generated_by = auth.uid()
  and public.can_access_customer(customer_id)
);

create policy ai_request_logs_select_own
on public.ai_request_logs for select to authenticated
using (
  organization_id = public.current_organization_id()
  and requested_by = auth.uid()
);

grant usage on schema public to authenticated, service_role;
grant usage on type public.app_role to authenticated, service_role;
grant usage on type public.customer_status to authenticated, service_role;
grant usage on type public.customer_level to authenticated, service_role;
grant usage on type public.opportunity_stage to authenticated, service_role;
grant usage on type public.task_status to authenticated, service_role;
grant usage on type public.task_priority to authenticated, service_role;
grant select on public.organizations to authenticated;
grant select on public.profiles to authenticated;
grant select, insert on public.customers to authenticated;
grant update (owner_id, name, company, email, phone, source, level, status, address, notes, next_follow_up_at, deleted_at) on public.customers to authenticated;
grant select, insert, delete on public.contacts to authenticated;
grant update (name, title, email, phone, is_primary, notes) on public.contacts to authenticated;
grant select, insert, delete on public.follow_ups to authenticated;
grant update (follow_up_type, occurred_at, content, result, next_action, next_follow_up_at) on public.follow_ups to authenticated;
grant select, insert, delete on public.opportunities to authenticated;
grant update (customer_id, owner_id, name, stage, amount, probability, expected_close_date, notes) on public.opportunities to authenticated;
grant select, insert, delete on public.tasks to authenticated;
grant update (customer_id, assignee_id, title, description, due_at, priority, status, completed_at) on public.tasks to authenticated;
grant select on public.activity_logs to authenticated;
grant select, insert on public.ai_generations to authenticated;
grant select on public.ai_request_logs to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke all on function public.current_organization_id() from public;
revoke all on function public.current_app_role() from public;
revoke all on function public.current_profile_active() from public;
revoke all on function public.profile_in_current_organization(uuid) from public;
revoke all on function public.can_access_customer(uuid) from public;
revoke all on function public.can_access_opportunity(uuid) from public;
revoke all on function public.can_access_task(uuid) from public;

grant execute on function public.current_organization_id() to authenticated, service_role;
grant execute on function public.current_app_role() to authenticated, service_role;
grant execute on function public.current_profile_active() to authenticated, service_role;
grant execute on function public.profile_in_current_organization(uuid) to authenticated, service_role;
grant execute on function public.can_access_customer(uuid) to authenticated, service_role;
grant execute on function public.can_access_opportunity(uuid) to authenticated, service_role;
grant execute on function public.can_access_task(uuid) to authenticated, service_role;
