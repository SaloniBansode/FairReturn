# FairReturn

FairReturn is a MERN e-commerce return verification platform for customers, sellers,
inspection personnel, and administrators.

## Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `backend/.env` and configure the required values.
3. Start both applications:
   ```bash
   npm run dev
   ```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

The backend connects to MongoDB using `MONGODB_URI`. If MongoDB is unavailable, the
API still starts and `GET /api/health` reports the database status. Business routes
that are not implemented return HTTP 501 rather than placeholder success responses.
Backend integration tests use a uniquely named local test database and drop only that
test database when complete.

## Products and orders

Authenticated customers can browse active, in-stock products and place orders.
Sellers can manage only their own products and view orders containing their products;
administrators can manage all products and view all orders. Product deletion archives
the product so existing order history keeps its product references. An order may
contain multiple products from one seller, and its status progresses through pending,
confirmed, shipped, delivered, or cancelled. Cancelling a pending or confirmed order
restores its reserved stock.

- `GET /api/products`, `GET /api/products/:id`
- `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id`
- `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders`
- `PATCH /api/orders/:id/status`

## Return requests

Customers can request a return for an item in their own delivered order when an
active seller-specific or category return policy applies and its return window has
not expired. An active request cannot be duplicated for the same order item.
Customers can view their return history; sellers can view requests for their own
products and move requests from requested to under review, approved, or rejected.

- `GET /api/returns`, `POST /api/returns`, `GET /api/returns/:id`
- `PATCH /api/returns/:id/status` (seller only)

To run only the backend API:

```bash
npm run dev --workspace backend
```

MongoDB must be running locally (or `MONGODB_URI` must point to an accessible MongoDB
instance). To run the optional fictional sample seed, set `ALLOW_SAMPLE_SEED=true`
in a non-production environment, then run `npm run seed --workspace backend`.

For production mode, use `npm run start --workspace backend`.

## Environment

See `.env.example` for backend and frontend variables. API keys, JWT secrets, database
credentials, and email credentials must remain in server-side environment variables.
AI provider settings are reserved for a later phase; no AI verification is active in
this API foundation.

## Deployment

The root `vercel.json` sends direct SPA routes (for example, `/register`) to the
frontend entry point. When deploying the frontend and API on different origins, set
the frontend build variable `VITE_API_URL` to the backend API URL, including `/api`
(for example, `https://api.example.com/api`), and set the backend `CORS_ORIGIN` to
the exact frontend origin (for example, `https://fairreturn.example.com`). Multiple
allowed frontend origins can be comma-separated. If `VITE_API_URL` is unset, the
frontend calls the same-origin `/api`, so configure a same-origin API proxy in that
deployment. Rebuild the frontend after changing `VITE_API_URL`.

## Verification

Run `npm test`, `npx playwright test`, and `npm run build --workspace frontend`.
Playwright writes its HTML report to `playwright-report/index.html` and JSON results
to `playwright-report/results.json`; the report separates the `mocked` and
`real-readonly` projects. Real checks are skipped unless `FAIRRETURN_E2E_API_URL`
points to a local nonproduction API. The dashboard check additionally needs
`FAIRRETURN_E2E_READONLY_TOKEN` for an isolated customer, seller, or admin test
account. These checks only issue GET requests; do not provide production credentials.
