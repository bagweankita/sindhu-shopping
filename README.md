# Sindhu Shopping

A full-stack bilingual online shopping marketplace built as an npm monorepo. It includes a responsive Next.js storefront and an Express/MongoDB API for authentication, products, cart, wishlist, orders, and administrator product management.

## Features

- Searchable and filterable bilingual product catalog
- Customer registration and login using secure HTTP-only cookies
- Shopping cart and wishlist
- Order placement and order history
- Protected administrator product management
- Product image uploads
- MongoDB-backed persistent storage
- Responsive storefront for desktop and mobile

## Tech stack

- Frontend: Next.js 15, React 19, TypeScript, Tailwind CSS
- Backend: Express 5, TypeScript, MongoDB, Mongoose
- Authentication: bcrypt password hashing, JSON Web Tokens, HTTP-only cookies
- Validation and security: Zod, Helmet, CORS

## Requirements

- Node.js 20.9 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

## Configure and run

1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
2. Copy `frontend/.env.example` to `frontend/.env.local`.
3. Install dependencies and seed the sample catalogue:

```bash
npm install
npm run seed:products
```

4. Start both apps with `npm run dev`.

The Next.js frontend uses port 3000 (or the next free port). The Express API listens on port 4000. If the frontend uses a port other than 3000 or 3001, add its origin to `FRONTEND_ORIGINS` in `backend/.env`.

## Project structure

- `frontend/src/app` — Next.js routes and global styles.
- `frontend/src/components` — reusable interface components.
- `frontend/src/hooks` — React hooks for frontend state and data loading.
- `frontend/src/services` — frontend API service functions.
- `frontend/src/types` — shared frontend TypeScript types.
- `backend/src/routes` — Express API endpoints.
- `backend/src/services` — backend data and business logic.
- `backend/src/validators` — request input normalization and validation.
- `backend/src/models` — MongoDB models.

## API actions

- `GET /api/products?q=&category=` — search and filter the catalog.
- `POST /api/admin/products` — add a product (administrator account required).
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — customer account actions.
- `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:productId`, `DELETE /api/cart/items/:productId` — authenticated cart actions.
- `GET /api/wishlist`, `POST /api/wishlist/:productId`, `DELETE /api/wishlist/:productId` — authenticated wishlist actions.
- `GET /api/orders`, `POST /api/orders` — authenticated order history and checkout.

Customer endpoints require sign-in and use an HTTP-only cookie. Checkout stores an order and clears the cart; payment processing is not included.

## Admin product management

1. Create an account from the storefront and sign in once.
2. From the project root, grant that registered account administrator access:

```bash
npm run make-admin -w backend -- your-email@example.com
```

3. Refresh the storefront, sign in with that account, and open **Admin** to add products to the catalog. Product images can be uploaded as JPG, PNG, or WebP files up to 5 MB; they are served from `backend/uploads`.

The promotion command runs against the configured MongoDB database and does not create accounts or expose an admin privilege through public signup.
