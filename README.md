# Translation Tracker

A public archive and manually updated progress tracker for 24 scheduled posts (16–27 December 2026, 05:30 and 17:30 IST).

## Configure Supabase

1. Open `config.js`.
2. Replace the two placeholders with your Supabase **Project URL** and **Publishable key** (or legacy anon key).
3. Never use a `service_role` or secret key in browser code.

The database and row-level security policies should already have been created using the SQL setup instructions in the chat. The admin account must also have its user ID added to `public.admin_users`.

## Publish with GitHub Pages

1. Create a **public** GitHub repository named `translation-tracker`.
2. Upload the contents of this folder to the repository root (not the ZIP itself).
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose branch `main` and folder `/ (root)`, then Save.
6. Wait for GitHub Pages to provide the public website URL.

## Supabase Auth URL configuration

After GitHub Pages gives you the site URL:
1. In Supabase, open **Authentication → URL Configuration**.
2. Set **Site URL** to your GitHub Pages URL.
3. Add the same URL to **Redirect URLs** if prompted.

## Use

- Everyone can see published posts and progress only.
- Open the **Admin** section and sign in with the Supabase admin email/password.
- Paste the X post URL and click **Mark published**.
- The public archive refreshes automatically about every 30 seconds.

The frontend uses the Supabase publishable/anon key. Security is enforced by database row-level security; do not disable RLS.
