# اطلب كتابك | Deployment and staff guide

This package preserves the two Arabic storefront pages, the original covers, and the Omani reader. GitHub Pages serves the files in `docs/`. Orders go to the Supabase `book-checkout` Edge Function. Staff use the private Supabase Dashboard.

## Live deployment

- [Welcome](https://hajargcet.github.io/Khoula12/)
- [Order page](https://hajargcet.github.io/Khoula12/order.html)
- [Private Supabase dashboard](https://supabase.com/dashboard/project/ltvcldlbjfufpbmdjktw)

## 1. Identify the two accounts

- Reuse the GitHub repository for the bookstore. If none exists, create a public repository called `atlob-kitabak` in the intended owner account after authorization. Keep the source and migration files in this repository. The Pages source will be only `docs/`.
- Reuse the dedicated Supabase project. If none exists, confirm the organization, plan, and any additional project charges before creating one. Record the project reference from the project Dashboard URL.
- Keep access tokens, database passwords and service-role keys in the provider or your local CLI session.

## 2. Deploy the backend

Install a current Supabase CLI and open a terminal at the package root. Replace `PROJECT_REF` and `OWNER` in these commands before running them. The allowed origin is the Pages scheme and hostname, with no path or trailing slash.

```sh
supabase login
supabase projects list
supabase link --project-ref PROJECT_REF
supabase db push --dry-run
supabase db push
supabase secrets set BOOK_ORDER_ALLOWED_ORIGIN=https://OWNER.github.io --project-ref PROJECT_REF
supabase functions deploy book-checkout --project-ref PROJECT_REF --no-verify-jwt
```

On an existing project with migrations already recorded, first add this migration to its existing migration history in source control. Review the dry run and apply only the expected pending migrations. The migration creates `book_orders`, `book_order_items`, the submit function, and the private `book-order-receipts` bucket.

The function uses Supabase's built-in server-side `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Only the checkout endpoint accepts guest requests. It validates the form, checks receipt size and signature, recalculates the OMR totals, and stores the order and item rows in one database transaction after any required receipt has uploaded. A retry with the same reference and content returns the original reference. An interrupted database save may leave a staged private receipt for reuse on retry.

In `docs/order.html`, set the checkout endpoint in the inline script in the page header:

```js
window.BOOK_ORDER_ENDPOINT = 'https://PROJECT_REF.supabase.co/functions/v1/book-checkout';
```

Copy the actual invocation URL from **Edge Functions → book-checkout** if it differs. The browser needs only that URL.

## 3. Publish the frontend

1. Commit the contents of this package and push them to the intended repository's `main` branch. For an existing repository, work from its checkout and preserve unrelated files. If uploading through the GitHub web UI, preserve the folder structure and include `docs/.nojekyll`.
2. Open **Repository → Settings → Pages → Build and deployment**.
3. Choose **Deploy from a branch**, then **main → /docs → Save**.
4. Wait for the Pages deployment to succeed. Use the URL shown by **Visit site**. For this repository on the default domain, the expected addresses are:

| Destination | Address template |
| --- | --- |
| Welcome | `https://HajarGCET.github.io/Khoula12/` |
| Order | `https://HajarGCET.github.io/Khoula12/order.html` |
| Repository | `https://github.com/HajarGCET/Khoula12` |
| Private dashboard | `https://supabase.com/dashboard/project/PROJECT_REF` |

If the repository uses a custom Pages domain, use its actual origin in `BOOK_ORDER_ALLOWED_ORIGIN`.

## 4. Manage orders

- **Grant staff access.** In Supabase, open the organization's **Team** settings. Invite each staff member by their individual email. Where available, grant the **Developer** role scoped only to the bookstore project. The role can manage project data, so assign it to authorized staff only. If the plan does not offer project scoping, review the visible scope before adding staff. A storefront customer account provides no Dashboard access.
- **Find new orders.** Open the project → **Table Editor → public → book_orders**. Filter `delivery_status` by «جديد» and sort `ordered_at` descending. For a specific order, filter `order_reference` by the reference shown to the customer. The row shows the customer, phone, address, notes, physical count, price, and payment method (`cash` or `transfer`).
- **See books and quantities.** In **Table Editor → book_order_items**, filter by the same `order_reference`. Read `product_title`, `quantity`, `unit_price_omr`, and `line_total_omr`.
- **Open a receipt.** In the order row, copy `receipt_path`. Open **Storage → Files → book-order-receipts**, open the folder matching the order reference, select the file specified in `receipt_path`, and choose **Download**.
- **Update payment and delivery independently.** In **book_orders**, edit `payment_status` and select «تم التحقق» once payment has been confirmed, or «مرفوض» if rejected. Edit `delivery_status` separately using «جديد»، «قيد التجهيز»، «تم التوصيل»، or «ملغي». Refresh the row to confirm it saved.

## 5. Verify before sharing

1. Open both Pages URLs directly in a private browser window. Check the reader and both covers, click a cover to preselect one book, and repeat on a phone or a 390 px responsive viewport.
2. Submit a cash order using a name beginning with `TEST ONLY — CASH`, a synthetic delivery address, and a test-format Omani number such as `99500000`. Confirm the Arabic success message and record the reference. The Dashboard row should have an empty `receipt_path`.
3. Select two bundles and one colouring book, and check for five books and OMR 14.000. Use `TEST ONLY — TRANSFER` as the name. Verify the receipt is required, then attach a JPG, PNG or PDF with clearly marked dummy content. Submit and record the reference. No payment transfer is needed for this test.
4. With an authorized staff account, find both references, check the item rows, download the transfer receipt, and move one test order to «قيد التجهيز» to verify the status update. Verify that its payment status is unchanged.
5. Verify customer data and receipts are inaccessible publicly. Use the project's publishable API key for these checks, never the service-role key. Requests should fail with a non-2xx response.

```sh
curl -i -H 'apikey: PUBLISHABLE_KEY' \
  'https://PROJECT_REF.supabase.co/rest/v1/book_orders?select=order_reference&limit=1'
curl -i -H 'apikey: PUBLISHABLE_KEY' \
  'https://PROJECT_REF.supabase.co/rest/v1/book_order_items?select=order_reference&limit=1'
curl -i 'https://PROJECT_REF.supabase.co/storage/v1/object/public/book-order-receipts/RECEIPT_PATH'
```

6. Mark the two test rows «ملغي» once verification is complete. Local automated checkout checks can be rerun with Node.js 22 or later using `node --test tests/checkout.test.mjs`.

### Official references

- [Configure GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Deploy Supabase Edge Functions](https://supabase.com/docs/guides/functions/deploy)
- [Supabase dashboard access control](https://supabase.com/docs/guides/platform/access-control)
- [Download private objects from the Storage Dashboard](https://supabase.com/docs/guides/storage/management/download-objects)
