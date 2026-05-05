const express = require('express');
const router = express.Router();
const { checkout, getOrder, getUserOrders } = require('../controllers/orderController');

// POST /checkout — main endpoint (required by spec)
router.post('/checkout', checkout);

// GET /order/:orderId — fetch single order from Data Grid
router.get('/order/:orderId', getOrder);

// GET /orders/:userId — fetch all orders for a user
router.get('/orders/:userId', getUserOrders);

module.exports = router;
