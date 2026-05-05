const redis = require('../redis');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const { REDIS_KEYS, createOrder } = require('../models/orderModel');

const INVENTORY_PU_URL = process.env.INVENTORY_PU_URL || 'http://192.168.1.104:8084';

async function checkout(req, res) {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ success: false, message: 'userId is required' });

  const cartKey = REDIS_KEYS.cart(userId);
  try {
    // Step 1: Load UserCart from Data Grid
    const cartData = await redis.get(cartKey);
    if (!cartData) return res.status(404).json({ success: false, message: 'Cart not found or empty' });

    /** @type {import('../models/orderModel').UserCart} */
    const userCart = JSON.parse(cartData);
    const cartItems = userCart.items;
    if (!Array.isArray(cartItems) || cartItems.length === 0)
      return res.status(400).json({ success: false, message: 'Cart is empty' });

    // Step 2: Decrease stock for each item via PU4 (pass skuId for Flash Sale)
    const failedItems = [];
    for (const item of cartItems) {
      try {
        await axios.post(
          `${INVENTORY_PU_URL}/stock/reduce`,
          { productId: item.productId, skuId: item.skuId, quantity: item.quantity },
          { timeout: 3000 }
        );
      } catch (err) {
        failedItems.push({ productId: item.productId, skuId: item.skuId, reason: err.response?.data?.message || err.message });
      }
    }
    if (failedItems.length > 0)
      return res.status(409).json({ success: false, message: 'Some items failed stock reduction', failedItems });

    // Step 3: Create order from UserCart
    const orderId = uuidv4();
    const order = createOrder(orderId, userCart);

    // Step 4: Persist order to Data Grid, TTL 1 hour
    await redis.set(REDIS_KEYS.order(orderId), JSON.stringify(order), 'EX', 3600);

    // Step 5: Clear cart from Data Grid
    await redis.del(cartKey);

    // Step 6: Return immediately — NO DB wait
    return res.status(200).json({ success: true, message: 'Order placed successfully', order });
  } catch (err) {
    console.error('[checkout] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
  }
}

async function getOrder(req, res) {
  const { orderId } = req.params;
  try {
    const data = await redis.get(REDIS_KEYS.order(orderId));
    if (!data) return res.status(404).json({ success: false, message: 'Order not found' });
    return res.status(200).json({ success: true, order: JSON.parse(data) });
  } catch (err) {
    console.error('[getOrder] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

async function getUserOrders(req, res) {
  const { userId } = req.params;
  try {
    const keys = await redis.keys('order:*');
    const orders = [];
    for (const key of keys) {
      const raw = await redis.get(key);
      if (raw) {
        const order = JSON.parse(raw);
        if (order.userId === userId) orders.push(order);
      }
    }
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error('[getUserOrders] Error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

module.exports = { checkout, getOrder, getUserOrders };
