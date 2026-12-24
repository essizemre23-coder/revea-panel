-- Gönderilecek siparişlerin adreslerini 2 dakikada bir getirir (addr fonksiyonu)
select cron.schedule('revea-addr', '*/2 * * * *', $$
  select net.http_post(
    url := 'https://vffyyagufrgewruoxnwl.supabase.co/functions/v1/addr',
    headers := jsonb_build_object('content-type','application/json',
      'x-revea-cron', (select decrypted_secret from vault.decrypted_secrets where name='revea_setup_key')),
    body := '{}'::jsonb, timeout_milliseconds := 120000);
$$);
