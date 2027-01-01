-- repair: redefine push-trigger functions with encoding-proof unicode literals
-- safe to re-run: create-or-replace only, no data touched
begin;

create or replace function public.notify_admins_new_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
begin
  for t in select token from public.push_tokens where order_alerts loop
    perform public.send_push(
      t.token,
      U&'\0637\0644\0628 \062c\062f\064a\062f #' || NEW.id,
      coalesce(NEW.customer ->> 'name',U&'\0632\0628\0648\0646') || U&' \2014 ' || NEW.amount || ' ' || NEW.currency,
      jsonb_build_object('kind','new_order','order', NEW.id)
    );
  end loop;
  return NEW;
end;
$$;

create or replace function public.notify_buyer_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  v_text text;
begin
  if NEW.status = OLD.status or NEW.user_id is null then
    return NEW;
  end if;
  v_text := case NEW.status
    when 'confirmed' then U&'\062a\0645 \062a\0623\0643\064a\062f \0637\0644\0628\0643 \0648\062c\0627\0631\064d \062a\062c\0647\064a\0632\0647'
    when 'preparing' then U&'\0637\0644\0628\0643 \0642\064a\062f \0627\0644\062a\062c\0647\064a\0632 \0627\0644\0622\0646'
    when 'shipped' then U&'\0637\0644\0628\0643 \0623\0635\0628\062d \0645\0639 \0634\0631\0643\0629 \0627\0644\062a\0648\0635\064a\0644'
    when 'out_for_delivery' then U&'\0637\0644\0628\0643 \0641\064a \0627\0644\0637\0631\064a\0642 \0625\0644\064a\0643'
    when 'delivered' then U&'\062a\0645 \062a\0633\0644\064a\0645 \0637\0644\0628\0643 \2014 \0634\0643\0631\0627\064b \0644\062a\0633\0648\0642\0643 \0645\0639\0646\0627'
    when 'done' then U&'\0627\0643\062a\0645\0644 \0637\0644\0628\0643 \2014 \0634\0643\0631\0627\064b \0644\062a\0633\0648\0642\0643 \0645\0639\0646\0627'
    when 'cancelled' then U&'\062a\0645 \0625\0644\063a\0627\0621 \0637\0644\0628\0643 \2014 \062a\0648\0627\0635\0644 \0645\0639\0646\0627 \0644\0644\062a\0641\0627\0635\064a\0644'
    when 'returned' then U&'\062a\0645 \0625\0631\062c\0627\0639 \0637\0644\0628\0643 \2014 \062a\0648\0627\0635\0644 \0645\0639\0646\0627 \0644\0644\062a\0641\0627\0635\064a\0644'
    else U&'\062a\062d\062f\064a\062b \062c\062f\064a\062f \0639\0644\0649 \0637\0644\0628\0643'
  end;
  for t in select token from public.push_tokens where user_id = NEW.user_id loop
    perform public.send_push(t.token, U&'\0637\0644\0628\0643 #' || NEW.id, v_text, jsonb_build_object('kind','order_status','order', NEW.id));
  end loop;
  return NEW;
end;
$$;

create or replace function public.notify_product_watchers()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  a record;
  t record;
begin
  -- restock: was empty/tracked, now positive
  if coalesce(OLD.stock, 0) = 0 and coalesce(NEW.stock, 0) > 0 then
    for a in select user_id from public.product_alerts where product_id = NEW.id and kind = 'restock' loop
      for t in select token from public.push_tokens where user_id = a.user_id loop
        perform public.send_push(t.token, U&'\062a\0648\0641\0631 \0645\062c\062f\062f\0627\064b', NEW.name || U&' \2014 \0627\0637\0644\0628\0647 \0627\0644\0622\0646 \0642\0628\0644 \0646\0641\0627\062f\0647', jsonb_build_object('kind','restock','product', NEW.id));
      end loop;
    end loop;
    delete from public.product_alerts where product_id = NEW.id and kind = 'restock';
  end if;
  -- price drop
  if NEW.price < OLD.price then
    for a in select user_id from public.product_alerts where product_id = NEW.id and kind = 'price' loop
      for t in select token from public.push_tokens where user_id = a.user_id loop
        perform public.send_push(t.token, U&'\0646\0632\0644 \0627\0644\0633\0639\0631', NEW.name || U&' \2014 \0627\0644\0622\0646 \0628\0640 ' || NEW.price || U&' \062f.\0639', jsonb_build_object('kind','price_drop','product', NEW.id));
      end loop;
    end loop;
    delete from public.product_alerts where product_id = NEW.id and kind = 'price';
  end if;
  return NEW;
end;
$$;

create or replace function public.remind_abandoned_carts()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
  t record;
begin
  for c in
    select user_id, items from public.carts
    where updated_at < now() - interval '3 hours'
      and updated_at > now() - interval '48 hours'
      and (notified_at is null or notified_at < updated_at)
      and not exists (
        select 1 from public.orders o
        where o.user_id = carts.user_id and o.created_at > carts.updated_at
      )
    limit 200
  loop
    for t in select token from public.push_tokens where user_id = c.user_id loop
      perform public.send_push(t.token, U&'\0633\0644\062a\0643 \062a\0646\062a\0638\0631\0643', U&'\062a\0631\0643\062a \0645\0646\062a\062c\0627\062a \0641\064a \0633\0644\062a\0643 \2014 \0623\0643\0645\0644 \0637\0644\0628\0643 \0642\0628\0644 \0646\0641\0627\062f \0627\0644\0643\0645\064a\0629', jsonb_build_object('kind','cart_reminder'));
    end loop;
    update public.carts set notified_at = now() where user_id = c.user_id;
  end loop;
end;
$$;

commit;
