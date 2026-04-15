const CACHE_TTL_MS = 60_000; // 60 seconds

// Symbol → CoinGecko ID mapping
const CRYPTO_IDS = {
  btc: 'bitcoin',
  eth: 'ethereum',
  sol: 'solana',
  usdc: 'usd-coin',
};

// Hardcoded forex rates (approximate, updated periodically by fetch loop)
const FOREX_DEFAULTS = {
  eur: { price_usd: 1.08, source: 'hardcoded' },
  gbp: { price_usd: 1.27, source: 'hardcoded' },
  jpy: { price_usd: 0.0067, source: 'hardcoded' },
};

// Commodity approximate prices in USD
const COMMODITY_DEFAULTS = {
  gold: { price_usd: 2350.0, source: 'hardcoded' },
  silver: { price_usd: 28.5, source: 'hardcoded' },
};

class PriceFetcher {
  constructor() {
    this.cache = new Map();        // symbol → { price_usd, source, timestamp, confidence }
    this.lastFetchTime = null;
    this.fetchInProgress = false;
  }

  _isCacheValid(entry) {
    return entry && Date.now() - entry.timestamp < CACHE_TTL_MS;
  }

  async fetchCryptoPrices() {
    const ids = Object.values(CRYPTO_IDS).join(',');
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`CoinGecko API error: ${res.status}`);
    }
    const data = await res.json();

    const now = Date.now();
    for (const [symbol, geckoId] of Object.entries(CRYPTO_IDS)) {
      if (data[geckoId] && data[geckoId].usd != null) {
        this.cache.set(symbol, {
          symbol,
          price_usd: data[geckoId].usd,
          source: 'coingecko',
          timestamp: now,
          confidence: 0.95,
        });
      }
    }
  }

  async fetchForexPrices() {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!res.ok) throw new Error(`Forex API error: ${res.status}`);
      const data = await res.json();
      const now = Date.now();

      if (data.rates) {
        if (data.rates.EUR) {
          this.cache.set('eur', {
            symbol: 'eur',
            price_usd: +(1 / data.rates.EUR).toFixed(4),
            source: 'exchangerate-api',
            timestamp: now,
            confidence: 0.9,
          });
        }
        if (data.rates.GBP) {
          this.cache.set('gbp', {
            symbol: 'gbp',
            price_usd: +(1 / data.rates.GBP).toFixed(4),
            source: 'exchangerate-api',
            timestamp: now,
            confidence: 0.9,
          });
        }
        if (data.rates.JPY) {
          this.cache.set('jpy', {
            symbol: 'jpy',
            price_usd: +(1 / data.rates.JPY).toFixed(6),
            source: 'exchangerate-api',
            timestamp: now,
            confidence: 0.9,
          });
        }
      }
    } catch (err) {
      console.warn(`[price-fetcher] Forex fetch failed, using defaults: ${err.message}`);
      const now = Date.now();
      for (const [symbol, defaults] of Object.entries(FOREX_DEFAULTS)) {
        if (!this._isCacheValid(this.cache.get(symbol))) {
          this.cache.set(symbol, { symbol, ...defaults, timestamp: now, confidence: 0.5 });
        }
      }
    }
  }

  loadCommodityDefaults() {
    const now = Date.now();
    for (const [symbol, defaults] of Object.entries(COMMODITY_DEFAULTS)) {
      if (!this._isCacheValid(this.cache.get(symbol))) {
        this.cache.set(symbol, { symbol, ...defaults, timestamp: now, confidence: 0.5 });
      }
    }
  }

  async fetchAll() {
    if (this.fetchInProgress) return;
    this.fetchInProgress = true;
    try {
      await Promise.allSettled([
        this.fetchCryptoPrices(),
        this.fetchForexPrices(),
      ]);
      this.loadCommodityDefaults();
      this.lastFetchTime = Date.now();
      console.log(`[price-fetcher] Prices updated — ${this.cache.size} symbols cached`);
    } catch (err) {
      console.error(`[price-fetcher] fetchAll error: ${err.message}`);
    } finally {
      this.fetchInProgress = false;
    }
  }

  getPrice(symbol) {
    const key = symbol.toLowerCase();
    const entry = this.cache.get(key);
    if (!entry) return null;
    return { ...entry, stale: !this._isCacheValid(entry) };
  }

  getAllPrices() {
    const result = {};
    for (const [symbol, entry] of this.cache) {
      result[symbol] = { ...entry, stale: !this._isCacheValid(entry) };
    }
    return result;
  }

  get trackedSymbols() {
    return [...Object.keys(CRYPTO_IDS), ...Object.keys(FOREX_DEFAULTS), ...Object.keys(COMMODITY_DEFAULTS)];
  }
}

module.exports = new PriceFetcher();
