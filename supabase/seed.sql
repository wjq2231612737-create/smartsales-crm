insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'admin@smartsales.demo',
    extensions.crypt('Admin123!', extensions.gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"陈管理"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'manager@smartsales.demo',
    extensions.crypt('Manager123!', extensions.gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"王经理"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000003',
    'authenticated',
    'authenticated',
    'sales@smartsales.demo',
    extensions.crypt('Sales123!', extensions.gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"李销售"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000004',
    'authenticated',
    'authenticated',
    'other@smartsales.demo',
    extensions.crypt('Other123!', extensions.gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"赵外部"}',
    now(),
    now()
  )
on conflict (id) do update set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  confirmation_token = excluded.confirmation_token,
  recovery_token = excluded.recovery_token,
  email_change_token_new = excluded.email_change_token_new,
  email_change = excluded.email_change,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) values
  (
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    '{"sub":"00000000-0000-4000-8000-000000000001","email":"admin@smartsales.demo"}',
    'email', now(), now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000002',
    '{"sub":"00000000-0000-4000-8000-000000000002","email":"manager@smartsales.demo"}',
    'email', now(), now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    '00000000-0000-4000-8000-000000000003',
    '{"sub":"00000000-0000-4000-8000-000000000003","email":"sales@smartsales.demo"}',
    'email', now(), now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000004',
    '00000000-0000-4000-8000-000000000004',
    '{"sub":"00000000-0000-4000-8000-000000000004","email":"other@smartsales.demo"}',
    'email', now(), now(), now()
  )
on conflict (provider_id, provider) do update set
  identity_data = excluded.identity_data,
  updated_at = now();

insert into public.organizations (id, name) values
  ('11111111-1111-4111-8111-111111111111', '智销演示团队'),
  ('22222222-2222-4222-8222-222222222222', '外部隔离组织')
on conflict (id) do update set name = excluded.name;

insert into public.profiles (
  id,
  organization_id,
  full_name,
  email,
  role,
  is_active,
  must_change_password
) values
  (
    '00000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    '陈管理',
    'admin@smartsales.demo',
    'admin',
    true,
    false
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111111',
    '王经理',
    'manager@smartsales.demo',
    'manager',
    true,
    false
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111111',
    '李销售',
    'sales@smartsales.demo',
    'sales',
    true,
    false
  ),
  (
    '00000000-0000-4000-8000-000000000004',
    '22222222-2222-4222-8222-222222222222',
    '赵外部',
    'other@smartsales.demo',
    'sales',
    true,
    false
  )
on conflict (id) do update set
  organization_id = excluded.organization_id,
  full_name = excluded.full_name,
  email = excluded.email,
  role = excluded.role,
  is_active = excluded.is_active,
  must_change_password = excluded.must_change_password;

do $$
declare
  i integer;
  customer_id uuid;
  customer_owner uuid;
  customer_ids uuid[];
  owner_ids uuid[];
  stage_value public.opportunity_stage;
begin
  if not exists (
    select 1 from public.customers
    where organization_id = '11111111-1111-4111-8111-111111111111'
  ) then
    for i in 1..30 loop
      customer_owner := case
        when mod(i, 2) = 0 then '00000000-0000-4000-8000-000000000003'::uuid
        else '00000000-0000-4000-8000-000000000002'::uuid
      end;

      insert into public.customers (
        organization_id,
        owner_id,
        name,
        company,
        email,
        phone,
        source,
        level,
        status,
        address,
        notes,
        next_follow_up_at,
        created_by,
        created_at
      ) values (
        '11111111-1111-4111-8111-111111111111',
        customer_owner,
        (array['星海科技', '远景制造', '云帆教育', '青禾医疗', '启明咨询'])[1 + mod(i - 1, 5)] || ' ' || i,
        (array['星海集团', '远景工业', '云帆学院', '青禾健康', '启明企业'])[1 + mod(i - 1, 5)],
        'customer' || i || '@example.test',
        '1380000' || lpad(i::text, 4, '0'),
        (array['官网', '转介绍', '展会', '内容营销'])[1 + mod(i - 1, 4)],
        (array['a', 'b', 'c'])[1 + mod(i - 1, 3)]::public.customer_level,
        (array['lead', 'contacted', 'qualified', 'won', 'lost'])[1 + mod(i - 1, 5)]::public.customer_status,
        '上海市浦东新区演示路 ' || i || ' 号',
        '虚构演示客户，用于展示销售跟进流程。',
        now() + ((mod(i, 9) - 3) || ' days')::interval,
        customer_owner,
        now() - (i || ' days')::interval
      ) returning id into customer_id;

      insert into public.contacts (
        organization_id,
        customer_id,
        name,
        title,
        email,
        phone,
        is_primary,
        notes
      ) values (
        '11111111-1111-4111-8111-111111111111',
        customer_id,
        (array['张华', '刘晨', '周宁', '吴桐', '郑敏'])[1 + mod(i - 1, 5)],
        (array['销售总监', '采购经理', '运营负责人', '创始人'])[1 + mod(i - 1, 4)],
        'contact' || i || '@example.test',
        '1390000' || lpad(i::text, 4, '0'),
        true,
        '主要业务联系人'
      );
    end loop;
  end if;

  select array_agg(id order by created_at, id), array_agg(owner_id order by created_at, id)
  into customer_ids, owner_ids
  from public.customers
  where organization_id = '11111111-1111-4111-8111-111111111111';

  if not exists (
    select 1 from public.follow_ups
    where organization_id = '11111111-1111-4111-8111-111111111111'
  ) then
    for i in 1..50 loop
      customer_id := customer_ids[1 + mod(i - 1, array_length(customer_ids, 1))];
      customer_owner := owner_ids[1 + mod(i - 1, array_length(owner_ids, 1))];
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
        '11111111-1111-4111-8111-111111111111',
        customer_id,
        customer_owner,
        (array['phone', 'email', 'meeting', 'wechat', 'other'])[1 + mod(i - 1, 5)],
        now() - (i * interval '8 hours'),
        '第 ' || i || ' 次演示跟进，沟通了当前需求和内部决策进展。',
        '客户已确认继续评估',
        '准备下一轮方案沟通',
        now() + ((mod(i, 7) + 1) || ' days')::interval
      );
    end loop;
  end if;

  if not exists (
    select 1 from public.opportunities
    where organization_id = '11111111-1111-4111-8111-111111111111'
  ) then
    for i in 1..12 loop
      customer_id := customer_ids[i];
      customer_owner := owner_ids[i];
      stage_value := (array['initial', 'discovery', 'proposal', 'negotiation', 'won', 'lost'])[1 + mod(i - 1, 6)]::public.opportunity_stage;
      insert into public.opportunities (
        organization_id,
        customer_id,
        owner_id,
        created_by,
        name,
        stage,
        amount,
        probability,
        expected_close_date,
        notes
      ) values (
        '11111111-1111-4111-8111-111111111111',
        customer_id,
        customer_owner,
        customer_owner,
        '年度销售管理方案 ' || i,
        stage_value,
        30000 + i * 12500,
        case when stage_value = 'won' then 100 when stage_value = 'lost' then 0 else 10 + mod(i, 8) * 10 end,
        current_date + (i * 5),
        '虚构商机数据'
      );
    end loop;
  end if;

  if not exists (
    select 1 from public.tasks
    where organization_id = '11111111-1111-4111-8111-111111111111'
  ) then
    for i in 1..20 loop
      customer_id := customer_ids[1 + mod(i - 1, array_length(customer_ids, 1))];
      customer_owner := owner_ids[1 + mod(i - 1, array_length(owner_ids, 1))];
      insert into public.tasks (
        organization_id,
        customer_id,
        assignee_id,
        created_by,
        title,
        description,
        due_at,
        priority,
        status,
        completed_at
      ) values (
        '11111111-1111-4111-8111-111111111111',
        customer_id,
        customer_owner,
        customer_owner,
        '客户跟进任务 ' || i,
        '确认客户下一步时间安排并更新商机信息。',
        now() + ((mod(i, 10) - 3) || ' days')::interval,
        (array['low', 'normal', 'high'])[1 + mod(i - 1, 3)]::public.task_priority,
        (array['todo', 'in_progress', 'done', 'cancelled'])[1 + mod(i - 1, 4)]::public.task_status,
        case when mod(i - 1, 4) = 2 then now() - interval '1 day' else null end
      );
    end loop;
  end if;
end;
$$;
