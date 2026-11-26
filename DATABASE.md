# ShaFood — Database Design

**Database:** PostgreSQL  
**ORM:** Prisma  
**Status:** MVP logical and physical design

## 1. Design principles

- UUID primary keys.
- PostgreSQL enums for controlled states.
- `Decimal` for prices and monetary values; never use JavaScript floating-point for money.
- UTC timestamps (`createdAt`, `updatedAt`).
- Soft-delete only where operationally useful; do not add it to every table by default.
- Foreign keys and unique constraints enforce core integrity.
- One merchant owns one store in MVP.
- One customer has one primary address in MVP.
- One active cart per customer, containing items from one store.
- One order intent per cart checkout.
- Historical order data is stored as snapshots.

## 2. Entity overview

### Identity and profiles
- `User`
- `MerchantProfile`
- `CustomerProfile`

### Merchant and catalog
- `Store`
- `StoreWhatsAppSetting`
- `Category`
- `Product`
- `ProductImage` (optional if multiple images are supported; otherwise a single image URL can live on Product)

### Customer and cart
- `CustomerAddress`
- `Cart`
- `CartItem`

### Order handoff
- `OrderIntent`
- `OrderItem`

### Platform administration
- `AuditLog` (recommended for important admin/merchant actions; keep scope minimal)

## 3. Relationship summary

```mermaid
erDiagram
  USER ||--o| MERCHANT_PROFILE : has
  USER ||--o| CUSTOMER_PROFILE : has
  MERCHANT_PROFILE ||--o| STORE : owns
  STORE ||--o| STORE_WHATSAPP_SETTING : configures
  STORE ||--o{ PRODUCT : publishes
  CATEGORY ||--o{ PRODUCT : classifies
  CUSTOMER_PROFILE ||--o| CUSTOMER_ADDRESS : has
  CUSTOMER_PROFILE ||--o| CART : owns
  CART ||--o{ CART_ITEM : contains
  PRODUCT ||--o{ CART_ITEM : selected
  CUSTOMER_PROFILE ||--o{ ORDER_INTENT : creates
  STORE ||--o{ ORDER_INTENT : receives
  ORDER_INTENT ||--|{ ORDER_ITEM : contains
  PRODUCT ||--o{ ORDER_ITEM : snapshot_source
```

## 4. Tables and fields

### 4.1 `users`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(120) | required |
| email | VARCHAR(255) | unique, normalized lowercase |
| passwordHash | TEXT | required |
| role | UserRole | `SUPER_ADMIN`, `MERCHANT`, `CUSTOMER` |
| status | UserStatus | `ACTIVE`, `SUSPENDED`, `PENDING` |
| emailVerifiedAt | TIMESTAMP NULL | optional |
| lastLoginAt | TIMESTAMP NULL | optional |
| createdAt | TIMESTAMP | required |
| updatedAt | TIMESTAMP | required |

### 4.2 `merchant_profiles`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| userId | UUID | FK users, unique |
| ownerName | VARCHAR(120) | required |
| phone | VARCHAR(20) | required, normalized |
| createdAt / updatedAt | TIMESTAMP | required |

### 4.3 `customer_profiles`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| userId | UUID | FK users, unique |
| phone | VARCHAR(20) | required, normalized |
| createdAt / updatedAt | TIMESTAMP | required |

### 4.4 `stores`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| merchantId | UUID | FK merchant_profiles, unique |
| name | VARCHAR(150) | required |
| slug | VARCHAR(180) | unique |
| description | TEXT NULL | optional |
| logoUrl | TEXT NULL | optional |
| bannerUrl | TEXT NULL | optional |
| province | VARCHAR(100) | required |
| city | VARCHAR(100) | required; normalized city/regency |
| district | VARCHAR(100) | required; kecamatan |
| fullAddress | TEXT | required |
| latitude | DECIMAL(10,7) NULL | optional |
| longitude | DECIMAL(10,7) NULL | optional |
| openingHours | JSONB NULL | optional |
| status | StoreStatus | `DRAFT`, `PUBLISHED`, `PAUSED`, `SUSPENDED` |
| createdAt / updatedAt | TIMESTAMP | required |

MVP allows one store per merchant profile. `merchantId` is unique.

### 4.5 `store_whatsapp_settings`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| storeId | UUID | FK stores, unique |
| whatsappNumber | VARCHAR(20) | required, normalized international digits |
| messageTemplate | TEXT | required |
| isActive | BOOLEAN | default true |
| updatedAt | TIMESTAMP | required |

One active ordering template per store in MVP. Seed a default template when merchant onboarding creates the store/settings record.

### 4.6 `categories`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(100) | unique |
| slug | VARCHAR(120) | unique |
| description | TEXT NULL | optional |
| imageUrl | TEXT NULL | optional |
| isActive | BOOLEAN | default true |
| sortOrder | INTEGER | default 0 |
| createdAt / updatedAt | TIMESTAMP | required |

### 4.7 `products`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| storeId | UUID | FK stores |
| categoryId | UUID | FK categories |
| name | VARCHAR(180) | required |
| slug | VARCHAR(200) | unique per store |
| description | TEXT NULL | optional |
| price | DECIMAL(14,2) | greater than 0 |
| stock | INTEGER | default 0, non-negative |
| imageUrl | TEXT NULL | optional |
| status | ProductStatus | `DRAFT`, `ACTIVE`, `INACTIVE`, `OUT_OF_STOCK` |
| createdAt / updatedAt | TIMESTAMP | required |

Recommended unique constraint: `(storeId, slug)`. Add indexes for `(storeId, status)`, `categoryId`, and searchable name fields.

### 4.8 `customer_addresses`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| customerId | UUID | FK customer_profiles, unique |
| recipientName | VARCHAR(120) | required |
| phone | VARCHAR(20) | required |
| province | VARCHAR(100) | required |
| city | VARCHAR(100) | required |
| district | VARCHAR(100) | required |
| postalCode | VARCHAR(10) NULL | optional |
| addressDetail | TEXT | required |
| latitude / longitude | DECIMAL(10,7) NULL | optional |
| createdAt / updatedAt | TIMESTAMP | required |

Unique `customerId` enforces one primary address in MVP. A future multi-address feature can remove this constraint and add `isPrimary`.

### 4.9 `carts`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| customerId | UUID | FK customer_profiles, unique |
| storeId | UUID NULL | FK stores |
| createdAt / updatedAt | TIMESTAMP | required |

One persistent cart per customer. `storeId` is set when the first item is added and cleared when the cart is emptied.

### 4.10 `cart_items`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| cartId | UUID | FK carts |
| productId | UUID | FK products |
| quantity | INTEGER | greater than 0 |
| createdAt / updatedAt | TIMESTAMP | required |

Unique `(cartId, productId)`. Store consistency must be enforced in service logic and revalidated in transaction; a cart cannot contain products from different stores.

### 4.11 `order_intents`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| orderNumber | VARCHAR(30) | unique, human-readable reference |
| customerId | UUID | FK customer_profiles |
| storeId | UUID | FK stores |
| status | OrderIntentStatus | `CREATED`, `WHATSAPP_READY`, `CANCELLED`, `EXPIRED` |
| customerNameSnapshot | VARCHAR(120) | required |
| customerPhoneSnapshot | VARCHAR(20) | required |
| recipientNameSnapshot | VARCHAR(120) | required |
| deliveryPhoneSnapshot | VARCHAR(20) | required |
| provinceSnapshot | VARCHAR(100) | required |
| citySnapshot | VARCHAR(100) | required |
| districtSnapshot | VARCHAR(100) | required |
| addressSnapshot | TEXT | required |
| subtotal | DECIMAL(14,2) | required |
| whatsappNumberSnapshot | VARCHAR(20) | required |
| templateSnapshot | TEXT | required |
| messageSnapshot | TEXT | required |
| whatsappOpenedAt | TIMESTAMP NULL | best-effort event |
| createdAt / updatedAt | TIMESTAMP | required |

`WHATSAPP_READY` means the message has been generated for handoff. It is not proof that the customer sent the message.

### 4.12 `order_items`

| Field | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| orderIntentId | UUID | FK order_intents |
| productId | UUID NULL | FK products, nullable if product is later deleted |
| productNameSnapshot | VARCHAR(180) | required |
| unitPriceSnapshot | DECIMAL(14,2) | required |
| quantity | INTEGER | greater than 0 |
| lineSubtotal | DECIMAL(14,2) | required |

Do not rely on current product name or price to display historical order intents.

### 4.13 `audit_logs` (recommended)

Record important events such as admin suspensions, merchant store status changes, and category changes. Avoid logging secrets or full customer addresses.

## 5. Enums

```prisma
enum UserRole {
  SUPER_ADMIN
  MERCHANT
  CUSTOMER
}

enum UserStatus {
  PENDING
  ACTIVE
  SUSPENDED
}

enum StoreStatus {
  DRAFT
  PUBLISHED
  PAUSED
  SUSPENDED
}

enum ProductStatus {
  DRAFT
  ACTIVE
  INACTIVE
  OUT_OF_STOCK
}

enum OrderIntentStatus {
  CREATED
  WHATSAPP_READY
  CANCELLED
  EXPIRED
}
```

## 6. Critical constraints and indexes

- Unique: `users.email`.
- Unique: `merchant_profiles.userId`.
- Unique: `customer_profiles.userId`.
- Unique: `stores.merchantId`.
- Unique: `stores.slug`.
- Unique: `store_whatsapp_settings.storeId`.
- Unique: `customer_addresses.customerId`.
- Unique: `carts.customerId`.
- Unique: `cart_items(cartId, productId)`.
- Unique: `order_intents.orderNumber`.
- Index: `products(storeId, status)`.
- Index: `products(categoryId, status)`.
- Index: `stores(status, city, district)`.
- Index: `order_intents(customerId, createdAt)`.
- Index: `order_intents(storeId, createdAt)`.

## 7. Checkout transaction

Within a database transaction:
1. Load customer profile and primary address.
2. Load active cart and its store.
3. Load cart items and current products.
4. Validate all products are active and belong to the cart store.
5. Revalidate stock and current price.
6. Calculate subtotal using decimal arithmetic.
7. Create order intent with customer/address/WhatsApp/template snapshots.
8. Create order-item snapshots.
9. Clear cart items and reset cart store reference.
10. Commit transaction.

If any validation fails, roll back and return actionable errors. Do not decrement stock automatically in MVP because the merchant has not yet confirmed the order. Stock reservation/decrement is a future business decision.

## 8. Data lifecycle

- Cart is mutable and represents current customer selections.
- Order intent is an immutable historical snapshot except for its limited lifecycle status and WhatsApp handoff timestamp.
- Customer profile/address can change without changing past order snapshots.
- Product price/name can change without changing past order snapshots.
- Store WhatsApp number/template can change without changing past order snapshots.

## 9. Open implementation notes

- Decide whether product images are single-image or multi-image before migration. MVP default: one primary image URL.
- Use a seed script for initial categories and default WhatsApp template.
- Use Prisma migrations and test them against a clean database.
- Keep location names normalized consistently; consider an administrative-region dataset in a later phase.
