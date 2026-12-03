const products = [
  {id:'walls', title:'سقوط الجدران السيبرانية', price:4500, books:1, covers:['walls'], description:'رحلة في تطوّر الأمن الرقمي والتهديدات السيبرانية، من الجدران الإلكترونية إلى الشبكات المفتوحة.'},
  {id:'knights', title:'فرسان الفضاء الرقمي', price:2000, books:1, covers:['knights'], description:'كتاب تلوين يضم ١٠ مغامرات في عالم الأمن السيبراني، للأطفال من ٧ إلى ١٢ سنة.'},
  {id:'bundle', title:'عرض الكتابين معًا', price:6000, books:2, covers:['walls','knights'], description:'نسخة من سقوط الجدران السيبرانية ونسخة من فرسان الفضاء الرقمي.'}
];
const byId = id => document.getElementById(id);
const form = byId('checkout');
const fields = form.elements;
const decimal = new Intl.NumberFormat('ar-OM-u-nu-arab', {minimumFractionDigits:3, maximumFractionDigits:3});
const integer = new Intl.NumberFormat('ar-OM-u-nu-arab');
const money = baisa => decimal.format(baisa / 1000) + ' ر.ع.';
const western = text => text.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
const preselected = new URLSearchParams(location.search).get('book');
const quantities = Object.fromEntries(products.map(p => [p.id, p.books === 1 && p.id === preselected ? 1 : 0]));
const maxQuantity = 999;
let pending = false;
let requestId = crypto.randomUUID();
let submittedSnapshot = '';

for (const product of products) {
  const unitLabel = product.books === 2 ? 'عدد المجموعات' : 'عدد النسخ';
  const card = document.createElement('article');
  card.className = 'product';
  card.innerHTML = `
    <div class="product-visual ${product.id}">${product.covers.map(id => `<img src="assets/${id}.jpg" alt="غلاف كتاب ${products.find(p => p.id === id).title}">`).join('')}</div>
    <div class="product-body">
      <h2>${product.title}</h2><p>${product.description}</p>
      <div class="price">${money(product.price)} <small>${product.books === 2 ? 'للمجموعة' : 'للنسخة'}</small></div>
      <div class="qty-row"><label for="qty-${product.id}">${unitLabel}</label>
        <div class="stepper" dir="ltr">
          <button type="button" aria-label="تقليل كمية ${product.title}">−</button>
          <input id="qty-${product.id}" type="text" inputmode="numeric" maxlength="3" aria-label="${unitLabel}، ${product.title}">
          <button type="button" aria-label="زيادة كمية ${product.title}">+</button>
        </div>
      </div>
    </div>`;
  const input = card.querySelector('input');
  const [minus, plus] = card.querySelectorAll('button');
  function update(value, writeInput = true) {
    quantities[product.id] = Math.max(0, Math.min(maxQuantity, value));
    card.classList.toggle('selected', quantities[product.id] > 0);
    if (writeInput) input.value = integer.format(quantities[product.id]);
  }
  update(quantities[product.id]);
  minus.addEventListener('click', () => {update(quantities[product.id] - 1); renderSummary();});
  plus.addEventListener('click', () => {update(quantities[product.id] + 1); renderSummary();});
  input.addEventListener('input', () => {
    const value = western(input.value);
    if (!/^\d*$/.test(value)) {
      update(quantities[product.id]);
      return;
    }
    update(Number(value), false);
    renderSummary();
  });
  input.addEventListener('blur', () => update(quantities[product.id]));
  byId('products').append(card);
}

function renderSummary(target = byId('summary')) {
  const selected = products.filter(p => quantities[p.id]);
  const physical = selected.reduce((sum,p) => sum + quantities[p.id] * p.books, 0);
  const total = selected.reduce((sum,p) => sum + quantities[p.id] * p.price, 0);
  target.innerHTML = (selected.length ? selected.map(p =>
    `<p class="line"><span>${p.title} × ${integer.format(quantities[p.id])}</span><b>${money(p.price * quantities[p.id])}</b></p>`
  ).join('') : '<p>اختر كتابًا أو مجموعة لإضافتها إلى طلبك.</p>') +
  `<p>إجمالي عدد الكتب: <strong>${integer.format(physical)}</strong></p><div class="total"><span>الإجمالي</span><b>${money(total)}</b></div>`;
}
renderSummary();

function syncPayment() {
  const transfer = fields.payment.value === 'transfer';
  byId('transfer').hidden = !transfer;
  fields.receipt.disabled = !transfer;
  fields.receipt.required = transfer;
}
form.addEventListener('change', syncPayment);
syncPayment();
byId('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('99536119');
    byId('copy-message').textContent = 'تم نسخ الرقم.';
  } catch {
    byId('copy-message').textContent = 'يمكنك تحديد الرقم ونسخه يدويًا.';
  }
});
function showError(message, field) {
  byId('error').textContent = message;
  byId('error').hidden = false;
  (field ?? byId('error')).focus();
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (pending) return;
  byId('error').hidden = true;
  if (!Object.values(quantities).some(Boolean)) return showError('اختر كتابًا واحدًا على الأقل.', byId('qty-walls'));
  if (!fields.name.value.trim()) return showError('أدخل اسمك الكامل.', fields.name);
  const phone = western(fields.phone.value).replace(/[\s()-]/g,'');
  if (!/^(?:\+?968)?[279]\d{7}$/.test(phone)) return showError('أدخل رقم هاتف عُماني صحيحًا من ثمانية أرقام، مع ‎+968 أو بدونه.', fields.phone);
  if (!fields.address.value.trim()) return showError('أدخل عنوان التوصيل.', fields.address);
  const transfer = fields.payment.value === 'transfer';
  const receipt = fields.receipt.files[0];
  if (transfer && !receipt) return showError('أرفق إيصال التحويل.', fields.receipt);
  if (transfer && (!/\.(jpe?g|png|pdf)$/i.test(receipt.name) || receipt.size > 10 * 1024 * 1024 || !receipt.size)) {
    return showError('أرفق ملف JPG أو PNG أو PDF صالحًا بحجم لا يتجاوز ١٠ ميغابايت.', fields.receipt);
  }

  if (!window.BOOK_ORDER_ENDPOINT) return showError('خدمة استقبال الطلبات غير متاحة حاليًا. بياناتك ما زالت موجودة.');

  const payload = new FormData(form);
  payload.set('phone', phone);
  payload.set('quantities', JSON.stringify(quantities));
  const snapshot = JSON.stringify([...payload].map(([key,value]) => [key, typeof value === 'string' ? value : [value.name,value.size,value.lastModified]]));
  if (submittedSnapshot && submittedSnapshot !== snapshot) requestId = crypto.randomUUID();
  submittedSnapshot = snapshot;
  payload.set('requestId', requestId);
  pending = true;
  const controls = [...form.querySelectorAll('input,textarea,button')].filter(control => !control.disabled);
  controls.forEach(control => control.disabled = true);
  byId('submit').textContent = 'جارٍ إرسال الطلب…';
  try {
    const response = await fetch(window.BOOK_ORDER_ENDPOINT, {method:'POST',body:payload,signal:AbortSignal.timeout(30000)});
    const result = await response.json();
    if (!response.ok || result.ok !== true || typeof result.id !== 'string') {
      const detail = response.status < 500 && typeof result.message === 'string' ? result.message : 'تعذّر إرسال الطلب. حاول مرة أخرى.';
      showError(detail + ' بياناتك ما زالت موجودة.');
      return;
    }
    renderSummary(byId('confirmed-summary'));
    byId('reference').textContent = 'رقم الطلب: ' + result.id;
    byId('confirmed-payment').textContent = transfer ? 'طريقة الدفع: التحويل برقم الهاتف' : 'طريقة الدفع: الدفع عند الاستلام';
    form.hidden = true;
    byId('confirmation').hidden = false;
    byId('confirmation-title').focus();
  } catch {
    showError('تعذّر إرسال الطلب. بياناتك ما زالت موجودة. حاول الإرسال مرة أخرى.');
  } finally {
    pending = false;
    controls.forEach(control => control.disabled = false);
    byId('submit').textContent = 'إرسال الطلب';
  }
});
