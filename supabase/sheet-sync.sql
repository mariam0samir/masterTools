-- تسجيل كل الطلبات والرسايل في Google Sheet «طلبات ورسايل MASTER TOOLS» تلقائي من Supabase
-- أي طلب أو رسالة بتتسجّل في لوحة التحكم ← Supabase بيبعتها للفورم ← بتنزل سطر في الشيت
-- (بيشتغل حتى لو الطلب اتضاف من لوحة التحكم أو اتنقل من «الرسائل»)
-- شغّليه مرة واحدة: Supabase ← SQL Editor ← الصقي ← Run

create extension if not exists pg_net with schema extensions;

create or replace function public.sheet_send(params jsonb)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://docs.google.com/forms/d/e/1FAIpQLSc8rJfqCRL1PZ3ZWgotHPRvAgdZ8QMCKJHxPg24hOzrEoVZhQ/formResponse',
    body := '{}'::jsonb,
    params := params,
    headers := '{"Content-Type": "application/x-www-form-urlencoded"}'::jsonb
  );
exception when others then
  -- لو الشيت وقع، الطلب نفسه مايتأثرش
  raise warning 'sheet_send failed: %', sqlerrm;
end $$;

create or replace function public.sheet_order_params(o public.orders)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'entry.694585580', 'طلب',
    'entry.1180830977', o.order_number::text,
    'entry.844079011', o.name,
    'entry.1701821873', o.phone,
    'entry.228195324', concat_ws(' — ', o.governorate, o.city, o.address),
    'entry.307550066', coalesce((
      select string_agg(concat(coalesce(i->>'name_ar', i->>'slug'), ' × ', coalesce(i->>'qty', '1'), ' = ', coalesce(i->>'price', '0')), E'\n')
      from jsonb_array_elements(o.items) i), '') || E'\nالشحن: ' || o.shipping::text,
    'entry.960867972', o.total::text || ' ج.م',
    'entry.1412297420', concat_ws(E'\n', nullif(o.notes, ''), 'التاريخ: ' || to_char(o.created_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI'))
  )
$$;

create or replace function public.sheet_on_order() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.sheet_send(public.sheet_order_params(new));
  return new;
end $$;

create or replace function public.sheet_on_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- الطلبات اللي اتحفظت مؤقتًا كرسالة (🛒) بتتسجّل لما تتنقل لـ«الطلبات»، مش هنا
  if new.message like '🛒%' then return new; end if;
  perform public.sheet_send(jsonb_build_object(
    'entry.694585580', 'رسالة',
    'entry.844079011', new.name,
    'entry.1701821873', new.phone,
    'entry.1412297420', new.message || E'\nالتاريخ: ' || to_char(new.created_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI')
  ));
  return new;
end $$;

drop trigger if exists sheet_orders on public.orders;
create trigger sheet_orders after insert on public.orders for each row execute function public.sheet_on_order();
drop trigger if exists sheet_messages on public.messages;
create trigger sheet_messages after insert on public.messages for each row execute function public.sheet_on_message();

-- الدوال دي للسيرفر بس — مش للزوار
revoke all on function public.sheet_send(jsonb) from public, anon, authenticated;
revoke all on function public.sheet_order_params(public.orders) from public, anon, authenticated;

-- ── الطلبات والرسايل القديمة (مرة واحدة) ──
-- اتعمل يوم 15 ديسمبر 2026. لو شغّلتي الملف تاني امسحي الجزء ده عشان مايتكررش
select public.sheet_send(public.sheet_order_params(o)) from public.orders o order by o.created_at;
select public.sheet_send(jsonb_build_object(
  'entry.694585580', 'رسالة', 'entry.844079011', m.name, 'entry.1701821873', m.phone,
  'entry.1412297420', m.message || E'\nالتاريخ: ' || to_char(m.created_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI')))
from public.messages m where m.message not like '🛒%' order by m.created_at;
