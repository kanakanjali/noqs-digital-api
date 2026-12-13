const express = require('express');
const orderController = require('../controllers/orderController');
const {
  validateCreateOrder,
  validateUpdateOrder,
} = require('../middleware/validateOrder');

const router = express.Router();

router.get('/', orderController.listOrders);
router.get('/:id', orderController.getOrder);
router.post('/', validateCreateOrder, orderController.createOrder);
router.put('/:id', validateUpdateOrder, orderController.updateOrder);

module.exports = router;
