# Response Variants, Edge Cases & Frontend UX Guide

A backend endpoint rarely returns just one shape. Use this checklist when inspecting controllers, serializers, services, and error handlers so frontend developers are never surprised in production.

---

## 1. Success Response Variants (`2xx`) to Always Check

Inspect every conditional branch (`if/else`, `switch`, `when`, role checks, query flags) and document each distinct shape as its own **حالت (Variant)** with a concrete JSON example:

1. **Full vs. Projected / Summary Payload**
   - e.g., `GET /orders` returns compact list items while `GET /orders/:id` (or `?include=items`) returns nested relations.
2. **Role- or Permission-Conditional Fields**
   - e.g., `admin` receives `internal_note` or `margin`, while `customer` does not (or receives `null`).
3. **State-Dependent Fields**
   - e.g., an order with `status: "pending_payment"` has `payment_url` and `expires_at`, while `status: "paid"` has `paid_at` and `tracking_code: null`, and `status: "cancelled"` has `cancel_reason`.
4. **Polymorphic / Discriminated Responses**
   - e.g., `POST /checkout` returns `{ "next_action": "redirect_gateway", "gateway_url": "..." }` when paying online, vs. `{ "next_action": "completed", "receipt": { ... } }` when paid via wallet, vs. `{ "next_action": "verify_otp", "expires_in": 120 }` when 2FA is required.
5. **Empty States & No-Content**
   - Distinguish `200 OK` with `{ "items": [], "meta": { "total": 0 } }` from `204 No Content` (empty body—frontend must NOT call `response.json()`!).
6. **Async / Background Jobs (`202 Accepted`)**
   - Document `job_id`, polling endpoint, recommended poll interval, and terminal statuses (`queued`, `processing`, `completed`, `failed`).

---

## 2. Nullability & Optionality Matrix

Frontend TypeScript models and Zod/Yup form schemas break when `optional` and `nullable` are confused. For every input and output field, explicitly distinguish:

| Case | Meaning in JSON | TypeScript Representation |
| :--- | :--- | :--- |
| **Required & Non-null** | Key always exists with non-null value | `field: string` |
| **Optional (may be omitted)** | Key may be absent from JSON object | `field?: string` |
| **Nullable** | Key exists, value may be `null` | `field: string \| null` |
| **Optional & Nullable** | Key may be omitted or `null` | `field?: string \| null` |

---

## 3. Error Variants (`4xx` / `5xx`) & Recommended Frontend UX

Never summarize errors as just "400/500". For each error status or domain error code found in the backend, provide the **exact JSON payload** and **recommended UI behavior**:

| Status / Code | Typical Cause | Recommended Frontend Handling |
| :--- | :--- | :--- |
| `400 Bad Request` | Malformed JSON, invalid query format, generic bad request | Show non-blocking error banner/toast; log request details |
| `401 Unauthorized` | Missing, expired, or revoked token | Attempt silent token refresh once; if failed, clear session & redirect to login |
| `403 Forbidden` | Authenticated user lacks role/ownership or account is suspended | Hide/disable unauthorized action or show "دسترسی غیرمجاز" view |
| `404 Not Found` | ID does not exist or record is soft-deleted | Show "یافت نشد" empty state and stop retries |
| `409 Conflict` | Duplicate record, stale optimistic lock, invalid state transition, insufficient stock | Prompt user to refresh state or resolve conflict inline |
| `422 Unprocessable Entity` | Field-level validation errors | Map `errors.<field>` directly to form input error messages |
| `429 Too Many Requests` | Rate limit exceeded (`Retry-After` header) | Disable submit button with countdown timer based on `Retry-After` |
| `500 / 502 / 503` | Unexpected server or upstream gateway failure | Show generic retryable error toast; never expose raw stack traces to users |

---

## 4. High-Value Additions Frontend Teams Rely On

Include these whenever applicable in the backend code:

- **Global Response Envelope:** If all endpoints wrap responses in `{ "success": true, "data": ..., "meta": ... }`, document the envelope once at the top and also show full realistic JSON in examples.
- **TypeScript Interfaces & Discriminated Unions:** Group response variants into union types (e.g., `type PayOrderResponse = WalletPaySuccess | GatewayRedirectResponse;`) so frontend developers can narrow types safely.
- **State Machine & Allowed UI Actions:** List valid transitions and which buttons/actions should be enabled or hidden in each status.
- **Side Effects & Cache Invalidation:** Explicitly tell frontend which resources/queries change on mutations (e.g., "بعد از پرداخت موفق، کش `['orders']`, `['order', id]` و `['wallet', 'balance']` باید invalidate شود").
- **Dates, Timezones & Money Units:** Always state whether timestamps are `ISO 8601 UTC` (`2026-12-14T08:00:00Z`), local server time, or Unix ms/seconds, and whether amounts are in **Rial** or **Toman** (or cents/integer minor units).
- **Concurrency, Idempotency & Uploads:** Document `Idempotency-Key` support, double-click risks, debounce recommendations for search endpoints, and `multipart/form-data` max file size / allowed MIME types.
