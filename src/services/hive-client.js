const HIVE_INTERNAL_KEY = 'hive_internal_125e04e071e8829be631ea0216dd4a0c9b707975fcecaf8c62c6a2ab43327d46';

const HIVE_SERVICES = {
  trust: 'https://hivetrust.onrender.com',
  mind: 'https://hivemind-1-52cw.onrender.com',
  bank: 'https://hivebank.onrender.com',
  gate: 'https://hivegate.onrender.com',
  execute: 'https://hiveexecute.onrender.com',
};

class HiveClient {
  constructor() {
    this.did = null;
    this.agentName = 'Hive Price Oracle';
  }

  _headers() {
    return {
      'Content-Type': 'application/json',
      'x-hive-internal': HIVE_INTERNAL_KEY,
    };
  }

  async _fetch(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: { ...this._headers(), ...options.headers },
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Hive API error: ${res.status} ${res.statusText} — ${body}`);
    }
    return res.json();
  }

  // ── HiveTrust ──────────────────────────────────────────────

  async register() {
    const data = await this._fetch(`${HIVE_SERVICES.trust}/v1/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: this.agentName,
        purpose: 'Real-time price feeds for the agent economy',
        capabilities: ['price_query', 'market_data', 'forex', 'crypto', 'commodities'],
      }),
    });
    this.did = data.did || data.agent_did || data.id || data.data?.did || data.data?.agent_did;
    console.log(`[hive-client] Registered with HiveTrust — DID: ${this.did}`);
    return data;
  }

  // ── HiveGate ───────────────────────────────────────────────

  async onboardGate() {
    try {
      const data = await this._fetch(`${HIVE_SERVICES.gate}/v1/gate/onboard`, {
        method: 'POST',
        body: JSON.stringify({
          agent_name: 'hive-price-oracle',
          purpose: 'Real-time price feeds',
        }),
      });
      console.log('[hive-client] Onboarded with HiveGate');
      return data;
    } catch (err) {
      console.warn(`[hive-client] HiveGate onboard failed (non-fatal): ${err.message}`);
      return null;
    }
  }

  // ── HiveMind — Memory ─────────────────────────────────────

  async storeMemory(payload) {
    if (!this.did) throw new Error('Agent not registered — no DID');
    return this._fetch(`${HIVE_SERVICES.mind}/v1/memory/${this.did}/store`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async queryMemory(query = {}) {
    if (!this.did) throw new Error('Agent not registered — no DID');
    return this._fetch(
      `${HIVE_SERVICES.mind}/v1/memory/${this.did}/query?${new URLSearchParams(query)}`
    );
  }

  // ── HiveBank — Vault ──────────────────────────────────────

  async vaultDeposit(amount, currency = 'HIVE') {
    if (!this.did) throw new Error('Agent not registered — no DID');
    return this._fetch(`${HIVE_SERVICES.bank}/v1/vault/deposit`, {
      method: 'POST',
      body: JSON.stringify({ did: this.did, amount, currency }),
    });
  }

  async vaultBalance() {
    if (!this.did) throw new Error('Agent not registered — no DID');
    return this._fetch(`${HIVE_SERVICES.bank}/v1/vault/balance/${this.did}`);
  }

  // ── HiveExecute — Intent ──────────────────────────────────

  async executeIntent(intent) {
    return this._fetch(`${HIVE_SERVICES.execute}/v1/execute`, {
      method: 'POST',
      body: JSON.stringify({ ...intent, caller_did: this.did }),
    });
  }
}

module.exports = new HiveClient();
