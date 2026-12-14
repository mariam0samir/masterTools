-- MASTER TOOLS — Supabase schema. Run once in Supabase → SQL Editor.
-- Visitors can read products/settings, place orders through create_order() and leave restock requests.
-- Only admins (rows in public.admins) can change anything.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_ar text not null, name_en text not null default '',
  desc_ar text not null default '', desc_en text not null default '',
  category text not null default 'fastening',
  price numeric(12,2) not null check (price >= 0),
  old_price numeric(12,2),
  stock int not null default 0,
  badge text not null default '' check (badge in ('', 'new', 'sale')),
  images text[] not null default '{}',
  specs jsonb not null default '[]',
  featured boolean not null default false,
  active boolean not null default true,
  sort int not null default 0,
  sold int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.products add column if not exists sold int not null default 0;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity (start with 1001),
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  name text not null, phone text not null, governorate text not null, city text not null, address text not null, notes text,
  items jsonb not null, subtotal numeric(12,2) not null, shipping numeric(12,2) not null, total numeric(12,2) not null,
  lang text not null default 'ar'
);
alter table public.orders add column if not exists needs_review boolean not null default false;

create table if not exists public.restock_requests (
  id uuid primary key default gen_random_uuid(),
  product_id text not null, phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(name) between 2 and 120),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  message text not null check (length(message) between 2 and 2000),
  is_read boolean not null default false
);

create table if not exists public.settings (key text primary key, value jsonb not null);

create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);

-- ---------- helpers ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Orders are priced on the server: the browser sends only product ids and quantities.
create or replace function public.create_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
-- الطلب لازم يتسجّل دايمًا: لو منتج مش لاقيه أو المخزون خلص، الطلب بيتسجّل برضه
-- وعليه علامة «محتاج مراجعة» في لوحة التحكم، بدل ما يترفض.
declare
  it jsonb; p record; q int; lines jsonb := '[]'; sub numeric := 0; ship numeric; num bigint; recent int; flag boolean := false;
  ph text := regexp_replace(coalesce(payload->>'phone', ''), '\D', '', 'g');
  pr numeric;
begin
  if length(coalesce(payload->>'name', '')) < 2 or length(coalesce(payload->>'address', '')) < 3 or length(ph) < 10 then
    raise exception 'missing fields';
  end if;
  select count(*) into recent from orders where phone = ph and created_at > now() - interval '10 minutes';
  if recent >= 10 then raise exception 'too many orders, try again later'; end if;
  if jsonb_array_length(coalesce(payload->'items', '[]')) = 0 then raise exception 'empty cart'; end if;

  for it in select * from jsonb_array_elements(payload->'items') loop
    q := greatest(1, least(99, coalesce((it->>'qty')::int, 1)));
    select * into p from products where (id::text = it->>'id' or slug = it->>'id' or slug = it->>'slug') limit 1;
    if found then
      if p.stock < q then flag := true; end if;
      lines := lines || jsonb_build_object('id', p.id, 'slug', p.slug, 'name_ar', p.name_ar, 'name_en', p.name_en, 'price', p.price, 'qty', q,
                                           'low_stock', p.stock < q);
      sub := sub + p.price * q;
      update products set stock = greatest(0, stock - q), sold = sold + q where id = p.id;
    else
      -- منتج مش موجود في قاعدة البيانات: بنسجّله بالاسم والسعر اللي جايين من الموقع، وعليه علامة
      flag := true;
      pr := greatest(0, coalesce((it->>'price')::numeric, 0));
      lines := lines || jsonb_build_object('slug', it->>'slug', 'name_ar', coalesce(it->>'name_ar', it->>'id'), 'price', pr, 'qty', q, 'unverified', true);
      sub := sub + pr * q;
    end if;
  end loop;

  select coalesce((value)::text::numeric, 0) into ship from settings where key = 'shipping_fee';
  ship := coalesce(ship, 0);

  insert into orders (name, phone, governorate, city, address, notes, items, subtotal, shipping, total, lang, needs_review)
  values (left(payload->>'name', 120), ph, left(coalesce(payload->>'governorate', ''), 60), left(coalesce(payload->>'city', ''), 80), left(payload->>'address', 300),
          left(payload->>'notes', 500), lines, sub, ship, sub + ship, coalesce(payload->>'lang', 'ar'), flag)
  returning order_number into num;
  return jsonb_build_object('order_number', num, 'total', sub + ship);
end $$;
grant execute on function public.create_order(jsonb) to anon, authenticated;

-- ---------- row level security ----------
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.restock_requests enable row level security;
alter table public.messages enable row level security;
alter table public.settings enable row level security;
alter table public.admins enable row level security;

drop policy if exists "read active products" on public.products;
create policy "read active products" on public.products for select using (active or public.is_admin());
drop policy if exists "admin products" on public.products;
create policy "admin products" on public.products for all using (public.is_admin()) with check (public.is_admin());

-- لو create_order فشل لأي سبب، الموقع بيسجّل الطلب مباشرة في جدول الطلبات (وعليه «راجعيه»)
drop policy if exists "anyone can place order" on public.orders;
create policy "anyone can place order" on public.orders for insert to anon, authenticated
  with check (status = 'new' and needs_review = true);
grant insert on public.orders to anon, authenticated;
drop policy if exists "admin orders" on public.orders;
create policy "admin orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone can ask for restock" on public.restock_requests;
create policy "anyone can ask for restock" on public.restock_requests for insert with check (true);
drop policy if exists "admin restock" on public.restock_requests;
create policy "admin restock" on public.restock_requests for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone can send a message" on public.messages;
create policy "anyone can send a message" on public.messages for insert with check (true);
drop policy if exists "admin messages" on public.messages;
create policy "admin messages" on public.messages for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read settings" on public.settings;
create policy "read settings" on public.settings for select using (true);
drop policy if exists "admin settings" on public.settings;
create policy "admin settings" on public.settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins see themselves" on public.admins;
create policy "admins see themselves" on public.admins for select using (user_id = auth.uid());

-- ---------- storage for product images ----------
insert into storage.buckets (id, name, public) values ('products', 'products', true) on conflict (id) do nothing;
drop policy if exists "public read product images" on storage.objects;
create policy "public read product images" on storage.objects for select using (bucket_id = 'products');
drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images" on storage.objects for insert with check (bucket_id = 'products' and public.is_admin());
drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images" on storage.objects for delete using (bucket_id = 'products' and public.is_admin());

-- ---------- starting content (edit from the admin panel later) ----------
insert into public.settings (key, value) values
  ('announcement', '{"ar":["خصم لفترة محدودة على الطقم الكامل","الدفع عند الاستلام","اطلب على واتساب في أي وقت"],"en":["Limited-time discount on the complete kit","Cash on delivery","Order on WhatsApp anytime"]}'),
  ('offer', '{"active":true,"title_ar":"عرض الشتاء","title_en":"Winter offer","text_ar":"خصم على الطقم الكامل لحد نهاية الشهر.","text_en":"A discount on the complete kit until the end of the month.","ends_at":null,"product_slug":"complete-kit-case"}'),
  ('effects', '{"snow":"off","sale_rain":false}'),
  ('shipping_fee', '75')
on conflict (key) do nothing;

insert into public.products (slug, sort, featured, category, badge, stock, name_ar, name_en, desc_ar, desc_en, price, old_price, images, specs) values
 ('fastening-tool-yellow', 2, true, 'fastening', 'new', 25, 'مسدس تثبيت قلب معدن — أصفر', 'Metal-Core Fastening Tool — Yellow',
  'مسدس قلبه معدن، بييجي في شنطة ومعاه طقم إصلاح ونظارة أمان وفرشاة وزجاجة زيت و10 مسامير.',
  'A fastening tool with a metal core. Comes in a case with a repair kit, safety glasses, a brush, an oil bottle and 10 nails.',
  500, null, '{/img/yellow-1200.webp,/img/kit-black-cut.webp,/img/flatlay-cut.webp}',
  '[{"k_ar":"الخامة","k_en":"Material","v_ar":"قلب معدن","v_en":"Metal core"},{"k_ar":"محتويات العلبة","k_en":"In the box","v_ar":"المسدس، الشنطة، طقم إصلاح، نظارة أمان، فرشاة، زجاجة زيت، 10 مسامير","v_en":"Tool, case, repair kit, safety glasses, brush, oil bottle, 10 nails"},{"k_ar":"اللون","k_en":"Colour","v_ar":"أصفر / أسود","v_en":"Yellow / black"},{"k_ar":"بلد الصنع","k_en":"Made in","v_ar":"الصين","v_en":"China"}]'),
 ('fastening-tool-orange', 3, true, 'fastening', 'new', 18, 'مسدس تثبيت اقتصادي قلب معدن — برتقالي', 'Economy Metal-Core Fastening Tool — Orange',
  'مسدس اقتصادي قلبه معدن، ومعاه طقم إصلاح بس.', 'An economy fastening tool with a metal core. Comes with a repair kit only.',
  350, null, '{/img/orange-1200.webp,/img/parts2-cut.webp}',
  '[{"k_ar":"الخامة","k_en":"Material","v_ar":"قلب معدن","v_en":"Metal core"},{"k_ar":"محتويات العلبة","k_en":"In the box","v_ar":"المسدس، طقم إصلاح","v_en":"Tool, repair kit"},{"k_ar":"اللون","k_en":"Colour","v_ar":"برتقالي / أسود","v_en":"Orange / black"},{"k_ar":"بلد الصنع","k_en":"Made in","v_ar":"الصين","v_en":"China"}]'),
 ('fastening-tool-red', 1, true, 'fastening', 'new', 15, 'مسدس تثبيت معدني — أحمر', 'Metal Fastening Tool — Red',
  'مسدس معدن من الداخل والخارج، وده الأقوى في مجموعة ماستر تولز. بييجي في شنطة ومعاه طقم إصلاح ونظارة أمان وفرشاة وزجاجة زيت و10 مسامير.', 'Metal inside and out — the strongest tool in the MASTER TOOLS range. Comes in a case with a repair kit, safety glasses, a brush, an oil bottle and 10 nails.',
  700, null, '{/img/red-1200.webp,/img/kit-red-cut.webp,/img/case-red-cut.webp}',
  '[{"k_ar":"الخامة","k_en":"Material","v_ar":"معدن من الداخل والخارج","v_en":"Metal inside and out"},{"k_ar":"محتويات العلبة","k_en":"In the box","v_ar":"المسدس، الشنطة، طقم إصلاح، نظارة أمان، فرشاة، زجاجة زيت، 10 مسامير","v_en":"Tool, case, repair kit, safety glasses, brush, oil bottle, 10 nails"},{"k_ar":"اللون","k_en":"Colour","v_ar":"أحمر / معدني","v_en":"Red / metal"},{"k_ar":"بلد الصنع","k_en":"Made in","v_ar":"الصين","v_en":"China"}]'),
 ('complete-kit-case', 4, true, 'kits', 'sale', 10, 'الطقم الكامل في شنطة', 'Complete kit in case',
  'كل اللي تحتاجه في شنطة واحدة: المسدس ونظارة الأمان والإكسسوارات وقطع الغيار.',
  'Everything in one case: the tool, safety glasses, accessories and spare parts.',
  1650, 1950, '{/img/kit-red-cut.webp,/img/case-red-cut.webp}',
  '[{"k_ar":"الشنطة","k_en":"Case","v_ar":"شنطة بلاستيك صلبة بمقبض","v_en":"Hard plastic case with handle"}]'),
 -- الأسعار والمخزون اللي جاية أمثلة — عدّليها من لوحة التحكم
 ('yellow-kit-black-case', 5, true, 'kits', 'new', 12, 'طقم المسدس الأصفر في شنطة', 'Yellow Tool Kit in Case',
  'المسدس الأصفر مع نظارة الأمان و10 مسامير والفرشاة والزيت وقطع الغيار، في شنطة سودا.', 'The yellow tool with safety glasses, 10 nails, brush, oil and spare parts, in a black case.',
  1550, null, '{/img/kit-black-cut.webp,/img/flatlay-cut.webp}', '[]'),
 ('safety-glasses', 6, false, 'safety', '', 40, 'نظارة أمان', 'Safety Glasses', 'نظارة أمان بعدسة شفافة وإطار أزرق.', 'Safety glasses with a clear lens and a blue frame.', 150, null, '{/img/glasses-cut.webp}', '[]'),
 ('spare-parts-pack', 7, false, 'accessories', '', 40, 'طقم إصلاح — كيس قطع غيار', 'Repair Kit — Spare Parts Bag', 'كيس فيه قطع الغيار بس، زي ما في الصورة. المسدس والإكسسوارات مش معاه.', 'A bag of spare parts only, as shown. The tool and accessories are not included.', 90, null, '{/img/parts2-cut.webp}', '[]'),
 ('cleaning-brush', 8, false, 'accessories', '', 40, 'فرشاة تنظيف', 'Cleaning Brush', 'فرشاة بسلك معدني لتنظيف المسدس.', 'A wire-handled brush for cleaning the tool.', 60, null, '{/img/brush-cut.webp}', '[]'),
 ('oil-bottle', 9, false, 'accessories', '', 40, 'زجاجة زيت', 'Oil Bottle', 'زجاجة بلاستيك ببزبوز، زي اللي جوه الطقم.', 'A plastic bottle with a nozzle, like the one in the kit.', 40, null, '{/img/bottle-cut.webp}', '[]')
on conflict (slug) do nothing;

-- ---------- make yourself admin (after creating the user in Authentication → Users) ----------
-- insert into public.admins (user_id) select id from auth.users where email = 'YOUR-EMAIL@example.com';
