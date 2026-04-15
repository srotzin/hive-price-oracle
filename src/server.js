'use strict';

const express = require('express');
const cors = require('cors');
const healthRouter = require('./routes/health');
const pricesRouter = require('./routes/prices');
const { registerAgent } = require('./services/registration');
const priceFetcher = require('./services/price-fetcher');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/', healthRouter);
app.use('/', pricesRouter);

// ── Root discovery ────────────────────────────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({
    service: 'hive-price-oracle',
    version: '1.0.0',
    description: 'Real-time price feeds (crypto, forex, commodities) for the Hive agent economy',
    endpoints: {
      price: 'GET /v1/oracle/price/:symbol',
      prices: 'GET /v1/oracle/prices',
      query: 'POST /v1/oracle/query',
      health: 'GET /health',
      pulse: 'GET /.well-known/hive-pulse.json',
      ai: 'GET /.well-known/ai.json',
    },
  });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log(`[price-oracle] Listening on port ${PORT}`);

  // Initial price fetch
  await priceFetcher.fetchAll();

  // Refresh prices every 60 seconds
  setInterval(() => priceFetcher.fetchAll(), 60_000);

  // Register with HiveTrust + HiveGate
  try {
    await registerAgent();
  } catch (err) {
    console.error(`[price-oracle] Startup registration failed: ${err.message}`);
  }
});

module.exports = app;
