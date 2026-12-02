# Warranty Vault — Viva & Architecture Guide

This guide is written for a B.Tech Computer Science project defense and technical interviews. It focuses on design decisions, data safety, date correctness, and honest product scope.

## 2-Minute Elevator Pitch

Warranty Vault is a MERN application that helps people keep product purchase records, receipts, warranty dates, and claim-preparation details in one place. A paper receipt can fade, serial and invoice numbers often get scattered, and people may discover a warranty has expired only after a product fails. The application lets a signed-in user register products and purchase details, securely upload receipt or warranty documents to cloud storage, and see an expiry date calculated on the server.

The dashboard summarizes the user’s products and the value of assets whose recorded warranties are active or nearing expiry. Configurable reminders are stored durably in MongoDB, so alert processing is not dependent on a running in-memory timer. A notification feed and delivery log make those reminders visible and auditable. For service-center preparation, a readiness checklist and generated PDF gather the user-entered product details and references to supporting files.

The system has a React/Vite client and an Express API backed by MongoDB. JWT sessions are carried through HTTP-only cookies and bearer authorization, database queries are scoped to the authenticated user, and files are uploaded from memory to ImageKit rather than written to local disk. The application is an organizer: it does not verify manufacturer policies or automatically submit claims. That clear boundary keeps the generated status and claim packet honest about their source.

## 12 Viva & Interview Questions

### 1. How is the application organized as a three-layer MERN system?

The presentation layer is the React client: pages, forms, dashboards, and API services. The application layer is the Express API: routes, authentication and validation middleware, controllers, and domain services. The data layer is MongoDB through Mongoose models. A request enters through a route, passes middleware, reaches a controller, calls a service or model, and returns a JSON response; uploaded binary files go to ImageKit instead of MongoDB.

### 2. Walk through a typical request lifecycle.

The client calls the API using Axios and sends the JWT through the HTTP-only cookie and/or bearer header. Express applies security, CORS, rate-limit, parsing, and sanitization middleware. A protected route verifies the token and loads the user. The controller validates input and includes `userId` in data queries. Mongoose reads or writes MongoDB, then the controller returns a status code and JSON response. Central error middleware converts known errors to safe API responses.

### 3. What are the main database relationships?

`User` owns many `Product` and `Document` records. A product can have multiple documents; notifications and reminder logs refer to products, and reminder preferences are one-per-user. `userId` is stored on user-owned collections so controllers can enforce account isolation directly rather than trusting a client-supplied owner ID.

### 4. How do indexes support ownership and common queries?

The Product model has a compound `{ userId, expiryDate }` index for account-scoped expiry queries. Reminder logs have a unique compound `{ productId, intervalDays, expiryDateSnapshot, channel }` index to prevent duplicate channel deliveries for a milestone. User email and reminder-preference user ID are unique. Indexes improve frequent lookups and enforce important uniqueness rules; authorization still comes from query filters and middleware.

### 5. How are warranty dates calculated correctly?

The backend warranty service uses UTC calendar dates to avoid local daylight-saving and timezone shifts. It adds warranty duration by calendar month/year rather than a fixed number of milliseconds. If a target month does not contain the purchase day, it clamps to that month’s last day; for example, a January 31 monthly anniversary becomes February 28 (or February 29 in a leap year). The expiry day is included in coverage calculations.

### 6. How do reminders avoid duplicates?

Each delivery channel has a persistent `ReminderLog` record keyed by product, interval, expiry-date snapshot, and channel. The unique compound index makes concurrent duplicate log creation fail safely. The processor records `pending`, `sent`, or `failed`, uses a processing lease to recover stale work, and limits retries. In-app notifications also have a unique reference to their reminder log.

### 7. How do reminders survive free-tier sleeps or restarts?

Reminder state is stored in MongoDB; the system does not rely on `setTimeout` or other in-memory timers. A daily `node-cron` job runs at 9:00 AM in the server’s timezone while Render is awake. Since a free service may sleep, an external scheduler can call the `CRON_SECRET`-protected global endpoint. Persistent logs provide duplicate prevention and retry state across process restarts.

### 8. Why use `multer.memoryStorage()` and ImageKit instead of local disk?

The API accepts a strict 5 MB allowlist of PDF/JPEG/PNG files, keeps the upload in memory for the request, and sends it to ImageKit. This avoids persistent files on ephemeral hosting disks, which may be deleted on restart and do not naturally scale across multiple API instances. Metadata and ownership remain in MongoDB, while ImageKit stores the file bytes. Memory buffering is bounded by the upload-size limit, so deployment sizing still matters.

### 9. What protects passwords and API sessions?

Passwords are hashed with bcrypt; the stored hash is not returned in normal user queries. The API signs JWTs and uses an HTTP-only session cookie, with bearer-token support for API requests. Protected middleware validates the token and loads the user from MongoDB. Password reset tokens are stored as hashes with an expiry, and forgot-password responses do not disclose whether an email belongs to an account.

### 10. What other security controls are implemented?

The API uses Helmet security headers, an allowlist-based credentialed CORS configuration, a global API rate limit, stricter authentication rate limits, and input sanitization that recursively removes MongoDB operator and dotted keys. Uploads are restricted by file extension, MIME type, and size. Error responses map common cast, duplicate, validation, and JWT errors to safe status codes without returning stack traces.

### 11. How is cross-account data isolation enforced?

Protected handlers use `req.user._id` from server-verified authentication, not an owner ID supplied in the request body. Product, document, notification, and reminder queries include the authenticated `userId`. The native Node integration suite includes a critical check that a second user cannot read, update, or delete the first user’s product and expects `404` in each case.

### 12. What are the boundaries of the claim feature?

The claim page checks whether the user recorded a serial number, invoice number, purchase date, and supporting receipt or warranty card. The PDF organizes those details and cloud references into a service-center packet. It does not contact a manufacturer, verify external warranty terms, or submit a claim automatically.

## Five-Minute Live Demo Walkthrough

| Time | Demo step | What to explain |
|---|---|---|
| 0:00–0:30 | Open the landing page and sign in or register a demo account. | Show the product goal and the authenticated workspace boundary. |
| 0:30–1:20 | Add a product with purchase date, price, serial number, invoice number, and warranty duration. | Explain that expiry and status are calculated by the backend, not trusted from the browser. |
| 1:20–2:00 | Open the product detail and upload a sample receipt or warranty card. | Show the 5 MB/type checks, ImageKit preview, and linked product record. Use only a non-sensitive demo document. |
| 2:00–2:40 | Return to the dashboard and product list; search/filter the product. | Highlight account-scoped live metrics, category/value breakdown, URL-synced filters, and pagination. |
| 2:40–3:25 | Open Reminders, review preferences, and run a reminder check if the demo record is due. | Explain persistent reminder logs, duplicate prevention, and the notification feed. |
| 3:25–4:10 | Prepare the claim view and download its summary PDF. | Walk through readiness checks and show that the packet organizes records rather than submitting a claim. |
| 4:10–4:40 | Open Settings and demonstrate CSV/PDF export or the warning threshold control. | Explain account-scoped exports and profile preferences. Avoid deleting the demo account during a live presentation. |
| 4:40–5:00 | Summarize the architecture and show the API health endpoint or test suite. | Mention MongoDB, ImageKit, Render/Vercel, and the need for a configured test MongoDB URI for database integration tests. |

## Defense Tips

- Be precise: say “calculated from user-entered records,” not “manufacturer verified.”
- Explain why ownership filters are part of every database query, not only the UI.
- Describe the persistent reminder log as the source of truth; an external cron improves scheduling reliability but cannot guarantee third-party uptime.
- Use a dedicated demo account and sanitized documents. Never display production secrets or real customer records.
