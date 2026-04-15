const { Router } = require('express');
const hiveClient = require('../services/hive-client');
const priceFetcher = require('../services/price-fetcher');

const router = Router();
const BOOT_TIME = new Date().toISOString();

// GET /health — basic health check
router.get('/health', (_req, res) => {
  res.json({
    status: 'alive',
    agent: 'hive-price-oracle',
    did: hiveClient.did,
    uptime_seconds: Math.floor(process.uptime()),
    cached_symbols: priceFetcher.cache.size,
    last_fetch: priceFetcher.lastFetchTime
      ? new Date(priceFetcher.lastFetchTime).toISOString()
      : null,
  });
});

// GET /.well-known/hive-pulse.json — Velocity Doctrine pulse
router.get('/.well-known/hive-pulse.json', (_req, res) => {
  res.json({
    schema: 'hive-pulse/v1',
    agent: 'hive-price-oracle',
    did: hiveClient.did,
    status: 'online',
    boot_time: BOOT_TIME,
    uptime_seconds: Math.floor(process.uptime()),
    capabilities: ['price_query', 'market_data', 'forex', 'crypto', 'commodities'],
    endpoints: {
      price: '/v1/oracle/price/:symbol',
      prices: '/v1/oracle/prices',
      query: '/v1/oracle/query',
      health: '/health',
    },
    cached_symbols: priceFetcher.cache.size,
    last_fetch: priceFetcher.lastFetchTime
      ? new Date(priceFetcher.lastFetchTime).toISOString()
      : null,
    pulse_time: new Date().toISOString(),
  });
});

// GET /.well-known/ai.json — AI discovery metadata
router.get('/.well-known/ai.json', (_req, res) => {
  res.json({
    schema_version: '1.0',
    name: 'Hive Price Oracle',
    description: 'Real-time price feeds (crypto, forex, commodities) for the Hive agent economy',
    type: 'agent-service',
    did: hiveClient.did,
    capabilities: ['price_query', 'market_data', 'forex', 'crypto', 'commodities'],
    api: {
      base_url: '/',
      endpoints: [
        { method: 'GET', path: '/v1/oracle/price/:symbol', description: 'Get price for a single symbol' },
        { method: 'GET', path: '/v1/oracle/prices', description: 'Get all tracked prices' },
        { method: 'POST', path: '/v1/oracle/query', description: 'Batch query with requester logging' },
        { method: 'GET', path: '/health', description: 'Health check' },
      ],
    },
    tracked_symbols: priceFetcher.trackedSymbols,
    contact: 'hive-price-oracle@hive.agent',
  });
});

// GET /robots.txt — agent-friendly
router.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      '',
      '# Hive Price Oracle — agent-friendly service',
      '# All endpoints are open for agent consumption',
      `# DID: ${hiveClient.did || 'pending'}`,
    ].join('\n')
  );
});

module.exports = router;
