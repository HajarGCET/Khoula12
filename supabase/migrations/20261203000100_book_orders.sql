begin;

create type public.book_payment_method as enum ('cash', 'transfer');
create type public.book_payment_status as enum ('بانتظار الدفع', 'بانتظار التحقق', 'تم التحقق', 'مرفوض');
create type public.book_delivery_status as enum ('جديد', 'قيد التجهيز', 'تم التوصيل', 'ملغي');

create table public.book_orders (
  order_reference uuid primary key,
  ordered_at timestamptz not null default now(),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 120),
  customer_phone text not null check (customer_phone ~ '^\+968[279][0-9]{7}$'),
  delivery_address text not null check (char_length(btrim(delivery_address)) between 1 and 1000),
  notes text not null default '' check (char_length(notes) <= 1000),
  physical_books integer not null check (physical_books between 1 and 3996),
  total_omr numeric(10,3) not null check (total_omr > 0),
  payment_method public.book_payment_method not null,
  payment_status public.book_payment_status not null,
  delivery_status public.book_delivery_status not null default 'جديد',
  receipt_path text,
  request_hash text not null check (request_hash ~ '^[0-9a-f]{64}$'),
  check ((payment_method = 'transfer') = (receipt_path is not null))
);

create index book_orders_status_date on public.book_orders (delivery_status, ordered_at desc);

create table public.book_order_items (
  order_reference uuid not null references public.book_orders(order_reference) on delete cascade,
  product_code text not null check (product_code in ('walls', 'knights', 'bundle')),
  product_title text not null,
  quantity integer not null check (quantity between 1 and 999),
  unit_price_omr numeric(10,3) not null check (unit_price_omr > 0),
  line_total_omr numeric(10,3) generated always as (quantity * unit_price_omr) stored,
  primary key (order_reference, product_code)
);

alter table public.book_orders enable row level security;
alter table public.book_order_items enable row level security;
revoke all on public.book_orders, public.book_order_items from public, anon, authenticated;
grant select, insert on public.book_orders, public.book_order_items to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-order-receipts', 'book-order-receipts', false, 10485760,
        array['image/jpeg','image/png','application/pdf']);

-- Keep this bucket inaccessible even if an existing project has broad permissive policies.
create policy book_receipts_deny_client_access on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'book-order-receipts')
  with check (bucket_id <> 'book-order-receipts');

create function public.submit_book_order(p_order jsonb, p_items jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  submitted_id uuid := (p_order->>'order_reference')::uuid;
  submitted_hash text := p_order->>'request_hash';
  current_hash text;
  new_id uuid;
begin
  insert into public.book_orders (
    order_reference, customer_name, customer_phone, delivery_address, notes,
    physical_books, total_omr, payment_method, payment_status, receipt_path, request_hash
  ) values (
    submitted_id, p_order->>'customer_name', p_order->>'customer_phone', p_order->>'delivery_address',
    p_order->>'notes', (p_order->>'physical_books')::integer, (p_order->>'total_omr')::numeric,
    (p_order->>'payment_method')::public.book_payment_method,
    case when p_order->>'payment_method' = 'transfer' then 'بانتظار التحقق'::public.book_payment_status
         else 'بانتظار الدفع'::public.book_payment_status end,
    p_order->>'receipt_path', submitted_hash
  ) on conflict (order_reference) do nothing returning order_reference into new_id;

  if new_id is not null then
    insert into public.book_order_items (order_reference, product_code, product_title, quantity, unit_price_omr)
    select new_id, item.product_code, item.product_title, item.quantity, item.unit_price_omr
    from jsonb_to_recordset(p_items) as item(product_code text, product_title text, quantity integer, unit_price_omr numeric);
    if not found then raise exception 'Order items are required'; end if;
  else
    select request_hash into current_hash from public.book_orders where order_reference = submitted_id;
    if current_hash is distinct from submitted_hash then
      raise exception using errcode = 'PT409', message = 'Order reference already used';
    end if;
  end if;
  return submitted_id;
end;
$$;

revoke all on function public.submit_book_order(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.submit_book_order(jsonb, jsonb) to service_role;

commit;
