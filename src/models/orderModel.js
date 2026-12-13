const { getMenuItemById } = require('./menuModel');

const VALID_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Preparing',
  'Ready',
  'Served',
  'Cancelled',
];

const PROMO_CODES = {
  NOQS20: { type: 'percent', value: 20 },
  COMBO50: { type: 'flat', value: 50 },
};

const GST_RATE = 0.05;

const ordersStore = new Map();
let orderSequence = 1000;

function resolveItemsAndPricing(rawItems, promoCode = '') {
  const unknownItems = [];
  const resolvedItems = [];

  for (const entry of rawItems) {
    const itemId = (entry.id || entry.productId).trim();
    const menuItem = getMenuItemById(itemId);

    if (menuItem) {
      resolvedItems.push({
        id: menuItem.id,
        name: menuItem.name,
        quantity: entry.quantity,
        unitPrice: menuItem.price,
        lineTotal: menuItem.price * entry.quantity,
      });
    } else if (typeof entry.price === 'number' && entry.price >= 0) {
      resolvedItems.push({
        id: itemId,
        name: (entry.name && String(entry.name).trim()) || itemId,
        quantity: entry.quantity,
        unitPrice: entry.price,
        lineTotal: entry.price * entry.quantity,
      });
    } else {
      unknownItems.push(itemId);
    }
  }

  const subtotal = resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0);

  const normalizedPromo = String(promoCode || '').trim().toUpperCase();
  const promoRule = PROMO_CODES[normalizedPromo] || null;
  let discount = 0;

  if (promoRule) {
    discount =
      promoRule.type === 'percent'
        ? Math.round((subtotal * promoRule.value) / 100)
        : Math.min(promoRule.value, subtotal);
  }

  const taxableAmount = Math.max(0, subtotal - discount);
  const gst = Math.round(taxableAmount * GST_RATE);
  const grandTotal = taxableAmount + gst;

  return {
    items: resolvedItems,
    unknownItems,
    pricing: {
      subtotal,
      discount,
      promoCode: promoRule ? normalizedPromo : null,
      gst,
      grandTotal,
      currency: 'INR',
    },
  };
}

function createOrder(payload) {
  const {
    customerId,
    customerName = '',
    branchId,
    tableNumber = null,
    diningMode = 'Dine-In (Table Service)',
    items,
    promoCode = '',
    kitchenNotes = '',
  } = payload;

  const { items: resolvedItems, unknownItems, pricing } = resolveItemsAndPricing(
    items,
    promoCode
  );

  if (unknownItems.length > 0) {
    return {
      error: `Unknown menu item(s): ${unknownItems.join(', ')}. Provide valid menu IDs or include a numeric unit price.`,
    };
  }

  orderSequence += 1;
  const id = `NOQS-${orderSequence}`;
  const now = new Date().toISOString();

  const order = {
    id,
    customerId: customerId.trim(),
    customerName: String(customerName).trim() || null,
    branchId: branchId.trim(),
    tableNumber: tableNumber ? String(tableNumber).trim() : null,
    diningMode: String(diningMode).trim(),
    status: 'Order Placed',
    items: resolvedItems,
    pricing,
    kitchenNotes: String(kitchenNotes).trim() || null,
    createdAt: now,
    updatedAt: now,
  };

  ordersStore.set(id, order);
  return { order };
}

function getAllOrders(filters = {}) {
  let orders = Array.from(ordersStore.values());

  if (filters.branchId) {
    orders = orders.filter((o) => o.branchId === filters.branchId);
  }

  if (filters.status) {
    orders = orders.filter((o) => o.status === filters.status);
  }

  return orders;
}

function getOrderById(id) {
  return ordersStore.get(id) || null;
}

function updateOrder(id, updates) {
  const existing = ordersStore.get(id);
  if (!existing) {
    return { notFound: true };
  }

  let nextItems = existing.items;
  let nextPricing = existing.pricing;

  if (updates.items !== undefined || updates.promoCode !== undefined) {
    const rawItems = updates.items !== undefined ? updates.items : existing.items;
    const promo =
      updates.promoCode !== undefined
        ? updates.promoCode
        : existing.pricing.promoCode;

    const resolved = resolveItemsAndPricing(rawItems, promo);
    if (resolved.unknownItems.length > 0) {
      return {
        error: `Unknown menu item(s): ${resolved.unknownItems.join(', ')}.`,
      };
    }
    nextItems = resolved.items;
    nextPricing = resolved.pricing;
  }

  const updated = {
    ...existing,
    status: updates.status !== undefined ? updates.status : existing.status,
    diningMode:
      updates.diningMode !== undefined
        ? String(updates.diningMode).trim()
        : existing.diningMode,
    tableNumber:
      updates.tableNumber !== undefined
        ? updates.tableNumber
          ? String(updates.tableNumber).trim()
          : null
        : existing.tableNumber,
    kitchenNotes:
      updates.kitchenNotes !== undefined
        ? updates.kitchenNotes
          ? String(updates.kitchenNotes).trim()
          : null
        : existing.kitchenNotes,
    items: nextItems,
    pricing: nextPricing,
    updatedAt: new Date().toISOString(),
  };

  ordersStore.set(id, updated);
  return { order: updated };
}

function clearOrders() {
  ordersStore.clear();
  orderSequence = 1000;
}

module.exports = {
  VALID_STATUSES,
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrder,
  clearOrders,
};
