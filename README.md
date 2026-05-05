# Order Processing Unit — PU3

Space-Based Architecture · Flash Sale System · **Người 4**

---

## Tổng quan

PU3 chịu trách nhiệm **đặt hàng (checkout)**. Toàn bộ dữ liệu đọc/ghi qua **Redis Data Grid** — không đụng DB.

```
User → POST /checkout
         │
         ▼
  [PU3 Order Service]
    1. Lấy cart từ Redis (cart:{userId})
    2. Gọi PU4 giảm stock từng sản phẩm
    3. Tạo order, lưu Redis (order:{orderId})
    4. Xóa cart khỏi Redis
    5. Trả kết quả ngay ← NO DB wait
```

---

## Cài đặt & chạy

```powershell
npm install
npm run dev   # development (nodemon)
npm start     # production
```

---

## Cấu hình `.env`

```
PORT=8083
REDIS_HOST=192.168.?.?     # IP máy chạy Redis Docker
REDIS_PORT=6379
INVENTORY_PU_URL=http://192.168.?.?:8084
```

> **Cập nhật IP thực tế** khi biết địa chỉ LAN.

---

## API

### `POST /checkout`

```json
// Request
{ "userId": "user123" }

// Response 200
{
  "success": true,
  "message": "Order placed successfully",
  "order": {
    "orderId": "uuid-...",
    "userId": "user123",
    "items": [ { "productId": "p1", "name": "...", "price": 99000, "quantity": 2 } ],
    "totalAmount": 198000,
    "status": "confirmed",
    "createdAt": "2026-05-05T..."
  }
}

// Response 409 — hết hàng
{
  "success": false,
  "message": "Some items failed stock reduction (insufficient stock)",
  "failedItems": [ { "productId": "p1", "reason": "Insufficient stock" } ]
}
```

### `GET /order/:orderId`

Lấy chi tiết order từ Redis.

### `GET /orders/:userId`

Lấy tất cả orders của user từ Redis.

### `GET /health`

```json
{ "status": "ok", "service": "Order PU3", "timestamp": "..." }
```

---

## Cấu trúc Redis keys

| Key | Value | TTL |
|-----|-------|-----|
| `cart:{userId}` | JSON array items | (set bởi PU2) |
| `order:{orderId}` | JSON order object | 1 hour |

---

## Cấu trúc thư mục

```
src/
├── server.js                  # Entry point, Express app
├── redis.js                   # Redis client (ioredis)
├── controllers/
│   └── orderController.js     # Checkout logic
└── routes/
    └── orderRoutes.js         # Route definitions
```

---

## Điểm Space-Based Architecture

| Tiêu chí | Cách đáp ứng |
|----------|-------------|
| Không phụ thuộc DB | ✅ Chỉ dùng Redis |
| Data Grid đúng | ✅ Cart & Order lưu Redis |
| Flow nhanh | ✅ Trả kết quả ngay sau Redis write |
| Hạn chế bottleneck | ✅ Không có DB query nào |
