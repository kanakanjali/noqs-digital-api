const express = require('express');
const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');
const {
  jsonSyntaxErrorHandler,
  notFoundHandler,
  globalErrorHandler,
} = require('./middleware/errorHandler');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(jsonSyntaxErrorHandler);

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'noqs-digital-api',
    message: 'Welcome to the NoQs Digital RESTful API',
    endpoints: {
      health: 'GET /health',
      menu: 'GET /api/menu',
      listOrders: 'GET /api/orders',
      getOrder: 'GET /api/orders/:id',
      createOrder: 'POST /api/orders',
      updateOrder: 'PUT /api/orders/:id',
    },
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'noqs-digital-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

module.exports = app;
