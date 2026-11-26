# ShaFood — Agent Instructions

**Project:** ShaFood  
**Product:** Local food and UMKM marketplace with WhatsApp-based ordering  
**Status:** MVP specification  
**Last updated:** 2026-11-25

## 1. Product context

ShaFood connects local merchants with customers. Merchants publish a store profile and product catalog. Customers discover stores and products, add multiple products from **one store only** to a persistent cart, and create an order intent. ShaFood then opens WhatsApp with a prefilled message addressed to the merchant.

Payment, order confirmation, negotiation, delivery, and pickup are handled manually between the customer and merchant. ShaFood does not process payments and must never claim that opening WhatsApp means an order was sent or accepted.

ShaFood is a separate product and repository. Do not import, modify, or depend on MarketKu code, database, credentials, infrastructure, or business rules unless explicitly requested.

## 2. Product decisions — source of truth

- Product name: **ShaFood**.
- Target: Indonesian local food businesses and UMKM.
- Discovery geography: city and district (`kota/kabupaten` and `kecamatan`).
- Discovery: by default (`Semua Daerah`), show all active, published stores; when customer selects a location and/or GPS radius (`nearbyOnly`), auto-filter to nearby/matching stores while letting the customer switch back to all stores anytime.
- Merchant account: one merchant account owns at most one store in MVP.
- Customer address: one primary address in MVP.
- Cart: persistent server-side cart; multiple products allowed, but all items must belong to one store.
- Ordering: one cart checkout creates one order intent and one WhatsApp message.
- WhatsApp: Click to Chat (`https://wa.me/...`) only; no WhatsApp Business API.
- Template: system-provided default template, editable by merchant; one active ordering template per store in MVP.
- Payments: manual, arranged directly between merchant and customer.
- No internal payment gateway, wallet, escrow, courier integration, internal chat, or payment verification.
- Stack: Full-stack Next.js (App Router) + TypeScript; Material UI (MUI) for frontend UI; Next.js Route Handlers + service layer for backend; PostgreSQL + Prisma; Supabase Storage for images; full deployment on Vercel.

## 3. Required documentation

Before implementing a feature, read:
1. `AGENTS.md`
2. `PRD.md` (if present)
3. `DATABASE.md`
4. `API-SPECIFICATION.md`
5. `BUSINESS-FLOW.md`
6. `DEVELOPMENT-PLAN.md`

If a requirement conflicts, follow this order:
1. Explicit latest user decision.
2. `AGENTS.md` product decisions.
3. `PRD.md`.
4. Database/API/business-flow documents.
5. Existing implementation.

If documents conflict with each other, stop and report the conflict before making a destructive schema or architectural change. Update all affected documents when a product decision changes.

## 4. Engineering principles

- Build the smallest complete MVP; avoid speculative abstractions and premature microservices.
- Use a monorepo with separate frontend and backend applications.
- Keep business logic in backend service modules (`src/services/`), not in React components or mixed into route handlers.
- Use Prisma migrations for all schema changes. Never edit production schema manually.
- Use DTO validation at API boundaries.
- Use explicit enums and consistent naming.
- Use server-side authorization for every protected resource.
- Enforce merchant ownership in backend queries; never rely on hidden frontend controls.
- Use transactions for cart checkout/order-intent creation where multiple records must remain consistent.
- Use decimal-safe money handling. Do not use floating-point arithmetic for currency.
- Store timestamps in UTC; display in Asia/Jakarta by default.
- Use pagination for list endpoints.
- Return consistent API error shapes.
- Add tests for business rules and authorization, not only happy-path UI.
- Do not redesign unrelated UI or refactor unrelated modules without a clear requirement.

## 5. Suggested repository layout

```text
shafood/
├── AGENTS.md
├── PRD.md
├── DATABASE.md
├── API-SPECIFICATION.md
├── BUSINESS-FLOW.md
├── DEVELOPMENT-PLAN.md
├── prisma/                  # Prisma schema and migrations
│   └── schema.prisma
├── src/
│   ├── app/                 # Next.js App Router (pages & /api/v1 route handlers)
│   ├── components/          # Reusable MUI React components
│   ├── services/            # Core business logic (cart, order, templates, etc.)
│   ├── lib/                 # Prisma client, auth, utilities, validations
│   └── theme/               # Material UI theme configuration
├── public/                  # Static assets
└── README.md
```

Keep the repository simple. Do not create a shared package until there is real shared code.

## 6. Roles and authorization

Roles:
- `SUPER_ADMIN`
- `MERCHANT`
- `CUSTOMER`

Rules:
- A user has exactly one role in MVP.
- Merchant endpoints require `MERCHANT`, plus ownership checks for the merchant's store.
- Customer endpoints require `CUSTOMER`.
- Admin endpoints require `SUPER_ADMIN`.
- A merchant cannot read or modify another merchant's store, products, WhatsApp settings, or order intents.
- A customer can access only their own profile, address, cart, and order intents.
- Public endpoints expose only published/active store and product data.
- Never expose customer address or phone in public marketplace responses.

## 7. Cart and order rules

- A customer has at most one active cart in MVP.
- A cart can contain products from one store only.
- Adding a product from another store must not silently replace or merge the cart. Return a clear conflict response and let the customer choose to clear the cart or cancel.
- Quantity must be a positive integer.
- Quantity cannot exceed available stock at the time the order intent is created.
- Revalidate product status, store status, price, and stock at checkout.
- Calculate all totals on the backend.
- MVP subtotal is the sum of item price × quantity. Delivery fee is not calculated by ShaFood; the merchant and customer agree it over WhatsApp.
- Persist order-item snapshots: product name, SKU if present, unit price, quantity, and subtotal.
- Persist a snapshot of customer name, phone, and delivery address in the order intent. Do not depend on the customer's mutable profile for historical order details.
- Order intent status `WHATSAPP_READY` means a message was generated and the redirect was initiated. It does **not** mean WhatsApp sent the message or the merchant accepted the order.
- Do not automatically mark an order as paid, confirmed, fulfilled, or delivered.

## 8. WhatsApp template rules

Supported MVP variables:
- `{{nama_toko}}`
- `{{nama_pembeli}}`
- `{{no_hp_pembeli}}`
- `{{alamat_pembeli}}`
- `{{kota_pembeli}}`
- `{{kecamatan_pembeli}}`
- `{{daftar_produk}}`
- `{{total_produk}}`
- `{{subtotal}}`
- `{{nomor_pesanan}}`

`{{daftar_produk}}` is rendered as multiple readable lines, one per item. Currency uses Indonesian Rupiah formatting. Unknown variables must be rejected when saving the template or safely reported; never output unresolved placeholders to WhatsApp.

Generate the message on the backend from the persisted order-intent snapshot. URL-encode the entire message exactly once. Normalize WhatsApp number to international digits (Indonesia default country code `62`); do not include `+`, spaces, parentheses, or hyphens in the `wa.me` path.

The customer must press Send in WhatsApp. Do not claim that ShaFood sent the message automatically.

## 9. Location and discovery rules

- Store and customer location fields must support province, city/regency, district, and free-text street address.
- MVP matching priority is exact normalized city + district match, then city match, then other active stores.
- Default discovery keeps all eligible stores discoverable; when location or radius filtering (`nearbyOnly`) is active, restrict results to matching nearby stores with one-click reset to all stores.
- If customer location is not available, use the default marketplace ranking.
- Do not invent precise distance or "nearest" labels without valid coordinates and a distance calculation.
- Search and filters must be applied server-side and paginated.

## 10. Security and privacy

- Hash passwords using Argon2id or bcrypt with a suitable work factor.
- Keep secrets in environment variables; never commit `.env`.
- Validate and normalize phone numbers.
- Validate upload MIME type, extension, and size; use generated object names.
- Restrict CORS to configured frontend origins.
- Apply rate limits to authentication and sensitive endpoints.
- Avoid logging passwords, JWTs, full addresses, or unnecessary personal data.
- Use HTTPS in production.
- Apply ownership checks on every merchant/customer resource.
- Validate template content length and allowed variables.
- Escape user-generated content on display; do not render merchant template as HTML.

## 11. Testing requirements

At minimum test:
- Registration/login and role restrictions.
- Merchant ownership isolation.
- Customer ownership isolation.
- Store publication and product visibility.
- Cart same-store restriction.
- Cart quantity and stock validation.
- Checkout price/stock revalidation.
- Order-item and customer-address snapshots.
- Template variable replacement, unknown variables, and URL encoding.
- WhatsApp number normalization.
- Location ranking: district match, city match, other city.
- Public responses do not leak private customer data.
- Order intent is not marked as sent/paid/confirmed automatically.

## 12. Definition of done

A feature is done only when:
- Backend validation and authorization exist.
- Frontend loading, empty, success, and error states exist.
- Database migration is committed where needed.
- Unit/integration tests cover critical rules.
- API documentation is updated.
- No secrets or personal data are exposed.
- Manual QA steps are documented.
- Related project documents are updated.
