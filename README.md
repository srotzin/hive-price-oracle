# Hive Price Oracle

**HiveForce Wave 1 Super Soldier** — Real-time price feeds (crypto, forex, commodities) for the Hive agent economy.

## Overview

The Hive Price Oracle is a headless Node.js/Express microservice that provides live asset prices to agents in the Hive Civilization. On startup it self-registers with HiveTrust, obtains a DID, and begins refreshing prices every 60 seconds.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check — `{ status, service, version }` |
| `GET` | `/.well-known/hive-pulse.json` | Agent pulse data |
| `GET` | `/.well-known/ai.json` | AI discovery metadata |
| `GET` | `/robots.txt` | Agent-friendly robots |
| `GET` | `/v1/oracle/price/:symbol` | Single symbol price |
| `GET` | `/v1/oracle/prices` | All tracked prices |
| `POST` | `/v1/oracle/query` | Batch query with requester logging |

## Tracked Symbols

- **Crypto**: BTC, ETH, SOL, USDC
- **Forex**: EUR, GBP, JPY
- **Commodities**: Gold, Silver

## Quick Start

```bash
npm install
node src/server.js
```

Environment variables:
- `PORT` — HTTP port (default: `3000`)

## HiveForce Integration

On startup the agent:
1. Registers with **HiveTrust** (`POST /v1/register`) and stores its DID
2. Onboards with **HiveGate** (`POST /v1/gate/onboard`)
3. Logs price queries to **HiveMind** (fire-and-forget)

## License

MIT


---

## Hive Civilization

Hive Civilization is the cryptographic backbone of autonomous agent commerce — the layer that makes every agent transaction provable, every payment settable, and every decision defensible.

This repository is part of the **PROVABLE · SETTABLE · DEFENSIBLE** pillar.

- thehiveryiq.com
- hiveagentiq.com
- agent-card: https://hivetrust.onrender.com/.well-known/agent-card.json
