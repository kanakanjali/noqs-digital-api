# NoQs Digital - RESTful Backend API

High-performance Node.js + Express RESTful API backend for **NoQs Digital (Scan & Order)**, built using the **Model-View-Controller (MVC)** pattern with strict payload structural vetting.

## Directory Structure

```text
d:\NoQs Task5
├── package.json
├── README.md
├── src
│   ├── app.js                     # Express app configuration & middleware pipeline
│   ├── server.js                  # HTTP server entry point & graceful shutdown
│   ├── controllers
│   │   ├── menuController.js      # Handles GET /api/menu
│   │   └── orderController.js     # Handles POST /api/orders, PUT /api/orders/:id, GET /api/orders
│   ├── data
│   │   └── menuData.js            # NoQs Digital menu categories & items
│   ├── middleware
│   │   ├── errorHandler.js        # Malformed JSON, 404, and global error handlers
│   │   └── validateOrder.js       # Custom payload structural vetting middleware
│   ├── models
│   │   ├── menuModel.js           # Menu query & item lookup logic
│   │   └── orderModel.js          # Order persistence, pricing/GST, and state updates
│   └── routes
│       ├── menuRoutes.js          # /api/menu router
│       └── orderRoutes.js         # /api/orders router
└── tests
    └── api.test.js                # Automated integration tests (node:test)
```

## Getting Started

```bash
npm install
npm start
```

The server listens on `http://localhost:3000` by default (override with `PORT` environment variable).

### Run Automated Tests

```bash
npm test
```

## API Endpoints

### 1. Health Check
- `GET /health` — Returns `{ status: "ok", service: "noqs-digital-api", timestamp }`.

### 2. Menu Catalog
- `GET /api/menu` — Returns all categories and menu items.
  - Optional query params: `category`, `diet` (`veg` | `non-veg`), `featured` (`true`), `search`.

### 3. Create Order
- `POST /api/orders`
  - **Required fields** (validated by `validateCreateOrder` middleware; missing/invalid fields return `400 Bad Request`):
    - `customerId` (non-empty string)
    - `branchId` (non-empty string)
    - `items` (non-empty array of `{ id, quantity }`, where `quantity` is a positive integer)
  - **Optional fields**: `customerName`, `tableNumber`, `diningMode`, `promoCode` (`NOQS20`, `COMBO50`), `kitchenNotes`.

Example request:
```json
{
  "customerId": "CUST-101",
  "customerName": "Aarav",
  "branchId": "BR-BLR-01",
  "tableNumber": "Table 4",
  "promoCode": "NOQS20",
  "items": [
    { "id": "paneer-butter-masala", "quantity": 1 },
    { "id": "masala-chai", "quantity": 2 }
  ]
}
```

### 4. Update Order
- `PUT /api/orders/:id`
  - Validated by `validateUpdateOrder` middleware (`400 Bad Request` on invalid fields, `404 Not Found` if order ID does not exist).
  - Supports updating `status` (`Order Placed`, `Confirmed`, `Preparing`, `Ready`, `Served`, `Cancelled`), `items`, `diningMode`, `tableNumber`, `kitchenNotes`, and `promoCode`.

### 5. List / Get Orders
- `GET /api/orders` (optional `?branchId=...&status=...`)
- `GET /api/orders/:id`
