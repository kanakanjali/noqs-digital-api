const orderModel = require('../models/orderModel');

function createOrder(req, res) {
  const result = orderModel.createOrder(req.body);

  if (result.error) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: result.error,
    });
  }

  return res.status(201).json({
    success: true,
    message: 'Order created successfully.',
    data: result.order,
  });
}

function listOrders(req, res) {
  const { branchId, status } = req.query;
  const orders = orderModel.getAllOrders({
    branchId: branchId ? String(branchId).trim() : undefined,
    status: status ? String(status).trim() : undefined,
  });

  return res.status(200).json({
    success: true,
    count: orders.length,
    data: orders,
  });
}

function getOrder(req, res) {
  const order = orderModel.getOrderById(req.params.id);

  if (!order) {
    return res.status(404).json({
      success: false,
      error: 'Not Found',
      message: `Order '${req.params.id}' was not found.`,
    });
  }

  return res.status(200).json({
    success: true,
    data: order,
  });
}

function updateOrder(req, res) {
  const result = orderModel.updateOrder(req.params.id, req.body);

  if (result.notFound) {
    return res.status(404).json({
      success: false,
      error: 'Not Found',
      message: `Order '${req.params.id}' was not found.`,
    });
  }

  if (result.error) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: result.error,
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Order updated successfully.',
    data: result.order,
  });
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
  updateOrder,
};
