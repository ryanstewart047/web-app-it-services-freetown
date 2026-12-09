# SimGuard email backend on Vercel

SimGuard sends mail through dedicated Next.js API routes and its own Nodemailer transport. It reads the website's existing server-side SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM, and FROM_EMAIL values, without changing the website's other mail code or settings. Do not add duplicate SMTP variables and do not put any mail password in Android resources or BuildConfig. Website and SimGuard email sends share the existing sender account and its sending quota.

## Vercel environment

In the Vercel project it-services-freetown, open Settings → Environment Variables and add:

- SIMGUARD_TOKEN_SECRET: a new, private random value with at least 32 characters (recommended: 64 hex characters from openssl rand -hex 32).

Set it for Production, Preview, and Development as needed. Do not use the Gmail password as this value. Redeploy after adding or changing it.

The website already needs its existing SMTP_* values and DATABASE_URL for the email helper and Prisma. Keep those values unchanged. This SimGuard integration adds only its own SIMGUARD_TOKEN_SECRET variable.

## Apply the database migration

The new routes use the website's existing PostgreSQL database for verification challenges and per-device email throttling. Apply the additive migration once before using the API:

1. In the website repository, pull the Vercel Production environment locally with npx vercel env pull .env.local --environment=production (after linking the repo with npx vercel link).
2. Run npx prisma migrate deploy.
3. Deploy the website commit to Vercel.

Do not run prisma db push; this project uses migrations. The new SimGuard email migration adds two tables. The command will also apply any other migrations currently pending in this repository.

## App setup behavior

The Android app should call these same-origin endpoints:

- POST /api/simguard/enroll/start with { "email": "trusted@example.com" }
- POST /api/simguard/enroll/verify with { "email": "...", "challengeId": "...", "code": "123456" }
- POST /api/simguard/report with a bearer token returned by verification and the SIM report JSON.

Enrollment sends a six-digit code to the email entered in the app. The code expires after 10 minutes and allows five attempts. Enrollment requests are limited per email and IP. The resulting signed, one-year device token is stored in the app's Android Keystore-backed encrypted preferences; it is bound to that verified recipient. It cannot choose an arbitrary recipient. Tests are limited to one per minute per device and SIM reports to one per 30 seconds per device.

The client uses the public base URL https://www.itservicesfreetown.com; that URL is not a secret. The SMTP credentials and signing secret stay on Vercel. Revoke a device token by deleting its row from simguard_devices; the app must then verify its trusted email again.
