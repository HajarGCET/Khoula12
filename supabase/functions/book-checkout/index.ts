import { checkout } from './checkout.mjs';

Deno.serve(checkout({
  allowedOrigin: Deno.env.get('BOOK_ORDER_ALLOWED_ORIGIN') ?? 'https://hajargcet.github.io',
  supabaseUrl: Deno.env.get('SUPABASE_URL'),
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
}));
