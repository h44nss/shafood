# ShaFood — Business Flow

## 1. Product operating model

ShaFood is a discovery, catalog, cart, and WhatsApp handoff platform. It is not the seller of record and does not collect or hold customer payments.

The merchant and customer agree directly on:
- Final availability.
- Delivery or pickup.
- Delivery fee.
- Payment method and payment completion.
- Fulfillment and delivery timing.

ShaFood records an order intent for customer history and marketplace analytics. An order intent is not a confirmed sale.

## 2. Merchant onboarding

```mermaid
flowchart TD
  A[Merchant registers] --> B[Login]
  B --> C[Create merchant profile]
  C --> D[Create store]
  D --> E[Enter city and district]
  E --> F[Set WhatsApp number]
  F --> G[Load default message template]
  G --> H[Merchant reviews/edits template]
  H --> I[Add products and prices]
  I --> J[Publish store]
  J --> K[Store discoverable on ShaFood]
```

### Rules
- Merchant can create one store in MVP.
- Store requires name, city, district, and full address.
- WhatsApp number must be valid and normalized.
- A default template is prefilled; merchant can save it as-is or edit it.
- Store is discoverable only when published and not suspended.
- Products must be active to appear as orderable products.

## 3. Customer onboarding

```mermaid
flowchart TD
  A[Customer registers] --> B[Login]
  B --> C[Complete profile and phone]
  C --> D[Enter primary address]
  D --> E[Save address]
  E --> F[Explore marketplace]
```

### Rules
- Customer must have a primary address before checkout.
- Address is reused automatically.
- Customer may update the address at any time.
- Existing order-intent address snapshots must not change when the profile address changes.

## 4. Marketplace discovery and location ranking

1. Customer opens marketplace.
2. Frontend obtains the customer's saved city and district (if logged in and address exists).
3. API returns all published stores.
4. API ranks exact city + district matches first.
5. Same-city stores rank next.
6. Other published stores remain visible after those.
7. Customer can explicitly search/filter by city, district, category, or keyword.

Location affects ranking only. It must not silently remove stores outside the customer's area.

## 5. Cart behavior

```mermaid
flowchart TD
  A[Customer opens product] --> B[Add to cart]
  B --> C{Cart empty?}
  C -->|Yes| D[Set cart store]
  C -->|No| E{Same store?}
  E -->|Yes| F[Add/update cart item]
  E -->|No| G[Show store mismatch]
  G --> H{Customer choice}
  H -->|Keep current cart| I[Cancel add]
  H -->|Clear and switch| J[Clear cart and add new item]
  D --> K[Cart updated]
  F --> K
  J --> K
```

### Rules
- One active cart per customer.
- One cart can contain multiple products from one store.
- Adding an item from another store must show a clear choice.
- Never silently delete existing cart contents.
- Quantity must be a positive integer.
- Displayed cart subtotal is informational; checkout recalculates it on the backend.
- Stock is validated at add/update and again at checkout.

## 6. Checkout and WhatsApp handoff

```mermaid
sequenceDiagram
  participant C as Customer
  participant W as Next.js UI
  participant A as Next.js API
  participant D as PostgreSQL
  participant WA as WhatsApp

  C->>W: Click checkout
  W->>A: POST /customer/order-intents
  A->>D: Validate profile, address, cart, store, products, stock
  A->>D: Create order and item snapshots
  A->>D: Clear cart
  D-->>A: Commit
  A->>A: Render merchant template from snapshots
  A-->>W: Order reference + WhatsApp URL + preview
  W-->>C: Show order summary and WhatsApp action
  C->>WA: Explicitly open WhatsApp
  WA-->>C: Prefilled message displayed
  C->>WA: Customer presses Send
  WA-->>WA: Message delivered subject to WhatsApp/network
```

### Checkout preconditions
- Customer is authenticated.
- Customer profile has a valid phone number.
- Customer has a primary address.
- Cart contains at least one item.
- All cart items belong to the same active store.
- Store is published and WhatsApp configuration is active.
- Products are active and requested quantities are in stock.

### Checkout calculation
`lineSubtotal = currentUnitPrice × quantity`

`subtotal = sum(lineSubtotal)`

Delivery fee is excluded from the subtotal because it is negotiated directly with the merchant.

### Snapshot requirements
At checkout, persist:
- Customer name and phone.
- Recipient name and delivery phone.
- Full address, province, city, and district.
- Store name and WhatsApp number.
- Product name, unit price, quantity, and line subtotal.
- Subtotal.
- Template and rendered message.

This prevents future profile, product, or template edits from changing historical order-intent details.

### Important status semantics
- `CREATED`: order intent persisted.
- `WHATSAPP_READY`: rendered WhatsApp handoff is ready.
- `CANCELLED`: customer/system cancelled the intent.
- `EXPIRED`: optional future cleanup state.

There is no `PAID`, `CONFIRMED`, `SENT`, or `DELIVERED` state in MVP because ShaFood cannot verify those events.

## 7. WhatsApp template rendering

Default template:

```text
Halo {{nama_toko}}, saya ingin memesan:

{{daftar_produk}}

Total produk: {{total_produk}}
Subtotal: {{subtotal}}

Data Pembeli:
Nama: {{nama_pembeli}}
No. HP: {{no_hp_pembeli}}
Alamat: {{alamat_pembeli}}
Kecamatan: {{kecamatan_pembeli}}
Kota: {{kota_pembeli}}

Nomor pesanan: {{nomor_pesanan}}

Mohon konfirmasi ketersediaan, ongkir, dan metode pembayaran. Terima kasih.
```

Example `{{daftar_produk}}`:

```text
1. Nasi Ayam Bakar
   Rp25.000 × 2 = Rp50.000

2. Es Teh Manis
   Rp5.000 × 2 = Rp10.000
```

### Rendering rules
- Use only supported variables.
- Reject unknown variables when merchant saves a template.
- Escape/encode the final message for URL query use.
- Normalize WhatsApp number to international digits.
- Construct `https://wa.me/{number}?text={encodedMessage}`.
- Customer must manually press Send.
- Do not send messages server-to-server.

## 8. Merchant receives the inquiry

1. Customer sends the prefilled WhatsApp message.
2. Merchant checks stock and order details.
3. Merchant confirms availability or suggests changes.
4. Merchant and customer agree on delivery/pickup and delivery fee.
5. Merchant shares payment instructions.
6. Customer pays using the agreed manual method.
7. Merchant verifies payment directly.
8. Merchant prepares and fulfills the order.

These steps occur outside ShaFood in MVP.

## 9. Cancellation and failure cases

- If product becomes inactive before checkout, reject checkout and identify the affected item.
- If stock is insufficient, reject checkout and return current available stock.
- If price changes before checkout, use the current backend price and show the updated summary before the customer proceeds to WhatsApp.
- If store is paused/suspended, block checkout.
- If WhatsApp settings are missing/invalid, block checkout and show a helpful message.
- If the cart contains another store's product, do not merge it.
- If the WhatsApp app is unavailable, allow the browser to open WhatsApp Web or show a copy-message fallback.
- If the customer edits their address after an order intent is created, the old snapshot remains unchanged.

## 10. Admin moderation flow

```mermaid
flowchart TD
  A[Admin opens merchant/store list] --> B[Review store details]
  B --> C{Compliant?}
  C -->|Yes| D[Keep/allow published]
  C -->|No| E[Suspend store or request correction]
  E --> F[Record reason in audit log]
```

Admin suspension must prevent new order intents for the affected store. Existing order-intent snapshots remain available to their owners and authorized admins.

## 11. Analytics definitions

- Store view: public store detail page viewed.
- Product view: public product detail page viewed.
- Add to cart: product added to cart.
- Order intent created: backend successfully persisted an order intent.
- WhatsApp opened: frontend initiated a WhatsApp handoff (best effort).
- Conversion to confirmed sale: **not measurable in MVP**.

Never label WhatsApp opens as orders sent, orders confirmed, or sales.
