---
name: doc-for-front-team
description: >-
  Generate comprehensive Persian Markdown (.md) API documentation for the
  frontend team from backend source code, including all possible response
  variants with concrete JSON examples, error schemas, TypeScript types,
  business logic, state transitions, and frontend integration notes. Activate
  whenever the user says "doc for front team", "dfft", or asks to document
  backend APIs or endpoints for frontend developers.
---

# Backend API Documentation for Frontend Team (Persian)

Analyze the backend source code for the section/module specified by the user and produce a production-ready **Persian Markdown (`.md`)** document tailored for frontend developers.

If the user did not specify which module, route group, or folder to document, ask briefly before starting.

---

## Core Invariants (Never Violate These)

1. **Strict Source-of-Truth Grounding:** Every route, HTTP method, header, parameter, field name, type, nullability, enum value, status code, error code, and business rule MUST be verified directly from backend files you read. Never invent fields, guesses, or undocumented status codes. If something in the backend is ambiguous, inconsistent, or incomplete (e.g., an unhandled edge case or missing validator), document it explicitly under **نکات مهم و ابهامات بک‌اند** rather than guessing.
2. **All Output Variants with Concrete Examples:** Never document only a single happy-path JSON response. Inspect every branch (`if/else`, `switch`, serializer projections, role checks, empty states, polymorphic responses, `try/catch`, custom exceptions, validation pipes) and document **every distinct possible response variant** (`2xx`, `4xx`, `5xx`) with its triggering condition, concrete JSON example, and recommended frontend UI handling.
3. **Persian Prose + Accurate Technical English:**
   - Write all headings, explanations, business rules, enum descriptions, and UI hints in clear, practical **Persian**.
   - Keep HTTP methods, route paths, headers, query/body keys, field types, status codes, JSON blocks, and TypeScript interfaces in **English** inside backticks or fenced code blocks.
4. **Explicit Nullability & Optionality:** Distinguish clearly between `required`, `optional` (key may be omitted), and `nullable` (`value | null`)—frontend form schemas and TypeScript types depend on this.

---

## Workflow

### Step 1: Discover & Read Backend Code
Locate and read all relevant files for the requested section:
- Route definitions / controllers / handlers
- Auth, permission, rate-limit, and file-upload middlewares
- Request validators / schemas / DTOs (e.g., Zod, Joi, Pydantic, class-validator, Laravel FormRequest, Go structs)
- Services, domain logic, state machines, and database serializers/transformers
- Global response wrappers (envelopes) and exception/error formatters

### Step 2: Analyze Inputs, Variants & Frontend Logic
Before writing, read the skill's reference guides:
- **Response variants, error patterns, nullability & UX hints:** [references/variants-and-edge-cases.md](./references/variants-and-edge-cases.md)
- **Markdown structure & section blueprint:** [references/output-template.md](./references/output-template.md)
- **Gold-standard reference example:** [examples/sample-orders-front-doc.md](./examples/sample-orders-front-doc.md)

Make sure you extract:
- **Context:** Base URL pattern, auth mechanism (Bearer, Cookie/CSRF, API key), required/optional headers (`Accept-Language`, `Idempotency-Key`, multipart `Content-Type`), and global response wrapper if one exists.
- **Endpoints Summary Table:** Method, Route, Auth/Role, Summary, and anchor link.
- **Inputs:** Path params, query params (including pagination/sort/filter defaults & max limits), headers, request body fields, validation constraints, and concrete request JSON/form-data example.
- **All Response Variants:** Every distinct `2xx` shape (full vs. summary, role-based fields, status-dependent fields, empty list, `204`, `202` async) and every `4xx`/`5xx`/domain error shape, each with condition + valid JSON example + UI action.
- **TypeScript Types:** Ready-to-copy interfaces/discriminated unions (`Request`, `Response` union, `Error`) matching the exact backend payloads.
- **Frontend Business Logic & Integration Notes:**
  - State transitions & allowed UI actions per state (include a `mermaid` `stateDiagram-v2` when stateful)
  - Side effects & **Cache/Query Invalidation hints** (which queries/screens become stale after a mutation)
  - Date/timezone formats (ISO-8601 UTC vs. Unix), currency units (Rial vs. Toman / minor units), and complete Enum-to-Persian-label mappings
  - Concurrency, idempotency, double-submit protection, debounce, polling/webhook, and upload limits
  - Copy-pasteable `curl` or `fetch` example per endpoint

### Step 3: Write the Markdown Output
Save the generated document as a `.md` file at the path specified by the user, or default to:
`docs/api/<section>-front-doc.md`

Follow [references/output-template.md](./references/output-template.md) so the document is clean, scannable, and consistent across modules.

### Step 4: Validate the Generated Document
Run the built-in zero-dependency validator on the generated file (using the path to this skill directory):

```bash
node <skill-dir>/scripts/validate_front_doc.mjs <output-file.md> --strict
```

Confirm:
- Exit code `0` (all JSON code blocks parse cleanly, required sections are present, multi-variant/error coverage exists, and no leftover `TODO`/`{{placeholder}}` markers remain).
- Every documented field, route, and status code matches the inspected backend code.
