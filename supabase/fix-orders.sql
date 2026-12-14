-- تصليح: الطلب يتسجّل في لوحة التحكم دايمًا (شغّليه مرة واحدة في SQL Editor)
alter table public.orders add column if not exists needs_review boolean not null default false;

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

-- لو create_order فشل لأي سبب، الموقع بيسجّل الطلب مباشرة في جدول الطلبات (وعليه «راجعيه»)
drop policy if exists "anyone can place order" on public.orders;
create policy "anyone can place order" on public.orders for insert to anon, authenticated
  with check (status = 'new' and needs_review = true);
grant insert on public.orders to anon, authenticated;
