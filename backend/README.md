# Lucky Hardwares — Backend (Supabase)

This folder contains the SQL schema, Row Level Security (RLS) policies, Storage bucket configuration, and seed data for **Lucky Hardwares** using **Supabase**.

## Structure

```text
backend/
├── data/
│   ├── bulk-catalogue-256.json              # Generated 256 unique capacity-test products
│   └── existing-needs-image-13.json         # Manifest of 13 existing products marked needs_image=true
├── scripts/
│   ├── migrate-sample-images.mjs            # Optional CLI script to upload local sample images to Storage
│   ├── generate_bulk_catalogue_data.mjs     # Generates 256 unique hardware items across 17 categories
│   ├── generate_bulk_product_images.py      # Generates 269 optimized Demo Visual WebP files (~100-200 KB)
│   └── bulk-upload-capacity-test.mjs        # Idempotent batched capacity uploader & report generator
├── seed-images/                             # Original/CC0 WebP visuals for imported reference products
├── seed-images-bulk/                        # Generated 269 WebP images (gitignored)
├── reports/                                 # Capacity test JSON reports (gitignored)
├── supabase/
│   ├── 01_schema.sql                        # Tables: categories, products, admin_profiles, orders, order_items
│   ├── 02_rls_policies.sql                  # RLS policies + secure create_guest_order() RPC function
│   ├── 03_storage.sql                       # Public product-images bucket (512 KB limit, WebP preferred)
│   ├── 04_seed.sql                          # Initial 9 hardware categories & 15 realistic sample products
│   ├── 05_admin_setup.sql                   # Links Supabase Auth admin user to admin_profiles
│   ├── 06_site_settings_and_storage_fix.sql # Dynamic site_settings table + RLS + storage update policy fix
│   └── 07_catalogue_expansion.sql           # Subcategories, brand/model/variant/specs, active/image flags
└── README.md                                # Step-by-step setup guide
```

## Setup Steps (Supabase Free Plan)

1. Create a free project at [https://supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and run these files **in order**:
   1. `backend/supabase/01_schema.sql`
   2. `backend/supabase/02_rls_policies.sql`
   3. `backend/supabase/03_storage.sql`
   4. `backend/supabase/04_seed.sql`
   5. `backend/supabase/05_admin_setup.sql` (after creating the admin user in Authentication -> Users)
   6. `backend/supabase/06_site_settings_and_storage_fix.sql`
   7. `backend/supabase/07_catalogue_expansion.sql`
3. Copy your **Project URL** and **Anon (public) Key** from **Project Settings → API** into `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
   > Never put your `service_role` key into `NEXT_PUBLIC_*` or browser code.
4. *(For Admin Login in Phase 5)* Create an Auth user under **Authentication → Users** and insert their `id` & `email` into `public.admin_profiles`.

## Bulk 300-Product Capacity Test

To scale the catalog to **300 products** and **300 WebP images** in `product-images` without manual uploads:

1. *(Optional — already generated)* Regenerate product JSON & WebP assets:
   ```powershell
   node backend/scripts/generate_bulk_catalogue_data.mjs
   python backend/scripts/generate_bulk_product_images.py
   ```
2. Validate all 269 manifests and WebP image files locally without writing to Supabase:
   ```powershell
   node backend/scripts/bulk-upload-capacity-test.mjs --dry-run
   ```
3. Run the live bulk upload using backend-only credentials (either `SUPABASE_SERVICE_ROLE_KEY` or `ADMIN_EMAIL` + `ADMIN_PASSWORD`, optionally stored in `backend/.env` which is gitignored via `.gitignore`):
   ```powershell
   $env:SUPABASE_SERVICE_ROLE_KEY="your_service_role_key"
   node backend/scripts/bulk-upload-capacity-test.mjs
   ```
   Or with Admin credentials:
   ```powershell
   $env:ADMIN_EMAIL="your_admin_email"
   $env:ADMIN_PASSWORD="your_admin_password"
   node backend/scripts/bulk-upload-capacity-test.mjs
   ```
   Never place `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env.local` or any `NEXT_PUBLIC_*` variable.

