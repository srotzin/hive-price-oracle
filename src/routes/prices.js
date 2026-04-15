const { Router } = require('express');
const priceFetcher = require('../services/price-fetcher');
const hiveClient = require('../services/hive-client');

const router = Router();

// GET /v1/oracle/price/:symbol — single symbol lookup
router.get('/v1/oracle/price/:symbol', (req, res) => {
  const symbol = req.params.symbol.toLowerCase();
  const entry = priceFetcher.getPrice(symbol);

  if (!entry) {
    return res.status(404).json({
      error: 'symbol_not_found',
      message: `No price data for symbol "${symbol}"`,
      tracked_symbols: priceFetcher.trackedSymbols,
    });
  }

  res.json({
    ok: true,
    data: entry,
    agent: 'hive-price-oracle',
    did: hiveClient.did,
  });
});

// GET /v1/oracle/prices — all tracked prices
router.get('/v1/oracle/prices', (_req, res) => {
  const prices = priceFetcher.getAllPrices();
  res.json({
    ok: true,
    data: prices,
    count: Object.keys(prices).length,
    agent: 'hive-price-oracle',
    did: hiveClient.did,
  });
});

// POST /v1/oracle/query — batch query with requester logging
router.post('/v1/oracle/query', async (req, res) => {
  const { symbols, requester_did } = req.body || {};

  if (!Array.isArray(symbols) || symbols.length === 0) {
    return res.status(400).json({
      error: 'invalid_request',
      message: 'Body must include "symbols" array, e.g. { "symbols": ["btc", "eth"] }',
    });
  }

  const results = {};
  for (const sym of symbols) {
    const key = sym.toLowerCase();
    const entry = priceFetcher.getPrice(key);
    results[key] = entry || { symbol: key, error: 'not_found' };
  }

  // Log query to HiveMind (fire-and-forget)
  if (hiveClient.did) {
    const logEntry = {
      type: 'price_query',
      symbols,
      requester: requester_did || 'anonymous',
      results: Object.fromEntries(
        Object.entries(results)
          .filter(([, v]) => v.price_usd != null)
          .map(([k, v]) => [k, v.price_usd])
      ),
      timestamp: new Date().toISOString(),
    };
    hiveClient.storeMemory(logEntry).catch((err) => {
      console.warn(`[prices] Failed to log query to HiveMind: ${err.message}`);
    });
  }

  res.json({
    ok: true,
    data: results,
    count: Object.keys(results).length,
    requester: requester_did || 'anonymous',
    agent: 'hive-price-oracle',
    did: hiveClient.did,
  });
});

module.exports = router;
