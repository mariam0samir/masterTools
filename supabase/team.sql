-- «فريق لوحة التحكم»: إضافة وشيل أشخاص يقدروا يدخلوا لوحة التحكم — من جوه اللوحة نفسها
-- شغّليه مرة واحدة: Supabase ← SQL Editor ← الصقي ← Run
-- كل الدوال دي بتشتغل للأدمن بس (is_admin)، والزوار مايقدروش يستخدموها.

create extension if not exists pgcrypto with schema extensions;

alter table public.admins add column if not exists added_at timestamptz default now();

-- قايمة الفريق
create or replace function public.team_list()
returns table (user_id uuid, email text, added_at timestamptz, last_sign_in_at timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'مش مسموح'; end if;
  return query
    select a.user_id, u.email::text, a.added_at, u.last_sign_in_at
    from public.admins a join auth.users u on u.id = a.user_id
    order by a.added_at nulls first;
end $$;

-- إضافة شخص: لو عنده حساب قبل كده بيتضاف على طول، ولو جديد بيتعمله حساب بالإيميل وكلمة السر دي
create or replace function public.team_add(p_email text, p_password text)
returns text
language plpgsql security definer set search_path = public, auth, extensions as $$
declare uid uuid; em text := lower(trim(p_email));
begin
  if not public.is_admin() then raise exception 'مش مسموح'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'الإيميل مش مظبوط'; end if;
  select id into uid from auth.users where lower(email) = em limit 1;
  if uid is null then
    if coalesce(length(p_password), 0) < 8 then raise exception 'كلمة السر لازم تبقى 8 حروف أو أرقام على الأقل'; end if;
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em,
      crypt(p_password, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true),
      'email', now(), now(), now());
    insert into public.admins (user_id) values (uid) on conflict do nothing;
    return 'created';
  end if;
  update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = uid;
  insert into public.admins (user_id) values (uid) on conflict do nothing;
  return 'added';
end $$;

-- شيل شخص من الفريق (حسابه بيفضل موجود بس مايقدرش يدخل اللوحة)
create or replace function public.team_remove(p_user uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'مش مسموح'; end if;
  if p_user = auth.uid() then raise exception 'مينفعش تشيلي نفسك'; end if;
  if (select count(*) from public.admins) <= 1 then raise exception 'لازم يفضل أدمن واحد على الأقل'; end if;
  delete from public.admins where user_id = p_user;
end $$;

revoke all on function public.team_list() from public, anon;
revoke all on function public.team_add(text, text) from public, anon;
revoke all on function public.team_remove(uuid) from public, anon;
grant execute on function public.team_list() to authenticated;
grant execute on function public.team_add(text, text) to authenticated;
grant execute on function public.team_remove(uuid) to authenticated;
