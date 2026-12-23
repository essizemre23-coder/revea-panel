-- Siparişte iki takip numarası varsa (ilk numara + yerel kargonun güncel numarası: tracking[].last) geçerli durumu seçer.
-- Yeni numaranın durumu "teslim edildi" ise ya da gerçek ve en az ilk numara kadar yeni bir hareketse o kazanır.
create or replace function public.docs_track_merge() returns trigger language plpgsql set search_path to 'public' as $f$
declare t jsonb; l jsonb; out jsonb := '[]'::jsonb;
begin
  if new.path like 'orders/%' and jsonb_typeof(new.data->'tracking') = 'array' and new.data->'tracking' @? '$[*].last.status' then
    for t in select value from jsonb_array_elements(new.data->'tracking') loop
      l := t->'last';
      if t->>'status' is distinct from 'Teslim edildi' and l->>'status' is not null and (
           l->>'status' = 'Teslim edildi'
           or (l->>'status' not in ('Bilgi bekleniyor','Kargo bilgisi alındı') and coalesce((l->>'ts')::numeric,0) >= coalesce((t->>'status_ts')::numeric,0))) then
        t := t || jsonb_build_object('status', l->'status', 'status_detail', coalesce(l->'detail','""'::jsonb), 'status_ts', coalesce(l->'ts','0'::jsonb));
      end if;
      out := out || jsonb_build_array(t);
    end loop;
    new.data := jsonb_set(new.data, '{tracking}', out);
  end if;
  return new;
end $f$;
drop trigger if exists docs_track_merge on public.docs;
create trigger docs_track_merge before insert or update on public.docs for each row execute function public.docs_track_merge();
