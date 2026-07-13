-- ================================================================
-- AgroSuste Market — Script Completo de Migração
-- Execute no Supabase SQL Editor da nova base de dados
-- Passo 1: Criar tabelas → Passo 2: Triggers/RLS → Passo 3: Seed
-- ================================================================


-- ================================================================
-- PASSO 1: CRIAR TABELAS
-- ================================================================

-- Tabela: profiles (utilizadores)
create table if not exists public.profiles (
  id                  uuid        primary key references auth.users(id) on delete cascade,
  email               text        not null,
  full_name           text        not null default 'Utilizador',
  entity_name         text,
  phone               text        not null default '',
  commercial_phone    text        not null default '',
  role                text        not null default 'comprador',
  entity_type         text        not null default 'individual',
  province            text,
  district            text,
  country             text        not null default 'Moçambique',
  posto_administrativo text,
  localidade_bairro   text,
  isapproved          boolean     not null default false,
  status              text        not null default 'offline',
  balance             numeric     not null default 0,
  linked_accounts     jsonb       not null default '[]'::jsonb,
  created_at          timestamptz not null default now()
);

-- Tabela: products (produtos)
create table if not exists public.products (
  id          uuid        primary key default gen_random_uuid(),
  producer_id uuid        not null references public.profiles(id) on delete cascade,
  category_id text        not null default '1',
  name        text        not null,
  description text        not null default '',
  price       numeric     not null default 0,
  unit        text        not null default 'kg',
  stock       integer     not null default 0,
  images      text[]      not null default '{}',
  is_dried    boolean     not null default false,
  created_at  timestamptz not null default now()
);

-- Tabela: orders (encomendas)
create table if not exists public.orders (
  id              uuid        primary key default gen_random_uuid(),
  buyer_id        uuid        references public.profiles(id) on delete set null,
  buyer_name      text        not null,
  buyer_phone     text        not null default '',
  items           jsonb       not null default '[]'::jsonb,
  subtotal        numeric     not null default 0,
  commission      numeric     not null default 0,
  total           numeric     not null default 0,
  status          text        not null default 'pendente',
  payment_method  text        not null default 'mpesa',
  province        text,
  district        text,
  created_at      timestamptz not null default now()
);

-- Tabela: delivery_requests (pedidos de entrega)
create table if not exists public.delivery_requests (
  id                  uuid        primary key default gen_random_uuid(),
  order_id            uuid        references public.orders(id) on delete set null,
  created_by          uuid        not null references public.profiles(id) on delete cascade,
  pickup_name         text        not null,
  pickup_phone        text        not null,
  pickup_address      text        not null,
  pickup_lat          float,
  pickup_lng          float,
  delivery_name       text        not null,
  delivery_phone      text        not null,
  delivery_address    text        not null,
  delivery_lat        float,
  delivery_lng        float,
  status              text        not null default 'PENDENTE',
  assigned_driver_id  uuid        references public.profiles(id) on delete set null,
  notes               text,
  created_at          timestamptz not null default now()
);

-- Tabela: activity_logs (registo de atividade)
create table if not exists public.activity_logs (
  id          text        primary key,
  user_id     uuid        references public.profiles(id) on delete set null,
  user_name   text        not null,
  user_role   text        not null,
  type        text        not null,
  description text        not null,
  details     jsonb,
  timestamp   timestamptz not null default now()
);


-- ================================================================
-- PASSO 2: PERMISSÕES BASE (GRANTS)
-- ================================================================

grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.products to authenticated;
grant select on public.products to anon;
grant select, insert, update on public.orders to authenticated;
grant select, insert on public.delivery_requests to authenticated;
grant select, insert on public.activity_logs to authenticated;


-- ================================================================
-- PASSO 3: TRIGGER — criar perfil automaticamente ao registar
-- ================================================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  begin
    insert into public.profiles (
      id, email, full_name, phone, country, role, entity_type, isapproved, status, balance, linked_accounts
    ) values (
      new.id,
      new.email,
      coalesce(new.raw_user_meta_data->>'full_name', 'Utilizador'),
      coalesce(new.raw_user_meta_data->>'phone', ''),
      coalesce(new.raw_user_meta_data->>'country', 'Moçambique'),
      coalesce(new.raw_user_meta_data->>'role', 'comprador'),
      coalesce(new.raw_user_meta_data->>'entity_type', 'individual'),
      false,
      'offline',
      0,
      '[]'::jsonb
    )
    on conflict (id) do update set
      full_name = excluded.full_name,
      country   = excluded.country,
      role      = excluded.role;
  exception when others then
    raise warning '[AgroSuste] handle_new_user error: %', sqlerrm;
  end;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ================================================================
-- PASSO 4: POLÍTICAS RLS
-- ================================================================

-- RLS: products
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where tablename = 'products' and schemaname = 'public'
  loop
    execute format('drop policy if exists %I on public.products', pol.policyname);
  end loop;
end $$;

alter table public.products enable row level security;
create policy "products_public_select"  on public.products for select using (true);
create policy "products_auth_insert"    on public.products for insert to authenticated with check (true);
create policy "products_auth_update"    on public.products for update to authenticated using (true);
create policy "products_auth_delete"    on public.products for delete to authenticated using (true);

-- RLS: profiles
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where tablename = 'profiles' and schemaname = 'public'
  loop
    execute format('drop policy if exists %I on public.profiles', pol.policyname);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "profiles_public_partners" on public.profiles for select to anon using (role = 'parceiro_estrategico');
create policy "profiles_auth_select"     on public.profiles for select to authenticated using (true);
create policy "profiles_self_insert"     on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles_self_update"     on public.profiles for update to authenticated using (auth.uid() = id);

-- RLS: orders
alter table public.orders enable row level security;
create policy "orders_auth_all" on public.orders for all to authenticated using (true) with check (true);

-- RLS: delivery_requests
alter table public.delivery_requests enable row level security;
create policy "delivery_auth_all" on public.delivery_requests for all to authenticated using (true) with check (true);

-- RLS: activity_logs
alter table public.activity_logs enable row level security;
create policy "logs_auth_all" on public.activity_logs for all to authenticated using (true) with check (true);


-- ================================================================
-- PASSO 5: FUNÇÕES ADMIN (SECURITY DEFINER)
-- ================================================================

-- Função: devolver todos os perfis com auto-sync
create or replace function public.get_all_profiles()
returns setof public.profiles
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id, email, full_name, status, role, entity_type, isapproved, balance, linked_accounts, country
  )
  select
    u.id,
    u.email,
    coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1), 'Utilizador'),
    'offline',
    coalesce(u.raw_user_meta_data->>'role', 'comprador'),
    coalesce(u.raw_user_meta_data->>'entity_type', 'individual'),
    false,
    0,
    '[]'::jsonb,
    coalesce(u.raw_user_meta_data->>'country', 'Moçambique')
  from auth.users u
  left join public.profiles p on p.id = u.id
  where p.id is null
  on conflict (id) do nothing;

  return query select * from public.profiles order by created_at desc;
end;
$$;

grant execute on function public.get_all_profiles() to authenticated;

-- Função: aprovar utilizador
create or replace function public.approve_profile(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set isapproved = true, status = 'active'
  where id = target_user_id;
end;
$$;

grant execute on function public.approve_profile(uuid) to authenticated;


-- ================================================================
-- PASSO 6: REALTIME
-- ================================================================

alter table public.profiles replica identity full;
alter table public.products replica identity full;

do $$
begin
  begin alter publication supabase_realtime add table public.profiles; exception when others then null; end;
  begin alter publication supabase_realtime add table public.products; exception when others then null; end;
end $$;


-- ================================================================
-- PASSO 7: SEED — Dados de demonstração
-- ================================================================

-- Utilizadores em auth.users
insert into auth.users (
  id, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_user_meta_data, raw_app_meta_data,
  aud, role, is_sso_user, is_anonymous
)
values
  ('11111111-1111-1111-1111-111111111111', 'joao.mabunda@agrosuste.mz',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"João Mabunda"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false),
  ('22222222-2222-2222-2222-222222222222', 'maria.chissano@agrosuste.mz',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"Maria Chissano"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false),
  ('33333333-3333-3333-3333-333333333333', 'carlos.mondlane@agrosuste.mz',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"Carlos Mondlane"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false),
  ('44444444-4444-4444-4444-444444444444', 'fazenda.esperanca@assoc.mz',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"Fazenda Esperança"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false),
  ('55555555-5555-5555-5555-555555555555', 'coop.beira@agro.mz',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"Cooperativa Beira Verde"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false),
  ('66666666-6666-6666-6666-666666666666', 'info@agrotech.mz',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"AgroTech Solutions"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false),
  ('77777777-7777-7777-7777-777777777777', 'info@sementesdevida.org',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"Sementes de Vida"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false),
  ('88888888-8888-8888-8888-888888888888', 'hortas@inhambane.org',
   crypt('SeedPass123!', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"Hortas Comunitárias"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb,
   'authenticated', 'authenticated', false, false)
on conflict (id) do nothing;

-- Perfis
insert into profiles (
  id, full_name, entity_name, email, phone, commercial_phone,
  role, entity_type, province, country, isapproved, status, linked_accounts
)
values
  ('11111111-1111-1111-1111-111111111111', 'João Mabunda', null,
   'joao.mabunda@agrosuste.mz', '843001001', '843001001',
   'produtor', 'individual', 'Maputo Província', 'Moçambique', true, 'active', '[]'::jsonb),
  ('22222222-2222-2222-2222-222222222222', 'Maria Chissano', null,
   'maria.chissano@agrosuste.mz', '843001002', '843001002',
   'produtor', 'individual', 'Gaza', 'Moçambique', true, 'active', '[]'::jsonb),
  ('33333333-3333-3333-3333-333333333333', 'Carlos Mondlane', null,
   'carlos.mondlane@agrosuste.mz', '843001003', '843001003',
   'produtor', 'individual', 'Inhambane', 'Moçambique', true, 'active', '[]'::jsonb),
  ('44444444-4444-4444-4444-444444444444', 'Fazenda Esperança',
   'Associação dos Agricultores de Manhiça',
   'fazenda.esperanca@assoc.mz', '843001004', '843001004',
   'produtor', 'associacao', 'Maputo Província', 'Moçambique', true, 'active', '[]'::jsonb),
  ('55555555-5555-5555-5555-555555555555', 'Cooperativa Beira Verde',
   'Cooperativa Agrícola de Sofala',
   'coop.beira@agro.mz', '843001005', '843001005',
   'produtor', 'cooperativa', 'Sofala', 'Moçambique', true, 'active', '[]'::jsonb),
  ('66666666-6666-6666-6666-666666666666', 'AgroTech Solutions',
   'AgroTech Solutions Moçambique Lda.',
   'info@agrotech.mz', '843001006', '843001006',
   'parceiro_estrategico', 'empresa', 'Maputo Cidade', 'Moçambique', true, 'active', '[]'::jsonb),
  ('77777777-7777-7777-7777-777777777777', 'Sementes de Vida',
   'ONG Sementes de Vida Moçambique',
   'info@sementesdevida.org', '843001007', '843001007',
   'produtor', 'ong_internacional', 'Nampula', 'Moçambique', true, 'active', '[]'::jsonb),
  ('88888888-8888-8888-8888-888888888888', 'Hortas Comunitárias',
   'ONG Hortas Comunitárias de Inhambane',
   'hortas@inhambane.org', '843001008', '843001008',
   'produtor', 'ong_internacional', 'Inhambane', 'Moçambique', true, 'active', '[]'::jsonb)
on conflict (id) do update set
  full_name   = excluded.full_name,
  entity_name = excluded.entity_name,
  entity_type = excluded.entity_type,
  role        = excluded.role,
  province    = excluded.province,
  isapproved  = true,
  status      = 'active';

-- Produtos
insert into products (id, producer_id, category_id, name, description, price, unit, stock, images, is_dried)
values
  ('aaaaaaaa-0001-0001-0001-000000000001', '11111111-1111-1111-1111-111111111111', '1',
   'Milho Branco Premium', 'Milho branco seco, sem pesticidas. Colheita de Março 2025. Secagem natural ao sol.', 75, 'kg', 200,
   ARRAY['https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0001-0001-0001-000000000002', '11111111-1111-1111-1111-111111111111', '5',
   'Mandioca Fresca do Campo', 'Mandioca branca colhida na semana. Rica em amido, sem tratamentos químicos.', 45, 'kg', 150,
   ARRAY['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0001-0001-0001-000000000003', '11111111-1111-1111-1111-111111111111', '2',
   'Feijão Nhemba Seco', 'Feijão de nhemba seco, variedade local resistente à seca. Excelente para xima.', 120, 'kg', 80,
   ARRAY['https://images.unsplash.com/photo-1626200419099-391c0792000c?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0001-0001-0001-000000000004', '11111111-1111-1111-1111-111111111111', '3',
   'Couve Portuguesa Fresca', 'Couve colhida diariamente. Ideal para refogar ou comer crua em saladas.', 35, 'molho', 60,
   ARRAY['https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0002-0002-0002-000000000001', '22222222-2222-2222-2222-222222222222', '3',
   'Cesta Mista de Hortícolas', 'Cesta com tomate, alface, cebola e pimento. Tudo cultivado organicamente em Gaza.', 850, 'cesta', 30,
   ARRAY['https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0002-0002-0002-000000000002', '22222222-2222-2222-2222-222222222222', '4',
   'Tomate Cereja Doce', 'Tomate cereja cultivado em estufa artesanal. Sabor intenso e adocicado.', 125, 'kg', 45,
   ARRAY['https://images.unsplash.com/photo-1561155707-55a9e0c96b4b?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0002-0002-0002-000000000003', '22222222-2222-2222-2222-222222222222', '3',
   'Alface Americana Crespa', 'Alface fresca, colhida na manhã do dia. Ideal para saladas e sanduíches.', 25, 'unidade', 100,
   ARRAY['https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0002-0002-0002-000000000004', '22222222-2222-2222-2222-222222222222', '5',
   'Batata-Doce Roxa da Ilha', 'Batata-doce roxa, rica em antioxidantes. Variedade tradicional da região.', 65, 'kg', 90,
   ARRAY['https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0003-0003-0003-000000000001', '33333333-3333-3333-3333-333333333333', '1',
   'Mel de Flores Silvestres', 'Mel artesanal de colmeias naturais em Inhambane. Puro, não processado, sem aditivos.', 420, '250ml', 25,
   ARRAY['https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0003-0003-0003-000000000002', '33333333-3333-3333-3333-333333333333', '4',
   'Cajú Seco Premium', 'Cajú seco natural, sem adição de açúcar. Colhido e seco ao sol na costa de Inhambane.', 380, 'kg', 40,
   ARRAY['https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0003-0003-0003-000000000003', '33333333-3333-3333-3333-333333333333', '1',
   'Arroz Basmati Artesanal', 'Arroz de grão longo cultivado nas várzeas do sul. Aroma intenso, colheita manual.', 180, 'kg', 120,
   ARRAY['https://images.unsplash.com/photo-1550828520-4cb496926fc9?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0004-0004-0004-000000000001', '44444444-4444-4444-4444-444444444444', '1',
   'Farinha de Milho Integral', 'Farinha de milho integral moída a pedra, sem aditivos. Produção conjunta dos 12 associados.', 150, 'kg', 500,
   ARRAY['https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0004-0004-0004-000000000002', '44444444-4444-4444-4444-444444444444', '2',
   'Amendoim Orgânico Torrado', 'Amendoim torrado sem sal. Certificado orgânico, produzido pelos membros da associação.', 200, 'kg', 300,
   ARRAY['https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0004-0004-0004-000000000003', '44444444-4444-4444-4444-444444444444', '3',
   'Cesta de Vegetais da Associação', 'Cesta semanal com produtos frescos de 12 agricultores associados. Diversidade garantida.', 550, 'cesta semanal', 20,
   ARRAY['https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0004-0004-0004-000000000004', '44444444-4444-4444-4444-444444444444', '5',
   'Inhame do Vale de Manhiça', 'Inhame cultivado organicamente no vale fértil de Manhiça. Variedade local de sabor suave.', 90, 'kg', 150,
   ARRAY['https://images.unsplash.com/photo-1596288286259-c8e9b91b9b91?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0005-0005-0005-000000000001', '55555555-5555-5555-5555-555555555555', '1',
   'Milho Moído pela Cooperativa', 'Milho moído por 8 cooperados da Sofala. Grão selecionado manualmente, secagem tradicional.', 95, 'kg', 400,
   ARRAY['https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0005-0005-0005-000000000002', '55555555-5555-5555-5555-555555555555', '4',
   'Manga Carabao da Sofala', 'Manga carabao do litoral da Sofala. Temporada Novembro–Janeiro. Sabor tropical intenso.', 80, 'caixa 5kg', 60,
   ARRAY['https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0005-0005-0005-000000000003', '55555555-5555-5555-5555-555555555555', '2',
   'Soja Orgânica Não-GMO', 'Soja não-GMO cultivada pela cooperativa. Ideal para leite de soja e tofu artesanal.', 220, 'kg', 180,
   ARRAY['https://images.unsplash.com/photo-1621155695032-2a7d95c3eee4?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0005-0005-0005-000000000004', '55555555-5555-5555-5555-555555555555', '6',
   'Kit Insumos Naturais', 'Adubo orgânico, composto e cinza de madeira para 500m². Sem químicos, 100% natural.', 350, 'kit', 40,
   ARRAY['https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0006-0006-0006-000000000001', '66666666-6666-6666-6666-666666666666', '6',
   'Sistema de Irrigação Gotejo', 'Kit de irrigação por gotejo para 1000m². Inclui timer automático e manual de instalação.', 4500, 'kit completo', 15,
   ARRAY['https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0006-0006-0006-000000000002', '66666666-6666-6666-6666-666666666666', '6',
   'Adubo Biológico Premium', 'Adubo biológico líquido concentrado para todas as culturas. Fórmula desenvolvida em Moçambique.', 850, '5L', 80,
   ARRAY['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0006-0006-0006-000000000003', '66666666-6666-6666-6666-666666666666', '1',
   'Óleo de Palma Virgem', 'Óleo de palma virgem extraído a frio. Produção certificada e rastreável da Zambézia.', 320, 'L', 60,
   ARRAY['https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0007-0007-0007-000000000001', '77777777-7777-7777-7777-777777777777', '6',
   'Kit Sementes Ancestrais — Nampula', 'Colecção de 15 variedades de sementes crioulas de Nampula. Programa de preservação genética.', 540, 'kit', 30,
   ARRAY['https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0007-0007-0007-000000000002', '77777777-7777-7777-7777-777777777777', '2',
   'Feijão Nativo Crioulo', 'Sementes de feijão nativo crioulo. Variedade adaptada ao clima semi-árido do Norte.', 180, 'kg', 50,
   ARRAY['https://images.unsplash.com/photo-1626200419099-391c0792000c?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0007-0007-0007-000000000003', '77777777-7777-7777-7777-777777777777', '6',
   'Mudas de Árvores Nativas', 'Mudas de 5 espécies arbóreas nativas. Programa de reflorestação comunitária da ONG.', 250, 'lote de 10', 100,
   ARRAY['https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0007-0007-0007-000000000004', '77777777-7777-7777-7777-777777777777', '1',
   'Milho Crioulo Resistente', 'Milho crioulo selecionado durante 20 anos pela ONG. Alta resistência à seca do Norte.', 95, 'kg', 80,
   ARRAY['https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80&w=600'], true),
  ('aaaaaaaa-0008-0008-0008-000000000001', '88888888-8888-8888-8888-888888888888', '3',
   'Contribuição — Hortas Comunitárias', 'Financia ferramentas e insumos para 10 famílias em Inhambane. Cada compra apoia directamente.', 1200, 'contribuição', 999,
   ARRAY['https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0008-0008-0008-000000000002', '88888888-8888-8888-8888-888888888888', '3',
   'Kit Horta Familiar Completo', 'Kit para montar horta de 50m². Sementes, adubo orgânico e rede de protecção. Suporte da ONG.', 1500, 'kit', 20,
   ARRAY['https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&q=80&w=600'], false),
  ('aaaaaaaa-0008-0008-0008-000000000003', '88888888-8888-8888-8888-888888888888', '1',
   'Mel Solidário de Inhambane', 'Mel produzido por grupos de mulheres da ONG. Cada frasco apoia directamente 3 famílias.', 350, '250ml', 60,
   ARRAY['https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&q=80&w=600'], false)
on conflict (id) do update set
  name        = excluded.name,
  description = excluded.description,
  price       = excluded.price,
  stock       = excluded.stock,
  images      = excluded.images;


-- ================================================================
-- VERIFICAÇÃO FINAL
-- ================================================================

select
  p.entity_type       as "Tipo",
  p.full_name         as "Nome",
  count(pr.id)        as "Produtos"
from profiles p
left join products pr on pr.producer_id = p.id
where p.id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555',
  '66666666-6666-6666-6666-666666666666',
  '77777777-7777-7777-7777-777777777777',
  '88888888-8888-8888-8888-888888888888'
)
group by p.id, p.entity_type, p.full_name
order by p.entity_type;
