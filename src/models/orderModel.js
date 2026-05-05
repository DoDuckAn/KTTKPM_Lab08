/**
 * ORDER MODELS / INTERFACES
 * PU3 – Order Processing Unit
 * Tất cả dữ liệu lưu trên Redis Data Grid, KHÔNG có DB.
 */

// ─────────────────────────────────────────────
// CartItem  (khớp với PU2 – cart.model.ts)
// ─────────────────────────────────────────────
/**
 * @typedef {Object} CartItem
 * @property {string} productId  - ID sản phẩm
 * @property {string} skuId      - SKU ID (phân biệt variant trong Flash Sale)
 * @property {number} quantity   - Số lượng
 * @property {number} price      - Giá tại thời điểm thêm vào giỏ (VND)
 * @property {number} addedAt    - Timestamp (ms) khi thêm vào giỏ
 */

// ─────────────────────────────────────────────
// UserCart  (khớp với PU2 – cart.model.ts)
// ─────────────────────────────────────────────
/**
 * @typedef {Object} UserCart
 * @property {string}     userId     - ID người dùng
 * @property {CartItem[]} items      - Danh sách sản phẩm trong giỏ
 * @property {number}     updatedAt  - Timestamp (ms) lần cập nhật cuối
 * @property {number}     expiresAt  - Timestamp (ms) hết hạn session giỏ hàng
 */

// ─────────────────────────────────────────────
// Order  (PU3 tạo & lưu vào Redis)
// ─────────────────────────────────────────────
/**
 * @typedef {'pending' | 'confirmed' | 'failed'} OrderStatus
 */

/**
 * @typedef {Object} Order
 * @property {string}      orderId      - UUID tự sinh
 * @property {string}      userId       - ID người dùng
 * @property {CartItem[]}  items        - Danh sách sản phẩm đặt
 * @property {number}      totalAmount  - Tổng tiền (VND)
 * @property {OrderStatus} status       - Trạng thái đơn hàng
 * @property {string}      createdAt    - ISO 8601 timestamp
 */

// ─────────────────────────────────────────────
// CheckoutRequest  (body của POST /checkout)
// ─────────────────────────────────────────────
/**
 * @typedef {Object} CheckoutRequest
 * @property {string} userId  - ID người dùng muốn checkout
 */

// ─────────────────────────────────────────────
// CheckoutResponse
// ─────────────────────────────────────────────
/**
 * @typedef {Object} CheckoutResponse
 * @property {boolean}  success  - true | false
 * @property {string}   message  - Mô tả kết quả
 * @property {Order}   [order]   - Đơn hàng vừa tạo (khi success = true)
 * @property {FailedItem[]} [failedItems] - Danh sách lỗi (khi hết hàng)
 */

// ─────────────────────────────────────────────
// FailedItem  (khi stock không đủ)
// ─────────────────────────────────────────────
/**
 * @typedef {Object} FailedItem
 * @property {string} productId  - ID sản phẩm bị lỗi
 * @property {string} reason     - Lý do thất bại (vd: "Insufficient stock")
 */

// ─────────────────────────────────────────────
// StockReduceRequest  (gọi sang PU4)
// ─────────────────────────────────────────────
/**
 * @typedef {Object} StockReduceRequest
 * @property {string} productId  - ID sản phẩm
 * @property {number} quantity   - Số lượng cần giảm
 */

// ─────────────────────────────────────────────
// Redis key schema (tham chiếu toàn hệ thống)
// ─────────────────────────────────────────────
const REDIS_KEYS = {
  /** Cart của user — do PU2 set, PU3 đọc & xóa */
  cart: (userId) => `cart:${userId}`,

  /** Order sau khi checkout — PU3 set, TTL 1h */
  order: (orderId) => `order:${orderId}`,

  /** Stock sản phẩm — PU4 quản lý, PU3 không ghi trực tiếp */
  stock: (productId) => `stock:${productId}`,
};

// ─────────────────────────────────────────────
// Factory: tạo Order object mới
// ─────────────────────────────────────────────
/**
 * @param {string}   orderId
 * @param {UserCart} userCart  - Object UserCart lấy từ Redis (do PU2 set)
 * @returns {Order}
 */
function createOrder(orderId, userCart) {
  const totalAmount = userCart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return {
    orderId,
    userId: userCart.userId,
    items: userCart.items,
    totalAmount,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };
}

module.exports = { REDIS_KEYS, createOrder };
