# Warranty Vault — Smart Product, Receipt & Claim Management System

## 1. Project Title & Executive Overview

Warranty Vault is a full-stack MERN application for keeping household product records, purchase documents, warranty timelines, and service-center claim information together. Users can preserve receipts in cloud storage, see warranty status calculated from their records, receive persistent expiry reminders, and prepare a downloadable claim summary.

The application is designed around user-owned records: product, document, notification, and reminder queries are scoped to the authenticated account. Warranty calculations and claim packets organize the information provided by the user; they do not establish manufacturer coverage or submit claims.

## 2. Real-World Problems Solved

- **Thermal receipt fade:** preserve a digital copy before a paper receipt becomes unreadable.
- **Missed warranty windows:** calculate expiry dates and provide configurable advance reminders.
- **Scattered serial and invoice details:** keep product, seller, serial, invoice, and purchase information in one record.
- **Service-center preparation:** assemble a readiness checklist and downloadable claim summary with supporting document references.
- **INR asset visibility:** show total and warranty-protected product value in Indian rupees.

## 3. Complete Feature List

- Public landing page and responsive application layout.
- JWT authentication, protected pages, password recovery, and reset flow.
- Command-center dashboard with account-scoped product, warranty, value, category, and document activity metrics.
- Product create, read, update, and delete workflows with server-calculated warranty expiry.
- Cloud document vault with PDF/JPG/JPEG/PNG uploads, a 5 MB limit, previews, downloads, and deletion.
- Server-side warranty status and UTC calendar-date calculations.
- Persistent 30/7/1-day reminder defaults, configurable preferences, delivery logs, retry handling, and in-app notifications.
- Search, category/status filters, sorting, URL-synced filters, and pagination.
- Claim readiness checklist and downloadable product claim-summary PDF.
- User-scoped CSV spreadsheet export and complete portfolio PDF export.
- Profile and expiring-soon threshold settings, password change, and account deletion.
- Light and dark themes.

## 4. Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Lucide React, jsPDF |
| Backend | Node.js (ES modules), Express, Mongoose, bcryptjs, jsonwebtoken, Helmet, CORS, express-rate-limit, express-validator, Multer |
| Database | MongoDB / MongoDB Atlas with Mongoose |
| Cloud storage | ImageKit; uploads are held in memory and sent to cloud storage, not saved to local disk |
| Email and scheduling | Nodemailer, node-cron, and an optional secret-protected external cron request |
| Testing | Node.js native `node:test`, `node:assert/strict`, and native `fetch` |
| Hosting | Vercel for the SPA; Render for the API; MongoDB Atlas and ImageKit for managed services |

## 5. System Architecture

```text
┌──────────────────────┐       HTTPS        ┌────────────────────────┐
│ Browser              │ ─────────────────> │ Vercel                  │
│ React SPA            │ <───────────────── │ Static client + rewrites│
└──────────┬───────────┘                     └────────────────────────┘
           │ Axios / JSON / multipart requests
           ▼
┌────────────────────────┐       ┌─────────────────────────┐
│ Render                 │──────>│ MongoDB Atlas            │
│ Express REST API       │       │ Users, products, docs,    │
│ Auth / services / jobs │       │ notifications, reminder logs│
└──────┬─────────┬───────┘       └─────────────────────────┘
       │         │
       │         ├─────────────> ImageKit (document files)
       │         └─────────────> SMTP provider (email alerts)
       │
       ├── node-cron daily run while the service is awake
       └<── external scheduler: POST /api/reminders/trigger-cron
           with the x-cron-secret header
```

The client communicates with the API through `VITE_API_URL`. The API authenticates requests with a JWT carried by an HTTP-only cookie and/or a bearer token. MongoDB stores account data and durable reminder state; ImageKit stores uploaded document bytes.

## 6. Complete Folder Structure

```text
.
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── .gitignore
│   ├── .oxlintrc.json
│   ├── README.md
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   ├── vite.config.js
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       ├── main.jsx
│       ├── assets/
│       │   ├── hero.png
│       │   ├── react.svg
│       │   └── vite.svg
│       ├── components/
│       │   ├── auth/
│       │   │   ├── PasswordStrength.jsx
│       │   │   └── ProtectedRoute.jsx
│       │   ├── common/
│       │   │   ├── Logo.jsx
│       │   │   └── ThemeToggle.jsx
│       │   ├── documents/
│       │   │   └── DocumentVaultSection.jsx
│       │   ├── layout/
│       │   │   └── DashboardLayout.jsx
│       │   └── ui/
│       │       ├── Button.jsx
│       │       ├── Card.jsx
│       │       ├── EmptyState.jsx
│       │       ├── Input.jsx
│       │       ├── Modal.jsx
│       │       ├── Select.jsx
│       │       ├── Skeleton.jsx
│       │       ├── StatusBadge.jsx
│       │       └── index.js
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   ├── ThemeContext.jsx
│       │   ├── auth-context.js
│       │   ├── theme-context.js
│       │   ├── useAuth.js
│       │   └── useTheme.js
│       ├── hooks/
│       │   └── useDebounce.js
│       ├── pages/
│       │   ├── AuthPageShell.jsx
│       │   ├── ClaimViewPage.jsx
│       │   ├── DashboardPage.jsx
│       │   ├── ForgotPasswordPage.jsx
│       │   ├── LandingPage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── NotFoundPage.jsx
│       │   ├── PagePlaceholder.jsx
│       │   ├── ProductDetailPage.jsx
│       │   ├── ProductFormPage.jsx
│       │   ├── ProductsPage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── RemindersPage.jsx
│       │   ├── ResetPasswordPage.jsx
│       │   └── SettingsPage.jsx
│       ├── services/
│       │   ├── api.js
│       │   ├── documentService.js
│       │   ├── productService.js
│       │   └── reminderService.js
│       └── utils/
│           ├── claimPdfGenerator.js
│           ├── constants.js
│           └── warrantyHelpers.js
├── docs/
│   └── VIVA_AND_ARCHITECTURE_GUIDE.md
└── server/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── server.js
    ├── config/
    │   ├── db.js
    │   ├── imagekit.js
    │   └── mailer.js
    ├── controllers/
    │   ├── authController.js
    │   ├── documentController.js
    │   ├── productController.js
    │   └── reminderController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   ├── errorMiddleware.js
    │   ├── sanitizeMiddleware.js
    │   └── uploadMiddleware.js
    ├── models/
    │   ├── Document.js
    │   ├── Notification.js
    │   ├── Product.js
    │   ├── ReminderLog.js
    │   ├── ReminderPreference.js
    │   ├── User.js
    │   └── index.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── documentRoutes.js
    │   ├── productRoutes.js
    │   └── reminderRoutes.js
    ├── services/
    │   ├── imageKitService.js
    │   ├── reminderService.js
    │   └── warrantyService.js
    ├── tests/
    │   ├── api.integration.test.js
    │   ├── errorMiddleware.test.js
    │   ├── sanitizeMiddleware.test.js
    │   └── warrantyService.test.js
    └── utils/
        └── generateToken.js
```

Key backend modules are organized by responsibility: route definitions, request controllers, reusable services, Mongoose models, configuration, and middleware. The tests cover warranty date logic, middleware behavior, server configuration, and database-backed API journeys.

## 7. Prerequisites

- Node.js 22 LTS or newer and npm.
- A MongoDB Atlas database or a reachable MongoDB instance.
- An ImageKit account for document uploads.
- An SMTP account for real email delivery (optional for local development).
- A Vercel account and a Render account for the target deployment.

## 8. Local Installation & Running on Another Machine

1. Clone the repository and install dependencies in both applications:

   ```sh
   git clone <repository-url> warranty-vault
   cd warranty-vault/server
   npm install
   cd ../client
   npm install
   cd ..
   ```

2. Create local environment files from the committed templates. In PowerShell:

   ```powershell
   Copy-Item server/.env.example server/.env
   Copy-Item client/.env.example client/.env
   ```

   On macOS/Linux, use `cp server/.env.example server/.env` and `cp client/.env.example client/.env`. Add local configuration as described in sections 9–10. Never commit either `.env` file.

3. Start the API and frontend in separate terminals:

   ```sh
   cd warranty-vault/server
   npm run dev
   ```

   ```sh
   cd warranty-vault/client
   npm run dev
   ```

4. Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). Check the API at `http://localhost:5000/api/health`.

The API requires a reachable MongoDB URI for registration and data-backed features. ImageKit credentials are needed for cloud document operations. Without SMTP credentials, reminder email delivery is simulated in the server log; configure SMTP for real delivery. Atlas deployments must allow network access from the API host.

## 9. Server Environment Variables (`server/.env`)

| Variable | Required | Description |
|---|---:|---|
| `PORT` | No | API port; defaults to `5000`. Render may supply this automatically. |
| `MONGO_URI` | Yes for data features | MongoDB connection string. Keep credentials private. |
| `JWT_SECRET` | Yes for production | Long, random secret used to sign authentication tokens. |
| `CLIENT_URL` | Yes for deployment | Allowed frontend origin(s), comma-separated when needed, e.g. `http://localhost:5173,https://your-app.vercel.app`. The first origin is used to create password-reset links. |
| `IMAGEKIT_PUBLIC_KEY` | For document storage | ImageKit public key. |
| `IMAGEKIT_PRIVATE_KEY` | For document storage | Secret ImageKit private key. |
| `IMAGEKIT_URL_ENDPOINT` | For document storage | ImageKit URL endpoint. |
| `SMTP_HOST` | Optional | SMTP server hostname. |
| `SMTP_PORT` | Optional | SMTP port; defaults to `587` when unset. |
| `SMTP_USER` | Optional | SMTP authentication user and sender address. |
| `SMTP_PASS` | Optional | SMTP password or provider app password. |
| `CRON_SECRET` | For external cron | Secret required in the `x-cron-secret` header for the global reminder endpoint. |

The corresponding placeholder template is [`server/.env.example`](./server/.env.example). Do not put secret values in source control or expose backend secrets as `VITE_*` variables.

## 10. Client Environment Variables (`client/.env`)

| Variable | Required | Description |
|---|---:|---|
| `VITE_API_URL` | Yes | Base API URL including `/api`, e.g. `http://localhost:5000/api`. Set it to the deployed Render API URL in production. |

The committed placeholder template is [`client/.env.example`](./client/.env.example). Values prefixed with `VITE_` are embedded in client-side assets and must never contain secrets.

## 11. REST API Endpoints

All routes below are prefixed with `/api`. “Auth” means a valid authenticated user session unless a route specifies a cron secret.

| Method | Endpoint | Auth required | Description |
|---|---|---:|---|
| GET | `/api/health` | No | API health and MongoDB connection state. |
| POST | `/api/auth/register` | No | Create an account and return a session. |
| POST | `/api/auth/login` | No | Authenticate with email and password. |
| POST | `/api/auth/logout` | No | Clear the session cookie. |
| GET | `/api/auth/me` | Yes | Return the current public user profile. |
| PUT | `/api/auth/profile` | Yes | Update name and expiring-soon threshold (1–180 days). |
| PUT | `/api/auth/change-password` | Yes | Verify the current password and set a stronger password. |
| DELETE | `/api/auth/account` | Yes | Confirm with password and delete account-owned data. |
| POST | `/api/auth/forgot-password` | No | Request a password-reset link without disclosing account existence. |
| POST | `/api/auth/reset-password/:token` | No | Apply a valid, unexpired reset token. |
| GET | `/api/products` | Yes | List products with search, category/status filters, sort, and pagination. |
| POST | `/api/products` | Yes | Create a product; the server calculates its expiry date. |
| GET | `/api/products/stats` | Yes | Return account-scoped dashboard statistics and recent activity. |
| GET | `/api/products/export/csv` | Yes | Download all owned products as a CSV spreadsheet. |
| GET | `/api/products/:id` | Yes | Read an owned product and its documents. |
| PUT | `/api/products/:id` | Yes | Update an owned product and recalculate warranty expiry when relevant. |
| DELETE | `/api/products/:id` | Yes | Delete an owned product and its attached cloud documents. |
| POST | `/api/documents/upload/:productId` | Yes | Upload a PDF/JPG/JPEG/PNG document (maximum 5 MB) for an owned product. |
| GET | `/api/documents/:id` | Yes | Get access information for an owned document. |
| DELETE | `/api/documents/:id` | Yes | Delete an owned document and its cloud file. |
| GET | `/api/reminders/preferences` | Yes | Read reminder channel and interval preferences. |
| PUT | `/api/reminders/preferences` | Yes | Update reminder preferences. |
| GET | `/api/reminders/notifications` | Yes | Read recent notifications and unread count. |
| PATCH | `/api/reminders/notifications/mark-all-read` | Yes | Mark all account notifications as read. |
| PATCH | `/api/reminders/notifications/:id/read` | Yes | Mark one owned notification as read. |
| GET | `/api/reminders/logs` | Yes | Read recent persistent reminder delivery logs. |
| POST | `/api/reminders/run-now` | Yes | Run a reminder check for the signed-in user. |
| POST | `/api/reminders/trigger-cron` | `x-cron-secret` | Run reminder processing for all users from a trusted external scheduler. |

Product-list query parameters:

- `search`: name, brand, seller, invoice number, or serial number.
- `category`: a product category or `All`.
- `status`: `Active`, `Expiring Soon`, `Expired`, or `All`.
- `sort`: `expiryAsc`, `expiryDesc`, `newest`, or `priceDesc`.
- `page` and `limit`: pagination controls; the maximum page size is 100.

## 12. Automated Testing

Run the backend suite from the server directory:

```sh
cd server
npm test
```

The suite uses Node’s built-in test runner and assertions. Unit tests cover warranty date calculations and security middleware. Database-backed API journey tests require `MONGO_URI`; when it is absent, those integration tests are explicitly skipped while the independent tests still run. Configure a dedicated test database before running account-registration, isolation, reminder, and cleanup journeys. The integration suite uses unique QA email addresses and removes its test records after execution.

## 13. Cloud Deployment Architecture

1. **Vercel — client:** set the project root to `client/`; use `npm install` for install, `npm run build` for build, and `dist` as the output directory. `client/vercel.json` rewrites SPA paths to `index.html`. Set `VITE_API_URL` to the Render API base URL.
2. **Render — server:** create a Node web service rooted at `server/`; use `npm install` and `npm start`. Configure the server environment variables in the Render dashboard, including `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and `CRON_SECRET`.
3. **MongoDB Atlas:** provision a database, use a least-privilege connection string, and allow network access from the Render service.
4. **ImageKit:** configure the server keys for document uploads and cloud file access.
5. **SMTP provider:** configure credentials when real password-reset and reminder emails are required.
6. **External cron provider:** schedule a `POST` to `https://<render-service>.onrender.com/api/reminders/trigger-cron` and send the configured `x-cron-secret` header.

## 14. Free-Tier Considerations

Free Render services can sleep or restart. The application persists reminder delivery state in MongoDB rather than relying on in-memory timers, and exposes a secret-protected cron endpoint for an external scheduler. The in-process daily `node-cron` job runs at 9:00 AM in the host’s configured timezone while the service is active; use an external scheduler when a run must wake a sleeping service. Cold starts and third-party free-tier limits can delay delivery.

Uploads are limited to 5 MB and streamed from memory to ImageKit. MongoDB Atlas, ImageKit, SMTP, Vercel, and Render each have their own quotas and availability limits; monitor usage and configure billing/alerts before production traffic.

## 15. Live Production URL

**Client:** `https://<your-vercel-domain>.vercel.app` — to be filled in during Phase 19.

**API:** `https://<your-render-service>.onrender.com` — to be filled in during Phase 19.

## 16. Honest Scope Boundaries & Limitations

- Product, purchase, serial, invoice, and warranty details are entered by the user; uploaded documents are supporting records, not independently verified evidence.
- The calculated expiry and status reflect saved dates and the user’s configured threshold. They do not verify a manufacturer’s current warranty policy or guarantee coverage.
- Claim assistance organizes information and documents into a readiness view and downloadable PDF. It does **not** automatically submit claims to manufacturers or service-center APIs.
- Reminder delivery depends on the configured service, user preferences, database availability, and SMTP/external cron availability.
- OCR receipt scanning, automatic data extraction, and push notifications are not currently implemented.

## 17. Future Scope

- OCR receipt scanning and AI-assisted extraction of purchase dates, prices, serial numbers, and warranty terms.
- Product maintenance and repair history.
- Shared family or household vaults with role-based access.
- Progressive Web App support and push notifications.
- Additional reporting, import tools, and deployment monitoring.
