-- Canlıya uygulandı (22.12.2026). Satışta stok 0'da durmaz, eksiye düşer. sync / amazon-sync / shopify-sync satışta
-- sold'u artırıp stock = max(0, eski - adet) yazar; bu kural 0 sınırını tek yerden kaldırır.
create or replace function public.docs_negative_stock() returns trigger
language plpgsql set search_path to 'public' as $$
declare q int; o int; s int;
begin
  if new.path like 'products/%' and tg_op='UPDATE' then
    q := coalesce((new.data->>'sold')::int,0) - coalesce((old.data->>'sold')::int,0);
    o := coalesce((old.data->>'stock')::int,0);
    if q > 0 and (new.data->>'stock')::int = greatest(0, o - q) then
      new.data := jsonb_set(new.data,'{stock}',to_jsonb(o - q));
    end if;
  elsif new.path like 'log/%' and new.data->>'source' in ('etsy','amazon','craksi') and coalesce((new.data->>'delta')::int,0) < 0
        and (new.data->>'after')::int = 0 then
    select (data->>'stock')::int into s from public.docs where path = 'products/'||(new.data->>'sku');
    if s < 0 then new.data := jsonb_set(new.data,'{after}',to_jsonb(s)); end if;
  end if;
  return new;
end $$;
revoke execute on function public.docs_negative_stock() from public, anon, authenticated;
drop trigger if exists docs_negative_stock on public.docs;
create trigger docs_negative_stock before insert or update on public.docs for each row execute function public.docs_negative_stock();
