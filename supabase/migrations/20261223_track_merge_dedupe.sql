-- Güncel numara pazaryerine de girilince aynı paket iki kez görünmesin: başka kaydın last.code'u olan satır atılır.
create or replace function public.docs_track_merge() returns trigger language plpgsql set search_path to 'public' as $f$
declare t jsonb; l jsonb; out jsonb := '[]'::jsonb; nw text[];
begin
  if new.path like 'orders/%' and jsonb_typeof(new.data->'tracking') = 'array' and new.data->'tracking' @? '$[*].last.code' then
    select array_agg(x->'last'->>'code') into nw from jsonb_array_elements(new.data->'tracking') x
      where x->'last'->>'code' is not null and x->'last'->>'code' <> coalesce(x->>'track_code', x->>'code');
    for t in select value from jsonb_array_elements(new.data->'tracking') loop
      l := t->'last';
      if l is null and nw is not null and upper(replace(t->>'code',' ','')) = any(nw) then continue; end if;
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
