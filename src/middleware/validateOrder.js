const { VALID_STATUSES } = require('../models/orderModel');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateItemsArray(items, errors) {
  if (!Array.isArray(items) || items.length === 0) {
    errors.push({
      field: 'items',
      message: 'Product list (items) is required and must be a non-empty array.',
    });
    return;
  }

  items.forEach((item, index) => {
    if (!isPlainObject(item)) {
      errors.push({
        field: `items[${index}]`,
        message: 'Each item must be an object containing an id and quantity.',
      });
      return;
    }

    const itemId = item.id !== undefined ? item.id : item.productId;
    if (!isNonEmptyString(itemId)) {
      errors.push({
        field: `items[${index}].id`,
        message: 'Each item must include a non-empty product id (or productId).',
      });
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      errors.push({
        field: `items[${index}].quantity`,
        message: 'Item quantity must be a positive integer.',
      });
    }

    if (
      item.price !== undefined &&
      (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0)
    ) {
      errors.push({
        field: `items[${index}].price`,
        message: 'Item price, when provided, must be a non-negative number.',
      });
    }
  });
}

function sendValidationError(res, details) {
  return res.status(400).json({
    success: false,
    error: 'Bad Request',
    message: 'Payload structural validation failed.',
    details,
  });
}

function validateCreateOrder(req, res, next) {
  if (!isPlainObject(req.body)) {
    return sendValidationError(res, [
      {
        field: 'body',
        message: 'Request body must be a valid JSON object.',
      },
    ]);
  }

  const { customerId, branchId, items, diningMode, promoCode, kitchenNotes } =
    req.body;
  const errors = [];

  if (!isNonEmptyString(customerId)) {
    errors.push({
      field: 'customerId',
      message:
        'Customer identity tag (customerId) is required and must be a non-empty string.',
    });
  }

  if (!isNonEmptyString(branchId)) {
    errors.push({
      field: 'branchId',
      message:
        'Branch identifier (branchId) is required and must be a non-empty string.',
    });
  }

  validateItemsArray(items, errors);

  if (diningMode !== undefined && !isNonEmptyString(diningMode)) {
    errors.push({
      field: 'diningMode',
      message: 'diningMode must be a non-empty string when provided.',
    });
  }

  if (promoCode !== undefined && typeof promoCode !== 'string') {
    errors.push({
      field: 'promoCode',
      message: 'promoCode must be a string when provided.',
    });
  }

  if (
    kitchenNotes !== undefined &&
    (typeof kitchenNotes !== 'string' || kitchenNotes.length > 500)
  ) {
    errors.push({
      field: 'kitchenNotes',
      message: 'kitchenNotes must be a string of at most 500 characters.',
    });
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  return next();
}

function validateUpdateOrder(req, res, next) {
  if (!isPlainObject(req.body)) {
    return sendValidationError(res, [
      {
        field: 'body',
        message: 'Request body must be a valid JSON object.',
      },
    ]);
  }

  const updatableFields = [
    'status',
    'items',
    'diningMode',
    'tableNumber',
    'kitchenNotes',
    'promoCode',
  ];
  const hasAnyUpdate = updatableFields.some((key) => req.body[key] !== undefined);
  const errors = [];

  if (!hasAnyUpdate) {
    errors.push({
      field: 'body',
      message: `Provide at least one updatable field: ${updatableFields.join(', ')}.`,
    });
  }

  if (req.body.status !== undefined) {
    if (!VALID_STATUSES.includes(req.body.status)) {
      errors.push({
        field: 'status',
        message: `status must be one of: ${VALID_STATUSES.join(', ')}.`,
      });
    }
  }

  if (req.body.items !== undefined) {
    validateItemsArray(req.body.items, errors);
  }

  if (
    req.body.diningMode !== undefined &&
    !isNonEmptyString(req.body.diningMode)
  ) {
    errors.push({
      field: 'diningMode',
      message: 'diningMode must be a non-empty string when provided.',
    });
  }

  if (
    req.body.kitchenNotes !== undefined &&
    req.body.kitchenNotes !== null &&
    (typeof req.body.kitchenNotes !== 'string' ||
      req.body.kitchenNotes.length > 500)
  ) {
    errors.push({
      field: 'kitchenNotes',
      message: 'kitchenNotes must be a string of at most 500 characters.',
    });
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  return next();
}

module.exports = {
  validateCreateOrder,
  validateUpdateOrder,
};
