const hiveClient = require('./hive-client');

async function registerAgent() {
  console.log('[registration] Registering with HiveTrust...');
  try {
    const trustResult = await hiveClient.register();
    console.log('[registration] HiveTrust registration complete:', JSON.stringify(trustResult));
  } catch (err) {
    console.error(`[registration] HiveTrust registration failed: ${err.message}`);
    console.warn('[registration] Continuing without DID — some features will be limited');
  }

  console.log('[registration] Onboarding with HiveGate...');
  try {
    const gateResult = await hiveClient.onboardGate();
    if (gateResult) {
      console.log('[registration] HiveGate onboard complete:', JSON.stringify(gateResult));
    }
  } catch (err) {
    console.warn(`[registration] HiveGate onboard failed (non-fatal): ${err.message}`);
  }

  return { did: hiveClient.did };
}

module.exports = { registerAgent };
