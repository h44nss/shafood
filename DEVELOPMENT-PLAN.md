# ShaFood — Development Plan

**Approach:** phased MVP delivery  
**Architecture:** full-stack Next.js (App Router, MUI, Route Handlers), PostgreSQL, Prisma, Supabase Storage, Vercel  
**Rule:** complete and verify one phase before moving to the next.

## 1. Repository structure

```text
shafood/
├── AGENTS.md
├── PRD.md
├── DATABASE.md
├── API-SPECIFICATION.md
├── BUSINESS-FLOW.md
├── DEVELOPMENT-PLAN.md
├── prisma/
│   └── schema.prisma
├── src/
│   ├── app/
│   ├── components/
│   ├── services/
│   ├── lib/
│   └── theme/
├── public/
└── README.md
```

Suggested package manager: pnpm workspaces. Keep shared packages minimal.

## 2. Phase overview

| Phase | Name | Main output |
|---|---|---|
| 0 | Foundation & documentation | Repository, conventions, env templates |
| 1 | Backend foundation & database | NestJS, Prisma, PostgreSQL, migrations |
| 2 | Authentication & RBAC | Customer, merchant, admin access |
| 3 | Merchant onboarding | Profile, store, location, WhatsApp setup |
| 4 | Catalog management | Categories, products, image upload |
| 5 | Customer profile & address | Profile and one primary address |
| 6 | Public marketplace | Homepage, search, filters, location ranking |
| 7 | Cart & order intent | Persistent single-store multi-item cart |
| 8 | WhatsApp ordering engine | Template rendering and Click to Chat |
| 9 | Admin & analytics | Moderation and basic activity metrics |
| 10 | QA, hardening & deployment | Production-ready MVP |

## 3. Phase details

### Phase 0 — Foundation & documentation

Tasks:
- Create independent ShaFood repository.
- Create monorepo workspace.
- Add all project documentation.
- Configure linting, formatting, TypeScript, and environment templates.
- Establish naming conventions and API response conventions.
- Add README with local setup instructions.

Acceptance:
- Clean clone can install dependencies.
- Frontend and backend start locally.
- No secrets committed.
- Documentation matches the selected architecture.

### Phase 1 — Backend foundation & database

Tasks:
- Configure Next.js Route Handlers and layered service structure (`src/services`, `src/lib`).
- Configure Prisma and PostgreSQL.
- Implement initial schema and migrations.
- Add standard API response/error utilities and Zod validation helpers.
- Add health endpoint (`/api/v1/health`).
- Configure structured logging.
- Seed initial categories and default WhatsApp template.

Acceptance:
- Migrations succeed on a clean database.
- Seed is repeatable and safe.
- Health endpoint works.
- Database constraints match `DATABASE.md`.

### Phase 2 — Authentication & RBAC

Tasks:
- Customer registration.
- Merchant registration.
- Login/logout and token lifecycle.
- Password hashing.
- JWT guards and role guards.
- Current-user endpoint.
- Rate limiting.
- Ownership policy helpers.

Acceptance:
- Each role can access only its permitted routes.
- Suspended users cannot perform protected actions.
- Duplicate email is rejected.
- Password hashes are never returned.
- Automated tests cover role boundaries.

### Phase 3 — Merchant onboarding

Tasks:
- Merchant profile.
- Create/update one store.
- Store slug generation.
- City/district/address fields.
- WhatsApp number normalization.
- Default template prefill.
- Template editor and variable helper.
- Store publication status.

Acceptance:
- Merchant can finish setup without writing a template from scratch.
- Invalid WhatsApp number is rejected.
- Merchant cannot access another merchant's store.
- Store is not public until published.

### Phase 4 — Catalog management

Tasks:
- Category read endpoints.
- Merchant product CRUD.
- Product status and stock.
- Primary image upload.
- Image validation and storage integration.
- Product list pagination.

Acceptance:
- Merchant manages only own products.
- Invalid price/stock is rejected.
- Inactive products are not publicly orderable.
- Upload constraints are enforced.

### Phase 5 — Customer profile & address

Tasks:
- Customer profile read/update.
- Phone normalization.
- Create/update one primary address.
- Required-address validation for checkout.

Acceptance:
- Customer can update their own profile/address.
- Customer cannot access another customer's address.
- Address is reusable across future checkouts.
- Historical snapshots are not modified by address updates.

### Phase 6 — Public marketplace

Tasks:
- Homepage sections.
- Store listing/detail.
- Product listing/detail.
- Category browsing.
- Search and filters.
- City/district ranking.
- Pagination and empty states.
- Responsive UI.

Acceptance:
- Only published stores and active products appear.
- All published stores remain discoverable.
- Exact city+district matches rank first, same-city next, others after.
- Public API does not leak private customer information.
- Search and filters work together.

### Phase 7 — Cart & order intent

Tasks:
- Persistent cart per customer.
- Add/update/remove/clear cart items.
- Enforce one-store cart.
- Cart summary.
- Checkout endpoint.
- Revalidate product/store/stock/prices.
- Create order-intent and item snapshots.
- Clear cart only after successful transaction.

Acceptance:
- Multiple products from one store can be ordered together.
- Different-store add returns a conflict and preserves existing cart.
- Backend calculates subtotal.
- Stock and product status are checked at checkout.
- Order snapshots remain unchanged after profile/product edits.
- Failed checkout rolls back and preserves cart.

### Phase 8 — WhatsApp ordering engine

Tasks:
- Default template renderer.
- Supported variable registry.
- Unknown-variable validation.
- Product list formatting.
- Rupiah formatting.
- WhatsApp number normalization.
- URL encoding and Click to Chat URL generation.
- Message preview.
- User-initiated redirect.
- Best-effort WhatsApp-open telemetry.
- Copy-message fallback.

Acceptance:
- One order intent creates one WhatsApp message containing all cart items.
- Correct merchant number is used.
- Address and customer details come from checkout snapshots.
- Message contains correct item quantities and subtotal.
- Special characters/newlines are correctly encoded.
- No automatic claim that a message was sent.
- Browser popup restrictions are handled.

### Phase 9 — Admin & basic analytics

Tasks:
- Admin dashboard.
- User listing and status controls.
- Store moderation.
- Category management.
- Audit logs for sensitive admin actions.
- Basic store/product view and WhatsApp-open counts.

Acceptance:
- Admin-only routes are protected.
- Suspended store cannot receive new order intents.
- Audit log records important moderation actions.
- Metrics clearly distinguish views, order intents, and WhatsApp opens.

### Phase 10 — QA, hardening & deployment

Tasks:
- Unit tests.
- API integration tests.
- End-to-end critical journeys.
- Security review.
- Responsive and cross-browser QA.
- Production environment configuration.
- Deploy Next.js to Vercel.
- Deploy NestJS to VPS.
- Configure PostgreSQL, storage, domain, HTTPS, CORS, and backups.
- Add monitoring and error reporting.

Acceptance:
- Critical user journeys pass.
- No known cross-merchant/customer data access.
- Production secrets are configured securely.
- Database backup/restore procedure is documented.
- Smoke tests pass after deployment.

## 4. Required end-to-end test journeys

### Journey A — Merchant setup
Register merchant → login → create store → set location → confirm default WhatsApp template → save number → add product → publish store.

### Journey B — Customer setup
Register customer → login → complete phone → save primary address → browse marketplace.

### Journey C — Location discovery
Customer with saved city/district opens marketplace → matching stores rank first → same-city stores next → other stores remain visible.

### Journey D — Multi-product same-store order
Open store → add product A → add product B from same store → update quantity → checkout → verify backend subtotal → create order intent → open WhatsApp → inspect all item lines.

### Journey E — Cross-store cart protection
Add product from store A → attempt to add product from store B → receive conflict → existing cart remains unchanged → customer explicitly chooses whether to clear and switch.

### Journey F — Snapshot integrity
Create order intent → merchant changes product price/template and customer changes address → old order intent still shows original item, price, template, and address snapshots.

### Journey G — Security
Attempt cross-merchant product update and cross-customer address/order access → API returns forbidden/not found without leaking data.

## 5. QA strategy

- Unit tests: template renderer, number normalizer, currency formatter, cart rules, location ranking.
- Integration tests: authentication, ownership, product CRUD, cart, checkout transaction.
- E2E tests: merchant and customer critical journeys.
- Manual UAT: mobile viewport, WhatsApp app/browser behavior, copy fallback, invalid address, unavailable stock, paused store.
- Regression: rerun critical flows after changes to auth, cart, checkout, template, and store status.

## 6. Deployment target

### Full-Stack — Vercel
- Next.js production deployment (App Router + Serverless Route Handlers).
- Deploy frontend (MUI) and backend API (`/api/v1/*`) in a single unified project.
- Configure public and server environment variables in Vercel.
- Configure allowed application domain and CORS if applicable.

### Database — PostgreSQL
- Production database separate from local development.
- Automated backups.
- Least-privilege credentials.
- No public unrestricted database access.

### Storage — Supabase Storage
- Product/store media bucket.
- Public read policy only for published public assets, where appropriate.
- Upload authorization and file validation in backend.

## 7. Environment variables

Use `.env.example` with placeholders only.

```env
# API
NODE_ENV=development
PORT=3001
API_PREFIX=api/v1
DATABASE_URL=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
FRONTEND_URL=
CORS_ORIGINS=

# Supabase Storage
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=

# Web
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
```

Never expose service-role keys or JWT secrets to the browser. Use server-only environment variables for secrets.

## 8. Implementation discipline for AI coding agents

For every phase:
1. Read all relevant project documents.
2. Inspect existing repository structure before editing.
3. State the intended changes briefly.
4. Implement only the current phase scope.
5. Add/update tests.
6. Run lint, typecheck, tests, and build where applicable.
7. Fix regressions before continuing.
8. Update documentation if implementation decisions changed.
9. Produce a concise implementation report with files changed, tests run, results, and known limitations.

Do not implement future-phase features early unless required by a current dependency.

## 9. Release gates

MVP may be considered ready for pilot only when:
- Merchant can publish a store and products.
- Customer can save one primary address.
- Marketplace shows and ranks stores by city/district.
- Customer can create a cart containing multiple items from one store.
- Checkout creates a correct order snapshot.
- WhatsApp message includes all products and customer delivery details.
- Customer manually sends the message.
- No internal payment processing is present.
- Authorization and data isolation tests pass.
- Production deployment and backups are verified.
