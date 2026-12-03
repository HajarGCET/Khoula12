import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkout } from '../supabase/functions/book-checkout/checkout.mjs';

const origin = 'https://example.github.io';
const functionUrl = 'https://example.supabase.co/functions/v1/book-checkout';
const pdf = new File(['%PDF-1.7\nTEST ONLY'], 'TEST-receipt.pdf', { type: 'application/pdf' });

function setup() {
  const objects = new Map();
  const orders = new Map();
  const state = { failUpload: false, failCommit: false, commits: 0 };
  const handler = checkout({
    allowedOrigin: origin,
    supabaseUrl: 'https://example.supabase.co',
    serviceKey: 'test-key',
    fetchBackend: async (url, options) => {
      const { pathname, searchParams } = new URL(url);
      assert.equal(options.headers.Authorization, 'Bearer test-key');
      if (pathname === '/rest/v1/book_orders') {
        const order = orders.get(searchParams.get('order_reference').slice(3));
        return Response.json(order ? [{ request_hash: order.p_order.request_hash }] : []);
      }
      if (pathname.startsWith('/storage/')) {
        if (state.failUpload) return Response.json({ error: 'Upload failed' }, { status: 500 });
        if (objects.has(pathname)) return Response.json({ error: 'Duplicate' }, { status: 409 });
        assert.equal(options.headers['x-upsert'], 'false');
        objects.set(pathname, options.body);
        return Response.json({ Key: pathname });
      }
      assert.equal(pathname, '/rest/v1/rpc/submit_book_order');
      if (state.failCommit) return Response.json({ error: 'Commit failed' }, { status: 500 });
      const body = JSON.parse(options.body);
      const id = body.p_order.order_reference;
      if (orders.has(id)) {
        const same = orders.get(id).p_order.request_hash === body.p_order.request_hash;
        return Response.json(same ? id : {}, { status: same ? 200 : 409 });
      }
      state.commits++;
      orders.set(id, body);
      return Response.json(id);
    },
  });
  const send = (fields, requestOrigin = origin) => handler(new Request(functionUrl, {
    method: 'POST', headers: { Origin: requestOrigin }, body: fields,
  }));
  return { handler, send, objects, orders, state };
}

function form(payment = 'cash', file) {
  const body = new FormData();
  for (const [key, value] of Object.entries({
    requestId: crypto.randomUUID(),
    name: 'TEST ONLY - اختبار الطلب',
    phone: '99500000',
    address: 'TEST ONLY - مسقط',
    payment,
    quantities: JSON.stringify({ walls: 0, knights: 1, bundle: 2 }),
    total_omr: '0.001',
  })) body.set(key, value);
  if (file) body.set('receipt', file);
  return body;
}

test('cash ignores client pricing and records five physical books for OMR 14.000', async () => {
  const { send, objects, orders } = setup();
  const data = form();
  const result = await send(data);
  assert.equal(result.status, 201);
  const { ok, id } = await result.json();
  assert.equal(ok, true);
  const { p_order, p_items } = orders.get(id);
  assert.equal(p_order.total_omr, '14.000');
  assert.equal(p_order.physical_books, 5);
  assert.equal(p_order.receipt_path, null);
  assert.equal(p_order.customer_phone, '+96899500000');
  assert.deepEqual(p_items.map(item => item.unit_price_omr), ['2.000', '6.000']);
  assert.equal(objects.size, 0);
});

test('transfers require an allowed file and save before acknowledgement', async () => {
  const { send, objects, orders } = setup();
  assert.equal((await send(form('transfer'))).status, 400);
  const forged = new File(['invalid signature'], 'TEST.pdf', { type: 'application/pdf' });
  assert.equal((await send(form('transfer', forged))).status, 400);
  const valid = form('transfer', pdf);
  const response = await send(valid);
  assert.equal(response.status, 201);
  const { id } = await response.json();
  assert.match(orders.get(id).p_order.receipt_path, new RegExp('^' + id + '/[a-f0-9]{64}\\.pdf$'));
  assert.equal(objects.size, 1);
});

test('an upload failure creates no order, and a retry creates only one', async () => {
  const { send, orders, objects, state } = setup();
  const data = form('transfer', pdf);
  state.failUpload = true;
  assert.equal((await send(data)).status, 503);
  assert.equal(orders.size, 0);
  state.failUpload = false;
  await Promise.all([send(data), send(data)]).then(results => {
    assert.ok(results.every(result => result.ok));
  });
  assert.equal((await send(data)).status, 200);
  assert.equal(state.commits, 1);
  assert.equal(objects.size, 1);
  data.set('address', 'TEST - changed');
  assert.equal((await send(data)).status, 409);
});

test('a receipt staged before a database failure can be reused on retry', async () => {
  const { send, orders, objects, state } = setup();
  const data = form('transfer', pdf);
  state.failCommit = true;
  const failure = await send(data);
  assert.equal(failure.status, 503);
  assert.equal((await failure.json()).ok, false);
  assert.equal(orders.size, 0);
  assert.equal(objects.size, 1);
  state.failCommit = false;
  assert.equal((await send(data)).status, 201);
  assert.equal(orders.size, 1);
  assert.equal(objects.size, 1);
});

test('rejects invalid quantities, phone, method, receipt size and other origins', async () => {
  const { send, handler, orders } = setup();
  let data = form();
  data.set('quantities', '{"walls":1,"knights":0,"bundle":0.5}');
  assert.equal((await send(data)).status, 400);
  data = form();
  data.set('phone', '12345678');
  assert.equal((await send(data)).status, 400);
  assert.equal((await send(form('other'))).status, 400);
  const large = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'TEST.pdf');
  assert.equal((await send(form('transfer', large))).status, 400);
  const huge = new File([new Uint8Array(11 * 1024 * 1024)], 'TEST.pdf');
  assert.equal((await send(form('transfer', huge))).status, 413);
  assert.equal((await send(form(), 'https://unknown.example')).status, 403);
  const preflight = await handler(new Request(functionUrl, { method: 'OPTIONS', headers: { Origin: origin } }));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(orders.size, 0);
});
