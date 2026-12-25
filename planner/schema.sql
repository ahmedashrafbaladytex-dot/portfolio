-- مخطط التطريز: شغّل الملف ده مرة واحدة في Supabase > SQL Editor، وبعده seed.sql
-- القيم الناقصة (TBD) بتتساب NULL، والمخطط بيستبعد أي صنف أو ماكينة بياناتها ناقصة ويقول السبب.

create table if not exists machines (
  machine_id         text primary key,
  heads              integer check (heads > 0),
  head_spacing_cm    numeric check (head_spacing_cm > 0),
  max_width_cm       numeric check (max_width_cm > 0),
  max_height_cm      numeric check (max_height_cm > 0),
  shift_start        time not null default '08:00',
  shift_minutes      integer check (shift_minutes between 1 and 1440),   -- صافي من غير الراحات
  changeover_minutes integer check (changeover_minutes >= 0),            -- تغيير لون الخيط
  active             boolean not null default true,
  is_sample          boolean not null default false
);

create table if not exists skus (
  sku_code             text primary key,
  brand                text,
  category             text,
  color_code           text,
  motif_w_cm           numeric check (motif_w_cm > 0),
  motif_h_cm           numeric check (motif_h_cm > 0),
  stitch_min_per_batch numeric check (stitch_min_per_batch > 0),         -- دقايق التشغيلة الواحدة على الماكينة
  lace_sku             text,
  box_size             text,
  is_sample            boolean not null default false
);

create table if not exists orders (
  order_code        text primary key,
  customer          text,
  sku_code          text not null references skus(sku_code),
  quantity          integer not null check (quantity > 0),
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
create index if not exists orders_status_due on orders (status, due_date);

-- مفيش أي policy: الوصول من سيرفر المخطط بس (service key)، والمفتاح العام مش هيشوف حاجة.
alter table machines enable row level security;
alter table skus     enable row level security;
alter table orders   enable row level security;
