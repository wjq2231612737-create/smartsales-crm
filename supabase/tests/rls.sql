begin;

create extension if not exists pgtap with schema extensions;
select plan(13);

select is(
  (
    select count(*)::integer
    from auth.users
    where email like '%@smartsales.demo'
      and (
        confirmation_token is null
        or recovery_token is null
        or email_change_token_new is null
        or email_change is null
      )
  ),
  0,
  'seeded demo users have GoTrue compatible token defaults'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',
  true
);

select is(
  (select count(*)::integer from public.customers),
  15,
  'sales can read only owned customers'
);

select is_empty(
  $$ select id from public.customers where owner_id = '00000000-0000-4000-8000-000000000002'::uuid $$,
  'sales cannot enumerate another owner customers'
);

select throws_ok(
  $$
    insert into public.customers (
      organization_id, owner_id, name, created_by
    ) values (
      '22222222-2222-4222-8222-222222222222'::uuid,
      '00000000-0000-4000-8000-000000000003'::uuid,
      '越权客户',
      '00000000-0000-4000-8000-000000000003'::uuid
    )
  $$,
  '42501',
  null,
  'sales cannot insert into another organization'
);

select is_empty(
  $$ select id from public.activity_logs $$,
  'sales cannot read the audit log table'
);

select lives_ok(
  $$
    insert into public.customers (
      organization_id, owner_id, name, created_by
    ) values (
      '11111111-1111-4111-8111-111111111111'::uuid,
      '00000000-0000-4000-8000-000000000003'::uuid,
      '客户写入返回测试',
      '00000000-0000-4000-8000-000000000003'::uuid
    ) returning id
  $$,
  'sales can create and receive an owned customer'
);

select lives_ok(
  $$
    insert into public.tasks (
      organization_id, customer_id, assignee_id, created_by, title
    ) values (
      '11111111-1111-4111-8111-111111111111'::uuid,
      (select id from public.customers where owner_id = auth.uid() limit 1),
      '00000000-0000-4000-8000-000000000003'::uuid,
      '00000000-0000-4000-8000-000000000003'::uuid,
      '任务写入返回测试'
    ) returning id
  $$,
  'sales can create and receive an assigned task'
);

select lives_ok(
  $$
    insert into public.opportunities (
      organization_id, customer_id, owner_id, created_by, name
    ) values (
      '11111111-1111-4111-8111-111111111111'::uuid,
      (select id from public.customers where owner_id = auth.uid() limit 1),
      '00000000-0000-4000-8000-000000000003'::uuid,
      '00000000-0000-4000-8000-000000000003'::uuid,
      '商机写入返回测试'
    ) returning id
  $$,
  'sales can create and receive an owned opportunity'
);

select lives_ok(
  $$
    select public.soft_delete_customer(
      (select id from public.customers where name = '客户写入返回测试')
    )
  $$,
  'sales can soft delete an owned customer without exposing the deleted row'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',
  true
);

select is(
  (select count(*)::integer from public.customers),
  30,
  'manager can read active organization customers'
);

select is_empty(
  $$ select id from public.customers where organization_id = '22222222-2222-4222-8222-222222222222'::uuid $$,
  'manager cannot read another organization customers'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

select ok(
  (select count(*) > 0 from public.activity_logs),
  'admin can read organization audit logs'
);

select is(
  (select count(*)::integer from public.profiles where organization_id = '11111111-1111-4111-8111-111111111111'::uuid),
  3,
  'admin can read organization team profiles'
);

select * from finish();
rollback;
