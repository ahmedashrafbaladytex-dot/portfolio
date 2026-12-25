-- مخطط التطريز: شغّل الملف ده مرة واحدة في Supabase > SQL Editor، وبعده seed.sql
-- القيم الناقصة (TBD) بتتساب NULL، والمخطط بيستبعد أي صنف أو ماكينة بياناتها ناقصة ويقول السبب.

create table if not exists machines (
  machine_id         text primary key,
  heads              integer check (heads > 0),
  head_spacing_cm    numeric check (head_spacing_cm > 0),
  max_width_cm       numeric check (max_width_cm > 0),
  max_height_cm      numeric check (max_height_cm > 0),
  shift_start        time not null default '08:00',
  shift_minutes      integer check (shift_minutes between 1 and 1440),   -- دقايق الشغل في اليوم لكل الورديات
  changeover_minutes integer check (changeover_minutes >= 0),            -- تغيير أول عمود إبر، والماكينة واقفة
  stitches_per_min   numeric check (stitches_per_min > 0),               -- لتقدير الوقت من عدد الغرز
  loading_minutes    numeric check (loading_minutes >= 0),               -- فك القطع وتركيب الجديدة مع كل تشغيلة
  active             boolean not null default true,
  is_sample          boolean not null default false
);

alter table machines add column if not exists loading_minutes numeric check (loading_minutes >= 0);
alter table machines add column if not exists stitches_per_min numeric check (stitches_per_min > 0);

create table if not exists skus (          -- موديلات الأطقم
  sku_code   text primary key,
  brand      text,
  category   text,
  contents   text,
  color_code text,                         -- اللون الأساسي، ولون الطلب بيغلبه
  pieces     jsonb,                        -- قطع الطقم المطرزة. null = لسه مش متسجلة، [] = من غير تطريز
  lace_sku   text,
  box_size   text,
  is_sample  boolean not null default false
);
-- لو شغّلت النسخة الأولى من الملف قبل كده:
alter table skus add column if not exists contents text;
alter table skus add column if not exists pieces jsonb;

create table if not exists orders (
  order_code        text primary key,
  customer          text,
  sku_code          text not null references skus(sku_code),
  color_code        text,
  quantity          integer not null check (quantity > 0),               -- عدد الأطقم
  quantity_done     integer not null default 0 check (quantity_done >= 0),
  due_date          date not null,
  priority          text not null default 'normal' check (priority in ('normal', 'urgent')),
  material_ready    boolean not null default false,
  status            text not null default 'open' check (status in ('open', 'done', 'cancelled')),
  pinned_machine_id text references machines(machine_id),
  pinned_seq        integer check (pinned_seq > 0),                      -- ترتيبه في أول الماكينة المتثبت عليها
  notes             text,
  is_sample         boolean not null default false,
  created_at        timestamptz not null default now()
);
alter table orders add column if not exists color_code text;
create index if not exists orders_status_due on orders (status, due_date);

-- مفيش أي policy: الوصول من سيرفر المخطط بس (service key)، والمفتاح العام مش هيشوف حاجة.
alter table machines enable row level security;
alter table skus     enable row level security;
alter table orders   enable row level security;
