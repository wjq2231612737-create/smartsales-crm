# SmartSales CRM Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a locally runnable, deployable full stack CRM with three roles, organization data isolation, customer lifecycle management, AI assistance, automated tests, demo data, and deployment documentation.

**Architecture:** Use a modular Next.js App Router application with Route Handlers, service modules, Supabase Auth, PostgreSQL RLS, and SQL migrations. Keep authorization in page visibility, service guards, and RLS, while keeping OpenAI calls in a server only module with structured output validation and graceful degradation.

**Tech Stack:** Next.js App Router, React, TypeScript strict mode, Tailwind CSS, shadcn style components, Lucide Icons, Recharts, React Hook Form, Zod, Supabase Auth and PostgreSQL, OpenAI JavaScript SDK, Vitest, Testing Library, Playwright, pnpm, GitHub Actions, Vercel.

## Global Constraints

1. Use Node.js 20.9 or newer. The bundled workspace runtime is Node.js 24.14.0.
2. Use pnpm and commit `pnpm-lock.yaml`.
3. Keep `SUPABASE_SERVICE_ROLE_KEY` and `OPENAI_API_KEY` server only.
4. Every business table contains `organization_id` and has RLS enabled.
5. Every API obtains user and organization identity from the server session.
6. Every API response includes `request_id`.
7. Customer page size defaults to 20 and cannot exceed 100.
8. User supplied notes and follow up content render as plain text.
9. Desktop support targets 1280 pixels and mobile support targets 390 pixels.
10. Unit tests contain at least 12 cases, integration tests at least 10 cases, and end to end tests at least 6 flows.
11. Final checks are `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm test:e2e`.
12. Keep changes inside `crm_system` because the parent repository contains unrelated user work.

## File Structure

```text
app/
  (auth)/login/page.tsx
  (dashboard)/layout.tsx
  (dashboard)/dashboard/page.tsx
  (dashboard)/customers/
  (dashboard)/opportunities/
  (dashboard)/tasks/page.tsx
  (dashboard)/team/page.tsx
  (dashboard)/activity/page.tsx
  (dashboard)/settings/profile/page.tsx
  api/
components/
  ui/
  layout/
  dashboard/
  customers/
  contacts/
  follow-ups/
  opportunities/
  tasks/
  team/
  ai/
lib/
  ai/
  auth/
  errors/
  permissions/
  supabase/
  validation/
services/
  activity/
  customers/
  dashboard/
  opportunities/
  tasks/
  team/
supabase/
  migrations/
  tests/
  config.toml
  seed.sql
tests/
  unit/
  integration/
  e2e/
types/
```

## Phase 0: Engineering Foundation

### Task 1: Application shell and quality harness

**Files:**

- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `eslint.config.mjs`
- Create: `.prettierrc.json`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `playwright.config.ts`
- Create: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `app/globals.css`
- Create: `tests/unit/app-shell.test.tsx`
- Create: `.github/workflows/ci.yml`

**Interfaces:**

- Produces: `cn(...inputs: ClassValue[]): string` in `lib/utils.ts`
- Produces: scripts `dev`, `build`, `lint`, `typecheck`, `test`, `test:watch`, `test:e2e`, `supabase:start`, `supabase:reset`

- [ ] **Step 1: Create the package manifest and configuration**

Use stable package tags at install time and save the resolved versions to the lock file. Include runtime packages for Next.js, React, Supabase SSR, Zod, forms, icons, charts, date handling, class composition, toast UI, and OpenAI. Include development packages for TypeScript, ESLint, Prettier, Tailwind CSS, Vitest, jsdom, Testing Library, Playwright, and Supabase CLI.

```json
{
  "name": "smartsales-crm",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "supabase:start": "supabase start",
    "supabase:reset": "supabase db reset"
  }
}
```

- [ ] **Step 2: Write the shell smoke test**

```tsx
import { render, screen } from '@testing-library/react'
import Home from '@/app/page'

it('shows the product identity', () => {
  render(<Home />)
  expect(screen.getByText('智销 CRM')).toBeInTheDocument()
})
```

- [ ] **Step 3: Run the smoke test and verify failure**

Run: `pnpm test tests/unit/app-shell.test.tsx`

Expected: FAIL because `app/page.tsx` does not exist.

- [ ] **Step 4: Implement the root layout and landing redirect**

Create a Chinese language root layout, global design tokens, and a root page that links to login before authentication wiring exists.

```tsx
export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50">
      <div className="text-center">
        <h1 className="text-3xl font-semibold text-slate-950">智销 CRM</h1>
        <p className="mt-2 text-slate-600">让每一次跟进都清晰可见</p>
      </div>
    </main>
  )
}
```

- [ ] **Step 5: Install packages and run the foundation checks**

Run: `pnpm install`

Run: `pnpm lint && pnpm typecheck && pnpm test tests/unit/app-shell.test.tsx && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit the foundation**

```text
git add package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json next.config.ts postcss.config.mjs eslint.config.mjs .prettierrc.json .gitignore .env.example vitest.config.ts vitest.setup.ts playwright.config.ts app lib tests .github
git commit -m "chore: initialize SmartSales CRM"
```

### Task 2: Design system and responsive dashboard layout

**Files:**

- Create: `components/ui/button.tsx`
- Create: `components/ui/card.tsx`
- Create: `components/ui/input.tsx`
- Create: `components/ui/select.tsx`
- Create: `components/ui/badge.tsx`
- Create: `components/ui/dialog.tsx`
- Create: `components/ui/sheet.tsx`
- Create: `components/ui/table.tsx`
- Create: `components/ui/skeleton.tsx`
- Create: `components/ui/empty-state.tsx`
- Create: `components/ui/alert.tsx`
- Create: `components/ui/toaster.tsx`
- Create: `components/layout/sidebar.tsx`
- Create: `components/layout/mobile-nav.tsx`
- Create: `components/layout/topbar.tsx`
- Create: `components/layout/app-shell.tsx`
- Create: `tests/unit/app-layout.test.tsx`

**Interfaces:**

- Produces: `AppShell({ user, role, children })`
- Produces: `EmptyState({ icon, title, description, action })`
- Consumes: `cn` from Task 1

- [ ] **Step 1: Write responsive navigation tests**

Test that the desktop sidebar contains 首页、客户、商机、任务、团队 and that 活动日志 is hidden for a sales role.

- [ ] **Step 2: Run the focused test and verify failure**

Run: `pnpm test tests/unit/app-layout.test.tsx`

Expected: FAIL because layout components are missing.

- [ ] **Step 3: Implement the balanced workspace system**

Use `#0f2d45` for the primary sidebar, `#2563eb` for main actions, `#f5f7fb` for the page background, white content cards, 12 pixel card radii, visible focus rings, and text labels beside all status colors.

- [ ] **Step 4: Implement desktop and mobile navigation**

Desktop uses a fixed 240 pixel sidebar. Mobile uses a top bar and Sheet navigation below 768 pixels. Keep the page body free of horizontal overflow.

- [ ] **Step 5: Run layout tests and accessibility checks**

Run: `pnpm test tests/unit/app-layout.test.tsx`

Run: `pnpm typecheck && pnpm lint`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit the design system**

```text
git add components app/globals.css tests/unit/app-layout.test.tsx
git commit -m "feat: add responsive CRM application shell"
```

## Phase 1: Database, Authentication, and Permissions

### Task 3: Domain types, validation, and business rules

**Files:**

- Create: `types/domain.ts`
- Create: `lib/validation/common.ts`
- Create: `lib/validation/customers.ts`
- Create: `lib/validation/contacts.ts`
- Create: `lib/validation/follow-ups.ts`
- Create: `lib/validation/opportunities.ts`
- Create: `lib/validation/tasks.ts`
- Create: `lib/validation/team.ts`
- Create: `lib/validation/ai.ts`
- Create: `lib/business/opportunities.ts`
- Create: `lib/business/tasks.ts`
- Create: `tests/unit/customer-validation.test.ts`
- Create: `tests/unit/business-rules.test.ts`
- Create: `tests/unit/ai-validation.test.ts`

**Interfaces:**

- Produces: `customerCreateSchema`, `customerUpdateSchema`, `customerQuerySchema`
- Produces: `normalizeOpportunityProbability(stage, probability): number`
- Produces: `isTaskOverdue(task, now): boolean`
- Produces: `customerSummarySchema`, `followUpSuggestionSchema`

- [ ] **Step 1: Write failing validation and rule tests**

```ts
expect(customerCreateSchema.safeParse({ name: '' }).success).toBe(false)
expect(normalizeOpportunityProbability('won', 20)).toBe(100)
expect(normalizeOpportunityProbability('lost', 80)).toBe(0)
expect(isTaskOverdue({ dueAt: '2026-07-14T00:00:00Z', status: 'todo' }, new Date('2026-07-15T00:00:00Z'))).toBe(true)
```

- [ ] **Step 2: Run tests and verify failure**

Run: `pnpm test tests/unit/customer-validation.test.ts tests/unit/business-rules.test.ts tests/unit/ai-validation.test.ts`

Expected: FAIL because schemas and business functions are missing.

- [ ] **Step 3: Implement strict domain schemas**

Customer names have a 100 character maximum. Notes and follow up content have a 5000 character maximum. Email and phone fields accept an empty string and normalize it to null. Query schemas reject unknown keys and whitelist sort fields.

- [ ] **Step 4: Implement business rule helpers**

```ts
export function normalizeOpportunityProbability(stage: OpportunityStage, probability: number) {
  if (stage === 'won') return 100
  if (stage === 'lost') return 0
  return Math.min(100, Math.max(0, probability))
}
```

- [ ] **Step 5: Run the unit suite**

Run: `pnpm test tests/unit/customer-validation.test.ts tests/unit/business-rules.test.ts tests/unit/ai-validation.test.ts`

Expected: at least 12 assertions pass.

- [ ] **Step 6: Commit domain rules**

```text
git add types lib/validation lib/business tests/unit
git commit -m "feat: add CRM domain validation and rules"
```

### Task 4: Error model and API response utilities

**Files:**

- Create: `lib/errors/app-error.ts`
- Create: `lib/errors/map-error.ts`
- Create: `lib/api/request-id.ts`
- Create: `lib/api/responses.ts`
- Create: `lib/api/route.ts`
- Create: `tests/unit/error-mapping.test.ts`

**Interfaces:**

- Produces: `AppError(code, message, status, fields?)`
- Produces: `ok(data, requestId, meta?)`
- Produces: `fail(error, requestId)`
- Produces: `withApiRoute(handler)`

- [ ] **Step 1: Write unified response tests**

Assert that Zod errors map to `VALIDATION_ERROR`, missing sessions map to `UNAUTHENTICATED`, permission failures map to `FORBIDDEN`, and unknown errors map to `INTERNAL_ERROR` without leaking stack text.

- [ ] **Step 2: Verify the tests fail**

Run: `pnpm test tests/unit/error-mapping.test.ts`

Expected: FAIL because error utilities are missing.

- [ ] **Step 3: Implement the error model and route wrapper**

```ts
export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status: number,
    public readonly fields?: Record<string, string>,
  ) {
    super(message)
  }
}
```

Generate request IDs with `crypto.randomUUID()`. Log request ID, method, path, status, and safe error message only.

- [ ] **Step 4: Run tests and static checks**

Run: `pnpm test tests/unit/error-mapping.test.ts && pnpm typecheck && pnpm lint`

Expected: all commands exit with code 0.

- [ ] **Step 5: Commit API infrastructure**

```text
git add lib/api lib/errors tests/unit/error-mapping.test.ts
git commit -m "feat: add unified API responses"
```

### Task 5: Supabase schema, RLS, audit triggers, and seed data

**Files:**

- Create: `supabase/config.toml`
- Create: `supabase/migrations/202607150001_core_schema.sql`
- Create: `supabase/migrations/202607150002_rls_policies.sql`
- Create: `supabase/migrations/202607150003_business_functions.sql`
- Create: `supabase/seed.sql`
- Create: `supabase/tests/rls.sql`

**Interfaces:**

- Produces: all tables and enums from the design spec
- Produces: SQL helpers `current_profile()`, `current_organization_id()`, `current_app_role()`
- Produces: RPC functions `change_opportunity_stage`, `create_follow_up`, `admin_update_profile`

- [ ] **Step 1: Initialize local Supabase configuration**

Use a project ID unique to this folder, set site URL to `http://127.0.0.1:3000`, enable email auth, and reference `supabase/seed.sql` in the seed configuration.

- [ ] **Step 2: Write the RLS SQL test first**

Create two organizations and two sales users. Set JWT claims for each user and assert that user A cannot select user B's customer while a manager in user A's organization can select all organization A customers.

- [ ] **Step 3: Add schema migration**

Create enums, tables, foreign keys, checks, partial unique index for primary contacts, lookup indexes, updated timestamp trigger, `must_change_password` profile flag, and AI request log table. Enable RLS on every business table.

- [ ] **Step 4: Add policies and atomic business functions**

Policies use `auth.uid()`, organization membership, active account state, and role helpers. RPC functions validate membership before writes. Database triggers record every successful business write, with dedicated metadata for owner, role, account state, deletion, and opportunity stage changes.

- [ ] **Step 5: Add deterministic seed data**

Seed one organization, admin, manager, sales profile records linked to local Auth users, 30 customers, 50 follow ups, 12 opportunities, and 20 tasks. Use only fictional Chinese names, companies, emails, and phone numbers.

- [ ] **Step 6: Start and reset the local database**

Run: `pnpm supabase:start`

Run: `pnpm supabase:reset`

Run: `pnpm exec supabase test db supabase/tests/rls.sql`

Expected: migrations apply, seed completes, and SQL assertions pass.

- [ ] **Step 7: Commit database assets**

```text
git add supabase
git commit -m "feat: add CRM database and RLS policies"
```

### Task 6: Supabase clients, authentication, and protected routing

**Files:**

- Create: `lib/supabase/browser.ts`
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/admin.ts`
- Create: `lib/auth/session.ts`
- Create: `lib/auth/actions.ts`
- Create: `proxy.ts`
- Create: `app/(auth)/login/page.tsx`
- Create: `components/auth/login-form.tsx`
- Create: `app/(dashboard)/layout.tsx`
- Create: `app/auth/callback/route.ts`
- Create: `tests/integration/auth.test.ts`

**Interfaces:**

- Produces: `createBrowserClient()`
- Produces: `createServerClient()`
- Produces: `createAdminClient()` in a server only module
- Produces: `requireSession(): Promise<AuthContext>`
- Produces: `signInAction`, `signOutAction`, `updatePasswordAction`

- [ ] **Step 1: Write auth integration tests**

Test invalid credentials, protected route redirection, inactive account rejection, and safe generic login errors.

- [ ] **Step 2: Verify auth tests fail**

Run: `pnpm test tests/integration/auth.test.ts`

Expected: FAIL because clients and session guards are missing.

- [ ] **Step 3: Implement SSR cookie clients and session guard**

Use `@supabase/ssr` cookie adapters. `requireSession` loads the Auth user and profile, rejects inactive profiles, and returns `{ userId, organizationId, role, fullName, email }`.

- [ ] **Step 4: Implement login and protected layout**

The login page shows demo account guidance. The dashboard layout calls `requireSession`, renders `AppShell`, passes the role to navigation, and redirects profiles with `must_change_password` to the password update flow. A successful password update clears this flag.

- [ ] **Step 5: Run auth tests and build**

Run: `pnpm test tests/integration/auth.test.ts && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit authentication**

```text
git add lib/supabase lib/auth proxy.ts app components/auth tests/integration/auth.test.ts
git commit -m "feat: add Supabase authentication"
```

### Task 7: Permission service and secure resource loading

**Files:**

- Create: `lib/permissions/capabilities.ts`
- Create: `lib/permissions/guards.ts`
- Create: `lib/permissions/resources.ts`
- Create: `tests/unit/permissions.test.ts`
- Create: `tests/integration/customer-access.test.ts`

**Interfaces:**

- Produces: `canManageTeam(role)`, `canViewActivity(role)`, `canViewTeamTasks(role)`
- Produces: `assertRole(context, roles)`
- Produces: `loadAuthorizedCustomer(client, context, customerId)`

- [ ] **Step 1: Write permission matrix tests**

Test every role against member management, team metrics, activity access, customer ownership, and follow up editing.

- [ ] **Step 2: Write cross owner access integration tests**

Assert that sales user A receives no customer data for sales user B's customer and that manager A can read both customers within the same organization.

- [ ] **Step 3: Implement capability and resource guards**

Resource loaders query through the user session client and convert both missing rows and inaccessible rows into `NOT_FOUND`.

- [ ] **Step 4: Run permission tests**

Run: `pnpm test tests/unit/permissions.test.ts tests/integration/customer-access.test.ts`

Expected: all permission matrix and isolation assertions pass.

- [ ] **Step 5: Commit permissions**

```text
git add lib/permissions tests/unit/permissions.test.ts tests/integration/customer-access.test.ts
git commit -m "feat: enforce CRM permissions"
```

## Phase 2: Customers, Contacts, and Follow Ups

### Task 8: Customer service and API

**Files:**

- Create: `services/customers/customer-service.ts`
- Create: `services/customers/customer-mappers.ts`
- Create: `app/api/customers/route.ts`
- Create: `app/api/customers/[id]/route.ts`
- Create: `tests/integration/customers-api.test.ts`

**Interfaces:**

- Produces: `listCustomers(context, query)`
- Produces: `createCustomer(context, input, allowDuplicateEmail)`
- Produces: `getCustomer(context, id)`
- Produces: `updateCustomer(context, id, input)`
- Produces: `softDeleteCustomer(context, id)`

- [ ] **Step 1: Write customer API integration tests**

Cover role scoped listing, server pagination, query rejection, duplicate email conflict, duplicate confirmation, editing, ownership transfer, soft deletion, and unified validation errors.

- [ ] **Step 2: Verify focused tests fail**

Run: `pnpm test tests/integration/customers-api.test.ts`

Expected: FAIL because routes are missing.

- [ ] **Step 3: Implement service queries and mutations**

Use whitelisted sort columns and normalized filters. Derive owner and organization rules from `AuthContext`. Never accept organization identity from input.

- [ ] **Step 4: Implement route handlers with unified responses**

GET supports `q`, `owner_id`, `status`, `level`, `source`, `sort_by`, `sort_order`, `page`, and `page_size`. POST supports `allow_duplicate_email=true` only after an initial conflict.

- [ ] **Step 5: Run customer API tests**

Run: `pnpm test tests/integration/customers-api.test.ts && pnpm typecheck && pnpm lint`

Expected: all customer API cases pass.

- [ ] **Step 6: Commit customer API**

```text
git add services/customers app/api/customers tests/integration/customers-api.test.ts
git commit -m "feat: add secure customer API"
```

### Task 9: Customer list, forms, and detail workspace

**Files:**

- Create: `app/(dashboard)/customers/page.tsx`
- Create: `app/(dashboard)/customers/loading.tsx`
- Create: `app/(dashboard)/customers/error.tsx`
- Create: `app/(dashboard)/customers/new/page.tsx`
- Create: `app/(dashboard)/customers/[id]/page.tsx`
- Create: `app/(dashboard)/customers/[id]/edit/page.tsx`
- Create: `components/customers/customer-list.tsx`
- Create: `components/customers/customer-card.tsx`
- Create: `components/customers/customer-filters.tsx`
- Create: `components/customers/customer-form.tsx`
- Create: `components/customers/customer-header.tsx`
- Create: `components/customers/customer-tabs.tsx`
- Create: `tests/unit/customer-list.test.tsx`

**Interfaces:**

- Consumes: customer API from Task 8
- Produces: reusable `CustomerForm` and `CustomerTabs`

- [ ] **Step 1: Write customer UI tests**

Test search input, active filter labels, empty state, mobile card content, field errors, duplicate email confirmation, submit loading state, and delete confirmation.

- [ ] **Step 2: Verify UI tests fail**

Run: `pnpm test tests/unit/customer-list.test.tsx`

Expected: FAIL because customer components are missing.

- [ ] **Step 3: Implement server driven list and responsive cards**

Keep filters in URL search parameters. Desktop renders a table. Mobile renders cards with name, company, owner, status, level, and next follow up time.

- [ ] **Step 4: Implement create, edit, and detail pages**

Use React Hook Form with Zod. Customer detail renders overview, contacts, follow ups, opportunities, tasks, and AI sections with independent empty and error states.

- [ ] **Step 5: Run customer UI tests and build**

Run: `pnpm test tests/unit/customer-list.test.tsx && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit customer pages**

```text
git add app/'(dashboard)'/customers components/customers tests/unit/customer-list.test.tsx
git commit -m "feat: add customer workspace"
```

### Task 10: Contacts and follow up timeline

**Files:**

- Create: `services/customers/contact-service.ts`
- Create: `services/customers/follow-up-service.ts`
- Create: `app/api/customers/[id]/contacts/route.ts`
- Create: `app/api/contacts/[id]/route.ts`
- Create: `app/api/customers/[id]/follow_ups/route.ts`
- Create: `app/api/follow_ups/[id]/route.ts`
- Create: `components/contacts/contact-list.tsx`
- Create: `components/contacts/contact-form.tsx`
- Create: `components/follow-ups/follow-up-timeline.tsx`
- Create: `components/follow-ups/follow-up-form.tsx`
- Create: `tests/integration/contacts-follow-ups.test.ts`

**Interfaces:**

- Produces: contact CRUD and follow up CRUD handlers
- Produces: `createFollowUp(context, customerId, input)` with optional customer next follow up synchronization

- [ ] **Step 1: Write contact and follow up integration tests**

Cover one primary contact per customer, deleting a primary without auto replacement, timeline descending order, sales ownership checks, author edit checks, and synchronized next follow up time.

- [ ] **Step 2: Verify focused tests fail**

Run: `pnpm test tests/integration/contacts-follow-ups.test.ts`

Expected: FAIL because services and routes are missing.

- [ ] **Step 3: Implement contact and follow up services and routes**

Convert the partial unique index violation into `CONFLICT`. Use the database RPC for follow up creation plus optional customer update.

- [ ] **Step 4: Implement dialog forms and timeline**

Timeline items display type icon, occurred time, content, result, next action, author, and next follow up time. Forms provide visible labels and field level errors.

- [ ] **Step 5: Run tests and build**

Run: `pnpm test tests/integration/contacts-follow-ups.test.ts && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit contacts and follow ups**

```text
git add services/customers app/api components/contacts components/follow-ups tests/integration/contacts-follow-ups.test.ts
git commit -m "feat: add contacts and follow up timeline"
```

## Phase 3: Opportunities, Tasks, Dashboard, Team, and Audit

### Task 11: Opportunity service, API, board, and detail

**Files:**

- Create: `services/opportunities/opportunity-service.ts`
- Create: `app/api/opportunities/route.ts`
- Create: `app/api/opportunities/[id]/route.ts`
- Create: `app/api/opportunities/[id]/stage/route.ts`
- Create: `app/(dashboard)/opportunities/page.tsx`
- Create: `app/(dashboard)/opportunities/[id]/page.tsx`
- Create: `components/opportunities/opportunity-board.tsx`
- Create: `components/opportunities/opportunity-column.tsx`
- Create: `components/opportunities/opportunity-card.tsx`
- Create: `components/opportunities/opportunity-form.tsx`
- Create: `tests/integration/opportunities.test.ts`

**Interfaces:**

- Produces: opportunity CRUD and `changeStage(context, id, stage)`
- Consumes: `normalizeOpportunityProbability`

- [ ] **Step 1: Write opportunity integration tests**

Cover role scope, customer authorization, create and edit, stage change, won and lost probability rules, audit insertion, deletion, and safe resource errors.

- [ ] **Step 2: Verify tests fail**

Run: `pnpm test tests/integration/opportunities.test.ts`

Expected: FAIL because opportunity modules are missing.

- [ ] **Step 3: Implement service and API**

Use the stage RPC for atomic stage, probability, and audit updates. Return derived `status` as `open`, `won`, or `lost`.

- [ ] **Step 4: Implement responsive opportunity board**

Desktop uses six columns. Mobile uses a stage selector and stacked cards. Each card exposes an operation menu for stage changes.

- [ ] **Step 5: Run tests and build**

Run: `pnpm test tests/integration/opportunities.test.ts && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit opportunities**

```text
git add services/opportunities app/api/opportunities app/'(dashboard)'/opportunities components/opportunities tests/integration/opportunities.test.ts
git commit -m "feat: add opportunity pipeline"
```

### Task 12: Task service, API, and task views

**Files:**

- Create: `services/tasks/task-service.ts`
- Create: `app/api/tasks/route.ts`
- Create: `app/api/tasks/[id]/route.ts`
- Create: `app/(dashboard)/tasks/page.tsx`
- Create: `components/tasks/task-list.tsx`
- Create: `components/tasks/task-card.tsx`
- Create: `components/tasks/task-form.tsx`
- Create: `components/tasks/task-filters.tsx`
- Create: `tests/integration/tasks.test.ts`

**Interfaces:**

- Produces: task CRUD and query modes `mine`, `team`, `today`, `overdue`
- Consumes: `isTaskOverdue`

- [ ] **Step 1: Write task integration tests**

Cover role scope, assignee access, team view restriction, today due filtering, overdue calculation, completion timestamp, cancellation, and validation errors.

- [ ] **Step 2: Verify tests fail**

Run: `pnpm test tests/integration/tasks.test.ts`

Expected: FAIL because task modules are missing.

- [ ] **Step 3: Implement task service and routes**

Compute overdue from `due_at` and active status at response time. Set `completed_at` when status becomes done and clear it when status moves away from done.

- [ ] **Step 4: Implement responsive task views**

Provide 我的任务、团队任务、今日到期、已逾期 tabs. Hide team view for sales. Render priorities with icon, text, and color.

- [ ] **Step 5: Run tests and build**

Run: `pnpm test tests/integration/tasks.test.ts && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit tasks**

```text
git add services/tasks app/api/tasks app/'(dashboard)'/tasks components/tasks tests/integration/tasks.test.ts
git commit -m "feat: add CRM task management"
```

### Task 13: Role scoped dashboard

**Files:**

- Create: `services/dashboard/dashboard-service.ts`
- Create: `app/api/dashboard/summary/route.ts`
- Create: `app/(dashboard)/dashboard/page.tsx`
- Create: `components/dashboard/metric-card.tsx`
- Create: `components/dashboard/opportunity-chart.tsx`
- Create: `components/dashboard/recent-activity.tsx`
- Create: `components/dashboard/due-tasks.tsx`
- Create: `tests/integration/dashboard.test.ts`

**Interfaces:**

- Produces: `getDashboardSummary(context)` with six required metrics, stage distribution, due tasks, and ten recent activities

- [ ] **Step 1: Write dashboard scope tests**

Assert manager totals cover the organization and sales totals cover only authorized customers, opportunities, tasks, and activities. Assert soft deleted customers are excluded.

- [ ] **Step 2: Verify tests fail**

Run: `pnpm test tests/integration/dashboard.test.ts`

Expected: FAIL because dashboard modules are missing.

- [ ] **Step 3: Implement dashboard aggregation service and route**

Return customer total, monthly new customers, follow up due count, overdue task count, active opportunity amount, monthly won amount, stage distribution, due tasks, and recent activity.

- [ ] **Step 4: Implement dashboard UI**

Use accessible metric cards and Recharts stage distribution with text labels and a fallback table for screen readers.

- [ ] **Step 5: Run tests and build**

Run: `pnpm test tests/integration/dashboard.test.ts && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit dashboard**

```text
git add services/dashboard app/api/dashboard app/'(dashboard)'/dashboard components/dashboard tests/integration/dashboard.test.ts
git commit -m "feat: add role scoped sales dashboard"
```

### Task 14: Team management, audit log, and profile settings

**Files:**

- Create: `services/team/team-service.ts`
- Create: `services/activity/activity-service.ts`
- Create: `app/api/team/route.ts`
- Create: `app/api/team/[id]/route.ts`
- Create: `app/api/activity/route.ts`
- Create: `app/(dashboard)/team/page.tsx`
- Create: `app/(dashboard)/activity/page.tsx`
- Create: `app/(dashboard)/settings/profile/page.tsx`
- Create: `components/team/team-table.tsx`
- Create: `components/team/member-form.tsx`
- Create: `components/team/member-actions.tsx`
- Create: `components/activity/activity-table.tsx`
- Create: `components/settings/profile-form.tsx`
- Create: `tests/integration/team-activity.test.ts`

**Interfaces:**

- Produces: `listMembers`, `createMember`, `updateMember`, `listActivity`
- Consumes: server only admin Supabase client after explicit admin guard

- [ ] **Step 1: Write team and audit tests**

Cover admin member creation, role update, deactivate, reactivate, manager read only access, sales denial, activity admin only access, and audit records for role and status changes.

- [ ] **Step 2: Verify tests fail**

Run: `pnpm test tests/integration/team-activity.test.ts`

Expected: FAIL because services and routes are missing.

- [ ] **Step 3: Implement team and activity services**

Member creation uses `auth.admin.createUser` only after `assertRole(context, ['admin'])`. Generate the initial password in the admin form, do not log it, and display it once after creation.

- [ ] **Step 4: Implement team, activity, and profile pages**

Role and account controls are visible only to admins. Activity includes time, actor, entity, action, and safe metadata. Profile settings update full name and expose password change.

- [ ] **Step 5: Run tests and build**

Run: `pnpm test tests/integration/team-activity.test.ts && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 6: Commit administration features**

```text
git add services/team services/activity app/api/team app/api/activity app/'(dashboard)'/team app/'(dashboard)'/activity app/'(dashboard)'/settings components/team components/activity components/settings tests/integration/team-activity.test.ts
git commit -m "feat: add team and audit administration"
```

## Phase 4: AI Customer Assistant

### Task 15: OpenAI service, limits, routes, and customer assistant UI

**Files:**

- Create: `lib/ai/client.ts`
- Create: `lib/ai/prompts.ts`
- Create: `lib/ai/context.ts`
- Create: `lib/ai/rate-limit.ts`
- Create: `lib/ai/generate.ts`
- Create: `app/api/ai/customer_summary/route.ts`
- Create: `app/api/ai/follow_up_suggestion/route.ts`
- Create: `components/ai/customer-assistant.tsx`
- Create: `components/ai/summary-result.tsx`
- Create: `components/ai/suggestion-result.tsx`
- Create: `tests/unit/ai-service.test.ts`
- Create: `tests/integration/ai-routes.test.ts`

**Interfaces:**

- Produces: `buildCustomerAiContext(context, customerId)`
- Produces: `generateStructuredResult({ type, input, schema, timeoutMs })`
- Produces: `assertAiRateLimit(context, customerId, generationType)`

- [ ] **Step 1: Read current official OpenAI Responses API guidance**

Use the local OpenAI documentation skill and official OpenAI sources. Confirm the JavaScript SDK call for Responses API structured JSON and usage token fields before implementation.

- [ ] **Step 2: Write AI unit and integration tests**

Use a fake OpenAI client. Cover successful structured output, invalid output followed by one successful retry, two invalid outputs, 20 second timeout mapping, missing key degradation, hourly user limit, 30 second customer cooldown, and authorized data minimization.

- [ ] **Step 3: Verify tests fail**

Run: `pnpm test tests/unit/ai-service.test.ts tests/integration/ai-routes.test.ts`

Expected: FAIL because AI modules are missing.

- [ ] **Step 4: Implement prompt versions and minimal context**

Input contains customer basics, ten most recent follow ups, open opportunities, and incomplete tasks. Prompt constants use explicit version identifiers. Never accept prompt or model values from clients.

- [ ] **Step 5: Implement structured generation, retry, timeout, and logging**

Validate every output with Zod. Retry exactly once after validation failure. Use `AbortSignal.timeout(20000)`. Save model, prompt version, token counts, duration, generator, and output on success.

- [ ] **Step 6: Implement limits and routes**

Use `ai_request_logs` and a database function for atomic hourly and cooldown checks. Return `RATE_LIMITED` or `AI_UNAVAILABLE` with clear Chinese messages.

- [ ] **Step 7: Implement customer assistant UI**

Hide generation buttons when the server reports AI disabled. Label output as AI 建议草稿. Provide copy action and explicit confirm action before filling a follow up form.

- [ ] **Step 8: Run AI tests and build**

Run: `pnpm test tests/unit/ai-service.test.ts tests/integration/ai-routes.test.ts && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0 and no real OpenAI call occurs.

- [ ] **Step 9: Commit AI assistant**

```text
git add lib/ai app/api/ai components/ai tests/unit/ai-service.test.ts tests/integration/ai-routes.test.ts
git commit -m "feat: add resilient AI customer assistant"
```

## Phase 5: End to End Quality, Documentation, and Deployment

### Task 16: Global error, not found, loading, and mobile states

**Files:**

- Create: `app/not-found.tsx`
- Create: `app/global-error.tsx`
- Create: `app/(dashboard)/loading.tsx`
- Create: `components/ui/error-state.tsx`
- Create: `tests/unit/page-states.test.tsx`

**Interfaces:**

- Produces: reusable `ErrorState` and secure resource not found presentation

- [ ] **Step 1: Write state rendering tests**

Test secure not found copy, request ID display, retry action, loading labels, empty state actions, and mobile absence of body overflow.

- [ ] **Step 2: Verify tests fail**

Run: `pnpm test tests/unit/page-states.test.tsx`

Expected: FAIL because global states are missing.

- [ ] **Step 3: Implement global states and audit every business page**

Every business page receives loading, empty, error, and no result behavior. Global error exposes a retry button and request ID without a stack trace.

- [ ] **Step 4: Run state tests and build**

Run: `pnpm test tests/unit/page-states.test.tsx && pnpm typecheck && pnpm build`

Expected: all commands exit with code 0.

- [ ] **Step 5: Commit page states**

```text
git add app components/ui tests/unit/page-states.test.tsx
git commit -m "feat: complete CRM page states"
```

### Task 17: Playwright business journeys

**Files:**

- Create: `tests/e2e/fixtures.ts`
- Create: `tests/e2e/admin-team.spec.ts`
- Create: `tests/e2e/sales-customer.spec.ts`
- Create: `tests/e2e/follow-up-task.spec.ts`
- Create: `tests/e2e/opportunity.spec.ts`
- Create: `tests/e2e/manager-dashboard.spec.ts`
- Create: `tests/e2e/ai-assistant.spec.ts`
- Create: `tests/e2e/responsive.spec.ts`

**Interfaces:**

- Produces: login fixtures for admin, manager, and sales demo users
- Produces: fixed AI response fixture with no real API cost

- [ ] **Step 1: Implement deterministic login and data reset fixtures**

Start each suite from seeded Supabase data. Use unique suffixes for records created by tests and clean them through authenticated API helpers.

- [ ] **Step 2: Implement six required journeys**

Test admin member creation, sales customer and contact creation, follow up and task creation, opportunity stage change, manager team data, and AI suggestion with fixed response.

- [ ] **Step 3: Implement security and responsive journeys**

Test sales access to another owner's customer ID and verify no data leakage. Test 390 by 844 viewport for login, customer creation, follow up creation, task creation, and opportunity stage change.

- [ ] **Step 4: Run end to end tests**

Run: `pnpm test:e2e`

Expected: at least six required journeys pass, security isolation passes, and responsive pages have no body overflow.

- [ ] **Step 5: Commit end to end coverage**

```text
git add tests/e2e playwright.config.ts
git commit -m "test: add CRM end to end journeys"
```

### Task 18: README, architecture documentation, security headers, and release verification

**Files:**

- Create: `README.md`
- Create: `docs/architecture.md`
- Create: `docs/permissions.md`
- Create: `docs/ai-data-flow.md`
- Create: `docs/deployment.md`
- Create: `docs/screenshots/README.md`
- Modify: `next.config.ts`
- Modify: `.github/workflows/ci.yml`
- Modify: `.env.example`

**Interfaces:**

- Produces: 30 minute onboarding path, demo account guide, deployment path, rollback guide, and resume description

- [ ] **Step 1: Add production security headers**

Configure content type protection, frame protection, referrer policy, permissions policy, and a CSP compatible with Next.js and required Supabase connections.

- [ ] **Step 2: Complete CI workflow**

Use Node.js 24, pnpm lockfile installation, lint, typecheck, unit and integration tests, and production build. Keep real secrets in GitHub Secrets only.

- [ ] **Step 3: Write complete project documentation**

README includes project purpose, feature list, visual overview, architecture, technology stack, prerequisites, bundled Node runtime note, environment variables, Supabase start and reset, demo accounts, test commands, Vercel deployment, known limitations, screenshot locations, and resume wording based on verified implementation.

- [ ] **Step 4: Run database and application verification**

Run: `pnpm supabase:reset`

Run: `pnpm lint`

Run: `pnpm typecheck`

Run: `pnpm test`

Run: `pnpm build`

Run: `pnpm test:e2e`

Expected: every command exits with code 0.

- [ ] **Step 5: Scan for secrets and placeholders**

Run: `rg -n "T[B]D|T[O]DO|F[I]XME|sk-[A-Za-z0-9]|service_role" --glob '!pnpm-lock.yaml' --glob '!docs/superpowers/**' .`

Expected: no unfinished placeholders, real OpenAI key, or real service role key is present. Environment variable names and documented local placeholder values are allowed after manual review.

- [ ] **Step 6: Record final delivery evidence**

Capture the final test counts, main files, local URLs, demo accounts, known limitations, and deployment credential requirements in README and the completion report.

- [ ] **Step 7: Commit release documentation**

```text
git add README.md docs next.config.ts .github/workflows/ci.yml .env.example
git commit -m "docs: complete CRM release guide"
```
