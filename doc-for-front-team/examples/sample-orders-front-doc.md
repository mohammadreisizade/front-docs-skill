# مستندات API بخش سفارش‌ها و پرداخت (`orders`) — ویژه تیم فرانت‌اند

> **خلاصه ماژول:** مدیریت ثبت سفارش، مشاهده فهرست و جزئیات سفارش‌ها و شروع فرآیند پرداخت (پرداخت آنی با کیف پول یا انتقال به درگاه بانکی).
>
> **مسیر پایه (Base URL):** `/api/v1/orders`  
> **احراز هویت:** `Bearer <access_token>` (تمامی مسیرها نیازمند کاربر لاگین‌شده هستند)  
> **فرمت تاریخ و مبالغ:** تاریخ‌ها `ISO 8601 (UTC)` و تمامی مبالغ به **تومان** (عدد صحیح بدون اعشار) هستند.

---

## ۱. تنظیمات مشترک، هدرها و ساختار سراسری پاسخ

- **هدرهای مورد نیاز:**
  - `Authorization: Bearer <access_token>` (الزامی)
  - `Accept-Language: fa` (اختیاری؛ پیام‌های خطای بک‌اند را فارسی برمی‌گرداند)
  - `Idempotency-Key: <uuid-v4>` (توصیه‌شده برای `POST /api/v1/orders` و `POST /api/v1/orders/:id/pay` جهت جلوگیری از ثبت تکراری هنگام قطع و وصل اینترنت)
- **ساختار سراسری پاسخ (Envelope):** در این ماژول خروجی‌های موفق به شکل مستقیم (یا در لیست‌ها همراه با کلید `meta`) برگردانده می‌شوند و خطاها از فرمت یکسان `{ "code", "message", "errors?" }` پیروی می‌کنند.

---

## ۲. جدول خلاصه Endpointها

| متد | مسیر (Route) | دسترسی (Auth / Role) | توضیح کوتاه | لینک |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/orders` | Authenticated (`customer`, `admin`) | دریافت لیست صفحه‌بندی‌شده سفارش‌ها | [مشاهده](#get-apiv1orders--دریافت-لیست-سفارشها) |
| `POST` | `/api/v1/orders` | Authenticated (`customer`) | ثبت سفارش جدید از سبد خرید یا لیست آیتم‌ها | [مشاهده](#post-apiv1orders--ثبت-سفارش-جدید) |
| `POST` | `/api/v1/orders/:id/pay` | Authenticated (`owner` only) | پرداخت سفارش با کیف پول یا دریافت لینک درگاه | [مشاهده](#post-apiv1ordersidpay--پرداخت-سفارش) |

---

## ۳. چرخه وضعیت سفارش و عملیات مجاز در UI

```mermaid
stateDiagram-v2
    [*] --> pending_payment : ثبت سفارش
    pending_payment --> paid : پرداخت موفق (کیف پول یا درگاه)
    pending_payment --> expired : اتمام مهلت ۱۵ دقیقه‌ای
    pending_payment --> cancelled : لغو توسط کاربر
    paid --> shipped : ارسال توسط انبار
    shipped --> delivered : تحویل به مشتری
```

| وضعیت (`status`) | دکمه پرداخت | دکمه لغو سفارش | نمایش کد رهگیری پستی |
| :--- | :--- | :--- | :--- |
| `pending_payment` | فعال (تا قبل از `expires_at`) | فعال | ندارد (`null`) |
| `paid` | مخفی | مخفی (نیازمند تیکت پشتیبانی) | در حال آماده‌سازی |
| `shipped` / `delivered` | مخفی | مخفی | فعال (اگر `tracking_code !== null`) |
| `expired` / `cancelled` | مخفی (نمایش دکمه «سفارش مجدد») | مخفی | ندارد (`null`) |

---

## ۴. جزئیات Endpointها

### `GET /api/v1/orders` — دریافت لیست سفارش‌ها

- **هدف:** نمایش تاریخچه سفارش‌های کاربر در پنل کاربری (و در نقش `admin` نمایش سفارش‌های همه کاربران همراه با فیلدهای مدیریتی).
- **دسترسی:** `customer` (فقط سفارش‌های خودش) و `admin` (همه سفارش‌ها).

#### ورودی‌ها (Request)

**Query Parameters:**

| نام | نوع | وضعیت | پیش‌فرض / محدودیت | توضیح |
| :--- | :--- | :--- | :--- | :--- |
| `page` | `number` | optional | پیش‌فرض `1`، حداقل `1` | شماره صفحه |
| `limit` | `number` | optional | پیش‌فرض `10`، حداکثر `50` | تعداد آیتم در هر صفحه |
| `status` | `OrderStatus` | optional | — | فیلتر بر اساس وضعیت سفارش |
| `search` | `string` | optional | حداکثر `64` کاراکتر | جستجو بر اساس `order_number` |

#### حالت‌های مختلف خروجی موفق (Success Response Variants)

##### حالت الف: `200 OK` — حالت عادی برای کاربر (`customer`) با داده
- **نکات فیلدها:** `tracking_code` تا قبل از ارسال `null` است. `cancel_reason` فقط در وضعیت `cancelled` مقدار دارد و در سایر وضعیت‌ها ممکن است `null` باشد.

```json
{
  "items": [
    {
      "id": "ord_9012",
      "order_number": "ORD-1405-8821",
      "status": "pending_payment",
      "total_amount": 485000,
      "items_count": 2,
      "tracking_code": null,
      "cancel_reason": null,
      "expires_at": "2026-12-14T08:15:00Z",
      "created_at": "2026-12-14T08:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "total_pages": 1
  }
}
```

##### حالت ب: `200 OK` — خروجی برای نقش `admin` (فیلدهای اضافه)
- **تفاوت با حالت عادی:** برای ادمین آبجکت `customer` و فیلد `profit_margin` نیز برگردانده می‌شود.

```json
{
  "items": [
    {
      "id": "ord_9012",
      "order_number": "ORD-1405-8821",
      "status": "paid",
      "total_amount": 485000,
      "items_count": 2,
      "tracking_code": "2938471029384",
      "cancel_reason": null,
      "expires_at": null,
      "created_at": "2026-12-14T08:00:00Z",
      "customer": {
        "id": "usr_44",
        "full_name": "سارا رضایی"
      },
      "profit_margin": 72000
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "total_pages": 1
  }
}
```

##### حالت ج: `200 OK` — لیست خالی (کاربر سفارشی ندارد یا نتیجه فیلتر خالی است)
```json
{
  "items": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "total_pages": 0
  }
}
```

#### خطاهای محتمل و نحوه مدیریت در فرانت

| کد HTTP | کد خطای دامنه | شرط وقوع | رفتار پیشنهادی در فرانت |
| :--- | :--- | :--- | :--- |
| `400` | `INVALID_QUERY` | مقدار `limit > 50` یا `status` نامعتبر | اصلاح query params پیش‌فرض و نمایش پیام خطای عمومی |
| `401` | `UNAUTHORIZED` | توکن نامعتبر یا منقضی | اجرای چرخه Refresh Token یا ریدایرکت به لاگین |

```json
{
  "code": "INVALID_QUERY",
  "message": "پارامترهای جستجو معتبر نیستند.",
  "errors": {
    "limit": ["حداکثر مقدار مجاز ۵۰ است."]
  }
}
```

#### تایپ‌های TypeScript

```typescript
export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "shipped"
  | "delivered"
  | "expired"
  | "cancelled";

export interface OrderSummary {
  id: string;
  order_number: string;
  status: OrderStatus;
  total_amount: number;
  items_count: number;
  tracking_code: string | null;
  cancel_reason: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface AdminOrderSummary extends OrderSummary {
  customer: {
    id: string;
    full_name: string;
  };
  profit_margin: number;
}

export interface OrdersListResponse<T = OrderSummary> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}
```

#### منطق مهم برای فرانت و کش

- اگر `status === "pending_payment"` و `expires_at` هنوز نرسیده، تایمر شمارش معکوس در کارت سفارش نمایش دهید؛ پس از اتمام تایمر، لیست یا جزئیات سفارش را مجدد واکشی کنید تا وضعیت به `expired` تغییر کند.
- برای فیلد `search` حتماً از `debounce` (مثلاً ۴۰۰ میلی‌ثانیه) استفاده کنید و هنگام تغییر فیلتر، `page` را به `1` برگردانید.

#### نمونه فراخوانی (`curl`)

```bash
curl -X GET "https://api.example.com/api/v1/orders?page=1&limit=10&status=pending_payment" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Accept-Language: fa"
```

---

### `POST /api/v1/orders` — ثبت سفارش جدید

- **هدف:** ایجاد سفارش از لیست کالاهای انتخاب‌شده و محاسبه مبلغ نهایی، تخفیف و هزینه ارسال در سرور.
- **دسترسی:** Authenticated (`customer`).

#### ورودی‌ها (Request)

| فیلد | نوع | وضعیت | قوانین اعتبارسنجی | توضیح |
| :--- | :--- | :--- | :--- | :--- |
| `address_id` | `string` | required | UUID / شناسه معتبر متعلق به کاربر | آدرس تحویل |
| `items` | `Array<{ product_id: string, quantity: number }>` | required | حداقل ۱ آیتم، `quantity` بین `1` تا `20` | اقلام سفارش |
| `coupon_code` | `string` | optional | حداکثر ۳۲ کاراکتر | کد تخفیف |
| `note` | `string \| null` | optional | حداکثر ۲۵۰ کاراکتر | یادداشت ارسال |

```json
{
  "address_id": "addr_12",
  "items": [
    { "product_id": "prd_101", "quantity": 2 }
  ],
  "coupon_code": "WELCOME10",
  "note": "لطفا قبل از ارسال هماهنگ شود."
}
```

#### حالت‌های مختلف خروجی موفق (Success Response Variants)

##### حالت الف: `201 Created` — ثبت سفارش با نیاز به پرداخت (`payable_amount > 0`)
```json
{
  "id": "ord_9015",
  "order_number": "ORD-1405-8825",
  "status": "pending_payment",
  "subtotal_amount": 500000,
  "discount_amount": 50000,
  "shipping_amount": 35000,
  "payable_amount": 485000,
  "expires_at": "2026-12-14T08:30:00Z"
}
```

##### حالت ب: `201 Created` — ثبت سفارش رایگان به دلیل پوشش کامل تخفیف (`payable_amount === 0`)
- **نکته مهم برای فرانت:** در این حالت سفارش مستقیماً با وضعیت `paid` ثبت می‌شود و نیازی به فراخوانی `POST /orders/:id/pay` نیست؛ کاربر را مستقیماً به صفحه موفقیت سفارش هدایت کنید.

```json
{
  "id": "ord_9016",
  "order_number": "ORD-1405-8826",
  "status": "paid",
  "subtotal_amount": 100000,
  "discount_amount": 100000,
  "shipping_amount": 0,
  "payable_amount": 0,
  "expires_at": null
}
```

#### خطاهای محتمل و نحوه مدیریت در فرانت

- **نمونه `422` (خطای اعتبارسنجی فیلدها / کد تخفیف نامعتبر):**
```json
{
  "code": "VALIDATION_ERROR",
  "message": "اطلاعات سفارش معتبر نیست.",
  "errors": {
    "coupon_code": ["کد تخفیف واردشده منقضی شده است."],
    "items.0.quantity": ["تعداد انتخابی بیش از حد مجاز است."]
  }
}
```

- **نمونه `409` (عدم موجودی کالا در لحظه ثبت سفارش):**
```json
{
  "code": "OUT_OF_STOCK",
  "message": "موجودی برخی کالاها کافی نیست.",
  "details": {
    "product_id": "prd_101",
    "requested": 2,
    "available": 1
  }
}
```

#### تایپ‌های TypeScript

```typescript
export interface CreateOrderRequest {
  address_id: string;
  items: Array<{ product_id: string; quantity: number }>;
  coupon_code?: string;
  note?: string | null;
}

export interface CreateOrderResponse {
  id: string;
  order_number: string;
  status: "pending_payment" | "paid";
  subtotal_amount: number;
  discount_amount: number;
  shipping_amount: number;
  payable_amount: number;
  expires_at: string | null;
}
```

#### منطق مهم برای فرانت و کش

- در صورت دریافت `201` با `status === "paid"`، بلافاصله کاربر را به صفحه رسید سفارش هدایت کنید؛ در غیر این صورت مرحله پرداخت را باز کنید.
- **Invalidation کش:** پس از `201 Created`، کلیدهای `["orders"]` و `["cart"]` باید invalidate شوند.
- مبلغ نهایی را همیشه از پاسخ سرور (`payable_amount`) بخوانید و فقط به محاسبه سمت کلاینت تکیه نکنید.

#### نمونه فراخوانی (`curl`)

```bash
curl -X POST "https://api.example.com/api/v1/orders" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000" \
  -d '{"address_id":"addr_12","items":[{"product_id":"prd_101","quantity":2}]}'
```

---

### `POST /api/v1/orders/:id/pay` — پرداخت سفارش

- **هدف:** انتخاب روش پرداخت (`wallet` یا `gateway`) و انجام پرداخت یا دریافت آدرس درگاه بانکی.
- **دسترسی:** Authenticated (فقط مالک سفارش).

#### ورودی‌ها (Request)

| نام | محل | نوع | وضعیت | توضیح |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `path` | `string` | required | شناسه سفارش |
| `method` | `body` | `"wallet" \| "gateway"` | required | روش پرداخت |
| `callback_url` | `body` | `string` (URL) | optional (الزامی وقتی `method === "gateway"`) | آدرس بازگشت فرانت پس از درگاه |

```json
{
  "method": "gateway",
  "callback_url": "https://shop.example.com/checkout/callback"
}
```

#### حالت‌های مختلف خروجی موفق (Success Response Variants)

##### حالت الف: `200 OK` — پرداخت با درگاه بانکی (`method === "gateway"`)
- **نکته UI:** فرانت باید کاربر را به `gateway_url` ریدایرکت کند (`window.location.assign(res.gateway_url)`).

```json
{
  "next_action": "redirect_gateway",
  "payment_id": "pay_7710",
  "gateway_url": "https://bank-gateway.example.com/start/abc123",
  "expires_in_seconds": 600
}
```

##### حالت ب: `200 OK` — پرداخت آنی با کیف پول (`method === "wallet"` و موجودی کافی)
- **نکته UI:** نیازی به ریدایرکت به درگاه نیست؛ پرداخت همان لحظه نهایی شده است.

```json
{
  "next_action": "completed",
  "payment_id": "pay_7711",
  "order_status": "paid",
  "remaining_wallet_balance": 120000,
  "paid_at": "2026-12-14T08:05:12Z"
}
```

#### خطاهای محتمل و نحوه مدیریت در فرانت

- **نمونه `409` (عدم امکان پرداخت به دلیل وضعیت یا اتمام مهلت):**
```json
{
  "code": "ORDER_NOT_PAYABLE",
  "message": "مهلت پرداخت این سفارش به پایان رسیده است.",
  "details": {
    "current_status": "expired"
  }
}
```

- **نمونه `409` (کمبود موجودی کیف پول هنگام انتخاب `wallet`):**
```json
{
  "code": "INSUFFICIENT_WALLET_BALANCE",
  "message": "موجودی کیف پول برای پرداخت کافی نیست.",
  "details": {
    "required_amount": 485000,
    "wallet_balance": 200000,
    "shortfall": 285000
  }
}
```

- **نمونه `502` (خطای موقت درگاه بانکی):**
```json
{
  "code": "GATEWAY_UNAVAILABLE",
  "message": "اتصال به درگاه بانکی موقتاً برقرار نشد. لطفاً دوباره تلاش کنید."
}
```

#### تایپ‌های TypeScript

```typescript
export type PayOrderRequest =
  | { method: "wallet" }
  | { method: "gateway"; callback_url: string };

export type PayOrderResponse =
  | {
      next_action: "redirect_gateway";
      payment_id: string;
      gateway_url: string;
      expires_in_seconds: number;
    }
  | {
      next_action: "completed";
      payment_id: string;
      order_status: "paid";
      remaining_wallet_balance: number;
      paid_at: string;
    };
```

#### منطق مهم برای فرانت و کش

- هنگام فشردن دکمه پرداخت، دکمه را تا دریافت پاسخ `disabled` کنید و حتماً `Idempotency-Key` یکتا برای هر تلاش پرداخت بفرستید.
- در صورت دریافت `next_action: "completed"`، کش‌های `["orders"]`، `["order", id]` و `["wallet", "balance"]` را invalidate کنید.
- در صورت خطای `INSUFFICIENT_WALLET_BALANCE` می‌توانید مبلغ کمبود (`shortfall`) را مستقیماً به کاربر نمایش دهید و گزینه شارژ کیف پول یا تغییر به درگاه را پیشنهاد دهید.

#### نمونه فراخوانی (`curl`)

```bash
curl -X POST "https://api.example.com/api/v1/orders/ord_9015/pay" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \
  -d '{"method":"wallet"}'
```

---

## ۵. جدول Enumها و مقادیر ثابت مشترک

| نام Enum | مقدار در API | برچسب پیشنهادی فارسی (UI) | رنگ / وضعیت پیشنهادی |
| :--- | :--- | :--- | :--- |
| `OrderStatus` | `pending_payment` | در انتظار پرداخت | زرد (`warning`) |
| `OrderStatus` | `paid` | پرداخت‌شده | آبی (`info`) |
| `OrderStatus` | `shipped` | ارسال‌شده | آبی (`info`) |
| `OrderStatus` | `delivered` | تحویل‌داده‌شده | سبز (`success`) |
| `OrderStatus` | `expired` | منقضی‌شده | خاکستری (`neutral`) |
| `OrderStatus` | `cancelled` | لغوشده | قرمز (`danger`) |

---

## ۶. نکات مهم و ابهامات بک‌اند

- در حال حاضر وضعیت `refunded` در مدل دیتابیس تعریف شده ولی هیچ Endpoint فعالی برای ثبت درخواست مرجوعی در این ماژول وجود ندارد (صرفاً در آینده اضافه می‌شود).

## ۷. چک‌لیست پیاده‌سازی فرانت

- [ ] مدیریت هر دو خروجی `redirect_gateway` و `completed` در پرداخت
- [ ] نمایش خطاهای فیلدبه‌فیلد `422` روی فرم سفارش و مدیریت `OUT_OF_STOCK` / `INSUFFICIENT_WALLET_BALANCE`
- [ ] استفاده از `Idempotency-Key` و جلوگیری از ارسال هم‌زمان درخواست پرداخت
- [ ] Invalidate کردن کش‌های `orders`، `cart` و `wallet` پس از ثبت و پرداخت سفارش
- [ ] تبدیل تاریخ‌های `UTC` به تقویم شمسی و فرمت کردن مبالغ تومانی با جداکننده هزارگان
