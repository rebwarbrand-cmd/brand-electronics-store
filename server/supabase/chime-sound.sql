-- Brand Electronic — the app's own notification voice.
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- send_push is the single rail every notification rides (order alerts, status changes,
-- restock/price pings, cart reminders, manual broadcasts), so swapping the sound here
-- re-voices the whole app at once. The wav ships inside the app bundle via the
-- expo-notifications config plugin; iOS matches the payload name to the bundle file.

begin;

create or replace function public.send_push(p_token text, p_title text, p_body text, p_data jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := jsonb_build_object('to', p_token, 'title', p_title, 'body', p_body, 'sound', 'brand-chime.wav', 'data', p_data),
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
end;
$$;
revoke all on function public.send_push(text, text, text, jsonb) from public, anon, authenticated;

commit;
