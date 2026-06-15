# TTLCC Certificates System

Internal web app for the **Technology Transfer, Licensing and Commercialization Center (TTLCC)** at HIT. It manages courses, training batches, and student certificates/transcripts — including PDF generation, bulk export, and an audit log of all changes.

## Tech stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Database:** PostgreSQL via Prisma 7 (`@prisma/adapter-pg`)
- **Auth:** [better-auth](https://www.better-auth.com/) with Google as the only social provider
- **UI:** Tailwind CSS 4, Radix UI / `radix-ui` package, shadcn-style components in `components/ui`
- **PDF generation:** `@react-pdf/renderer`, bulk export zipped with `jszip`
- **Other:** `xlsx` for spreadsheet import/export, `lucide-react` icons, `next-themes` for dark mode

## Getting started

### Prerequisites

- Node.js 24+ (project was built/tested on v24)
- A PostgreSQL database (local or hosted)
- A Google OAuth client (for sign-in)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root with:

```bash
DATABASE_URL=postgresql://user:password@host:port/dbname

GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

BETTER_AUTH_SECRET=...      # random string, e.g. `openssl rand -base64 32`
BETTER_AUTH_URL=http://localhost:3000
```

The Google OAuth redirect URI should be `${BETTER_AUTH_URL}/api/auth/callback/google`.

### 3. Set up the database

```bash
npx prisma migrate dev   # applies migrations + generates the Prisma client
npm run db:seed          # seeds an admin member, sample courses, and a sample batch/certificate
```

### 4. Run the dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/certificates` (and then `/login` if you're not signed in).

## Authentication & access control

- Sign-in is **Google OAuth only**, handled by `better-auth` (`lib/auth.ts`, `app/api/auth/[...all]/route.ts`).
- Before a Google account can be created as a `user`, its email must already exist in the **`member`** table (`lib/auth.ts` `databaseHooks.user.create.before`). If it's not a member, sign-in is rejected.
- Each `member` row has a `role` (`"admin"` or `"member"`). Use `requireAdmin()` from `lib/api.ts` to gate admin-only routes (e.g. audit logs); use `getRequiredSession()` for any route that just needs an authenticated user.
- `proxy.ts` is the route-matcher middleware: it redirects `/` → `/certificates`, allows `/login`, `/unauthorized`, and `/api/auth/*` through unauthenticated, and otherwise requires a valid session cookie or redirects to `/login`.
- To get a working dev account: add your email to the `member` table (manually or via `prisma studio`) with the desired `role`, *then* sign in with that Google account.

## Project structure

```
app/
  (main)/                 # Authenticated app shell (sidebar layout)
    certificates/         # Certificates + batches UI
    courses/              # Courses, modules, signatories UI
    users/                # Member management UI
    audit-logs/           # Admin-only audit log viewer
  api/                     # Route handlers (REST-ish JSON API)
    auth/[...all]/         # better-auth catch-all handler
    batches/, certificates/, courses/, members/, modules/, signatories/, audit-logs/
  login/, unauthorized/    # Public pages

components/
  ui/                      # shadcn/Radix primitives (button, dialog, sidebar, etc.)
  certificates/, courses/, audit-logs/, users/   # Feature-specific panels & tables

lib/
  auth.ts, auth-client.ts  # better-auth server/client config
  prisma.ts                # Prisma client singleton (pg adapter)
  api.ts                   # Shared route helpers: session/role checks, audit logging, JSON responses
  certificate-code.ts      # Certificate code generation/sequencing logic
  pdf.ts                   # Certificate/transcript PDF rendering helpers

prisma/
  schema.prisma            # Data model
  migrations/               # SQL migrations
  seed.ts                   # Seed script (admin member, sample courses/batch)

generated/prisma/           # Generated Prisma client (gitignored, run `prisma generate`)
proxy.ts                     # Auth-gating middleware (Next.js middleware)
```

## Data model overview

Defined in `prisma/schema.prisma`:

- **`user` / `account` / `session` / `verification`** — better-auth tables (Google OAuth sessions).
- **`member`** — allowlist of emails permitted to sign in, each with a `role` (`admin` | `member`). This is the gate checked by `lib/auth.ts`.
- **`course`** — a training course (`cert_type`: `TRAINING_CERTIFICATE` | `CERTIFICATE_OF_ATTENDANCE`, `show_score` toggles whether marks appear on certificates). Has many `module`s and `signatory`s (type `COURSE` or `INSTITUTIONAL`).
- **`batch`** — a cohort/intake of a course, identified by a unique `batch_code`, with start/end dates. Has many `certificate`s.
- **`certificate`** — one student's record within a batch: name, national ID, mark, pass/fail `decision`, and a unique `certificate_code` (format `HITLCYY.MMNNN`, see `lib/certificate-code.ts`).
- **`audit_log`** — append-only log of admin actions (`action`, `description`, `actor`, `createdAt`), written via `writeAuditLog()` in `lib/api.ts`.

## Certificate codes

`lib/certificate-code.ts` generates sequential codes like `HITLC26.06003` (`HITLC<YY>.<MM><sequence>`). `generateCertificateCodes()` scans existing certificate codes (including a legacy `.../NNN` format) to find the highest sequence number and continues from there — so codes stay unique and monotonically increasing per call, regardless of issue date.

## PDF generation

- `lib/pdf.ts` provides `fetchCertificateWithRelations`, `renderCertificatePdf`, and `certFilename`, built on `@react-pdf/renderer`.
- `components/certificates/certificate-document.tsx` and `transcript-document.tsx` are the actual PDF document templates (React components rendered to PDF, not HTML).
- Single certificate: `GET /api/certificates/[id]/generate` (and `/transcript` for transcripts).
- Bulk export: `POST /api/certificates/bulk-generate` — accepts `{ batchId }` or `{ certificateIds: string[] }`, generates a PDF per certificate, and returns them all as a single ZIP (via `jszip`).

## API conventions

Shared helpers live in `lib/api.ts`:

- `getRequiredSession()` — returns `{ session, error }`; use `if (error) return error;` to short-circuit unauthenticated requests with a `401`.
- `requireAdmin()` — same pattern, but also requires `member.role === "admin"` (`403` otherwise).
- `ok()`, `created()`, `notFound()`, `badRequest()`, `serverError()` — consistent JSON response helpers.
- `diffFields(before, after, labelMap?)` — produces a human-readable diff string (e.g. `instructor: "Dr. A" → "Dr. B"`) for audit log descriptions.
- `writeAuditLog({ action, description, actorEmail })` — call this after any create/update/delete on courses, batches, certificates, members, etc.

Route handlers generally follow: auth check → validate body → Prisma query → audit log (for mutations) → JSON response.

## Useful scripts

```bash
npm run dev       # start dev server (Next.js + Turbopack/Webpack)
npm run build     # prisma generate + next build
npm run start     # run production build
npm run lint      # ESLint
npm run db:seed   # run prisma/seed.ts
npx prisma studio # browse/edit the database
npx prisma migrate dev --name <change>   # create + apply a new migration
```

## Notes & gotchas

- `generated/prisma/` is gitignored — run `npx prisma generate` (or `npm run build`, which does this automatically) after pulling schema changes or a fresh `npm install`.
- The "Transcripts" sidebar nav item is currently commented out in `components/app-sidebar.tsx`; transcript generation is reachable via the certificate detail view / API route.
- Signing in with a Google account that isn't in the `member` table will silently fail to create a user — check `lib/auth.ts` if you're debugging login issues.
