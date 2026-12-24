-- Günlük raporlar (docs/reports/*) yalnızca panel sahibine açıktır; diğer kurallara ek kısıtlamadır.
create policy docs_reports_owner on public.docs as restrictive for all to authenticated
  using ((collection <> 'reports' and path not like 'reports/%') or (select public.my_role()) = 'owner')
  with check ((collection <> 'reports' and path not like 'reports/%') or (select public.my_role()) = 'owner');

-- Yeni raporu 5 dakika içinde Emre'nin telefonuna bildirir (bilgisayar kapalıyken de çalışır)
select cron.schedule('revea-report-push', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://vffyyagufrgewruoxnwl.supabase.co/functions/v1/report-push',
    headers := jsonb_build_object('content-type','application/json',
      'x-revea-cron', (select decrypted_secret from vault.decrypted_secrets where name='revea_setup_key')),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
$job$);
