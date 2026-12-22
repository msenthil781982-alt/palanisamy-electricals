# PALANISAMMY ELECTRICALS — Smart Inventory & Stock Management System

A complete, full-stack, responsive **Electrical Shop Inventory & Stock Management System** built for **PALANISAMMY ELECTRICALS** using the MERN stack (MongoDB, Express.js, React.js, Node.js), Vite, Tailwind CSS, Recharts, and Lucide React.

---

## Key Features

- **Custom Brand Identity & Dual Theme**: Deep navy electrical cockpit theme with electric cyan, amber, and subtle violet accents, custom SVG logo, and instant Dark/Light mode toggle.
- **Live MongoDB Dashboard**: Real-time KPIs (Total Products, Available Stock, Categories, Low Stock, Out of Stock, Total Sales, Today's Sales, Inventory Value), Sales Overview area chart, Stock Overview bar chart, recent transactions, recently added products, low-stock alerts, and quick actions.
- **Product Management**: Full CRUD with unique SKU enforcement, image uploads (`multer`), search, category/brand/stock-status filters, sorting by price/quantity/name, grid & table views, and soft-delete so historical sales records are never lost.
- **Electrical Categories**: Pre-seeded with all 17 electrical shop categories (Electrical Wires, Cables, LED Lights, Bulbs, Ceiling Fans, Exhaust Fans, Switches, Sockets, MCB, Distribution Boards, Electrical Pipes, Conduits, Extension Boards, Plugs, Holders, Electrical Accessories, Other Products) with full add/edit/delete support.
- **Stock Control Center**: Stock In, Stock Out, physical count Stock Adjustment, complete audit trail (`StockMovement`), Low Stock & Out-of-Stock Alerts with quick restock buttons, and atomic negative-stock prevention.
- **Sales & Billing (POS)**: Multi-product cart builder, automatic subtotal/discount/tax/final total calculations, atomic stock deduction (ACID transactions on replica sets, conditional atomic update + rollback compensation on standalone MongoDB), invoice history, and printable tax/retail invoices.
- **Suppliers & Purchases**: Manage distributors, contacts, GST numbers, products supplied, purchase history, and record purchase orders that automatically increment stock and log movements.
- **Reports & Analytics**: Daily sales, Monthly sales, Product stock, Low stock, Out-of-stock, Purchases, Inventory valuation, and Best-selling products — with date filters, interactive charts, CSV export, and printable reports.
- **Authentication & RBAC**: JWT login/logout with `admin` and `staff` roles plus granular module permissions for staff accounts.

---

## Project Structure

```text
palanisammy-electricals/
├── package.json              # Root scripts (dev, build, start, seed)
├── .env.example              # Environment template
├── server/
│   ├── server.js             # Express entry point
│   ├── config/db.js          # MongoDB connection & transaction detection
│   ├── models/               # User, Product, Category, Supplier, Sale, SaleItem, StockMovement, Purchase
│   ├── controllers/          # Business logic & MongoDB aggregations
│   ├── routes/               # REST API endpoints with validation
│   ├── middleware/           # JWT auth, RBAC, Multer upload, error handler
│   ├── utils/                # seed.js, asyncHandler, transaction helper, JWT helper
│   └── uploads/              # Uploaded product images
└── client/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── assets/logo.jsx   # Custom SVG branding
        ├── components/       # Sidebar, Topbar, Modal, ConfirmDialog, InvoicePrint, etc.
        ├── hooks/            # useAuth, useTheme, useToast
        ├── layouts/          # AppLayout
        ├── pages/            # Dashboard, Products, Categories, Stock, Sales, Suppliers, Purchases, Reports, Users, Settings, Login
        └── services/api.js   # Axios client & formatters
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v26)
- **MongoDB** v6+ running locally (`mongodb://127.0.0.1:27017`) or MongoDB Atlas connection URI

---

## Installation & Database Setup

1. **Install all dependencies** (root, server, and client):
   ```bash
   npm install
   npm run install:all
   ```

2. **Configure environment variables**:
   Copy `server/.env.example` to `server/.env` and adjust `MONGO_URI` and `JWT_SECRET`:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/palanisammy_electricals
   JWT_SECRET=replace_with_a_strong_random_secret_key
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   MAX_FILE_SIZE_MB=5
   ```

3. **Start MongoDB** (if running locally on Windows):
   ```powershell
   # Ensure the MongoDB service is running, or launch manually:
   & "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe" --dbpath "C:\data\db"
   ```

4. **Seed initial data** (17 categories, 20 electrical products, 5 suppliers, opening movements, sample purchases & sales, Admin & Staff accounts):
   ```bash
   npm run seed
   # To wipe and rebuild sample data from scratch:
   npm --prefix server run seed -- --reset
   ```

### Default Seeded Login Credentials

| Role  | Email                  | Password    |
|-------|------------------------|-------------|
| Admin | `admin@palanisammy.com` | `Admin@123` |
| Staff | `staff@palanisammy.com` | `Staff@123` |

*(Change passwords immediately via Settings or Team & Roles before production use.)*

---

## Running the Application

### Development Mode (Backend + Frontend together)
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

Or run separately:
```bash
npm run dev:server
npm run dev:client
```

### Production Build & Start
```bash
npm run build
npm start
```
In production, Express automatically serves the built React app from `client/dist` alongside the `/api` and `/uploads` endpoints.

---

## API Overview

| Module     | Endpoints |
|------------|-----------|
| Auth       | `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/logout` |
| Dashboard  | `GET /api/dashboard?days=7` |
| Products   | `GET/POST /api/products`, `GET/PUT/DELETE /api/products/:id` |
| Categories | `GET/POST /api/categories`, `PUT/DELETE /api/categories/:id` |
| Stock      | `POST /api/stock/in`, `POST /api/stock/out`, `POST /api/stock/adjust`, `GET /api/stock/history`, `GET /api/stock/alerts` |
| Sales      | `GET/POST /api/sales`, `GET /api/sales/:id`, `PATCH /api/sales/:id` |
| Suppliers  | `GET/POST /api/suppliers`, `GET/PUT/DELETE /api/suppliers/:id` |
| Purchases  | `GET/POST /api/purchases` |
| Reports    | `GET /api/reports/:type?startDate=&endDate=&format=csv` |
| Users      | `GET/POST /api/users`, `PUT/DELETE /api/users/:id` *(Admin only)* |

Supported `:type` report slugs: `daily-sales`, `monthly-sales`, `product-stock`, `low-stock`, `out-of-stock`, `purchases`, `inventory-valuation`, `best-selling`.

