# doc-for-front-team — Backend API Documentation Skill for Frontend Teams (Persian)

An Antigravity Agent Skill that turns backend code (routes, controllers, validators, serializers, services, and error handlers) into clear, developer-ready **Persian Markdown (`.md`)** API documentation tailored for frontend teams.

Instead of documenting only a single happy-path payload, `doc-for-front-team` enforces **full response variant coverage**—documenting every possible `2xx` variation, polymorphic payload, role-dependent field, empty state, and `4xx`/`5xx`/domain error with **concrete JSON examples**, **TypeScript interfaces**, **state transitions**, **cache invalidation hints**, and **frontend UX guidance**.

---

## Key Capabilities

- **Every Possible Response Variant with Examples:**
  - Documents multiple `2xx` states (full vs. summary, role-filtered fields, status-conditional fields, empty lists `[]`, `204 No Content`, async `202` jobs, polymorphic responses).
  - Documents all `4xx`/`5xx` and business-logic error responses with concrete JSON payloads and recommended UI handling (inline form error vs. toast vs. refresh/redirect).
- **Persian Prose + Accurate Technical English:**
  - All explanations, business logic, enum descriptions, and UI notes are written in clear **Persian**, while HTTP methods, route paths, field names, types, JSON examples, and TypeScript definitions stay in accurate **English**.
- **Built-In Frontend Essentials:**
  - Explicit `required` / `optional` / `nullable` distinction.
  - Ready-to-copy **TypeScript interfaces & discriminated union types**.
  - **State machines** (with Mermaid diagrams) and allowed UI actions per state.
  - **Side effects & Cache/Query Invalidation hints** (for React Query / SWR / RTK Query).
  - **Dates, timezones, currency units, enums table**, concurrency/idempotency notes, and copy-pasteable `curl` examples.
  - **Zero-dependency validator (`validate_front_doc.mjs`)** to verify valid JSON in all code blocks, endpoint coverage, and zero leftover placeholders.

---

## Repository Structure

```text
.
├── .agents/
│   └── skills.json                                   # Auto-discovers doc-for-front-team in Antigravity
├── doc-for-front-team/
│   ├── SKILL.md                                      # Core skill instructions & workflow
│   ├── references/
│   │   ├── output-template.md                        # Standardized Persian Markdown template
│   │   └── variants-and-edge-cases.md                # Guide for multi-variant responses, errors & UX
│   ├── examples/
│   │   └── sample-orders-front-doc.md                # Gold-standard Persian Orders/Checkout example
│   └── scripts/
│       └── validate_front_doc.mjs                    # Zero-dependency Node.js doc validator
├── .gitignore
├── LICENSE
├── README.md
└── tests/
    └── validate_front_doc.test.mjs                   # Automated tests for validator & skill links
```

---

## Installation

### Option 1: Global Installation in Antigravity (Recommended)
Copy `doc-for-front-team/` into your global Antigravity skills directory so it works across all projects:

- **macOS / Linux:** `~/.gemini/config/skills/doc-for-front-team/`
- **Windows (PowerShell):**
  ```powershell
  Copy-Item -Recurse .\doc-for-front-team "$env:USERPROFILE\.gemini\config\skills\doc-for-front-team"
  ```

### Option 2: Project-Specific Installation (Shareable via Git)
Copy `doc-for-front-team/` into `.agents/skills/doc-for-front-team/` inside your backend/monorepo project, or clone this repository directly (`.agents/skills.json` automatically registers it).

---

## Prompt Usage Guide (نحوه استفاده در پرامپت)

Once installed, trigger the skill in chat naturally using either **`dfft`** (shorthand) or **`doc for front team`**:

**1. Quick shorthand trigger (`dfft`):**
```text
dfft برای بخش auth
```
or:
```text
dfft src/modules/orders
```

**2. Full phrase trigger:**
```text
doc for front team برای بخش auth
```

**3. Specify module path and output file:**
```text
dfft
بخش: src/modules/orders
خروجی رو توی docs/api/orders-front-doc.md ذخیره کن
```

**4. Highlight specific edge cases to inspect:**
```text
dfft برای بخش wallet
تمامی حالت‌های خروجی پرداخت، خطاهای ۴۰۹/۴۲۲ و نحوه invalid کردن کش رو هم کامل بیار.
```

**5. Explicit skill mention (if multiple documentation skills exist):**
```text
از اسکیل doc-for-front-team استفاده کن و برای ماژول payments داکیومنت بساز.
```

---

## Standalone Validator CLI (Node.js ≥ 18, Zero Dependencies)

Validate any generated Markdown API doc for valid JSON examples, endpoint coverage, and missing sections:

```bash
node doc-for-front-team/scripts/validate_front_doc.mjs path/to/front-doc.md --strict
```

Test against the included reference example:

```bash
node doc-for-front-team/scripts/validate_front_doc.mjs doc-for-front-team/examples/sample-orders-front-doc.md --strict
```

Run the automated test suite:

```bash
node --test tests/validate_front_doc.test.mjs
```

---

## معرفی کوتاه (فارسی)

اسکیل **`doc-for-front-team`** به ایجنت کمک می‌کند تا با بررسی مستقیم کدهای بک‌اند (Routeها، Controllerها، Validatorها، Serializerها و مدیریت خطاها)، یک داکیومنت کامل و استاندارد با فرمت **Markdown (`.md`) به زبان فارسی** برای تیم فرانت‌اند تولید کند.

ویژگی کلیدی این اسکیل آن است که صرفاً به یک خروجی موفق بسنده نمی‌کند؛ بلکه **تمام حالت‌های محتمل خروجی هر API** (تفاوت بر اساس نقش کاربر، وضعیت رکورد، لیست خالی، خروجی‌های چندحالته و تمام خطاهای اعتبارسنجی یا منطقی) را همراه با **مثال واقعی JSON**، **تایپ‌های TypeScript**، **نمودار تغییر وضعیت**، **راهنمای Invalidate کردن کش** و **نکات پیاده‌سازی UI** استخراج و مستند می‌سازد.

---

## License

MIT — see [LICENSE](./LICENSE).
