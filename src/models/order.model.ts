// ============================================================
// PU3 – Order Processing Unit
// order.model.ts  — share file này với FE & các PU khác
// ============================================================

// ── Từ PU2 (cart.model.ts) ──────────────────────────────────

export interface CartItem {
  productId: string;  // ID sản phẩm
  skuId: string;      // SKU ID – phân biệt variant (Flash Sale)
  quantity: number;   // Số lượng
  price: number;      // Giá tại thời điểm add-to-cart (VND)
  addedAt: number;    // Timestamp (ms)
}

export interface UserCart {
  userId: string;
  items: CartItem[];
  updatedAt: number;  // Timestamp (ms) lần cập nhật cuối
  expiresAt: number;  // Timestamp (ms) hết hạn session
}

// ── Order ────────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'confirmed' | 'failed';

export interface Order {
  orderId: string;      // UUID
  userId: string;
  items: CartItem[];    // Snapshot sản phẩm lúc đặt hàng
  totalAmount: number;  // Tổng tiền (VND)
  status: OrderStatus;
  createdAt: string;    // ISO 8601
}

// ── Request / Response ───────────────────────────────────────

/** POST /checkout  body */
export interface CheckoutRequest {
  userId: string;
}

export interface FailedItem {
  productId: string;
  skuId: string;
  reason: string;  // vd: "Insufficient stock"
}

/** POST /checkout  response */
export interface CheckoutResponse {
  success: boolean;
  message: string;
  order?: Order;               // có khi success = true
  failedItems?: FailedItem[];  // có khi hết hàng (HTTP 409)
}

/** GET /order/:orderId  response */
export interface GetOrderResponse {
  success: boolean;
  order?: Order;
}

/** GET /orders/:userId  response */
export interface GetOrdersResponse {
  success: boolean;
  orders: Order[];
}

// ── Gọi sang PU4 ─────────────────────────────────────────────

export interface StockReduceRequest {
  productId: string;
  skuId: string;
  quantity: number;
}

export interface StockReduceResponse {
  success: boolean;
  productId: string;
  skuId: string;
  remaining: number;  // tồn kho còn lại sau khi giảm
}
