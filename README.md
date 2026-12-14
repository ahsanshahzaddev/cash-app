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

## Switching to MongoDB for Production

This project is pinned to **Prisma v6** (`prisma@6.19.3`) because Prisma v6 natively supports both SQLite and MongoDB.

When you are ready to deploy with MongoDB (e.g., MongoDB Atlas):

1. Update `prisma/schema.prisma`:
   - Change `datasource db` provider from `"sqlite"` to `"mongodb"`.
   - Change each model's `id` field from:
     ```prisma
     id String @id @default(cuid())
     ```
     to:
     ```prisma
     id String @id @default(auto()) @map("_id") @db.ObjectId
     ```
   - Change `Transaction.createdById` to `createdById String @db.ObjectId`.
2. Set `DATABASE_URL` in your production environment to your MongoDB connection string (MongoDB Atlas uses a replica set by default, which Prisma requires).
3. Regenerate the client, push indexes, and seed:
   ```bash
   npx prisma generate
   npx prisma db push
   npx tsx scripts/seed.ts
   ```
