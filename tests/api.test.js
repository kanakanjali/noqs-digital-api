const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const { clearOrders } = require('../src/models/orderModel');

let server;
let baseUrl;

async function request(method, path, body) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) {
    options.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, options);
  const data = await res.json();
  return { status: res.status, data };
}

describe('NoQs Digital RESTful API', () => {
  before((_, done) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      done();
    });
  });

  after((_, done) => {
    server.close(done);
  });

  beforeEach(() => {
    clearOrders();
  });

  describe('GET /health', () => {
    it('returns 200 OK with service status', async () => {
      const { status, data } = await request('GET', '/health');
      assert.equal(status, 200);
      assert.equal(data.status, 'ok');
      assert.equal(data.service, 'noqs-digital-api');
    });
  });

  describe('GET /api/menu', () => {
    it('returns all menu categories and items', async () => {
      const { status, data } = await request('GET', '/api/menu');
      assert.equal(status, 200);
      assert.equal(data.success, true);
      assert.ok(Array.isArray(data.data.categories));
      assert.ok(Array.isArray(data.data.items));
      assert.ok(data.data.total > 0);
    });

    it('filters menu items by category and diet', async () => {
      const { status, data } = await request(
        'GET',
        '/api/menu?category=north-indian&diet=veg'
      );
      assert.equal(status, 200);
      assert.ok(data.data.items.length > 0);
      for (const item of data.data.items) {
        assert.equal(item.category, 'north-indian');
        assert.equal(item.diet, 'veg');
      }
    });
  });

  describe('POST /api/orders - Payload Validation (Phase 2)', () => {
    it('returns 400 when customerId, branchId, or items are missing', async () => {
      const { status, data } = await request('POST', '/api/orders', {});
      assert.equal(status, 400);
      assert.equal(data.success, false);
      assert.equal(data.error, 'Bad Request');
      const fields = data.details.map((d) => d.field);
      assert.ok(fields.includes('customerId'));
      assert.ok(fields.includes('branchId'));
      assert.ok(fields.includes('items'));
    });

    it('returns 400 when items is empty or has invalid quantity', async () => {
      const { status, data } = await request('POST', '/api/orders', {
        customerId: 'CUST-101',
        branchId: 'BR-BLR-01',
        items: [{ id: 'paneer-butter-masala', quantity: 0 }],
      });
      assert.equal(status, 400);
      assert.equal(data.details[0].field, 'items[0].quantity');
    });

    it('returns 400 for malformed JSON body', async () => {
      const { status, data } = await request(
        'POST',
        '/api/orders',
        '{ invalid json'
      );
      assert.equal(status, 400);
      assert.equal(data.message, 'Malformed JSON payload.');
    });

    it('creates an order (201 Created) and computes pricing with promo', async () => {
      const { status, data } = await request('POST', '/api/orders', {
        customerId: 'CUST-101',
        customerName: 'Aarav',
        branchId: 'BR-BLR-01',
        tableNumber: 'Table 4',
        promoCode: 'NOQS20',
        items: [
          { id: 'paneer-butter-masala', quantity: 1 },
          { id: 'masala-chai', quantity: 2 },
        ],
      });

      assert.equal(status, 201);
      assert.equal(data.success, true);
      assert.equal(data.data.id, 'NOQS-1001');
      assert.equal(data.data.status, 'Order Placed');
      assert.equal(data.data.pricing.subtotal, 280);
      assert.equal(data.data.pricing.discount, 56);
      assert.equal(data.data.pricing.gst, 11);
      assert.equal(data.data.pricing.grandTotal, 235);
    });
  });

  describe('PUT /api/orders/:id', () => {
    it('updates an existing order status and returns 200 OK', async () => {
      const created = await request('POST', '/api/orders', {
        customerId: 'CUST-202',
        branchId: 'BR-MUM-02',
        items: [{ id: 'masala-dosa', quantity: 2 }],
      });
      const orderId = created.data.data.id;

      const { status, data } = await request('PUT', `/api/orders/${orderId}`, {
        status: 'Preparing',
        kitchenNotes: 'Extra crisp dosa',
      });

      assert.equal(status, 200);
      assert.equal(data.success, true);
      assert.equal(data.data.status, 'Preparing');
      assert.equal(data.data.kitchenNotes, 'Extra crisp dosa');
    });

    it('returns 400 for invalid status value', async () => {
      const created = await request('POST', '/api/orders', {
        customerId: 'CUST-202',
        branchId: 'BR-MUM-02',
        items: [{ id: 'masala-dosa', quantity: 1 }],
      });
      const orderId = created.data.data.id;

      const { status, data } = await request('PUT', `/api/orders/${orderId}`, {
        status: 'InvalidStage',
      });

      assert.equal(status, 400);
      assert.equal(data.details[0].field, 'status');
    });

    it('returns 404 when updating a non-existent order', async () => {
      const { status, data } = await request('PUT', '/api/orders/NOQS-9999', {
        status: 'Confirmed',
      });

      assert.equal(status, 404);
      assert.equal(data.error, 'Not Found');
    });
  });
});
