const products = {
  walls: { title: 'سقوط الجدران السيبرانية', baisa: 4500, books: 1 },
  knights: { title: 'فرسان الفضاء الرقمي', baisa: 2000, books: 1 },
  bundle: { title: 'عرض الكتابين معًا', baisa: 6000, books: 2 },
};
const maxReceipt = 10 * 1024 * 1024;
const maxBody = maxReceipt + 65536;
const bucket = 'book-order-receipts';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const encoder = new TextEncoder();

class CheckoutError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

async function limitedForm(request) {
  const contentType = request.headers.get('content-type') || '';
  if (!/^multipart\/form-data;/i.test(contentType) || !request.body) {
    throw new CheckoutError('صيغة الطلب غير صالحة.');
  }
  if (Number(request.headers.get('content-length')) > maxBody) {
    throw new CheckoutError('حجم إيصال التحويل أكبر من الحد المسموح.', 413);
  }
  let bytesRead = 0;
  const bounded = request.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      bytesRead += chunk.byteLength;
      if (bytesRead > maxBody) throw new CheckoutError('حجم إيصال التحويل أكبر من الحد المسموح.', 413);
      controller.enqueue(chunk);
    },
  }));
  try {
    return await new Response(bounded, { headers: { 'content-type': contentType } }).formData();
  } catch (error) {
    if (error instanceof CheckoutError) throw error;
    if (bytesRead > maxBody) throw new CheckoutError('حجم إيصال التحويل أكبر من الحد المسموح.', 413);
    throw new CheckoutError('صيغة الطلب غير صالحة.');
  }
}

async function sha256(data) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function readReceipt(file) {
  if (!(file instanceof File) || !file.size || file.size > maxReceipt) {
    throw new CheckoutError('أرفق إيصال التحويل بحجم لا يتجاوز ١٠ ميغابايت.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const formats = [
    { mime: 'image/jpeg', ext: 'jpg', starts: [255,216,255], extension: /\.jpe?g$/i },
    { mime: 'image/png', ext: 'png', starts: [137,80,78,71,13,10,26,10], extension: /\.png$/i },
    { mime: 'application/pdf', ext: 'pdf', starts: [37,80,68,70,45], extension: /\.pdf$/i },
  ];
  const format = formats.find(({ starts, extension }) =>
    extension.test(file.name) && starts.every((byte, i) => byte === bytes[i]));
  if (!format) throw new CheckoutError('أرفق إيصالًا بصيغة JPG أو PNG أو PDF.');
  return { bytes, mime: format.mime, ext: format.ext, hash: await sha256(bytes) };
}

async function parseOrder(form) {
  const text = name => typeof form.get(name) === 'string' ? form.get(name).trim() : '';
  const id = text('requestId');
  const name = text('name');
  const phone = text('phone');
  const address = text('address');
  const notes = text('notes');
  const payment = text('payment');
  if (!uuid.test(id) || !name || name.length > 120 || !address || address.length > 1000 || notes.length > 1000 ||
      !/^(?:\+?968)?[279]\d{7}$/.test(phone) || !['cash','transfer'].includes(payment)) {
    throw new CheckoutError('تحقّق من بيانات الطلب وطريقة الدفع.');
  }
  let quantities;
  try { quantities = JSON.parse(text('quantities')); }
  catch { throw new CheckoutError('تحقّق من الكميات.'); }
  if (!quantities || Object.keys(quantities).length !== 3 || Object.keys(products).some(key =>
    !Number.isInteger(quantities[key]) || quantities[key] < 0 || quantities[key] > 999)) {
    throw new CheckoutError('تحقّق من الكميات.');
  }

  const items = [];
  let total = 0;
  let books = 0;
  for (const [code, product] of Object.entries(products)) {
    const quantity = quantities[code];
    if (!quantity) continue;
    total += product.baisa * quantity;
    books += product.books * quantity;
    items.push({
      product_code: code,
      product_title: product.title,
      quantity,
      unit_price_omr: (product.baisa / 1000).toFixed(3),
    });
  }
  if (!items.length) throw new CheckoutError('اختر كتابًا واحدًا على الأقل.');

  const receipt = payment === 'transfer' ? await readReceipt(form.get('receipt')) : null;
  const order = {
    order_reference: id,
    customer_name: name,
    customer_phone: '+968' + phone.slice(-8),
    delivery_address: address,
    notes,
    payment_method: payment,
    physical_books: books,
    total_omr: (total / 1000).toFixed(3),
  };
  const requestFields = [id, name, order.customer_phone, address, notes, payment,
    quantities.walls, quantities.knights, quantities.bundle, receipt?.hash ?? null];
  order.request_hash = await sha256(encoder.encode(JSON.stringify(requestFields)));
  order.receipt_path = receipt ? `${id}/${order.request_hash}.${receipt.ext}` : null;
  return { order, items, receipt };
}

export function checkout({ allowedOrigin, supabaseUrl, serviceKey, fetchBackend = fetch }) {
  return async request => {
    const origin = request.headers.get('origin');
    const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (origin && origin === allowedOrigin) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
      headers['Access-Control-Allow-Headers'] = 'content-type';
    }
    const reply = (data, status = 200) => Response.json(data, { status, headers });
    if (!allowedOrigin || !supabaseUrl || !serviceKey) {
      return reply({ ok: false, message: 'خدمة استقبال الطلبات غير متاحة حاليًا.' }, 503);
    }
    if (origin !== allowedOrigin) return reply({ ok:false, message:'مصدر الطلب غير صالح.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply({ ok: false }, 405);

    const auth = { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey };
    const backend = (path, options = {}) => fetchBackend(supabaseUrl + path, {
      ...options, headers: { ...auth, ...options.headers }, signal: AbortSignal.timeout(15000),
    });
    try {
      const { order, items, receipt } = await parseOrder(await limitedForm(request));
      const search = '/rest/v1/book_orders?select=request_hash&order_reference=eq.' + order.order_reference;
      const existing = await backend(search);
      if (!existing.ok) throw new Error('Order lookup failed');
      const [saved] = await existing.json();
      if (saved) {
        if (saved.request_hash !== order.request_hash) throw new CheckoutError('تغيّرت بيانات الطلب. أعيدي فتح صفحة الطلب للمحاولة مجددًا.', 409);
        return reply({ ok: true, id: order.order_reference });
      }

      if (receipt) {
        const uploaded = await backend('/storage/v1/object/' + bucket + '/' + order.receipt_path, {
          method: 'POST',
          headers: { 'Content-Type': receipt.mime, 'x-upsert': 'false' },
          body: receipt.bytes,
        });
        if (!uploaded.ok) {
          const error = await uploaded.json().catch(() => ({}));
          const duplicate = uploaded.status === 409 || error.error === 'Duplicate' ||
            error.code === 'ResourceAlreadyExists' || String(error.statusCode) === '409';
          if (!duplicate) throw new Error('Receipt upload failed');
        }
      }

      const savedOrder = await backend('/rest/v1/rpc/submit_book_order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_order: order, p_items: items }),
      });
      if (savedOrder.status === 409) throw new CheckoutError('تغيّرت بيانات الطلب. أعيدي فتح صفحة الطلب للمحاولة مجددًا.', 409);
      if (!savedOrder.ok || await savedOrder.json() !== order.order_reference) throw new Error('Order save failed');
      return reply({ ok: true, id: order.order_reference }, 201);
    } catch (error) {
      if (error instanceof CheckoutError) return reply({ ok: false, message: error.message }, error.status);
      return reply({ ok: false, message: 'تعذّر إرسال الطلب. حاول مرة أخرى.' }, 503);
    }
  };
}
