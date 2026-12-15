# Money Tracker

A private, two-person money tracker built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Auth.js v5, Zod, and Prisma v6 + MongoDB.

- **Roles:** `admin` (full write access, PIN-protected) and `viewer` (read-only access).
- **No public sign-up:** Accounts are provisioned exclusively via `scripts/seed.ts`.
- **Database:** **Prisma v6 + MongoDB** (MongoDB Atlas replica set for atomic transactions).

## Setup & Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` (and set `DATABASE_URL` in `.env` for Prisma CLI):

```bash
cp .env.example .env.local
```

Generate a strong `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

Fill in your MongoDB Atlas `DATABASE_URL`, `AUTH_SECRET`, and the `ADMIN_*` / `VIEWER_*` seed variables.

### 3. Push indexes to MongoDB & seed accounts

```bash
npm run db:push
npm run db:seed
```

`scripts/seed.ts` is idempotent — it safely upserts both users (bcrypt-hashed passwords and admin PIN) and the singleton `Account` document without overwriting an existing balance.

### 4. Run locally

```bash
npm run dev
```

---

## Deploying to Vercel + MongoDB Atlas

### 1. Create a MongoDB Atlas cluster

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com) and create a free M0 cluster (replica set is enabled automatically, which Prisma requires for transactions).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions.
3. Under **Network Access**, click **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`). Vercel serverless functions use dynamic IPs, so `0.0.0.0/0` is required.
4. Click **Connect → Drivers** and copy your connection string with a database name (e.g. `money-tracker`):
   ```
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/money-tracker?retryWrites=true&w=majority
   ```

### 2. Configure Vercel Environment Variables

Import the repository in [Vercel](https://vercel.com) and add these **Production** environment variables:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Your MongoDB Atlas connection string |
| `AUTH_SECRET` | Strong random secret (`openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | `true` |

> `package.json` already runs `prisma generate` on both `postinstall` and `build`, so Vercel's default build command (`npm run build`) works out of the box.
> Do **not** store `ADMIN_PASSWORD`, `ADMIN_PIN`, or `VIEWER_PASSWORD` in Vercel runtime env vars once seeded.

### 3. Push indexes & seed production MongoDB

From your local terminal, run against your production Atlas URI:

```bash
DATABASE_URL="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/money-tracker?retryWrites=true&w=majority" \
  npx prisma db push

DATABASE_URL="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/money-tracker?retryWrites=true&w=majority" \
ADMIN_NAME="Brother" \
ADMIN_USERNAME="admin" \
ADMIN_PASSWORD="your-strong-admin-password" \
ADMIN_PIN="123456" \
VIEWER_NAME="Ahsan" \
VIEWER_USERNAME="viewer" \
VIEWER_PASSWORD="your-strong-viewer-password" \
  npx tsx scripts/seed.ts
```

Afterwards, both users can rotate their passwords (and the admin can rotate their PIN) at any time from `/settings`.
