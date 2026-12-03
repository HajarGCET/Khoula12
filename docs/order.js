const english = {
  "سقوط الجدران السيبرانية": "The Fall of Cyber Walls",
  "فرسان الفضاء الرقمي": "Knights of the Digital Space",
  "عرض الكتابين معًا": "Both Books Bundle",
  "رحلة في تطوّر الأمن الرقمي والتهديدات السيبرانية، من الجدران الإلكترونية إلى الشبكات المفتوحة.": "Explore the evolution of digital security and cyber threats, from electronic walls to open networks.",
  "كتاب تلوين يضم ١٠ مغامرات في عالم الأمن السيبراني، للأطفال من ٧ إلى ١٢ سنة.": "A colouring book with 10 cybersecurity adventures for children aged 7 to 12.",
  "نسخة من سقوط الجدران السيبرانية ونسخة من فرسان الفضاء الرقمي.": "One copy of The Fall of Cyber Walls and one copy of Knights of the Digital Space.",
  "عدد المجموعات": "Bundles",
  "عدد النسخ": "Copies",
  "للمجموعة": "per bundle",
  "للنسخة": "per copy",
  "غلاف كتاب": "Book cover:",
  "تقليل كمية": "Decrease quantity for",
  "زيادة كمية": "Increase quantity for",
  "اختر كتابًا أو مجموعة لإضافتها إلى طلبك.": "Choose a book or bundle to add to your order.",
  "إجمالي عدد الكتب:": "Total books:",
  "الإجمالي": "Total",
  "تم نسخ الرقم.": "Number copied.",
  "يمكنك تحديد الرقم ونسخه يدويًا.": "Select and copy the number manually.",
  "اختر كتابًا واحدًا على الأقل.": "Choose at least one book.",
  "أدخل اسمك الكامل.": "Enter your full name.",
  "أدخل رقم هاتف عُماني صحيحًا من ثمانية أرقام، مع ‎+968 أو بدونه.": "Enter a valid eight-digit Omani phone number, with or without +968.",
  "أدخل عنوان التوصيل.": "Enter your delivery address.",
  "أرفق إيصال التحويل.": "Attach your transfer receipt.",
  "أرفق ملف JPG أو PNG أو PDF صالحًا بحجم لا يتجاوز ١٠ ميغابايت.": "Attach a valid JPG, PNG, or PDF no larger than 10 MB.",
  "خدمة استقبال الطلبات غير متاحة حاليًا. بياناتك ما زالت موجودة.": "Ordering is temporarily unavailable. Your details are still there.",
  "جارٍ إرسال الطلب…": "Placing your order…",
  "إرسال الطلب": "Place order",
  "رقم الطلب:": "Order reference:",
  "طريقة الدفع: التحويل برقم الهاتف": "Payment method: Bank transfer by phone number",
  "طريقة الدفع: الدفع عند الاستلام": "Payment method: Cash on delivery",
  "تعذّر إرسال الطلب. بياناتك ما زالت موجودة. حاول الإرسال مرة أخرى.": "We could not place your order. Your details are still there. Please try again.",
  "صيغة الطلب غير صالحة.": "The order format is invalid.",
  "حجم إيصال التحويل أكبر من الحد المسموح.": "The transfer receipt exceeds the size limit.",
  "أرفق إيصال التحويل بحجم لا يتجاوز ١٠ ميغابايت.": "Attach a transfer receipt no larger than 10 MB.",
  "أرفق إيصالًا بصيغة JPG أو PNG أو PDF.": "Attach a JPG, PNG, or PDF receipt.",
  "تحقّق من بيانات الطلب وطريقة الدفع.": "Check your order details and payment method.",
  "تحقّق من الكميات.": "Check the quantities.",
  "مصدر الطلب غير صالح.": "Open the public order page and try again.",
  "تغيّرت بيانات الطلب. أعيدي فتح صفحة الطلب للمحاولة مجددًا.": "The order details changed. Reopen the order page and try again.",
  "بياناتك ما زالت موجودة.": "Your details are still there.",
  "لم يتم اختيار ملف": "No file selected"
};
const isEnglish = () => document.documentElement.lang === 'en';
const translate = arabic => isEnglish() ? english[arabic] : arabic;
const products = [
  {id:'walls', title:'سقوط الجدران السيبرانية', price:4500, books:1, covers:['walls'], description:'رحلة في تطوّر الأمن الرقمي والتهديدات السيبرانية، من الجدران الإلكترونية إلى الشبكات المفتوحة.'},
  {id:'knights', title:'فرسان الفضاء الرقمي', price:2000, books:1, covers:['knights'], description:'كتاب تلوين يضم ١٠ مغامرات في عالم الأمن السيبراني، للأطفال من ٧ إلى ١٢ سنة.'},
  {id:'bundle', title:'عرض الكتابين معًا', price:6000, books:2, covers:['walls','knights'], description:'نسخة من سقوط الجدران السيبرانية ونسخة من فرسان الفضاء الرقمي.'}
];
const byId = id => document.getElementById(id);
const form = byId('checkout');
const fields = form.elements;
const arabicDecimal = new Intl.NumberFormat('ar-OM-u-nu-arab', {minimumFractionDigits:3, maximumFractionDigits:3});
const arabicInteger = new Intl.NumberFormat('ar-OM-u-nu-arab');
const integer = value => isEnglish() ? String(value) : arabicInteger.format(value);
const money = baisa => isEnglish() ? 'OMR ' + (baisa / 1000).toFixed(3) : arabicDecimal.format(baisa / 1000) + ' ر.ع.';
const western = text => text.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
const preselected = new URLSearchParams(location.search).get('book');
const quantities = Object.fromEntries(products.map(p => [p.id, p.books === 1 && p.id === preselected ? 1 : 0]));
const maxQuantity = 999;
let pending = false;
let requestId = crypto.randomUUID();
let submittedSnapshot = '';
let errorMessage;
let copyMessage;
let confirmation;
const translateCards = [];

for (const product of products) {
  const unitLabel = product.books === 2 ? 'عدد المجموعات' : 'عدد النسخ';
  const card = document.createElement('article');
  card.className = 'product';
  card.innerHTML = `
    <span class="selection-mark" aria-hidden="true">✓</span>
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
    if (writeInput) input.value = integer(quantities[product.id]);
  }
  const images = [...card.querySelectorAll('img')];
  translateCards.push(() => {
    const title = translate(product.title);
    const units = translate(unitLabel);
    card.querySelector('h2').textContent = title;
    card.querySelector('p').textContent = translate(product.description);
    card.querySelector('.price').innerHTML = `${money(product.price)} <small>${translate(product.books === 2 ? 'للمجموعة' : 'للنسخة')}</small>`;
    card.querySelector('.qty-row label').textContent = units;
    images.forEach((image, index) => {
      const cover = products.find(p => p.id === product.covers[index]);
      image.alt = translate('غلاف كتاب') + ' ' + translate(cover.title);
    });
    input.setAttribute('aria-label', units + (isEnglish() ? ', ' : '، ') + title);
    minus.setAttribute('aria-label', translate('تقليل كمية') + ' ' + title);
    plus.setAttribute('aria-label', translate('زيادة كمية') + ' ' + title);
    update(quantities[product.id]);
  });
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
    `<p class="line"><span>${translate(p.title)} × ${integer(quantities[p.id])}</span><b>${money(p.price * quantities[p.id])}</b></p>`
  ).join('') : `<p>${translate('اختر كتابًا أو مجموعة لإضافتها إلى طلبك.')}</p>`) +
  `<p>${translate('إجمالي عدد الكتب:')} <strong>${integer(physical)}</strong></p><div class="total"><span>${translate('الإجمالي')}</span><b>${money(total)}</b></div>`;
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
    copyMessage = 'تم نسخ الرقم.';
  } catch {
    copyMessage = 'يمكنك تحديد الرقم ونسخه يدويًا.';
  }
  byId('copy-message').textContent = translate(copyMessage);
});
function showError(message, field, keepDetails = false) {
  errorMessage = {message, keepDetails};
  renderError();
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
  byId('submit').textContent = translate('جارٍ إرسال الطلب…');
  try {
    const response = await fetch(window.BOOK_ORDER_ENDPOINT, {method:'POST',body:payload,signal:AbortSignal.timeout(30000)});
    const result = await response.json();
    if (!response.ok || result.ok !== true || typeof result.id !== 'string') {
      if (response.status < 500 && Object.hasOwn(english, result.message)) {
        showError(result.message, undefined, true);
      } else {
        showError('تعذّر إرسال الطلب. بياناتك ما زالت موجودة. حاول الإرسال مرة أخرى.');
      }
      return;
    }
    confirmation = {id:result.id, transfer};
    renderConfirmation();
    form.hidden = true;
    byId('confirmation').hidden = false;
    byId('confirmation-title').focus();
  } catch {
    showError('تعذّر إرسال الطلب. بياناتك ما زالت موجودة. حاول الإرسال مرة أخرى.');
  } finally {
    pending = false;
    controls.forEach(control => control.disabled = false);
    byId('submit').textContent = translate('إرسال الطلب');
  }
});

function renderConfirmation() {
  if (!confirmation) return;
  renderSummary(byId('confirmed-summary'));
  byId('reference').textContent = translate('رقم الطلب:') + ' ';
  const reference = document.createElement('bdi');
  reference.textContent = confirmation.id;
  byId('reference').append(reference);
  byId('confirmed-payment').textContent = translate(confirmation.transfer ?
    'طريقة الدفع: التحويل برقم الهاتف' : 'طريقة الدفع: الدفع عند الاستلام');
}

function renderError() {
  const {message, keepDetails} = errorMessage;
  byId('error').textContent = translate(message) + (keepDetails ? ' ' + translate('بياناتك ما زالت موجودة.') : '');
}

function renderReceiptName() {
  byId('receipt-name').textContent = fields.receipt.files[0]?.name ?? translate('لم يتم اختيار ملف');
}
fields.receipt.addEventListener('change', renderReceiptName);

function renderLanguage() {
  translateCards.forEach(translateCard => translateCard());
  renderSummary();
  renderConfirmation();
  if (!byId('error').hidden && errorMessage) renderError();
  renderReceiptName();
  if (copyMessage) byId('copy-message').textContent = translate(copyMessage);
  byId('submit').textContent = translate(pending ? 'جارٍ إرسال الطلب…' : 'إرسال الطلب');
}
document.addEventListener('book-language-change', renderLanguage);
renderLanguage();
