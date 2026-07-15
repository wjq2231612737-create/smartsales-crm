create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('admin', 'manager', 'sales');
create type public.customer_status as enum ('lead', 'contacted', 'qualified', 'won', 'lost');
create type public.customer_level as enum ('a', 'b', 'c');
create type public.opportunity_stage as enum ('initial', 'discovery', 'proposal', 'negotiation', 'won', 'lost');
create type public.task_status as enum ('todo', 'in_progress', 'done', 'cancelled');
create type public.task_priority as enum ('low', 'normal', 'high');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id),
  full_name text not null check (char_length(full_name) between 1 and 100),
  email text not null check (char_length(email) <= 254),
  role public.app_role not null default 'sales',
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, email)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  owner_id uuid not null references public.profiles(id),
  name text not null check (char_length(name) between 1 and 100),
  company text check (company is null or char_length(company) <= 100),
  email text check (email is null or char_length(email) <= 254),
  phone text check (phone is null or char_length(phone) <= 30),
  source text check (source is null or char_length(source) <= 50),
  level public.customer_level not null default 'c',
  status public.customer_status not null default 'lead',
  address text check (address is null or char_length(address) <= 500),
  notes text check (notes is null or char_length(notes) <= 5000),
  next_follow_up_at timestamptz,
  deleted_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  title text check (title is null or char_length(title) <= 100),
  email text check (email is null or char_length(email) <= 254),
  phone text check (phone is null or char_length(phone) <= 30),
  is_primary boolean not null default false,
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index contacts_one_primary_per_customer
on public.contacts(customer_id)
where is_primary = true;

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  customer_id uuid not null references public.customers(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  follow_up_type text not null check (follow_up_type in ('phone', 'email', 'meeting', 'wechat', 'other')),
  occurred_at timestamptz not null,
  content text not null check (char_length(content) between 1 and 5000),
  result text check (result is null or char_length(result) <= 2000),
  next_action text check (next_action is null or char_length(next_action) <= 2000),
  next_follow_up_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  customer_id uuid not null references public.customers(id),
  owner_id uuid not null references public.profiles(id),
  created_by uuid not null references public.profiles(id),
  name text not null check (char_length(name) between 1 and 100),
  stage public.opportunity_stage not null default 'initial',
  amount numeric(14, 2) not null default 0 check (amount >= 0),
  probability integer not null default 10 check (probability between 0 and 100),
  expected_close_date date,
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  customer_id uuid references public.customers(id),
  assignee_id uuid not null references public.profiles(id),
  created_by uuid not null references public.profiles(id),
  title text not null check (char_length(title) between 1 and 150),
  description text check (description is null or char_length(description) <= 5000),
  due_at timestamptz,
  priority public.task_priority not null default 'normal',
  status public.task_status not null default 'todo',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activity_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id),
  actor_id uuid references public.profiles(id),
  entity_type text not null check (char_length(entity_type) between 1 and 100),
  entity_id uuid,
  action text not null check (char_length(action) between 1 and 100),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  customer_id uuid not null references public.customers(id) on delete cascade,
  generated_by uuid not null references public.profiles(id),
  generation_type text not null check (generation_type in ('customer_summary', 'follow_up_suggestion')),
  model text not null check (char_length(model) between 1 and 100),
  prompt_version text not null check (char_length(prompt_version) between 1 and 50),
  output jsonb not null,
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  created_at timestamptz not null default now()
);

create table public.ai_request_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  customer_id uuid not null references public.customers(id) on delete cascade,
  requested_by uuid not null references public.profiles(id),
  generation_type text not null check (generation_type in ('customer_summary', 'follow_up_suggestion')),
  status text not null default 'started' check (status in ('started', 'succeeded', 'failed')),
  error_code text check (error_code is null or char_length(error_code) <= 50),
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger customers_set_updated_at before update on public.customers
for each row execute function public.set_updated_at();
create trigger contacts_set_updated_at before update on public.contacts
for each row execute function public.set_updated_at();
create trigger follow_ups_set_updated_at before update on public.follow_ups
for each row execute function public.set_updated_at();
create trigger opportunities_set_updated_at before update on public.opportunities
for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks
for each row execute function public.set_updated_at();

create index profiles_org_role on public.profiles(organization_id, role);
create index customers_org_owner on public.customers(organization_id, owner_id) where deleted_at is null;
create index customers_org_status on public.customers(organization_id, status) where deleted_at is null;
create index customers_next_follow_up on public.customers(organization_id, next_follow_up_at) where deleted_at is null;
create index contacts_customer on public.contacts(customer_id, created_at);
create index follow_ups_customer_time on public.follow_ups(customer_id, occurred_at desc);
create index opportunities_org_stage on public.opportunities(organization_id, stage);
create index opportunities_owner on public.opportunities(owner_id, stage);
create index tasks_assignee_status_due on public.tasks(assignee_id, status, due_at);
create index tasks_org_status_due on public.tasks(organization_id, status, due_at);
create index activity_logs_org_time on public.activity_logs(organization_id, created_at desc);
create index ai_generations_customer_time on public.ai_generations(customer_id, created_at desc);
create index ai_request_logs_user_time on public.ai_request_logs(requested_by, created_at desc);
create index ai_request_logs_customer_type_time on public.ai_request_logs(customer_id, generation_type, created_at desc);

