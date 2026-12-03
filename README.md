# Gather event tracker

A Next.js prototype for public guest browsing, user sign-in, and admin event management.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Set the Supabase URL and server-only secret key, then choose local admin/user credentials and a random `SESSION_SECRET` (at least 32 characters).
3. Apply the migrations in `../supabase/migrations` to your Supabase project.
4. Run `npm install` and `npm run dev` from this folder.

Guests can browse events and follow registration links. Signed-in users can browse and submit event requests for admin approval. Admins can create, edit, and delete events, and approve or reject submitted requests. Requests do not appear in the public event list until approved. Credentials are read from server environment variables and are not committed in source.

This is prototype authentication, not production identity management. Add rate limiting, account management, and stronger deployment controls before exposing it publicly.
