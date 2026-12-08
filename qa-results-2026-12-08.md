# QA Results: 8 Dec 2026

**Guide:** `qa-guid.md`
**Environment:** local (`http://localhost:3000`, API `http://localhost:4000/app/v1`, health OK). Branch `main` at `3d7c03d` plus uncommitted changes.
**Browser:** Claude desktop built-in browser (Chromium). Desktop width about 1024 to 1156 px, plus a 375×812 phone pass.
**Accounts:** seed `agent@example.com`, `admin@example.com`, and a second officer created during the test (`qa.officer2@example.com`).
**Method:** visible UI only, following the guide's test cases.

## Summary

| Result | Where |
|---|---|
| Fail | 5 bugs (2 Medium, 3 Low), listed below |
| Pass with a copy or behaviour difference | listed in "Passes with differences" |
| Blocked | most of §7.8, §9, §16, §18, E2E-1, E2E-2 |
| Not run | see the end of this file |
| Pass | everything else in the section tables |

**Main blocker:** SMTP isn't configured on the local server. "Send Code by Email" shows *"Email is not set up on the server. Ask the administrator to add the SMTP settings."* Because of this, no application can be verified or submitted. Everything that needs a submitted application is **Blocked**: admin approve or reject, payments, admin clients, application notifications, E2E-1 and E2E-2.

---

## Fixes applied after this run (8 Dec 2026, not committed)

Every fix below was re-tested in the QA stack: client :3100, API :4100, database `pgg_field_qa`. Officer screens were tested at 375 px and admin screens at 1024 px. Client and server both type-check.

| Item | Fix | Status |
|---|---|---|
| BUG-1 | The wizard checks each nominee's mobile number. The API rejects a bad nominee number too (`update-nominees.dto.ts`). | Checked: UI shows "Enter a valid mobile number for nominee 2"; API returns 400 for `abc` and 200 for empty or valid numbers |
| BUG-2 | The Pending count on the dashboard and the profile no longer includes drafts. | Checked: Pending 1, matching `/applications/stats` |
| BUG-3 | Step 7 lists every missing item, in the same wording as the server. | Checked: "Cannot submit yet. Missing: email verification, Investor Signature, Officer Signature" |
| BUG-4 | Tapping a draft in the Clients list, or in the dashboard's Recent Clients, opens the wizard (`/clients/new?id=…`). | Checked |
| BUG-5 | The Payments tab on a draft or rejected application shows "Payments can be recorded once the application is submitted." | Checked |
| AUTH-04 | The login form checks input itself, with no browser popups and one message at a time: "Enter a valid email address", "Enter your password", "Password must be at least 8 characters". | Checked |
| WIZ-2-04, WIZ-4-03 | Wording now matches the guide: "between 0 and the total amount" and "(currently X%)". | Checked: "Amount paid must be between 0 and the total amount"; "…must add up to 100% (currently 80%)" |
| QT-04, QT-08 | New messages: "Telephone number is required" and "Investment period is required". | Checked: both messages shown, no browser popup |
| PRO-04 | The app shows its own message, "Date of birth cannot be in the future", with no browser popup. The previous error is cleared on each save. | Checked: "Enter a valid phone number" is replaced by "Date of birth cannot be in the future"; nothing saved |
| CP-02 | The client overview adds Nationality, Branch, and a Verified or Not verified badge next to Email. | Checked |
| NOT-03 | A quotation notification opens that quotation (`/quotation?id=…`). | Checked |
| Officer name | The wizard info box shows the officer's full name instead of the first name only. | Checked: an empty Officer Name field gives "Kasun Perera" in the box |
| Other officer's draft | Shows only "Application not found" with a Back button. No empty form. | Checked |
| AD-04 | Admin "Recent Activity" combines admin notifications with audit-log entries (quotation created, approved, rejected), newest first. | Checked: shows "Quotation created · QA Pending Tab · by Kasun Perera" and earlier events |
| Admin Pending tab | An approved or rejected quotation is removed from the Pending (or other filtered) tab straight away. | Checked: approving "QA Pending Tab" removed it from the Pending tab at once |
| "Insight" badge | **Not changed.** It is Next.js's security warning that 16.4.2 has a known vulnerability, not the dev route indicator, so `devIndicators: false` doesn't hide it. Close it with its × during QA. Upgrading Next.js is a separate decision. | — |

---

## Failures (bugs)

### BUG-1 [Wizard] Nominee mobile accepts letters (WIZ-4-06): Medium
- **Steps:** New client → step 4 → nominee 2 mobile `abc`, shares 50 + 50 → Save & Continue.
- **Expected:** a validation message.
- **Actual:** saved with no error. The application stores nominee 2 `mobileNumber: "abc"`.

### BUG-2 [Dashboard] "Pending" counts drafts (DASH-02): Medium
- **Steps:** Officer with one **Draft** application → Dashboard.
- **Expected:** Pending = 0, matching `GET /applications/stats` (`pending: 0, drafts: 1`) and the Clients list "Pending (0)" tab.
- **Actual:** Dashboard overview and Profile stats both show **Pending 1**.

### BUG-3 [Wizard] Submit doesn't list every missing item (WIZ-7-13): Low
- **Steps:** Step 7 → Submit Application with email not verified and no signatures.
- **Expected:** "Cannot submit yet. Missing: …" listing every missing item.
- **Actual:** only "Verify the client's email address first". Signatures aren't mentioned.

### BUG-4 [Clients list] Tapping a draft opens the profile, not the wizard (CL-05): Low
- **Expected:** opens the wizard at the saved step.
- **Actual:** opens `/clients/<id>` (profile) with a "Continue Application" button. That button does open the wizard at the saved step (WIZ-04 passes).

### BUG-5 [Payments] No payment message on a Draft (PAY-02): Low
- **Expected:** "Payments can be recorded once the application is submitted".
- **Actual:** the Payments tab only shows "No payments recorded yet." No form and no message. The form may simply be hidden, which is acceptable, but it doesn't match the guide.

---

## Passes with differences (copy or behaviour)

| ID | Guide says | App shows |
|---|---|---|
| AUTH-04 | Validation error | Raw server text: "password must be longer than or equal to 8 characters" (lower case, class-validator wording). The stale "Invalid email or password" stays on screen next to the browser's own email-format popup. |
| WIZ-2-04 | "Amount paid must be between 0 and the total amount" | "Amount paid must be more than 0 and at most the total" |
| WIZ-4-03 | "…(currently X%)" | "…(now 80%)" / "(now 110%)" |
| QT-04 | "Telephone number is required" | Browser popup "Please fill in this field" (the app's "Enter a valid telephone number" also appears) |
| QT-08 | "Investment period is required" | "Enter the investment period". Note that the period field defaults to 12. |
| PRO-04 | "Date of birth cannot be in the future" | Browser popup "Value must be 2026-12-08 or earlier." The previous error ("Enter a valid phone number") stays on screen. |
| CP-02 | Overview shows nationality, branch and email verified state | Overview shows name, NIC, DOB, mobile, email, address and nominees only. No nationality, branch or verified badge. |
| NOT-03 | Opens the related item | Opens `/quotation` (the list), not the specific quotation |
| — | Officer 2's wizard info box shows "Officer: QA" (first name only); officer 1 shows the full name | Cosmetic |

Also noted:
- Opening another officer's draft at `/clients/new?id=…` shows "Application not found", but an empty step 1 form is still drawn below it.
- Admin dashboard "Recent Activity" says "No activity yet" even though Audit Logs has 3 quotation events (AD-04).
- After approving on the admin **Pending** tab, the approved rows stay in that tab until the filter is clicked again.
- The Next.js dev "Insight" badge covers the bottom-left Approve button on narrow admin pages. It is dev-only, but it blocks clicks during local QA.

---

## Results by section

### §5 Authentication and session
| ID | Result |
|---|---|
| AUTH-01 | Pass |
| AUTH-02 | Pass |
| AUTH-03 | Pass (same message as AUTH-02) |
| AUTH-04 | Pass with difference (see above) |
| AUTH-05 | Pass: "Admin accounts sign in at the admin portal" |
| AUTH-06 | Pass: "This app is for marketing officers only" |
| AUTH-07 | Pass: "Account is deactivated" |
| AUTH-08 | Pass (type toggles, name switches Show/Hide password) |
| AUTH-09 | Pass (`aria-expanded="true"`, Head Office text) |
| AUTH-10 | Pass |
| AUTH-12 | Pass |
| SES-02 | Pass (logged out: `/dashboard` → `/`) |
| SES-06 | Pass (token and user removed, back to `/`, `/dashboard` redirects) |

### §6 Dashboard
DASH-01 Pass · DASH-02 **Fail (BUG-2)** · DASH-03 Pass · DASH-04 Pass (badge hidden at 0; 2 unread shown after approvals) · DASH-05 Pass · DASH-06 Pass · DASH-07 Pass · DASH-08 Pass · DASH-09 Pass

### §7 New client wizard
| ID | Result |
|---|---|
| WIZ-00a, 00b, 00d | Pass |
| WIZ-01, 02, 03, 04, 05 | Pass |
| WIZ-1-01, 1-02 | Pass (ref changes to `CMB-01-2026-new` when the branch changes) |
| WIZ-1-03 | Pass: `CMB-01-2026-00001` |
| WIZ-1-05 | Pass (prefilled "Kasun Perera") |
| WIZ-1-06 | Pass |
| WIZ-1-07, 1-08 | Pass |
| WIZ-1-10 | Pass (`jointInvestorName` stored as empty) |
| WIZ-1-11, 1-12, 1-13, 1-14 | Pass (exact messages) |
| WIZ-1-15 | Pass (`max` = today) |
| WIZ-2-01 | Pass |
| WIZ-2-03 | Pass (balance Rs. 400,000) |
| WIZ-2-04 | Pass with copy difference |
| WIZ-2-05 | Pass |
| WIZ-3-02 | Pass ("-" on profile) |
| WIZ-4-01, 4-02 | Pass |
| WIZ-4-03 | Pass with copy difference |
| WIZ-4-04 | Pass (UI: Add button hidden at 4) |
| WIZ-4-05 | Pass |
| WIZ-4-06 | **Fail (BUG-1)** |
| WIZ-5-01 | Pass (Cloudinary URL) |
| WIZ-5-02 | Pass (8.7 MB JPEG shrunk and uploaded) |
| WIZ-5-03 | Pass: "File is larger than 4 MB" |
| WIZ-5-04 | Pass: "Only JPG, PNG, WEBP, HEIC or PDF files" |
| WIZ-5-05, 5-06, 5-07, 5-08 | Pass |
| WIZ-6-01, 6-02 | Pass |
| WIZ-6-03 | Pass (region is focusable) |
| WIZ-7-01 | **Blocked (SMTP not configured)** |
| WIZ-7-02 to 7-11, 7-14, 7-15 | **Blocked** |
| WIZ-7-12 | Pass (both previews shown) |
| WIZ-7-13 | **Fail (BUG-3)** |

### §8 Clients list and profile
CL-01 Pass · CL-02 Pass (reference, mobile, no-match) · CL-03 Pass · CL-05 **Fail (BUG-4)** · CL-07 Pass · CP-01 Pass · CP-02 Pass with difference · CP-03 Pass · CP-04 Pass · CP-05 Pass · CP-06 Pass ("Application not found" for officer 2) · CP-07 Pass ("Validation failed (uuid is expected)", no crash)

### §9 Payments
PAY-02 **Fail (BUG-5, Low)** · PAY-01, PAY-03 to PAY-09 **Blocked** (no submitted application)

### §10 Quotations
| ID | Result |
|---|---|
| QT-01, 02, 03 | Pass |
| QT-04 | Pass with difference |
| QT-05 | Pass ("Enter a valid telephone number" for `077`) |
| QT-06 | Pass (default 07 Jan 2027 = today + 30; `min` = today) |
| QT-07 | Pass |
| QT-08 | Pass with difference |
| QT-C1 / QT-C5 | Pass: approved at 35% → maturity Rs. 1,350,000 |
| QT-C2 / QT-C3 | Pass: 2 years at default 30% → maturity Rs. 1,600,000 |
| QT-C4 | Pass: monthly Rs. 83,333.33, total Rs. 5,000,000, maturity Rs. 10,000,000 |
| QT-10, 11, 12, 13, 14, 15 | Pass |

### §11 Quotation document
DOC-01 Pass · DOC-05 Pass (375 px, no horizontal scroll) · DOC-06 Pass · DOC-07 Pass · DOC-08 Pass · DOC-11 Pass (white page in dark mode) · DOC-12 Pass ("Quotation not found") · DOC-09, 10, 13 **Not run** (PDF download not clicked) · DOC-02, 03, 04 **Not run**

### §12 Notifications
NOT-01 Pass · NOT-02 Pass · NOT-03 Pass with difference · NOT-04 Pass · NOT-05 Pass (quotation approved ×2; others Blocked) · NOT-06 Blocked · NOT-07 Pass

### §13 Profile
PRO-01 Pass (no mobile shown; the seed officer has none) · PRO-02 Pass · PRO-03 Pass · PRO-04 Pass with difference · PRO-05 Pass (13/300 counter, max 300) · PRO-09 Pass (`pgg_theme` saved, kept after reload) · PRO-10 Pass · PRO-11 Pass · PRO-12 Pass ("Passwords do not match") · PRO-14 Pass · PRO-15 Pass · PRO-06, 07, 08, 13 **Not run**

### §14 Admin login and layout
ADM-01 Pass · ADM-02 Pass · ADM-03 Pass · ADM-04 Pass · ADM-05 Pass (`aria-current="page"`) · ADM-08 Pass

### §15 Admin dashboard
AD-01: cards show 1 client, 0 pending, 0 verified, 0 rejected, 2 pending quotations, 1 active officer. These match what was created. AD-04: see the note above.

### §16 Applications / §18 Clients
AA-01 Pass (draft listed with Draft badge, Drafts tab exists) · AC-01 Pass (empty: "No verified clients found.") · Everything else **Blocked** (nothing submitted)

### §17 Admin quotations
AQ-01 Pass (opens on Pending) · AQ-02 Pass · AQ-03 Pass ("30% (default)", "40% (default)") · AQ-04 Pass · AQ-05 Pass · AQ-06 Pass ("Enter a rate between 0 and 100") · AQ-09 Pass (no Approve/Reject after review) · AQ-11 Pass (created events logged) · AQ-07, 08 **Not run**

### §19 Officers
ADM-OFF-01 Pass · 02 Pass · 03 Pass · 04 Pass · 05 Pass · 06 Pass · 07 Pass · 08 Pass · 09 Pass (invalid phone refused) · 10 Pass (short refused; new password works) · 11 Pass (Escape closes; focus back on Edit)

### §20 Audit logs
AUD-01 Pass · AUD-02 Tabs present · AUD-03 Pass (3 × "Quotation created")

### §21 Settings
SET-02 Pass (theme shared with the officer app) · SET-04 Pass (API Connected, Database Healthy)

### §25 UI and §28 Security (spot checks)
- UI-01: no horizontal scroll at 375 px on `/dashboard`, `/clients`, `/clients/[id]`, `/quotation`, `/notifications`, `/profile`, `/quotations/[id]/document`.
- UI-04: Pass.
- SEC-01: officer 2 gets "not found" for officer 1's client, wizard and quotation document; clients list is empty.
- SEC-07: `<script>alert(1)</script>` in the quotation address shows as plain text on the summary, document and admin views. No script ran.

---

## Not run, and why
- **All of §7.8 email verification, §9 payments, §16 approve/reject, E2E-1, E2E-2:** blocked by missing SMTP settings. Set `SMTP_*` and `MAIL_FROM` in `apps/server/.env` (a Mailtrap or Ethereal inbox) and re-run.
- **PDF download (DOC-09, 10, 13):** not clicked; it saves a file to the computer.
- **PRO-13 (successful password change) and profile photo (PRO-06 to 08):** not run, to avoid changing the shared seed account.
- **§22 API, §23 database, §26 screen readers, §27 PWA, §29 performance:** not run; the request was UI-only.

## Test data left behind
- Draft application `CMB-01-2026-00001` "QA Client One" (officer 1), with uploads in Cloudinary under the dev folder.
- Quotations: "QA Quote Sinhala" (approved 35%), "QA Quote Monthly" (approved 30%), "QA Shariah" (approved 20%).
- Officer `qa.officer2@example.com` (active). Its password was reset during ADM-OFF-10; reset it again from Admin → Officers if you need it.
- Theme was switched to light during PRO-09 and set back to dark.
- QA database (`pgg_field_qa`, during the fix re-test): quotation "QA Pending Tab" created and approved; draft "QA Race 2" (`CMB-01-2026-00021`) has its declaration accepted.
