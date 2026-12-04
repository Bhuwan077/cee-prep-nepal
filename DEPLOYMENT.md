# Deployment & Scaling Guide — CEE Prep Nepal

## 1. Zero-Budget Free Tier Architecture & Limits
- **Cloudflare Pages (Free)**: Unlimited bandwidth for static SPA assets; 500 builds/month.
- **Supabase (Free Tier)**: 500 MB PostgreSQL database, 50,000 MAU, 1 GB File Storage, 5 GB cached/uncached egress, 500K Edge Function invocations/month.
- **Design Optimizations Built-In**:
  - `attempt_answers` stores rows only for answered or marked questions (saving DB storage).
  - Paginated queries (`range()`) across question bank, attempt history, students, and audit logs.
  - Question diagrams capped at 2 MB; payment receipts capped at 3 MB.

## 2. Supabase Project Setup
1. Create a free project on [supabase.com](https://supabase.com).
2. Run SQL migrations in exact numeric order (`0001` through `0007`) using Supabase CLI or the SQL Editor:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
3. In **Authentication -> URL Configuration**:
   - Set **Site URL** to your production Cloudflare Pages URL (e.g. `https://ceeprepnepal.com`).
   - Add Redirect URLs: `https://ceeprepnepal.com/login`, `https://ceeprepnepal.com/reset-password`, `http://localhost:5173/**`.
4. Register your administrator email via `/register`, verify email, then run `supabase/admin_bootstrap.sql` in the SQL Editor (replacing the email address) to assign `role = 'admin'`.
5. (Optional when merchant accounts are ready) Deploy Edge Functions and configure secrets:
   ```bash
   npx supabase secrets set APP_BASE_URL=https://ceeprepnepal.com ESEWA_MERCHANT_CODE=... ESEWA_SECRET_KEY=... KHALTI_SECRET_KEY=...
   npx supabase functions deploy initiate-payment
   npx supabase functions deploy verify-payment
   ```

## 3. Cloudflare Pages Frontend Deployment
1. Push repository to GitHub.
2. Create a new Cloudflare Pages project connected to your GitHub repo:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Set Environment Variables in Cloudflare Pages (Production & Preview):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_NAME=CEE Prep Nepal`
   - `VITE_APP_URL=https://ceeprepnepal.com`
   - `VITE_SUPPORT_EMAIL=support@ceeprepnepal.com`
   - `VITE_ENABLE_DIRECT_GATEWAYS=false` (set `true` once eSewa/Khalti Edge Function secrets are active)
4. Static SPA fallback (`public/_redirects`) and security headers (`public/_headers`) deploy automatically with `dist/`.

## 4. DNS & Domain Configuration
- Point custom domain `CNAME` (`@` / `www`) to `<project>.pages.dev` via Cloudflare DNS (Proxied).
- Enable **Always Use HTTPS** and **SSL/TLS Full (strict)** in Cloudflare.

## 5. Production Verification Checklist
- Verify `robots.txt` and `sitemap.xml` are served on the live domain.
- Confirm `/dashboard`, `/exam/*`, and `/admin` return `X-Robots-Tag: noindex, nofollow`.
- Register a test student, verify email, confirm Free Mock starts once and rejects a second attempt.
- Test manual bank transfer submission -> Admin verification -> Premium Practice unlock.

## 6. Scaling Plan Beyond Free Tier
1. **5K–25K Monthly Active Students**: Upgrade to Supabase Pro ($25/mo) for 8 GB DB, 250 GB egress, daily automated backups, and higher connection limits; keep Cloudflare Pages free static CDN.
2. **25K+ Concurrent Mock Exam Candidates**: Enable Supavisor transaction pooling (`6543`), add read replicas for analytics/history queries, move static syllabus/plan catalogs to Cloudflare KV/Edge cache, and batch question payload delivery via CDN-signed JSON snapshots for public mock papers (excluding answer keys).
