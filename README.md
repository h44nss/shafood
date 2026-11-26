# ShaFood Documentation Pack

This package contains the five implementation documents for the ShaFood MVP:

- `AGENTS.md` — instructions and guardrails for Antigravity/AI coding agents.
- `DATABASE.md` — PostgreSQL/Prisma data model and integrity rules.
- `API-SPECIFICATION.md` — REST endpoints, payloads, roles, and error contracts.
- `BUSINESS-FLOW.md` — merchant, customer, cart, checkout, and WhatsApp flows.
- `DEVELOPMENT-PLAN.md` — phased implementation plan, acceptance criteria, QA, and deployment.

Read `AGENTS.md` first. The documents define a separate ShaFood project and do not authorize changes to MarketKu.

- Stack: Full-stack Next.js (App Router, TypeScript, Material UI / MUI), PostgreSQL + Prisma, Supabase Storage, Vercel.
- Important MVP rule: WhatsApp opening is not proof that a message was sent or that an order was accepted. Payments and fulfillment are handled manually outside ShaFood.
