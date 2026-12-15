# Money Tracker

A private, two-person money tracker built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Auth.js v5, Zod, and Prisma.

- **Roles:** `admin` (full write access, PIN-protected) and `viewer` (read-only access).
- **No public sign-up:** Accounts are provisioned exclusively via `scripts/seed.ts`.
- **Database:** Uses **Prisma v6 + SQLite** locally for zero-setup development, with a straightforward switch to **MongoDB** (e.g., MongoDB Atlas) when deploying.

## Project Structure

```
├── app/
│   ├── api/auth/[...nextauth]/route.ts  # Auth.js v5 route handler
│   ├── dashboard/page.tsx               # Protected placeholder dashboard
│   ├── login/page.tsx                   # Mobile-first login page
│   └── page.tsx                         # Redirects to /dashboard
├── components/
│   ├── ui/                              # shadcn/ui primitives
│   ├── login-form.tsx                   # Login form with validation & loading states
│   └── logout-button.tsx                # Sign-out button
├── lib/
│   ├── actions/auth.ts                  # Server actions (login / logout)
│   ├── db.ts                            # Cached PrismaClient singleton
│   ├── utils.ts                         # shadcn/ui class helper
│   └── validations.ts                   # Zod schemas
├── models/
│   └── user.ts                          # Typed User queries (never returns hashes to client)
├── prisma/
│   └── schema.prisma                    # User model (SQLite locally, MongoDB-ready)
├── scripts/
│   └── seed.ts                          # Idempotent upsert seed script
├── types/
│   └── next-auth.d.ts                   # Auth.js session/JWT type augmentation
├── auth.config.ts                       # Edge-safe Auth.js config (for middleware)
├── auth.ts                              # Node Auth.js config (Credentials + bcrypt)
└── middleware.ts                        # Protects all routes except /login
```

## Local Setup (SQLite)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Generate a strong `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

Set `ADMIN_NAME`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` (min 8 chars), `ADMIN_PIN` (4–6 digits), and the `VIEWER_*` variables in `.env.local`.

### 3. Push the Prisma schema to SQLite

```bash
npx prisma generate
npx prisma db push
```

This creates a local SQLite database at `prisma/dev.db` (gitignored).

### 4. Seed the Admin and Viewer accounts

```bash
npx tsx scripts/seed.ts
```

This script is safe to re-run at any time — it upserts both users by `username` and hashes all passwords and the admin PIN with `bcryptjs`.

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000):
- Logged-out users are automatically redirected to `/login`.
- Sign in with the seeded admin or viewer credentials to reach `/dashboard`.

---

## Deploying to Vercel + MongoDB Atlas

This project is pinned to **Prisma v6** (`prisma@6.19.3`), which natively supports both SQLite (local) and MongoDB (production).

### 1. Create a MongoDB Atlas cluster

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com) and create a free M0 cluster (replica set is enabled automatically, which Prisma requires for transactions).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions and save the username and password.
3. Under **Network Access**, click **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`). Vercel serverless functions use dynamic IPs, so `0.0.0.0/0` is required.
4. Click **Connect → Drivers** and copy your connection string, including the database name (e.g. `money-tracker`):
   ```
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/money-tracker?retryWrites=true&w=majority
   ```

### 2. Switch `prisma/schema.prisma` to MongoDB

1. Change `datasource db` provider from `"sqlite"` to `"mongodb"`.
2. Update each model's `id` field (`User`, `Account`, `Transaction`) from:
   ```prisma
   id String @id @default(cuid())
   ```
   to:
   ```prisma
   id String @id @default(auto()) @map("_id") @db.ObjectId
   ```
3. Update `Transaction.createdById` to:
   ```prisma
   createdById String @db.ObjectId
   ```
4. Regenerate Prisma Client locally to verify:
   ```bash
   npx prisma generate
   ```

### 3. Configure Vercel Environment Variables

Import the repository in [Vercel](https://vercel.com) and add the following **Production** environment variables:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Your MongoDB Atlas connection string |
| `AUTH_SECRET` | Strong random secret (`openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | `true` |

> Do **not** leave `ADMIN_PASSWORD`, `ADMIN_PIN`, or `VIEWER_PASSWORD` in Vercel runtime env vars once seeded — keep them only when running the seed script locally against production.

Also ensure Vercel's build command generates the Prisma client:
```bash
npx prisma generate && npm run build
```

### 4. Push schema indexes & run the seed script against production

From your local terminal, temporarily point `DATABASE_URL` and the seed variables at your production MongoDB Atlas URI and run:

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

Both users and the singleton `Account` document are upserted safely. Afterwards, users can rotate their passwords (and the admin can rotate their PIN) at any time from `/settings`.
