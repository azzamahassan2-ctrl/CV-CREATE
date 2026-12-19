-- CV CREATE — إعداد كامل في ملف واحد: الصقه كاملاً في Supabase SQL Editor وشغّله مرة واحدة.

-- CV CREATE — المخطط وسياسات RLS
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text default '',
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'سيرة ذاتية جديدة',
  template text not null default 'professional',
  color text not null default '#2563EB',
  section_order jsonb not null default '["summary","experience","education","skills","languages","certifications","projects"]'::jsonb,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.ats_checks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  score int not null check (score between 0 and 100),
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.templates (
  slug text primary key,
  name text not null,
  "desc" text default '',
  active boolean not null default true,
  sort_order int not null default 0
);
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '""'::jsonb
);
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null default 'free',
  status text not null default 'inactive',
  created_at timestamptz not null default now()
);
create table if not exists public.event_logs (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  detail text default '',
  created_at timestamptz not null default now()
);

-- إنشاء ملف شخصي تلقائياً عند التسجيل
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- منع ترقية المستخدم نفسه إلى admin
create or replace function public.protect_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin') then
    raise exception 'لا يمكن تغيير الصلاحية إلا بواسطة مشرف';
  end if;
  return new;
end $$;
drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role before update on public.profiles
  for each row execute function public.protect_role();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.ats_checks enable row level security;
alter table public.templates enable row level security;
alter table public.site_settings enable row level security;
alter table public.subscriptions enable row level security;
alter table public.event_logs enable row level security;

-- profiles: المستخدم يرى/يعدل ملفه، والمشرف يرى الكل
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert with check (id = auth.uid());

-- resumes: المالك فقط، والمشرف للكل
drop policy if exists resumes_all on public.resumes;
create policy resumes_all on public.resumes for all
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

-- ats_checks: إدخال للجميع (زائر/مستخدم)، قراءة للمالك والمشرف
drop policy if exists ats_insert on public.ats_checks;
create policy ats_insert on public.ats_checks for insert with check (owner_id is null or owner_id = auth.uid());
drop policy if exists ats_select on public.ats_checks;
create policy ats_select on public.ats_checks for select using (owner_id = auth.uid() or public.is_admin());

-- templates: قراءة عامة للمفعّلة، إدارة للمشرف
drop policy if exists templates_select on public.templates;
create policy templates_select on public.templates for select using (active or public.is_admin());
drop policy if exists templates_write on public.templates;
create policy templates_write on public.templates for all using (public.is_admin()) with check (public.is_admin());

-- site_settings: قراءة عامة، كتابة للمشرف
drop policy if exists settings_select on public.site_settings;
create policy settings_select on public.site_settings for select using (true);
drop policy if exists settings_write on public.site_settings;
create policy settings_write on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- subscriptions: المالك والمشرف قراءة، الكتابة للمشرف فقط (لا دفع مربوط بعد)
drop policy if exists subs_select on public.subscriptions;
create policy subs_select on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists subs_write on public.subscriptions;
create policy subs_write on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());

-- event_logs: إدخال عام محدود، قراءة للمشرف
drop policy if exists logs_insert on public.event_logs;
create policy logs_insert on public.event_logs for insert with check (true);
drop policy if exists logs_select on public.event_logs;
create policy logs_select on public.event_logs for select using (public.is_admin());

-- CV CREATE — القوالب الاثنان والأربعون والإعدادات الأولية
insert into public.templates (slug, name, "desc", active, sort_order) values
  ('professional','Professional','تنسيق مهني كلاسيكي يناسب معظم الوظائف',true,1),
  ('modern','Modern','تصميم عصري بأقسام مظللة وشريط علوي',true,2),
  ('minimal','Minimal','بساطة ومساحات بيضاء وتركيز على المحتوى',true,3),
  ('executive','Executive','حضور قيادي بترويسة ملوّنة بارزة',true,4),
  ('creative','Creative','لمسة إبداعية للمجالات الفنية والتسويقية',true,5),
  ('ats','ATS Friendly','نصي بسيط مصمم لاجتياز أنظمة الفرز',true,6),
  ('elegant','Elegant','طابع أنيق بخط كلاسيكي وخطوط رفيعة مزدوجة',true,7),
  ('bold','Bold','حضور جريء بعناوين كبيرة وأشرطة ملوّنة قوية',true,8),
  ('compact','Compact','مدمج واقتصادي في المساحة لصفحة واحدة مركّزة',true,9),
  ('academic','Academic','تنسيق أكاديمي رسمي مناسب للجامعات والبحث',true,10),
  ('tech','Tech','طابع تقني داكن بلمسات برمجية ومهارات بارزة',true,11),
  ('two-column','Two Column','تخطيط عمودين يوازن بين الخبرة والمهارات',true,12),
  ('horizon','Horizon','ترويسة مائلة متدرجة الألوان بحضور عصري واثق',true,13),
  ('sidebar-pro','Sidebar Pro','شريط جانبي ملوّن للبيانات ومحتوى رئيسي واسع',true,14),
  ('timeline','Timeline','خط زمني بنقاط يبرز تسلسل خبراتك وإنجازاتك',true,15),
  ('cards','Cards','كل قسم في بطاقة مستقلة بظل خفيف وحواف دائرية',true,16),
  ('mono','Mono','خط أحادي المسافة وطابع آلة كاتبة بسيط وصريح',true,17),
  ('gradient','Gradient','ترويسة بتدرج لوني غني وعناوين متدرجة',true,18),
  ('outline','Outline','اسم ضخم مفرّغ الحروف ومساحات بيضاء جريئة',true,19),
  ('numbered','Numbered','أقسام مرقّمة بأرقام كبيرة كفصول كتاب',true,20),
  ('split','Split Header','ترويسة منقسمة: الاسم يميناً وبيانات التواصل يساراً',true,21),
  ('ribbon','Ribbon','عناوين أقسام على هيئة أشرطة مطوية ملونة',true,22),
  ('customer-care','Customer Care','طابع ودود دائري مناسب لخدمة العملاء والدعم',true,23),
  ('dark','Dark','ورقة داكنة بالكامل بنص فاتح ولمسات لونية',true,24),
  ('sports','Sports','عناوين مائلة وخطوط سرعة لطاقة رياضية وحماس',true,25),
  ('infographic','Infographic','مهارات وبيانات في مربعات بصرية سريعة القراءة',true,26),
  ('project','Project','أشرطة تقدم ومهام منجزة بروح إدارة المشاريع',true,27),
  ('startup','Startup','ألوان مرحة ووسوم دائرية بروح الشركات الناشئة',true,28),
  ('healthcare','Healthcare','نظيف وموثوق بلمسة طبية للمجالات الصحية',true,29),
  ('engineering','Engineering','خلفية مخططات هندسية وخطوط قياس دقيقة',true,30),
  ('finance','Finance','دفتر حسابات بخطوط مسطرة وأرقام بارزة',true,31),
  ('legal','Legal','رسمية قانونية بخطوط ثقيلة وحروف صغيرة كبيرة',true,32),
  ('marketing','Marketing','عنوان تسويقي صارخ وتمييز بقلم التحديد',true,33),
  ('studio','Studio','اسم عملاق وتكوين غير متماثل لاستوديوهات التصميم',true,34),
  ('data','Data','نقاط شبكية ووسوم بيانات للمحللين وعلماء البيانات',true,35),
  ('people','People','بطاقات دافئة دائرية للموارد البشرية والعلاقات',true,36),
  ('sales','Sales','وسم سعر للمنصب وأسهم نمو لرجال المبيعات',true,37),
  ('hospitality','Hospitality','زخارف راقية وطابع ضيافة وفنادق فاخر',true,38),
  ('education','Education','سبورة وخطوط دفتر للمعلمين والأكاديميين',true,39),
  ('logistics','Logistics','أشرطة تحذير وصناديق شحن للوجستيات والمخازن',true,40),
  ('journalism','Journalism','ترويسة صحيفة وأعمدة خبرية للصحافة والإعلام',true,41),
  ('real-estate','Real Estate','سقف منزل وبطاقات عقارية لوكلاء العقارات',true,42)
on conflict (slug) do update set name=excluded.name, "desc"=excluded."desc", sort_order=excluded.sort_order;

insert into public.site_settings (key, value) values
  ('about','"منصة لإنشاء السير الذاتية الاحترافية وتحريرها وفحص توافقها مع أنظمة تتبع المتقدمين ATS وتصديرها بصيغة PDF."'::jsonb),
  ('social','{}'::jsonb)
on conflict (key) do nothing;

select count(*) as templates_count from public.templates;

-- صلاحيات الوصول للجداول (RLS تحمي الصفوف بعدها)
grant select on public.templates to anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.resumes to authenticated;
grant select, insert, update, delete on public.ats_checks to authenticated;
grant insert on public.ats_checks to anon;
grant select, insert, update, delete on public.templates to authenticated;
grant select, insert, update, delete on public.site_settings to authenticated;
grant select, insert, update, delete on public.subscriptions to authenticated;
grant select, insert on public.event_logs to anon, authenticated;
grant update, delete on public.event_logs to authenticated;
select count(*) as templates_count from public.templates;
