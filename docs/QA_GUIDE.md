# PGG Marketing Field App: QA Guide

This guide covers manual and API testing for the whole application: the officer mobile app, the admin portal, the backend API, the database, and integrations (email, Cloudinary, PWA).

Each test case has an ID, steps and an expected result. Record each result as **Pass**, **Fail** or **Blocked**, with the build or commit tested and a screenshot for every failure.

---

## Contents

1. [Scope and system overview](#1-scope-and-system-overview)
2. [Test environment setup](#2-test-environment-setup)
3. [Test accounts and test data](#3-test-accounts-and-test-data)
4. [Roles and access matrix](#4-roles-and-access-matrix)
5. [Authentication and session](#5-authentication-and-session)
6. [Officer app: dashboard](#6-officer-app-dashboard)
7. [Officer app: new client wizard (7 steps)](#7-officer-app-new-client-wizard)
8. [Officer app: clients list and client profile](#8-officer-app-clients-list-and-client-profile)
9. [Officer app: payments](#9-officer-app-payments)
10. [Officer app: quotations](#10-officer-app-quotations)
11. [Quotation document (preview, edit, PDF)](#11-quotation-document-preview-edit-pdf)
12. [Officer app: notifications](#12-officer-app-notifications)
13. [Officer app: profile](#13-officer-app-profile)
14. [Admin portal: login and layout](#14-admin-portal-login-and-layout)
15. [Admin: dashboard](#15-admin-dashboard)
16. [Admin: applications and review](#16-admin-applications-and-review)
17. [Admin: quotations](#17-admin-quotations)
18. [Admin: clients](#18-admin-clients)
19. [Admin: officers](#19-admin-officers)
20. [Admin: audit logs](#20-admin-audit-logs)
21. [Admin: settings](#21-admin-settings)
22. [Backend API tests](#22-backend-api-tests)
23. [Database checks](#23-database-checks)
24. [Integrations: email, file storage](#24-integrations-email-file-storage)
25. [UI, responsive and theme checks](#25-ui-responsive-and-theme-checks)
26. [Accessibility checks](#26-accessibility-checks)
27. [PWA and offline](#27-pwa-and-offline)
28. [Security checks](#28-security-checks)
29. [Performance checks](#29-performance-checks)
30. [End-to-end regression scenarios](#30-end-to-end-regression-scenarios)
31. [Known limitations and risks](#31-known-limitations-and-risks)
32. [Bug report template](#32-bug-report-template)
33. [Release sign-off checklist](#33-release-sign-off-checklist)

---

## 1. Scope and system overview

| Part | Technology | Location |
|---|---|---|
| Client (officer app + admin portal) | Next.js 16 (App Router), React 19, MUI v9, Tailwind v4 | `apps/client` |
| Backend API | NestJS, TypeORM, class-validator | `apps/server` |
| Database | PostgreSQL (schema auto-synced from entities) | `apps/server/src/db` |
| Email | SMTP (nodemailer) | `apps/server/src/common/mail` |
| File storage | Cloudinary | `apps/server/src/common/storage` |
| Monorepo | npm workspaces + Turborepo | repo root |

**API base URL:** `http://localhost:4000/app/v1` locally. The `app` prefix and `v1` version apply to every route.

**Users of the system:**
- **Marketing officer** (role `agent`): uses the mobile app to onboard clients, record payments and request quotations.
- **Admin / Super admin** (roles `admin`, `superAdmin`): use the admin portal to review applications and quotations and manage officers.
- **Customer** (role `customer`): exists in the data model, but has no app; login to the officer app is refused.

**Main business flows:**
1. An officer creates a client application in a 7-step wizard. The client's email is verified with an emailed 6-digit code, then the application is submitted.
2. An admin approves or rejects it. A rejected application can be edited and submitted again.
3. Payments are recorded against submitted or approved applications.
4. An officer requests a quotation. Shariah quotations are calculated and approved instantly; other quotations wait for an admin to set the rate.
5. Notifications tell officers and admins about each of these events.

---

## 2. Test environment setup

### 2.1 Prerequisites
- Node.js 24 or later, and the npm version given in `package.json`
- PostgreSQL running locally
- SMTP credentials (a test mailbox such as Mailtrap or Ethereal is recommended)
- A Cloudinary account (a test cloud). Turn on **Settings → Security → Allow delivery of PDF and ZIP files** if PDF uploads must open.

### 2.2 Server environment (`apps/server/.env.<APP_ENV>`)

`APP_ENV` picks the file. Each file is git-ignored; copy `apps/server/.env.example` to start one.

| APP_ENV | File | Database | API port | Client |
|---|---|---|---|---|
| `development` | `.env.development` | local `pgg_field_dev` | 4000 | `npm run dev` → :3000 |
| `qa` | `.env.qa` | local `pgg_field_qa` | 4100 | `npm run dev:qa` → :3100 |
| `production` | `.env.production` | Neon | (Vercel) | Vercel |

Run QA against the `qa` environment only. Never run tests against production.


| Variable | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `MASTER_DATABASE_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_NAME` or `DATABASE_URL` | Database connection |
| `JWT_SECRET` | Signing key for login tokens |
| `JWT_EXPIRES_IN` | Token lifetime (default `24h`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Email delivery |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | File storage |
| `CORS_ORIGIN` | Comma-separated allowed origins (all origins allowed when unset) |

### 2.3 Client environment (`apps/client/.env`)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | API base URL, e.g. `http://localhost:4000/app/v1` |

### 2.4 Start the system

```bash
npm install
```

```bash
npm run dev
```

- Client: `http://localhost:3000`
- API: `http://localhost:4000/app/v1`
- Health check: `GET http://localhost:4000/app/v1/health`

QA stack (run each in its own terminal, from `apps/server` and `apps/client`):

```bash
npm run dev:qa
```

Seed users and branches (`seed` = development, `seed:qa` = QA):

```bash
npm run seed:qa -w server
```

### 2.5 Build checks (run before each release)

| ID | Check | Expected |
|---|---|---|
| ENV-01 | `npx tsc --noEmit` in `apps/client` | No errors |
| ENV-02 | `npx tsc --noEmit -p tsconfig.json` in `apps/server` | No errors |
| ENV-03 | `npx next build` in `apps/client` | "Compiled successfully" and all pages generated. (The installed Next.js version stops at the end with a security-advisory notice; see §31.) |
| ENV-04 | `npm run build` in `apps/server` | Build succeeds |
| ENV-05 | `GET /health` | 200 with `status: "ok"`, a database status and the server time |

### 2.6 Devices and browsers

| Category | Minimum set |
|---|---|
| Phone | iPhone (Safari, 375×812), Android (Chrome, 360×800) |
| Tablet | iPad (768×1024) |
| Laptop / desktop | Chrome, Safari, Firefox, Edge at 1280, 1366 and 1920 widths |
| Themes | Light and dark on each |

---

## 3. Test accounts and test data

Seed accounts come from `apps/server/src/db/seed.ts`. They all share the seed password defined in that file; use them only on local and test environments.

| Account | Role | Use |
|---|---|---|
| `agent@example.com` | agent | Officer app |
| `admin@example.com` | admin | Admin portal |
| `superadmin@example.com` | superAdmin | Admin portal, admin management API |
| `customer@example.com` | customer | Negative tests (cannot use either app) |
| `test@example.com` | admin | Spare admin |

Create a **second officer** in Admin → Officers for cross-officer access tests (§28).

### Suggested test data

| Item | Valid | Invalid |
|---|---|---|
| Mobile | `0771234567`, `+94 77 123 4567` | `12345`, `abc`, 16+ digits |
| Quotation telephone | `0771234567`, `+94-77-123-4567` | `077`, letters |
| Email | `qa.client+1@yourmailbox.test` | `qa.client@`, `plain text` |
| NIC | `200012345678`, `901234567V` | (any non-empty value is accepted) |
| Amount | `500000`, `5000000` | `0`, `-1`, empty |
| Nominee shares | 60 + 40 = 100 | 50 + 30 = 80, 70 + 40 = 110 |
| Files | JPG/PNG/WEBP/HEIC/PDF under 4 MB | GIF, DOCX, 5 MB+ file |
| Rate | `30`, `40`, `12.5` | `-1`, `101`, empty |

---

## 4. Roles and access matrix

| Feature | Officer (agent) | Admin | Super admin | Customer |
|---|---|---|---|---|
| Officer app login (`/`) | ✅ | ❌ "Admin accounts sign in at the admin portal" | ❌ same | ❌ "This app is for marketing officers only" |
| Admin login (`/admin/login`) | ❌ "This account doesn't have admin access." | ✅ | ✅ | ❌ |
| Create/edit own applications | ✅ | ❌ | ❌ | ❌ |
| View an application | Own only (others return 404) | All | All | ❌ |
| Approve/reject applications | ❌ | ✅ | ✅ | ❌ |
| Record payments | Own | ✅ | ✅ | ❌ |
| Create quotations | ✅ | ❌ | ❌ | ❌ |
| Approve/reject quotations | ❌ | ✅ | ✅ | ❌ |
| View a quotation / its PDF | Own only | All | All | ❌ |
| Manage officers (`/agent`) | ❌ | ✅ | ✅ | ❌ |
| Manage admins (`/admin`) | ❌ | ❌ | ✅ | ❌ |
| Audit logs | ❌ | ✅ | ✅ | ❌ |
| Notifications | Own | Own | Own | Own |

Check every ❌ both in the UI (redirect or message) and directly on the API (403 or 404, see §22).

---

## 5. Authentication and session

### 5.1 Officer login (`/`)

| ID | Steps | Expected |
|---|---|---|
| AUTH-01 | Log in with the seed officer | Redirected to `/dashboard` |
| AUTH-02 | Wrong password | "Invalid email or password"; no redirect |
| AUTH-03 | Unknown email | Same message as AUTH-02, so it doesn't reveal which accounts exist |
| AUTH-04 | Invalid email format, or password under 8 characters | Validation error; no request succeeds |
| AUTH-05 | Log in with an admin account | "Admin accounts sign in at the admin portal"; not logged in |
| AUTH-06 | Log in with the customer account | "This app is for marketing officers only" |
| AUTH-07 | Log in with a deactivated officer (see ADM-OFF-07) | "Account is deactivated" |
| AUTH-08 | Show/hide password button | Toggles the password text; reachable with Tab; has an accessible name |
| AUTH-09 | "Forgot Password?" | Shows the info text (contact Head Office); `aria-expanded` changes |
| AUTH-10 | Press Enter in the password field | Submits the form |
| AUTH-11 | While logging in | Button shows loading and can't be pressed twice |
| AUTH-12 | Already logged in as officer, open `/` | Redirected to `/dashboard` |

### 5.2 Session and token

| ID | Steps | Expected |
|---|---|---|
| SES-01 | Reload any officer page | Still logged in (token stored in `localStorage` key `pgg_token`) |
| SES-02 | Delete `pgg_token` and reload `/dashboard` | Redirected to `/` |
| SES-03 | Change `pgg_token` to a random string and act on any page | API returns 401; user is logged out everywhere |
| SES-04 | Wait past `JWT_EXPIRES_IN` (set it to `2m` for this test) | Next API call returns 401 "Invalid or expired token"; user is logged out |
| SES-05 | Deactivate the officer while they are logged in | Their next API call returns 401 "Account is not active"; logged out |
| SES-06 | Log out from Profile | Token and user removed; back at `/`; Back button doesn't reopen protected pages |
| SES-07 | Two tabs open, log out in one | The other tab is logged out on its next API call |

---

## 6. Officer app: dashboard

Route: `/dashboard`

| ID | Steps | Expected |
|---|---|---|
| DASH-01 | Open dashboard | Greeting with the officer's first name; avatar links to Profile |
| DASH-02 | Overview card | Total clients, Pending, Verified, Postponed counts match `GET /applications/stats` and the database |
| DASH-03 | Tap the overview card | Opens `/clients` |
| DASH-04 | Notification bell | Badge shows the unread count; hidden when 0 (no "0" badge) |
| DASH-05 | Quick actions | New Client → `/clients/new`; Clients → `/clients`; Quotation → `/quotation` |
| DASH-06 | Recent clients | Latest applications with status badge and amount; tapping one opens the client profile |
| DASH-07 | View All | Opens `/clients` |
| DASH-08 | New officer with no data | Counts are 0; empty state instead of an empty list |
| DASH-09 | Bottom navigation | Home, Clients, + (New client), Notifications, Profile; the current tab is highlighted; content does not show through the bar |

---

## 7. Officer app: new client wizard

Route: `/clients/new` (resume a draft with `/clients/new?id=<applicationId>`)

### 7.0 Step overview screen

| ID | Steps | Expected |
|---|---|---|
| WIZ-00a | Open New Client | Overview screen: "Step 1 of 7", "Personal Details", subtitle, vertical list of all 7 steps (Personal Details, Investment Details, Banking Details, Nominee / Contact, Documents, Declaration, Signature), step 1 highlighted |
| WIZ-00b | Get Started | Opens step 1 |
| WIZ-00c | Back (header) on step 1 of a new, unsaved application | Returns to the overview; Back again leaves the wizard |
| WIZ-00d | Resume an existing draft | Overview is skipped; opens at the saved step |

### 7.1 Common wizard behaviour

| ID | Steps | Expected |
|---|---|---|
| WIZ-01 | Header | Client name (or "New Client"), reference number once saved, percentage complete, progress bar and step dots |
| WIZ-02 | Save & Continue on each step | Saves through the API, then moves to the next step |
| WIZ-03 | Back button on steps 2–7 | Goes to the previous step without losing saved data |
| WIZ-04 | Leave and resume (from the clients list) | Draft reopens at its last step with all saved values |
| WIZ-05 | Validation error | Red error box at the top of the step; nothing saved |
| WIZ-06 | Footer | Stays at the bottom of the screen while scrolling |
| WIZ-07 | Open a submitted or approved application at `/clients/new?id=…` | Redirected to the client profile (only draft and rejected applications are editable) |
| WIZ-08 | Rejected application | Shows "Rejected: <reason>" at the top; can be edited and submitted again |

### 7.2 Step 1: Investor Information

| ID | Steps | Expected |
|---|---|---|
| WIZ-1-01 | Info box | Ref (branch code + year + "new" before saving, the full reference after saving), Branch, Officer, Date |
| WIZ-1-02 | Change Branch before first save | Ref prefix and Branch in the info box update immediately |
| WIZ-1-03 | Save with a branch | Reference is `<BRANCH CODE>-<YEAR>-<5-digit number>`, e.g. `CMB-01-2026-00002`; Head Office uses `PGG-<YEAR>-…` |
| WIZ-1-04 | Branch after first save | Dropdown disabled (reference can't change) |
| WIZ-1-05 | Officer Name | Prefilled with the logged-in officer's full name; editable; the info box Officer shows the typed name |
| WIZ-1-06 | Regional Manager Name | Optional; saved and shown again after reload |
| WIZ-1-07 | Investor Type = Joint | "Joint Investor Full Name" field appears and is required |
| WIZ-1-08 | Investor Type = Company | "Company / Institution Name" appears and is required |
| WIZ-1-09 | Investor Type = Other | "Specify Investor Type" appears and is required |
| WIZ-1-10 | Fill Joint name, switch to Company, save | Only the company name is stored; the joint name is cleared in the database |
| WIZ-1-11 | Full Name empty | "Full name is required" |
| WIZ-1-12 | NIC empty | "NIC / Passport is required" |
| WIZ-1-13 | Mobile invalid (`12345`) | "Enter a valid mobile number" |
| WIZ-1-14 | Email invalid or empty | "Enter a valid email address (the verification code is sent there)" |
| WIZ-1-15 | Date of Birth | Future dates can't be picked |
| WIZ-1-16 | Nationality Sinhala / Islam | Saved and shown on the profile |
| WIZ-1-17 | Change the email after it was verified | Verification resets; a new code is needed on step 7 |
| WIZ-1-18 | Save twice quickly | Only one application is created |

### 7.3 Step 2: Investment Details

| ID | Steps | Expected |
|---|---|---|
| WIZ-2-01 | Total amount empty or 0 | "Enter the total investment amount" (API: "Total investment amount is required") |
| WIZ-2-02 | Payment Type = Full | Amount paid = total; balance = 0 |
| WIZ-2-03 | Payment Type = Part, amount paid less than total | Saved; balance = total − paid |
| WIZ-2-04 | Part payment greater than total, or negative | "Amount paid must be between 0 and the total amount" |
| WIZ-2-05 | Asset category, project location, plot size, programme period | Optional; saved and shown on the profile |

### 7.4 Step 3: Banking Details

| ID | Steps | Expected |
|---|---|---|
| WIZ-3-01 | Bank name, branch, account holder, account number | Saved and shown on the profile |
| WIZ-3-02 | Leave all banking fields empty | Allowed (every banking field is optional on the API); empty values show as "-" on the profile |

### 7.5 Step 4: Nominee / Contact

| ID | Steps | Expected |
|---|---|---|
| WIZ-4-01 | One nominee at 100% | Saves |
| WIZ-4-02 | Two nominees, 60% + 40% | Saves |
| WIZ-4-03 | Shares adding to 80% or 110% | "Nominee profit shares must add up to 100% (currently X%)" |
| WIZ-4-04 | Add nominees up to 4 | Add button stops at 4; API rejects a 5th: "Maximum of 4 nominees allowed" |
| WIZ-4-05 | Remove a nominee | Card removed; remaining nominees renumbered on save |
| WIZ-4-06 | Nominee mobile invalid | Validation message |
| WIZ-4-07 | Save, reload | Nominees replaced as a whole list, in the same order |

### 7.6 Step 5: Documents (all optional)

| ID | Steps | Expected |
|---|---|---|
| WIZ-5-01 | Upload a JPG/PNG/WEBP/HEIC/PDF under 4 MB | Status becomes Uploaded; View opens the file |
| WIZ-5-02 | Upload a large photo (e.g. 8 MB phone photo) | Image is shrunk in the browser before upload and succeeds |
| WIZ-5-03 | Upload a PDF over 4 MB | Clear error that the file is too large |
| WIZ-5-04 | Upload GIF or DOCX | "Only JPG, PNG, WEBP, HEIC or PDF files" |
| WIZ-5-05 | Replace an uploaded file | New file shown; old one replaced |
| WIZ-5-06 | Remove an uploaded file | Back to Pending |
| WIZ-5-07 | Continue with no documents | Allowed (supporting documents are optional) |
| WIZ-5-08 | Save & Continue while an upload is running | Button disabled until upload finishes |

Documents listed: NIC / Passport Copy, Proof of Address, Investor Photograph, Bank Confirmation Letter, Source of Funds Document, Land Allocation Document.

### 7.7 Step 6: Declaration

| ID | Steps | Expected |
|---|---|---|
| WIZ-6-01 | Continue without ticking the agreement | "Accept the declaration to continue" |
| WIZ-6-02 | Tick and continue | `declarationAccepted = true` saved |
| WIZ-6-03 | Declaration text | Readable, scrollable, reachable with the keyboard |

### 7.8 Step 7: Signature and email verification

| ID | Steps | Expected |
|---|---|---|
| WIZ-7-01 | Send code | 6-digit code emailed to the client's address; screen says where it was sent |
| WIZ-7-02 | Resend immediately | Countdown shown; API: "Please wait Ns before requesting another code" (60 s) |
| WIZ-7-03 | Enter the correct code | Auto-verifies when the 6th digit is entered; shows verified |
| WIZ-7-04 | Paste a 6-digit code | All boxes fill and it verifies |
| WIZ-7-05 | Wrong code | "Incorrect code. N attempts left" |
| WIZ-7-06 | 5 wrong codes | "Too many wrong attempts. Send a new code" / "Incorrect code. Send a new one" |
| WIZ-7-07 | Code older than 10 minutes | "The code has expired. Send a new one" |
| WIZ-7-08 | Verify without sending first | "Send a verification code first" |
| WIZ-7-09 | Email already verified, send again | "This email address is already verified" |
| WIZ-7-10 | Backspace in an empty box | Focus moves to the previous box |
| WIZ-7-11 | Only digits accepted | Letters are ignored |
| WIZ-7-12 | Upload Investor Signature and Officer Signature (photo or scan) | Both show Uploaded with a preview |
| WIZ-7-13 | Submit without email verification or a signature | "Cannot submit yet. Missing: …" lists every missing item |
| WIZ-7-14 | Submit with everything complete | Status becomes Pending Approval; admins get a notification; officer goes to the client profile |
| WIZ-7-15 | The email received | Subject contains the code and "Prestige Glamour Group"; body has the client's name, reference number and expiry; no broken HTML |

---

## 8. Officer app: clients list and client profile

### 8.1 Clients list (`/clients`)

| ID | Steps | Expected |
|---|---|---|
| CL-01 | Open list | Only the officer's own applications |
| CL-02 | Search by name, NIC, reference or mobile | Matching results; clearing the search restores the list |
| CL-03 | Status tabs All, Drafts, Pending (submitted + pending approval), Verified (approved), Rejected | Filters correctly; the active tab shows its count |
| CL-04 | Load more | Next page appended; button hidden on the last page; no duplicates |
| CL-05 | Tap a draft | Opens the wizard at its saved step |
| CL-06 | Tap a submitted/approved client | Opens the client profile |
| CL-07 | No results | Empty state message |
| CL-08 | Long names | Truncated neatly; no horizontal scroll |

### 8.2 Client profile (`/clients/[id]`)

| ID | Steps | Expected |
|---|---|---|
| CP-01 | Header card | Initials avatar, name, reference, occupation, total investment, balance, status badge |
| CP-02 | Overview tab | Personal details including email with verified state, address, nationality, branch |
| CP-03 | Investment tab | Amount, payment type, paid, balance, project details |
| CP-04 | Documents tab | Uploaded documents with View; empty state when none |
| CP-05 | Payments tab | Payment history and Record Payment form (see §9) |
| CP-06 | Another officer's client ID in the URL | "Application not found" (the API returns 404) |
| CP-07 | Invalid ID (not a UUID) | Error message, not a crash (API returns 400) |

---

## 9. Officer app: payments

| ID | Steps | Expected |
|---|---|---|
| PAY-01 | Record a payment on a Pending Approval or Approved application | Saved; amount paid and balance update; appears in history |
| PAY-02 | Payment on a Draft or Rejected application | "Payments can be recorded once the application is submitted" |
| PAY-03 | Amount greater than the remaining balance | "Payment exceeds the remaining balance of Rs. X" |
| PAY-04 | Amount 0 or negative | Validation error |
| PAY-05 | Payment date missing | Validation error |
| PAY-06 | Method, receipt number, notes | Optional; saved |
| PAY-07 | Pay off the balance exactly | Balance shows 0 |
| PAY-08 | Notification | The officer gets a "payment received" notification |
| PAY-09 | Admin records a payment on any application | Allowed |

---

## 10. Officer app: quotations

Route: `/quotation`

### 10.1 Form

| ID | Steps | Expected |
|---|---|---|
| QT-01 | Client Category Sinhala | Payout Type (Monthly 30% / Annually 40%), Period and Unit fields visible |
| QT-02 | Client Category Islam (Shariah) | Payout and period hidden; note "Rate: 20% a year, fixed · Period: 60 months" |
| QT-03 | Prepared by | Shows the logged-in officer |
| QT-04 | Telephone empty | "Telephone number is required" |
| QT-05 | Telephone invalid | Validation message |
| QT-06 | Valid Until | Defaults to 30 days ahead; a past date is rejected: "\"Valid until\" date cannot be in the past" |
| QT-07 | Investment amount empty or 0 | Validation error |
| QT-08 | Period empty (non-Shariah) | "Investment period is required" |
| QT-09 | Client name and address | Optional |

### 10.2 Calculations

All rates are **yearly**: annual profit = amount × rate%; monthly = annual ÷ 12; total profit = annual × months ÷ 12; maturity = amount + total profit.

| ID | Input | Expected estimate |
|---|---|---|
| QT-C1 | Sinhala, Rs. 1,000,000, Annually (40%), 12 months | Annual payout Rs. 400,000; total Rs. 400,000; maturity Rs. 1,400,000 |
| QT-C2 | Sinhala, Rs. 1,000,000, Monthly (30%), 24 months | Monthly payout Rs. 25,000; total Rs. 600,000; maturity Rs. 1,600,000 |
| QT-C3 | Sinhala, period 2 years | Same as 24 months |
| QT-C4 | Islam, Rs. 5,000,000 | Annual profit Rs. 1,000,000; monthly profit Rs. 83,333.33; total Rs. 5,000,000; maturity Rs. 10,000,000 |
| QT-C5 | Admin approves QT-C1 at 35% | Stored values use 35%: annual Rs. 350,000, maturity Rs. 1,350,000 |

### 10.3 Results and history

| ID | Steps | Expected |
|---|---|---|
| QT-10 | Submit Sinhala quotation | Status "Pending Rate"; figures show "Pending Rate (Head Office)" |
| QT-11 | Submit Shariah quotation | Approved immediately with the fixed rate |
| QT-12 | View & Download PDF button on the summary | Opens the quotation document (§11) |
| QT-13 | My Quotations list | Own quotations, newest first; badge shows rate when approved, "Expired" when past Valid Until and still pending |
| QT-14 | Tap a list item | Summary shown at the top of the page |
| QT-15 | New Quotation | Clears the form |

---

## 11. Quotation document (preview, edit, PDF)

Route: `/quotations/[id]/document`. Opened from the officer's quotation summary and from the admin quotations table.

| ID | Steps | Expected |
|---|---|---|
| DOC-01 | Open the page | A4 preview built from the quotation's data: company header and logo, quotation number `Q-XXXXXXXX`, date, valid until, status, client details, investment details, expected returns, maturity value, terms, signature lines |
| DOC-02 | Pending quotation | Rate and profit values read "To be confirmed" |
| DOC-03 | Rejected quotation | Values read "Rejected" |
| DOC-04 | Admin notes on the quotation | Shown at the start of Terms & Notes |
| DOC-05 | Phone width (375 px) | Whole page scaled to fit; no horizontal scroll |
| DOC-06 | Edit → change client name and telephone → Done | New values shown on the page |
| DOC-07 | Reset (in edit mode) | All values back to the database values |
| DOC-08 | Reload after editing | Original values (edits are never saved) |
| DOC-09 | PDF | Downloads `Quotation-<client>-Q-XXXXXXXX.pdf`, A4, about 300 KB, matching the preview including edits; no edit outlines in the file |
| DOC-10 | PDF opened in Acrobat, Preview, Chrome and phone viewers | Opens and prints correctly |
| DOC-11 | Dark mode | Document stays white with dark text |
| DOC-12 | Officer opens another officer's quotation ID | "Quotation not found" |
| DOC-13 | Download on iOS Safari and Android Chrome | File is saved or offered to share/open |

---

## 12. Officer app: notifications

Route: `/notifications`

| ID | Steps | Expected |
|---|---|---|
| NOT-01 | Open list | Own notifications, newest first; unread ones marked |
| NOT-02 | Tabs All / Unread | Unread tab shows its count |
| NOT-03 | Tap a notification | Marked read; opens the related item when there is one |
| NOT-04 | Mark all read | All read; bell badge disappears |
| NOT-05 | Triggers | Application approved, application rejected (with reason), quotation approved, quotation rejected, payment received |
| NOT-06 | Admin notification on submit | Every active admin gets a notification when an officer submits an application |
| NOT-07 | Empty list | Empty state |

---

## 13. Officer app: profile

Route: `/profile`

| ID | Steps | Expected |
|---|---|---|
| PRO-01 | View | Avatar, name, role, email, mobile, date of birth, bio, stats (clients, verified, pending, postponed), verified investments total |
| PRO-02 | Edit profile: first and last name empty | Error; nothing saved |
| PRO-03 | Edit profile: phone invalid | "Enter a valid phone number" |
| PRO-04 | Edit profile: future date of birth | "Date of birth cannot be in the future" |
| PRO-05 | Bio | Character counter; maximum 300 |
| PRO-06 | Upload photo JPG/PNG/WEBP | Avatar updates |
| PRO-07 | Upload photo of another type | "Only JPG, PNG or WEBP images" |
| PRO-08 | Remove photo | Initials shown again |
| PRO-09 | Dark Mode switch | Theme changes immediately and is remembered after reload (`localStorage` key `pgg_theme`) |
| PRO-10 | Change password: wrong current password | "Current password is incorrect" |
| PRO-11 | Change password: new password under 8 characters | Validation error |
| PRO-12 | Change password: confirm doesn't match | Error before sending |
| PRO-13 | Change password: success | Success message; old password no longer works; new one does |
| PRO-14 | Help Center / About rows | Expand and collapse; `aria-expanded` changes |
| PRO-15 | Log Out | See SES-06 |

---

## 14. Admin portal: login and layout

| ID | Steps | Expected |
|---|---|---|
| ADM-01 | Log in at `/admin/login` with admin or super admin | Redirected to `/admin/dashboard` |
| ADM-02 | Log in with an officer account | "This account doesn't have admin access." |
| ADM-03 | Wrong password | "Invalid email or password" |
| ADM-04 | Open any `/admin/*` page logged out or as officer | Redirected to `/admin/login` |
| ADM-05 | Desktop sidebar (≥ 769 px) | Always visible: Dashboard, Applications, Quotations, Clients, Officers, Audit Logs, Settings; current page highlighted |
| ADM-06 | Phone (< 769 px) | Menu button opens a slide-out drawer with a backdrop; closes on navigation, backdrop tap and Escape |
| ADM-07 | Sidebar footer | Admin name, role and Log out (with tooltip) |
| ADM-08 | Log out | Back to `/admin/login` |

---

## 15. Admin: dashboard

| ID | Steps | Expected |
|---|---|---|
| AD-01 | Stat cards | Total clients, Pending approval, Verified, Rejected, Pending quotations, Active officers; each matches `GET /applications/admin/stats` and the database |
| AD-02 | Investment totals | Verified investments and collected amounts match approved applications and payments |
| AD-03 | Card links | Each card opens the matching list |
| AD-04 | Recent activity | Latest items; View All works |
| AD-05 | Responsive grid | 2 columns on phones, 3 on laptops, 6 on very wide screens |

---

## 16. Admin: applications and review

### 16.1 List (`/admin/applications`)

| ID | Steps | Expected |
|---|---|---|
| AA-01 | Open list | All officers' applications, with reference, client, amount, officer, date, status |
| AA-02 | Search (name, NIC, reference, mobile) | Filters results |
| AA-03 | Tabs All / Pending / Approved / Rejected | Filters; pager resets to page 1 |
| AA-04 | Pager | Page numbers and total; next/previous work |
| AA-05 | Approve from the list | Confirmation dialog with client name, reference and amount; Cancel does nothing; Approve changes status |
| AA-06 | Phone width | Rows become labelled cards; no horizontal scroll |
| AA-07 | Laptop width | Wide table scrolls inside its card; Actions column stays pinned on the right |

### 16.2 Detail (`/admin/applications/[id]`)

| ID | Steps | Expected |
|---|---|---|
| AD-D-01 | Personal info | All step 1 fields, including Officer Name, Regional Manager, investor-type extra field, email verified state, branch |
| AD-D-02 | Investment, banking, nominees, documents | Match what the officer entered; document View opens the file |
| AD-D-03 | Approve a Pending Approval application | Status Approved; officer notified; Approve/Reject buttons hidden afterwards |
| AD-D-04 | Reject | Dialog asks for a reason; empty reason refused ("A rejection reason is required"); status Rejected; officer notified with the reason |
| AD-D-05 | Approve or reject an application that isn't Pending Approval (via API) | 400 "Only applications pending approval can be approved" (or the matching reject message) |
| AD-D-06 | Rejected application resubmitted by the officer | Back to Pending Approval; rejection reason cleared |

---

## 17. Admin: quotations

Route: `/admin/quotations`

| ID | Steps | Expected |
|---|---|---|
| AQ-01 | Tabs | Opens on Pending; All, Pending, Approved, Rejected filter correctly |
| AQ-02 | Columns | Client (name, telephone, address, date), Officer, Category, Amount, Payout, Period, Valid Until (with "Expired" in red), Rate, Maturity, Status, Actions |
| AQ-03 | Rate field placeholder | Shows the default for the payout type, e.g. "30% (default)" |
| AQ-04 | Approve with rate empty | Uses the default rate for the payout type; values calculated as in §10.2 |
| AQ-05 | Approve with a custom rate (e.g. 35) | Stored rate 35; figures recalculated |
| AQ-06 | Rate below 0 or above 100 | Validation error |
| AQ-07 | Expired quotation | Approve disabled with tooltip "Quotation has expired"; API refuses: "This quotation expired on … and can no longer be approved" |
| AQ-08 | Reject | Status Rejected; officer notified |
| AQ-09 | Approve or reject twice | "This quotation has already been reviewed" |
| AQ-10 | PDF link | Opens the quotation document for that row |
| AQ-11 | Audit | Each create/approve/reject appears in Audit Logs |

---

## 18. Admin: clients

| ID | Steps | Expected |
|---|---|---|
| AC-01 | List | Only investors whose application is approved, with avatar, reference, amount, officer, approved date |
| AC-02 | Search | Filters by name, NIC, reference, mobile |
| AC-03 | View | Opens the application detail |
| AC-04 | Pager | Works as in AA-04 |

---

## 19. Admin: officers

| ID | Steps | Expected |
|---|---|---|
| ADM-OFF-01 | List | Officer cards with name, email (ellipsed with full text on hover), status, territory and client counts |
| ADM-OFF-02 | Search | Filters by name or email |
| ADM-OFF-03 | + Add Officer | Dialog: first name, last name, email, temporary password, territory |
| ADM-OFF-04 | Add with an existing email | "A user with this email already exists" |
| ADM-OFF-05 | Add with password under 8 characters | Validation error |
| ADM-OFF-06 | Add successfully | New officer can log in to the officer app |
| ADM-OFF-07 | Deactivate | Officer cannot log in ("Account is deactivated"); an active session ends (SES-05) |
| ADM-OFF-08 | Reactivate | Login works again |
| ADM-OFF-09 | Edit details (name, email, phone, date of birth) | Saved; invalid phone and future date of birth refused |
| ADM-OFF-10 | Reset password | Dialog; minimum 8 characters; officer can log in with the new password only |
| ADM-OFF-11 | Dialogs | Escape and Cancel close without saving; focus returns to the button that opened them |

---

## 20. Admin: audit logs

Route: `/admin/audit-logs`

| ID | Steps | Expected |
|---|---|---|
| AUD-01 | List | Entries with time, actor, action badge and details |
| AUD-02 | Filter tabs All / Created / Approved / Rejected | Filters by action |
| AUD-03 | Actions logged | `quotation.created`, `quotation.approved`, `quotation.rejected` |
| AUD-04 | Deleted actor | Entry remains; actor shows as empty (foreign key set to null) |
| AUD-05 | Officer calls `GET /audit-logs` | 403 |
| AUD-06 | Pager | Works |

Only quotation events are logged today; see §31.

---

## 21. Admin: settings

Route: `/admin/settings`

| ID | Steps | Expected |
|---|---|---|
| SET-01 | Account card | Same rules as PRO-02 to PRO-08 for the admin's own profile and photo |
| SET-02 | Appearance switch | Theme changes and is remembered |
| SET-03 | Change password | Same rules as PRO-10 to PRO-13 |
| SET-04 | System card | API health status badge shows healthy when `/health` is OK; shows a problem state when the API is down |

---

## 22. Backend API tests

Use Postman, Insomnia or `curl`. Send `Authorization: Bearer <token>` (from `POST /auth/login`) on every route except the public ones.

### 22.1 Endpoint inventory

| Method | Path | Roles |
|---|---|---|
| GET | `/health` | Public |
| GET | `/branches` | Any logged-in user |
| POST | `/auth/login` | Public |
| GET, PATCH | `/auth/me` | Any |
| POST, DELETE | `/auth/me/photo` | Any |
| PUT | `/auth/change-password` | Any |
| POST | `/applications` | agent |
| GET | `/applications`, `/applications/stats` | agent (own) |
| GET | `/applications/all`, `/applications/admin/stats` | admin, superAdmin |
| GET | `/applications/:id` | agent (own), admin, superAdmin |
| PUT | `/applications/:id/personal`, `/investment`, `/banking`, `/nominees`, `/documents`, `/declaration`, `/submit` | agent |
| POST, DELETE | `/applications/:id/documents/upload`, `/applications/:id/documents/:documentType` | agent |
| POST | `/applications/:id/email-code/send`, `/email-code/verify` | agent |
| POST | `/applications/:id/payments` | agent (own), admin, superAdmin |
| PUT | `/applications/:id/approve`, `/reject` | admin, superAdmin |
| POST | `/quotations` | agent |
| GET | `/quotations` | agent (own) |
| GET | `/quotations/all` | admin, superAdmin |
| GET | `/quotations/:id` | agent (own), admin, superAdmin |
| PUT | `/quotations/:id/approve`, `/reject` | admin, superAdmin |
| GET | `/notifications`, `/notifications/unread-count` | Any (own) |
| PUT | `/notifications/read-all`, `/notifications/:id/read` | Any (own) |
| GET | `/audit-logs` | admin, superAdmin |
| CRUD | `/agent`, `/agent/overview`, `/agent/:id/status`, `/agent/:id/password`, `/agent/:id/profile` | admin, superAdmin |
| CRUD | `/customer…` | admin, superAdmin |
| CRUD | `/admin…` | superAdmin |

### 22.2 Generic API checks (run on every endpoint)

| ID | Check | Expected |
|---|---|---|
| API-01 | No token | 401 "Authentication token not found" (except public routes) |
| API-02 | Bad or expired token | 401 |
| API-03 | Wrong role | 403 |
| API-04 | Malformed `:id` (not a UUID) | 400 |
| API-05 | Unknown but valid UUID | 404 |
| API-06 | Unknown fields in the body | Stripped (whitelist), not saved |
| API-07 | Wrong types (string for a number) | 400 with a field message, or converted where safe |
| API-08 | Error format | JSON with `statusCode` and `message`; no stack traces |
| API-09 | List endpoints | Page format with `content`, `totalElements`, `totalPages`; `page`/`size` work; out-of-range page returns empty content |
| API-10 | CORS | Allowed origin works; other origins refused when `CORS_ORIGIN` is set |

### 22.3 Key API scenarios

| ID | Scenario | Expected |
|---|---|---|
| API-A1 | Officer A requests officer B's application or quotation | 404 (not 403, so IDs aren't confirmed) |
| API-A2 | Edit a Pending Approval application via `PUT …/personal` | Refused (only draft and rejected are editable) |
| API-A3 | `PUT …/nominees` with 5 nominees | 400 "Maximum of 4 nominees allowed" |
| API-A4 | Upload 11 MB file | 400/413 (server limit 10 MB) |
| API-A5 | Two officers create applications for the same branch at the same moment | Both get unique, consecutive reference numbers; no duplicate-key error |
| API-A6 | `POST /quotations` with `validUntil` yesterday | 400 |
| API-A7 | Shariah quotation | Created with status approved, rate 20, period 60 months, values per §10.2 |
| API-A8 | Approve a quotation with rate 101 | 400 |
| API-A9 | Payment over balance | 400 with remaining balance in the message |
| API-A10 | Email code endpoints called by another officer | 404 |

---

## 23. Database checks

The schema is created and updated automatically from the TypeORM entities on server start (`synchronize: true`). Run these checks with `psql` or a database tool after the matching UI tests.

### 23.1 Tables

`users`, `admins`, `agents`, `customers`, `profiles`, `admin_profiles`, `agent_profiles`, `customer_profiles`, `branches`, `applications`, `investments`, `banking_details`, `nominees`, `documents`, `payments`, `quotations`, `notifications`, `audit_logs`.

### 23.2 Checks

| ID | Check | Expected |
|---|---|---|
| DB-01 | `users.email` | Unique; stored lower-case; duplicate insert fails |
| DB-02 | Passwords | Stored as bcrypt hashes, never plain text |
| DB-03 | `applications.reference_number` | Unique; format `<CODE>-<YEAR>-<5 digits>` |
| DB-04 | `branches.code` and `branches.name` | Unique |
| DB-05 | Step 1 fields | `officer_name`, `regional_manager_name`, `joint_investor_name`, `company_name`, `other_investor_type` match the UI; only the field for the chosen investor type is non-empty |
| DB-06 | Email code columns | `otp_hash` is a bcrypt hash (never the code); `otp_expires_at` 10 minutes after sending; `otp_attempts` counts wrong tries; all cleared after success |
| DB-07 | `email_verified` | true only after a successful code |
| DB-08 | Status values | `applications.status` ∈ draft, submitted, pending_approval, approved, rejected; `quotations.status` ∈ pending, approved, rejected |
| DB-09 | Investment totals | `amount_paid` + balance = `total_amount` after every payment; `amount_paid` = sum of payments plus the initial amount paid |
| DB-10 | Nominees | 0–4 per application; shares add up to 100; `nominee_number` 1..n |
| DB-11 | Documents | New applications get the 6 default document rows with status pending; uploads set status uploaded and a file URL |
| DB-12 | Cascade delete | Deleting an application removes its nominees, documents and payments |
| DB-13 | Audit actor deleted | `audit_logs.actor_id` becomes null; row kept |
| DB-14 | Quotation money columns | Two decimal places; values match §10.2 |
| DB-15 | Timestamps | `created_at`, `submitted_at`, `approved_at` set at the right moments |
| DB-16 | Old Shariah quotations | Created before the yearly-rate fix, they still hold the old monthly-rate values (see §31) |

---

## 24. Integrations: email, file storage

| ID | Check | Expected |
|---|---|---|
| INT-01 | Email code delivered | Arrives within a minute; From is `MAIL_FROM` |
| INT-02 | Email content | Code, client name, reference, expiry minutes; renders in Gmail, Outlook and phone mail apps; special characters in names are escaped |
| INT-03 | SMTP down or wrong credentials | Sending fails with a clear error; no code is stored (the code is saved only after the email is sent) |
| INT-04 | Cloudinary upload | File appears under `CLOUDINARY_FOLDER`; the URL opens |
| INT-05 | PDF documents | Open from the app (requires the PDF delivery setting, §2.1) |
| INT-06 | Cloudinary credentials wrong | Upload fails with a clear error; document stays Pending |
| INT-07 | HEIC from iPhone | Uploads and displays (or converts) correctly |

---

## 25. UI, responsive and theme checks

Run on every page at **375 px**, **768 px**, **1366 px** and **1920 px**, in **light and dark**.

| ID | Check | Expected |
|---|---|---|
| UI-01 | Horizontal scroll | None. In DevTools: `document.documentElement.scrollWidth === document.documentElement.clientWidth` |
| UI-02 | Colour palette | Same green palette in both themes; dark is the default |
| UI-03 | Theme flash | No flash of the wrong theme on page load |
| UI-04 | Theme memory | Theme kept after reload and across officer and admin apps |
| UI-05 | Text contrast | Small grey text readable in both themes |
| UI-06 | Toasts | Readable in both themes; success and error colours; close button; sit above the bottom nav |
| UI-07 | Loading states | Spinner or button loading on every API action; no double submits |
| UI-08 | Empty states | Every list has a message when empty |
| UI-09 | Error states | API errors shown in a red box or toast with the server message |
| UI-10 | Long content | Long names, emails, addresses wrap or ellipsize without breaking layout |
| UI-11 | Inputs on iPhone | Font at least 16 px so Safari doesn't zoom on focus |
| UI-12 | Date fields | Calendar icon visible in both themes |
| UI-13 | Landscape phone | Layout usable |
| UI-14 | Animations | Smooth; disabled when the system "reduce motion" setting is on |
| UI-15 | Bottom nav on small phones (320 px) | All five items fit |

---

## 26. Accessibility checks

| ID | Check | Expected |
|---|---|---|
| A11Y-01 | Keyboard only (Tab, Shift+Tab, Enter, Space, Escape) | Every action reachable; visible focus outline |
| A11Y-02 | Form labels | Every input has a visible label tied to it; required fields marked |
| A11Y-03 | Icon buttons | Accessible names (e.g. "Open menu", "New client", "Show password") |
| A11Y-04 | Decorative icons | Hidden from screen readers |
| A11Y-05 | Dialogs | Focus moves into the dialog, is trapped there, Escape closes, focus returns |
| A11Y-06 | Toasts | Errors announced (role alert), successes as status |
| A11Y-07 | Toggle groups and tabs | Announce the selected option |
| A11Y-08 | Switches | Announce on/off with a label |
| A11Y-09 | Screen reader pass | VoiceOver (iOS/macOS) and TalkBack (Android) on login, wizard step 1, quotation, notifications |
| A11Y-10 | Zoom 200% | Content usable without loss |

---

## 27. PWA and offline

| ID | Check | Expected |
|---|---|---|
| PWA-01 | Install prompt (Android Chrome) | Banner offers to install; app installs with icon and name "PGG Field" |
| PWA-02 | Install on iOS | Banner shows Share → Add to Home Screen instructions |
| PWA-03 | Dismiss banner | Doesn't reappear immediately |
| PWA-04 | Launch from home screen | Opens full-screen, no browser bar |
| PWA-05 | Go offline | Offline banner shows; pages already visited load from cache; actions show a clear error |
| PWA-06 | Back online | Banner disappears; actions work |
| PWA-07 | New deployment | Updated service worker takes over without a broken state |
| PWA-08 | Manifest | `/manifest.webmanifest` valid; icons load |

---

## 28. Security checks

| ID | Check | Expected |
|---|---|---|
| SEC-01 | Cross-officer access | Officer B can't read, edit, pay, upload to, or verify codes for officer A's applications or quotations (404) |
| SEC-02 | Role escalation | Officer token on admin routes returns 403; admin token on `/admin` (super-admin) routes returns 403 |
| SEC-03 | Mass assignment | Sending `status`, `officer`, `referenceNumber`, `emailVerified` in update bodies has no effect |
| SEC-04 | Email code brute force | Locked after 5 wrong tries; new codes limited to one per 60 s |
| SEC-05 | Code storage | Only a hash is stored; the code never appears in API responses or logs |
| SEC-06 | File upload | Only allowed types; size limit enforced; a renamed `.exe` → `.jpg` is refused by type check or harmless when opened |
| SEC-07 | XSS | Put `<script>alert(1)</script>` in name, address, notes, bio: shown as text everywhere, including emails, PDF and admin pages |
| SEC-08 | SQL injection | `' OR 1=1 --` in search fields returns no extra data and no errors |
| SEC-09 | Login messages | Same message for wrong email and wrong password |
| SEC-10 | Token storage | Token removed on logout; no token in URLs |
| SEC-11 | HTTPS | Production served only over HTTPS |
| SEC-12 | Secrets | No secrets in client bundles (search built JS for `JWT_SECRET`, `CLOUDINARY_API_SECRET`, SMTP password) |
| SEC-13 | Dependencies | `npm audit` reviewed; Next.js security advisory addressed (§31) |
| SEC-14 | Rate limiting on login | Check whether repeated failed logins are throttled (none found in code; see §31) |

---

## 29. Performance checks

| ID | Check | Target |
|---|---|---|
| PERF-01 | Lighthouse (mobile) on `/`, `/dashboard`, `/clients` | Performance ≥ 80, Accessibility ≥ 90, PWA installable |
| PERF-02 | API list endpoints with 1,000+ applications | Under 1 s |
| PERF-03 | Dashboard stats with large data | Under 1 s |
| PERF-04 | Photo upload on 4G | Under 10 s for a phone photo (after in-browser shrinking) |
| PERF-05 | Quotation PDF creation on a mid-range phone | Under 5 s; file around 300 KB |
| PERF-06 | Slow 3G (DevTools) | Loading states shown; no duplicate requests |

---

## 30. End-to-end regression scenarios

Run these in full before each release.

### E2E-1: Full onboarding and approval
1. Officer logs in → New Client → overview → Get Started.
2. Step 1: Colombo branch, officer and regional manager names, investor type Joint (joint name), personal details, real test email.
3. Steps 2–6: part payment, banking details, two nominees at 50/50, one document, accept declaration.
4. Step 7: send code, verify from the mailbox, upload both signatures, submit.
5. Admin sees a notification and the application under Pending → opens it → approves.
6. Officer gets an "approved" notification; the client shows Approved; dashboard counts update.
7. Officer records a payment that clears the balance.

**Expected:** every step passes; reference uses the branch code; all data matches in admin detail and the database.

### E2E-2: Rejection and resubmission
1. Submit an application as in E2E-1.
2. Admin rejects it with a reason.
3. Officer sees the notification and reason, edits step 2, and submits again.
4. Admin approves.

**Expected:** status goes Pending Approval → Rejected → Pending Approval → Approved; the reason is cleared on resubmission.

### E2E-3: Quotation lifecycle
1. Officer creates a Sinhala quotation (Monthly) and a Shariah quotation.
2. Shariah one is approved immediately with the figures in QT-C4.
3. Admin approves the Sinhala one at a custom rate; officer gets a notification.
4. Both open in the document page; edit the client name; download the PDFs.
5. Audit Logs show both creations and the approval.

### E2E-4: Expired quotation
1. Create a quotation valid until tomorrow.
2. Change the date in the database to yesterday (or wait).
3. Admin can't approve it (button disabled, API refuses); officer list shows "Expired".

### E2E-5: Officer lifecycle
1. Admin adds an officer → officer logs in.
2. Admin resets their password → old password fails, new works.
3. Admin deactivates them → active session ends; login refused.

### E2E-6: Cross-officer isolation
1. Officer A creates an application and a quotation.
2. Officer B tries the URLs and API IDs.

**Expected:** "not found" for every attempt.

---

## 31. Known limitations and risks

Check these, and update the list when they're fixed.

| # | Item | Impact | Where |
|---|---|---|---|
| 1 | Next.js 16.4.2 has a published security advisory; `next build` stops at the end with a notice | Must be upgraded before production | `apps/client/package.json` |
| 2 | Lint doesn't run: typescript-eslint doesn't support TypeScript 7 | No lint gate in CI | repo root |
| 3 | Audit log covers quotation events only, not application approvals, rejections, payments or officer changes | Gaps in the audit trail | `apps/server/src/modules/audit` |
| 4 | Upload size: browser limit 4 MB, server limit 10 MB | Server limit can't be reached from the app; API clients can send up to 10 MB | `apps/client/lib/image.ts`, `apps/server/src/common/constants/upload.constant.ts` |
| 5 | Shariah quotations created before the yearly-rate fix keep their old (monthly-rate) figures | Old PDFs and lists show inflated maturity values | `quotations` table |
| 6 | Schema uses `synchronize: true` with no migrations for new columns | Production schema changes are automatic and unreviewed | `apps/server/src/db/data-source.ts` |
| 7 | No login rate limiting found | Password guessing isn't throttled | `apps/server/src/modules/auth` |
| 8 | Quotation PDF is an image of the page | Text in the PDF can't be selected or searched | `apps/client/app/(document)/quotations/[id]/document` |
| 9 | Quotation PDF layout is a generic design, not the company's official template yet | Needs sign-off from the business | same |
| 10 | No automated tests for quotations or applications | Regressions caught only by manual QA | `apps/server` |

---

## 32. Bug report template

```markdown
**Title:** [Area] Short description

**Test case ID:** e.g. WIZ-4-03
**Environment:** local / staging / production · build or commit
**Device / browser:** e.g. iPhone 15, Safari 18, 375×812, dark mode
**Account role:** agent / admin / superAdmin

**Steps to reproduce:**
1.
2.
3.

**Expected result:**

**Actual result:**

**Severity:** Critical / High / Medium / Low
**Attachments:** screenshot, screen recording, API response, console log
```

**Severity guide**

| Severity | Meaning |
|---|---|
| Critical | Data loss, security hole, login or submission impossible |
| High | A main flow is broken with no workaround |
| Medium | A flow works with a workaround, or wrong data in a secondary screen |
| Low | Cosmetic, copy, minor layout |

---

## 33. Release sign-off checklist

- [ ] ENV-01 to ENV-05 pass (type checks, builds, health)
- [ ] All Critical and High test cases pass
- [ ] E2E-1 to E2E-6 pass on phone and desktop
- [ ] Light and dark themes checked on every page (§25)
- [ ] No horizontal scroll at 375 px on any page
- [ ] Email delivery verified with the production SMTP settings
- [ ] Cloudinary uploads and PDF delivery verified in production
- [ ] Role and cross-officer checks pass (§4, §28)
- [ ] Database checks pass (§23)
- [ ] Known limitations reviewed and accepted (§31)
- [ ] No open Critical or High bugs

| Role | Name | Date | Signature |
|---|---|---|---|
| QA lead | | | |
| Developer | | | |
| Product owner | | | |
