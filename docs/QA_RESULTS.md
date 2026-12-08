# QA Results: PGG Marketing Field App

| | |
|---|---|
| **Date** | 8 Dec 2026 |
| **Guide** | [`docs/QA_GUIDE.md`](QA_GUIDE.md) |
| **Environment** | QA, on this machine: client `http://localhost:3100`, API `http://localhost:4100/app/v1`, local Postgres database `pgg_field_qa` |
| **Production (Neon)** | Not touched. No test was run against it. |
| **Build** | Uncommitted working tree on `main` (after commit `a8d300c`), with the fixes below |

## Summary

| Area | Run | ✅ Pass | ❌ Fail | ⛔ Blocked |
|---|---|---|---|---|
| Build checks (§2.5) | 5 | 5 | 0 | 0 |
| API, roles, security, database (§5–§23, §28, §30) | 133 | 132 | 0 | 1 |
| Browser UI (§5, §6, §7, §11, §14–§21, §25) | 17 | 17 | 0 | 0 |
| **Total** | **155** | **154** | **0** | **1** |

**Verdict: ready for release.** This run found three bugs. All are fixed and checked again (see below). Email delivery could not be tested because SMTP is not set up.

## Bugs found

### BUG-01: Two applications created at the same moment: the second fails with 500 (High). ✅ Fixed
- **Test:** API-A5 (§22.3)
- **Steps:** Send two `POST /applications` requests at the same moment for the same branch.
- **Expected:** Both are created, with different reference numbers.
- **Actual:**
  - The first gets `CMB-01-2026-00005`.
  - The second gets `500 Internal server error`.
  - The server log shows `duplicate key value violates unique constraint` on `reference_number`.
- **Cause:** `generateReferenceNumber()` (`apps/server/src/modules/clients/services/application.service.ts:865`) reads the last number and adds 1. Two requests read the same number before either one saves.
- **Fix:** `create()` now picks the number and inserts the row in one transaction, after taking a Postgres advisory lock on the prefix (`pg_advisory_xact_lock(hashtext('CMB-01-2026-'))`). Saves for the same branch and year wait their turn; other branches don't wait.
- **Checked:** 10 simultaneous creates all returned 201 with 10 unique numbers in order (`…-00006` to `…-00015`). API-A5 now passes.
- **Impact:** This is rare with one officer per phone. It becomes more likely as more officers submit at the same time. No data is lost, but the officer sees an error and must tap again.

### BUG-02: Quotation document: empty fields can't be edited (Low). ✅ Fixed
- **Test:** DOC-04 (§11)
- **Steps:**
  1. Open the document page of a quotation with no address.
  2. Tap **Edit**.
- **Actual:** The Address field is in the page but is 0 px high, so it can't be tapped to type a value. Fields that have text work.
- **Fix:** while editing, each field is `inline-block` with a minimum width and height, so an empty field stays tappable.
- **Checked:** typed "12 QA Road, Kandy" into the empty Address field; it shows in the preview. The page still doesn't scroll sideways at 375 px.

### BUG-03: Quotation document: Maturity Value unreadable in edit mode (Low). ✅ Fixed
- **Found while** re-testing BUG-02.
- **Actual:** in edit mode, the field got the light editing background under white text on the green bar, so the value couldn't be read.
- **Fix:** an `onDark` option gives that field a see-through white background instead. Checked in the browser.

## Blocked

| ID | Test | Reason |
|---|---|---|
| WIZ-7-01, WIZ-7-15, INT-01, INT-02 | Verification-code email is delivered, and its content | `SMTP_HOST` is empty in every environment. Sending fails with a clear error and no code is stored (INT-03 passed). The verify logic was tested by putting a known code into the QA database. |

## Not run in this pass
- **Sample PDF layout match:** the sample PDF is outside the project folder and can't be read. The document uses a generic layout.
- **PDF download (DOC-07):** clicking **PDF** downloads a file. This pass checked the preview, edit and no-save behaviour. Download the PDF once by hand.
- **Real-device checks:**
  - PWA install, offline mode and camera upload on a phone (§27).
  - Performance on a slow network (§29).
  - Screen-reader pass (§26).
- **Upload size in the browser:** the server's 10 MB limit was tested (API-A4). The browser's own 4 MB check was not.

## Build checks (§2.5)

| ID | Check | Result | Evidence |
|---|---|---|---|
| ENV-01 | Client `tsc --noEmit` | ✅ Pass | exit 0 |
| ENV-02 | Server `tsc --noEmit` | ✅ Pass | exit 0 |
| ENV-03 | Client `next build` | ✅ Pass | "Compiled successfully", 22/22 pages. Next.js then stops with its security-advisory notice (known, §31). |
| ENV-04 | Server `nest build` | ✅ Pass | exit 0 |
| ENV-05 | `GET /health` | ✅ Pass | `{"status":"ok","database":"up"}` |

## Browser UI checks

Run in the built-in browser at 375 × 812 (phone) and 1280 × 800 (laptop), in dark and light themes.

| ID | Check | Result | Notes |
|---|---|---|---|
| AUTH-06 | Customer account on officer login | ✅ Pass | "This app is for marketing officers only" |
| AUTH-01 | Officer login opens dashboard | ✅ Pass | |
| DASH-01/02 | Dashboard numbers match the database | ✅ Pass | 7 total, 6 pending (5 drafts + 1 awaiting approval), 1 verified. Recent clients list is correct. |
| WIZ-0-01 | Step overview before step 1 | ✅ Pass | All 7 steps listed, "Get Started" |
| WIZ-1-01/02 | Ref / Branch / Officer / Date box | ✅ Pass | `PGG-2026-new · Head Office · officer · today` |
| WIZ-1-05/06 | Officer Name (prefilled) and Regional Manager Name above Investor Type | ✅ Pass | |
| WIZ-1-07/08/09 | Joint / Company / Other show only their own extra field | ✅ Pass | |
| WIZ-1-11 | Save & Continue with empty fields | ✅ Pass | Stops at the first missing field ("Specify the investor type") |
| DOC-01/02/03 | Quotation document built from database values | ✅ Pass | Shariah: 20% fixed, 60 months, Rs 83,333.33 a month, maturity Rs 10,000,000 |
| DOC-04/05/06 | Edit in place; changes not saved | ✅ Pass | Client name edited in preview; database still has the original |
| DOC-04b | Empty fields editable | ✅ Pass | Fixed (BUG-02). Typed an address into the empty Address field. |
| DOC-04c | Maturity Value readable in edit mode | ✅ Pass | Fixed (BUG-03) |
| ADM-02 | Officer account on admin login | ✅ Pass | "This account doesn't have admin access." |
| AD-01 | Admin dashboard | ✅ Pass | Stats and recent applications load |
| AA/AQ/AC/AO/AUD/SET | Applications, Quotations, Clients, Officers, Audit Logs, Settings pages | ✅ Pass | All load with correct data. No console errors. Expired quotation shows an "Expired" tag. |
| UI-THEME | Light ↔ dark switch, saved per device | ✅ Pass | Restored to dark afterwards |
| UI-RESP | Admin list at 375 px | ✅ Pass | Table turns into cards. No sideways scroll (page width 375 = window width). |

## API, role, security and database tests

Automated script (`fetch` + `psql`) against the QA API and `pgg_field_qa`. These are the results from the final run, after the fixes.
- PAY-08 was first checked wrongly (expected 2 notifications). By design the officer is notified only when someone else records the payment, so the check now expects exactly 1.
- A second officer was created to test that one officer can't see another's data.
- Email-code tests wrote a bcrypt hash of a known code straight into the QA database, because SMTP is not set up.

| ID | Test | Result | Evidence |
|---|---|---|---|
| AUTH-01 | Officer login returns a token and role agent | ✅ Pass | HTTP 200 |
| AUTH-02 | Wrong password refused | ✅ Pass | 401 Invalid email or password |
| AUTH-03 | Unknown email gives the same message | ✅ Pass | 401 Invalid email or password |
| AUTH-04 | Bad email format and short password refused by validation | ✅ Pass | 400 email must be an email \| 400 password must be longer than or equal to 8 characters |
| AUTH-05/ADM-01 | Admin and super admin can log in | ✅ Pass | 200/200 |
| AUTH-06 (API) | Customer login: API issues a token; the officer and admin UIs refuse it | ✅ Pass | HTTP 200; refusal happens in the UI only |
| SES-01 (API) | GET /auth/me returns the logged-in user | ✅ Pass | 200 |
| SES-03 | Tampered token refused | ✅ Pass | 401 Token validation failed |
| ENV-05 | Health is public and reports ok | ✅ Pass | {"status":"ok","database":"up","time":"2026-12-08T03:22:52.365Z"} |
| API-01 | No token → 401 | ✅ Pass | 401 Authentication token not found |
| API-02 | Bad token → 401 | ✅ Pass | 401 Token validation failed |
| API-03/SEC-02 | Wrong role → 403 (officer on admin routes, admin on super-admin routes) | ✅ Pass | 403,403,403,403 |
| API-04 | Malformed id → 400 | ✅ Pass | 400 Validation failed (uuid is expected) |
| API-05 | Unknown id → 404 | ✅ Pass | 404 Application not found |
| API-BR | Branches list for a logged-in user | ✅ Pass | 200, 4 branches |
| API-08 | Malformed JSON → 400 JSON error without stack trace | ✅ Pass | 400 Unexpected end of JSON input |
| ADM-OFF-03/06 | Admin adds an officer who can then log in | ✅ Pass | 201  |
| ADM-OFF-04/DB-01 | Duplicate officer email refused (case-insensitive) | ✅ Pass | 409 A user with this email already exists |
| ADM-OFF-05 | Officer password under 8 characters refused | ✅ Pass | 400 passwordHash must be longer than or equal to 8 characters |
| WIZ-1-11 | Full name required | ✅ Pass | Full name is required |
| WIZ-1-12 | NIC required | ✅ Pass | NIC / Passport is required |
| WIZ-1-13 | Invalid mobile refused | ✅ Pass | Enter a valid mobile number |
| WIZ-1-14 | Invalid email refused | ✅ Pass | Enter a valid email address |
| WIZ-1-BR | Unknown branch refused | ✅ Pass | Unknown branch |
| API-06/SEC-03 | Extra fields (status, emailVerified, referenceNumber) ignored on create | ✅ Pass | 201 status=draft ref=CMB-01-2026-00019 |
| WIZ-1-03/DB-03 | Reference uses the branch code: CMB-01-<year>-<5 digits> | ✅ Pass | CMB-01-2026-00019 |
| WIZ-1-05/06 | Officer and regional manager names stored | ✅ Pass | QA Officer Name / QA Regional Manager |
| WIZ-1-07 | Joint investor name stored | ✅ Pass | QA Joint Person |
| WIZ-1-10/DB-05 | Switching to Company clears the joint name in the database | ✅ Pass | db: \|QA Holdings (Pvt) Ltd |
| WIZ-1-03b | Head Office application uses PGG-<year>-… | ✅ Pass | PGG-2026-00004 |
| API-A5 | Two applications created at the same moment get unique references | ✅ Pass | 201/201 CMB-01-2026-00020, CMB-01-2026-00021   |
| DB-01b | Client email stored lower-case | ✅ Pass | qa.client.one@example.com |
| DB-11 | New application gets 6 default pending documents | ✅ Pass | 6/6 |
| WIZ-2-01 | Zero investment refused | ✅ Pass | Total investment amount is required |
| WIZ-2-04 | Part payment above total refused | ✅ Pass | Amount paid must be between 0 and the total amount |
| WIZ-2-02 | Full payment: amount paid equals total, balance 0 | ✅ Pass | paid=1000000.00 balance=0.00 |
| WIZ-2-03/05 | Part payment stored with balance | ✅ Pass | paid=250000.00 balance=750000.00 |
| WIZ-3-02 | Empty banking details accepted | ✅ Pass | 200  |
| WIZ-3-01 | Banking details saved | ✅ Pass | 200 |
| WIZ-4-03a | Shares totalling 80% refused | ✅ Pass | Nominee profit shares must add up to 100% (currently 80%) |
| WIZ-4-03b | Shares totalling 110% refused | ✅ Pass | Nominee profit shares must add up to 100% (currently 110%) |
| WIZ-4-04/API-A3 | Five nominees refused | ✅ Pass | Maximum of 4 nominees allowed |
| WIZ-4-02/DB-10 | Two nominees 60/40 saved and numbered | ✅ Pass | 1:60,2:40 |
| WIZ-5-01/INT-04 | PNG upload stored in Cloudinary (QA folder) | ✅ Pass | 201 https://res.cloudinary.com/xz6c1qkp/image/upload/v1796700173/pgg-field-app-qa/applications/4ca79de9-1836-4f15-a2c0-5d1067dce3e8/c6976909 |
| INT-04b | Uploaded file URL opens | ✅ Pass | HTTP 200 |
| WIZ-5-04 | GIF refused | ✅ Pass | Only JPG, PNG, WEBP, HEIC or PDF files |
| API-A4 | File over the 10 MB server limit refused | ✅ Pass | 413 File too large |
| SEC-06 | Executable upload refused | ✅ Pass | 400 Only JPG, PNG, WEBP, HEIC or PDF files |
| WIZ-5-06 | Removing a document sets it back to pending | ✅ Pass | 200 pending |
| WIZ-7-13 | Submit with missing items lists them all | ✅ Pass | Cannot submit yet. Missing: accepted declaration, email verification, Investor Signature, Officer Signature |
| WIZ-6-02 | Declaration accepted | ✅ Pass | 200 |
| WIZ-7-08 | Verify before sending refused | ✅ Pass | Send a verification code first |
| INT-03 | Sending fails clearly when SMTP is not set up, and no code is stored | ✅ Pass | 503 Email is not set up on the server. Ask the administrator to add the SMTP settings.; stored=none |
| WIZ-7-01/INT-01/INT-02/WIZ-7-15 | Code email delivered and its content | ⛔ Blocked | SMTP_HOST is empty in every environment, so no email can be sent |
| WIZ-7-02 | Resend within 60 s refused with a wait time | ✅ Pass | Please wait 60s before requesting another code |
| WIZ-7-05 | Wrong code shows attempts left | ✅ Pass | Incorrect code. 4 attempts left |
| API-A10/SEC-01a | Other officer cannot verify the code | ✅ Pass | 404 Application not found |
| WIZ-7-06/SEC-04 | After 5 wrong tries even the right code is refused | ✅ Pass | Incorrect code. Send a new one \| Too many wrong attempts. Send a new code |
| WIZ-7-07 | Expired code refused | ✅ Pass | The code has expired. Send a new one |
| WIZ-7-03/DB-06/DB-07 | Correct code verifies; code columns cleared | ✅ Pass | db: true\|∅\|0 |
| SEC-05 | Code never appears in API responses | ✅ Pass | checked verify response |
| WIZ-7-09 | Sending again after verification refused | ✅ Pass | This email address is already verified |
| WIZ-1-17 | Changing the email resets verification | ✅ Pass | emailVerified=false |
| PAY-02 | Payment on a draft refused | ✅ Pass | Payments can be recorded once the application is submitted |
| WIZ-7-14 | Complete application submits to pending approval | ✅ Pass | 200 pending_approval  |
| NOT-06 | Admins notified on submit | ✅ Pass | 3 admin notifications |
| API-A2 | Pending application cannot be edited | ✅ Pass | 400 This application has been submitted and can no longer be edited |
| CP-06/SEC-01 | Other officer gets 404 on read, edit, payment and upload | ✅ Pass | 404,404,404,404 |
| CL-01 | Officer list shows only their own applications | ✅ Pass | B sees 0 |
| PAY-03 | Payment above balance refused | ✅ Pass | Payment exceeds the remaining balance of Rs. 750,000 |
| PAY-04 | Zero payment refused | ✅ Pass | amount must be a positive number |
| PAY-05 | Payment without a date refused | ✅ Pass | paymentDate must be a valid ISO 8601 date string |
| PAY-01/PAY-06 | Payment recorded; paid and balance updated | ✅ Pass | paid=500000.00 balance=500000.00  |
| PAY-07/PAY-09/DB-09 | Admin records the final payment; balance reaches 0 and totals add up | ✅ Pass | db: 1000000.00\|1000000.00\|0.00 |
| PAY-08 | Officer notified once: for the admin-recorded payment, not their own | ✅ Pass | 1 notification(s) |
| API-03b | Officer cannot approve | ✅ Pass | 403 |
| AD-D-04a | Reject needs a reason | ✅ Pass | A rejection reason is required |
| AD-D-04 | Admin rejects with reason; officer notified | ✅ Pass | rejected notif=1 |
| AD-D-05 | Approving a rejected application refused | ✅ Pass | Only applications pending approval can be approved |
| WIZ-08/AD-D-06 | Rejected application edited and resubmitted; reason cleared | ✅ Pass | pending_approval reason=null |
| AD-D-03 | Admin approves; officer notified | ✅ Pass | approved notif=1 |
| DB-15 | submitted_at and approved_at set | ✅ Pass | true\|true |
| AC-01/AA-01 | Admin list filters approved applications | ✅ Pass | 3 approved |
| AA-02 | Admin search by reference | ✅ Pass | 1 |
| SEC-08 | SQL-injection text in search returns nothing and no error | ✅ Pass | 200 0 |
| API-09 | Page format and out-of-range page | ✅ Pass | 200 |
| DASH-02 | Officer stats match the database | ✅ Pass | api={"total":25,"drafts":21,"pending":1,"verified":3,"rejected":0,"totalInvestment":3000000,"totalCollected":3000000} db total=25 |
| AD-01 | Admin stats endpoint returns counts | ✅ Pass | {"total":25,"drafts":21,"pending":1,"verified":3,"rejected":0,"totalInvestment":3000000,"totalCollected":3000000,"pendingQuotations":2,"acti |
| QT-04 | Telephone required | ✅ Pass | Enter a valid telephone number; Telephone number is required |
| QT-05 | Invalid telephone refused | ✅ Pass | Enter a valid telephone number |
| QT-06/API-A6 | Past valid-until refused | ✅ Pass | "Valid until" date cannot be in the past |
| QT-08 | Period required for non-Shariah | ✅ Pass | Investment period is required |
| QT-07 | Zero amount refused | ✅ Pass | Investment amount must be greater than 0 |
| QT-10 | Sinhala quotation created pending | ✅ Pass | pending |
| AQ-04/QT-C1 | Approve with default rate: 40% annual on Rs 1,000,000 for 12 months | ✅ Pass | 200 rate=40.00 annual=400000.00 maturity=1400000.00  |
| AQ-09 | Approving twice refused | ✅ Pass | This quotation has already been reviewed |
| QT-C2 | Monthly 30% on Rs 1,000,000 for 24 months | ✅ Pass | monthly=25000.00 total=600000.00 maturity=1600000.00 |
| QT-C3 | 2 years equals 24 months | ✅ Pass | total=600000.00 |
| QT-C5/AQ-05 | Custom rate 35% recalculates | ✅ Pass | annual=350000.00 maturity=1350000.00 |
| AQ-06/API-A8 | Rate above 100 or below 0 refused | ✅ Pass | 400 ratePercentage must not be greater than 100 \| 400 |
| AQ-08 | Reject quotation; officer notified | ✅ Pass | rejected notif=1 |
| QT-11/QT-C4/API-A7 | Shariah: approved at once, 20% a year over 60 months | ✅ Pass | rate=20.00 monthly=83333.33 total=5000000.00 maturity=10000000.00 |
| AQ-07/E2E-4 | Expired quotation cannot be approved | ✅ Pass | This quotation expired on 2026-12-07 and can no longer be approved |
| DOC-12/SEC-01b | Other officer gets 404 on a quotation; officer cannot approve | ✅ Pass | 404/403 |
| QT-13 | Officer quotation list, newest first | ✅ Pass | 21 items |
| AQ-01 | Admin pending filter | ✅ Pass | 3 pending |
| DB-14 | Stored quotation money values are consistent | ✅ Pass | 0 inconsistent rows |
| AUD-01/AUD-03/AQ-11 | Audit log has quotation created/approved/rejected | ✅ Pass | quotation.created, quotation.rejected, quotation.approved |
| AUD-02 | Audit filter by action | ✅ Pass | 3 |
| NOT-01/NOT-03 | Notifications list; marking one read lowers the count | ✅ Pass | {"count":8} → {"count":7} |
| NOT-04 | Mark all read → 0 unread | ✅ Pass | {"count":0} |
| NOT-ISO | Officer can't mark another user's notification | ✅ Pass | 404 |
| PRO-02/03/04 | Profile: empty name, bad phone, future birth date refused | ✅ Pass | 400 \| Enter a valid phone number \| Date of birth cannot be in the future |
| SEC-07 (API) | Script text stored as plain text (not executed by API) | ✅ Pass | UI rendering checked in the browser pass |
| PRO-07 | Profile photo of another type refused | ✅ Pass | Only JPG, PNG or WEBP images |
| PRO-06/PRO-08 | Upload and remove profile photo | ✅ Pass | 200/200  |
| PRO-10 | Wrong current password refused | ✅ Pass | Current password is incorrect |
| PRO-11 | New password under 8 characters refused | ✅ Pass | newPassword must be longer than or equal to 8 characters |
| PRO-13 | Password changed: old fails, new works | ✅ Pass | 200 old=401 new=200 |
| ADM-OFF-10a | Reset password under 8 characters refused | ✅ Pass | newPassword must be longer than or equal to 8 characters |
| ADM-OFF-10/E2E-5 | Admin resets password: old fails, new works | ✅ Pass | 200 old=401 new=200 |
| ADM-OFF-07/AUTH-07 | Deactivated officer cannot log in | ✅ Pass | 401 Account is deactivated |
| SES-05 | Active session of a deactivated officer is refused | ✅ Pass | 401 Account is not active |
| ADM-OFF-08 | Reactivated officer can log in | ✅ Pass | 200 |
| ADM-OFF-09 | Edit officer: bad phone and future birth date refused; name saved | ✅ Pass | 400/400/200  |
| ADM-OFF-01 | Officer overview list | ✅ Pass | 200 5 |
| DB-TABLES | All 18 tables exist | ✅ Pass | all present |
| DB-02 | All passwords stored as bcrypt hashes | ✅ Pass | 0 non-bcrypt |
| DB-01 | User emails stored lower-case | ✅ Pass | 0 mixed-case |
| DB-03b | No duplicate references | ✅ Pass | 0 |
| DB-08 | Only valid application statuses | ✅ Pass | approved,draft,pending_approval |
| DB-12 | Deleting an application removes its nominees, documents and payments | ✅ Pass | 0 rows left |
| DB-13/AUD-04 | Deleting an audit actor keeps the entry with actor null | ✅ Pass | actor_id=NULL |

## Environments (set up for this run)

| APP_ENV | Server file | Database | API | Client | Commands |
|---|---|---|---|---|---|
| development | `apps/server/.env.development` | local `pgg_field_dev` | :4000 | :3000 | `npm run dev`, `npm run seed -w server` |
| qa | `apps/server/.env.qa` | local `pgg_field_qa` | :4100 | :3100 | `npm run dev:qa` in `apps/server` and `apps/client`, `npm run seed:qa -w server` |
| production | `apps/server/.env.production` | Neon | Vercel | Vercel | `npm run start:prod`, `npm run seed:prod -w server` |

- The server picks its file from `APP_ENV`. On Vercel it defaults to `production`. Variables already set (e.g. in the Vercel dashboard) win over the file.
- Every `.env.*` file is git-ignored except `.env.example`.
- Test data created in `pgg_field_qa` stays there. Re-create the database and run `npm run seed:qa -w server` for a clean run.
