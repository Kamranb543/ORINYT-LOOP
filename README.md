# Orinyt Loop — Live Demo

Frontend-only multi-tenant restaurant streak and loyalty live demo built with React, TypeScript, Tailwind CSS, and Framer Motion. Zero backend required — all live mutations persist in `localStorage` and can be reset at any time via **Reset Mock Data**.

## Demo Routes

- **Customer Scan Flow:** `/r/saffron-grill`, `/r/lahori-tikka`, or `/customer`
- **Table QR Tent View:** `/qr` (generates a real scannable QR code pointing to `/r/[slug]`)
- **Restaurant Dashboard:** `/admin`
  - **Saffron Grill & Shawarma:** `saffron` / `demo123`
  - **Lahori Tikka House:** `lahori` / `demo123`

## API-Ready Data Architecture

`src/data/mockData.json` is never imported by UI components directly. All reads and mutations go through `src/services/api.ts`, hydrated into React via `src/context/DemoStoreContext.tsx`.

### Swapping in a Production Backend (Next.js Route Handlers / Supabase)

Replace the async function bodies inside `src/services/api.ts` while keeping the return types from `src/types/orinyt.ts` identical:

| Function | Production Endpoint / Query |
| --- | --- |
| `getRestaurantBySlug(slug)` | `GET /api/restaurants/[slug]` or Supabase `restaurants` table |
| `loginRestaurant(username, password)` | `POST /api/auth/login` (use hashed passwords + HTTP-only cookies) |
| `getCustomers(restaurantId)` | `GET /api/restaurants/[id]/customers` |
| `lookupCustomerByPhone(restaurantId, phone)` | `GET /api/restaurants/[id]/customers/lookup?phone=...` |
| `registerOrReturnCustomer(restaurantId, payload)` | `POST /api/restaurants/[id]/customers` |
| `claimRewardCode(restaurantId, codeOrCustomerId)` | `POST /api/restaurants/[id]/claims` (atomic DB transaction) |
| `markDeckCardReviewed(customerId)` | `PATCH /api/customers/[id]` (`{ isUnreadDeck: false }`) |
| `simulateIncomingScan(restaurantId)` | Remove in production; replaced by real customer scans |
| `updateRestaurantSettings(restaurantId, patch)` | `PATCH /api/restaurants/[id]/settings` |
| `resetDemoData()` | Demo-only helper |

## Local Development

```bash
npm install
npm run dev
npm run build
```
